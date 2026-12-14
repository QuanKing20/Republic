"""One workload per process. Never return exception text or production paths."""

import importlib.metadata as meta
import json
import platform
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))


def inventory():
    versions = {}
    for package in (
        "torch",
        "torchvision",
        "torchaudio",
        "numpy",
        "transformers",
        "filelock",
        "diffusers",
        "setuptools",
        "pillow",
        "safetensors",
    ):
        try:
            value = meta.version(package)
            if re.fullmatch(r"[0-9.]+(?:\+cu\d+|\+cpu)?", value):
                versions[package] = value
        except meta.PackageNotFoundError:
            pass
    return dict(python=platform.python_version(), packages=versions)


def kernels():
    import torch
    import torchvision

    if not torch.cuda.is_available():
        return {"error": "cuda"}
    prop = torch.cuda.get_device_properties(0)
    if "RTX 5070 Laptop GPU" not in prop.name or (prop.major, prop.minor) != (12, 0):
        return {"error": "target"}
    host = torch.linspace(-1, 1, 1024**2).reshape(1024, 1024)
    if not torch.equal(host, host.cuda().cpu()):
        return {"error": "transfer"}
    times = {}
    for dt in [torch.float32, torch.float16, torch.bfloat16]:
        x = host.to(dt)
        reference = x @ x.T
        a = x.cuda()
        for i in range(2):
            torch.cuda.synchronize()
            start = time.perf_counter()
            for _ in range(20):
                actual = a @ a.T
            torch.cuda.synchronize()
            times[str(dt)] = 1000 * (time.perf_counter() - start) / 20
            torch.testing.assert_close(actual.cpu(), reference, rtol=0.015, atol=0.06)
    return dict(
        device="5070-laptop",
        capability="12.0",
        total=prop.total_memory / 2**20,
        ms=times,
        cuda=torch.version.cuda,
        vision=torchvision.__version__,
    )


def run(mode, out, checkpoint, progress=None):
    if mode == "versions":
        return inventory()
    if mode == "kernels":
        return kernels()
    if mode == "dino":
        from dino_probe import replay

        return replay()
    if mode == "smoke":
        import smoke_art

        smoke_art.main()
        from PIL import Image

        with Image.open(
            Path(__file__).resolve().parents[2] / "assets/portraits/cast106a.webp"
        ) as im:
            im.save(out / "vision.png", format="PNG")
        return {"complete": True}
    if mode == "compare":
        from qualify_art import differences

        return {
            name: differences(out, "primary", name)
            for name in ("primary", "candidate", "tiled")
            if (out / f"{name}-4.png").exists()
        }
    if mode in ("primary", "candidate", "tiled"):
        from qualify_art import Progress, render

        return render(checkpoint, mode, out, Progress(progress))
    if mode == "probe":
        # Diagnostic only: one small image, so the phase timings of a policy are cheap to compare.
        from qualify_art import PROBE, Progress, render

        return render(checkpoint, "probe", out, Progress(progress), profile=PROBE)
    raise ValueError()


if __name__ == "__main__":
    try:
        result = json.dumps(
            run(
                sys.argv[1],
                Path(sys.argv[2]),
                Path(sys.argv[3]),
                sys.argv[4] if len(sys.argv) > 4 else None,
            ),
            allow_nan=False,
        )
    except Exception as ex:
        # The code goes to the report; the traceback goes to the stage log, which stays on this machine.
        import traceback

        traceback.print_exc()
        code = "oom" if "out of memory" in str(ex).lower() else "failed"
        if isinstance(ex, ImportError):
            code = "dependency"
        if isinstance(ex, OSError):
            code = "cache-or-file"
        if isinstance(ex, AssertionError):
            code = "numeric"
        result = json.dumps({"error": code})
    print("\nREPUBLIC_RESULT " + result)
