"""Federalis Office artwork candidate production. Private Kaggle GPU batch.

Derived from the proven SDXL pilot; no new model or training required.
Generated candidates are not approved game assets. Preserve existing artwork.

Failure contract: every failure writes report.json with a fixed-label
"failure" block and prints one FEDERALIS_FAILURE line, so the hosted collector
can classify a run without reading paths or credentials.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import socket
import statistics
import subprocess
import sys
import time
import traceback
import zipfile
from pathlib import Path

MODEL = "stabilityai/stable-diffusion-xl-base-1.0"
REV = "607d290d48f005b7b5a6728d4787fd9d56f5d182"
CHECKPOINT = "31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b"
SCENES = (
    ("citizen-office", "modest American community organizer workspace, simple oak desk, paper folders, bookshelves, window overlooking a small town, warm natural daylight"),
    ("campaign-hq", "small local election campaign headquarters, folding work table, campaign materials without lettering, neutral map pinned to a corkboard, practical lamps"),
    ("legislative-office", "state representative office in a historic state capitol, restrained wood desk, neatly arranged policy files, tall window, understated furnishings"),
    ("governor-office", "American state governor's executive office, stately but believable historic wood paneling, tidy desk, neutral flag stand, view of state capitol grounds"),
    ("president-office", "fictional American presidential executive office, elegant cream and walnut room, broad windows, dignified institutional furniture, restrained patriotic decor"),
    ("former-office", "quiet former public official's private study, modest walnut desk, closed archive boxes, library shelves, late afternoon daylight"),
)
STYLE = ("professional hand-painted editorial environment illustration for a serious political strategy game, oil painting with subtle controlled brush texture, natural perspective, architectural accuracy, restrained warm graphite and cream tones, dark uncluttered left third with gentle shadow for interface overlay, most recognizable furnishings on right, cinematic wide composition, no people")
NEG = ("text, letters, typography, watermark, signature, logos, people, faces, hands, cartoon, anime, exaggerated fantasy, fisheye, distorted architecture, chaotic clutter, oversaturated colors, glossy 3D")
VARIANTS = ("soft morning light", "diffuse overcast daylight", "warm late afternoon light", "restrained evening lamplight")
WIDTH = 1152
HEIGHT = 640
STEPS = 24
CFG = 6.0
PILOT_SCENES = 2
PILOT_VARIANTS = 2
EXPECTED_PRODUCTION = len(SCENES) * len(VARIANTS)
EXPECTED_PILOT = PILOT_SCENES * PILOT_VARIANTS
MIN_FREE_BYTES = 12 * 1024 ** 3
MARKER = "FEDERALIS_FAILURE"
STAGES = ("preflight", "download", "load", "generate", "save", "package", "unknown")

# Fixed labels. Order matters: specific causes before generic exception families.
CLASS_PATTERNS = (
    ("no-internet", r"Enable Internet|Internet (?:is )?(?:off|disabled)|Network is unreachable"),
    ("gpu-unavailable", r"Enable Kaggle GPU accelerator|no CUDA|cuda is not available|Expected one or two CUDA devices"),
    ("gpu-memory", r"CUDA out of memory|OutOfMemoryError"),
    ("disk-space", r"No space left on device|Disk quota exceeded|Only [\d.]+ GB free"),
    ("checkpoint-mismatch", r"Checkpoint hash mismatch"),
    ("worker-initialization", r"GPU \d+ initialization failed|worker initialization"),
    ("image-invalid", r"Nearly flat image|Unexpected image dimensions"),
    ("webp-encoder", r"WEBP encoder|cannot write mode|KeyError: 'WEBP'|No WEBP"),
    ("download-access", r"401 Client Error|403 Client Error|GatedRepoError|gated model|access to model"),
    ("network", r"ConnectionError|ConnectError|Name or service not known|Temporary failure in name resolution|Max retries exceeded|Connection reset"),
    ("timeout", r"TimeoutExpired|TimeoutError|timed out"),
    ("python-syntax", r"IndentationError|SyntaxError"),
    ("dependency-import", r"ModuleNotFoundError|ImportError|No module named"),
    ("assertion", r"AssertionError"),
    ("missing-file", r"FileNotFoundError|No such file"),
    ("permission", r"PermissionError|Permission denied"),
    ("runtime-error", r"RuntimeError|OSError|EnvironmentError"),
    ("value-error", r"ValueError|KeyError|IndexError"),
    ("type-error", r"TypeError|AttributeError"),
)
LABELS = tuple(label for label, _ in CLASS_PATTERNS)


class Fail(Exception):
    """A failure with a fixed label and a sanitized, human-readable detail."""

    def __init__(self, stage, label, detail):
        self.stage = stage if stage in STAGES else "unknown"
        self.label = label if label in LABELS else "unclassified"
        self.detail = redact(detail)
        super().__init__(f"[{self.stage}:{self.label}] {self.detail}")


def redact(text, limit=240):
    """Keep a failure readable without paths, addresses, hashes or credentials."""
    text = " ".join(str(text).split())
    text = re.sub(r"[A-Za-z]:\\[^\s\"']+", "[path]", text)
    text = re.sub(r"/(?:kaggle|home|root|tmp|Users|workspace|mnt)/[^\s\"']*", "[path]", text)
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]", text)
    text = re.sub(r"\b[0-9a-f]{32,}\b", "[hash]", text, flags=re.I)
    text = re.sub(r"(?i)\b(token|api[_-]?key|secret|password)\b\s*[=:]\s*\S+", r"\1=[hidden]", text)
    if len(text) > limit:
        text = text[:limit - 1] + "…"
    return text


def label_for(exc):
    """Map an exception (or log text) to one fixed label."""
    if isinstance(exc, Fail):
        return exc.label
    text = f"{type(exc).__name__}: {exc}" if isinstance(exc, BaseException) else str(exc)
    for label, pattern in CLASS_PATTERNS:
        if re.search(pattern, text, re.I):
            return label
    return "runtime-error" if isinstance(exc, BaseException) else "unclassified"


def failure(exc, stage):
    """The exact block stored in report.json and printed as one log line."""
    if isinstance(exc, Fail):
        return {"stage": exc.stage, "errorClass": exc.label, "errorType": type(exc).__name__, "detail": exc.detail}
    return {
        "stage": stage if stage in STAGES else "unknown",
        "errorClass": label_for(exc),
        "errorType": type(exc).__name__,
        "detail": redact(exc),
    }


def marker(info):
    keys = ("stage", "errorClass", "errorType", "detail")
    return MARKER + " " + json.dumps({k: info[k] for k in keys}, sort_keys=True)


def digest(p):
    h = hashlib.sha256()
    with Path(p).open("rb") as f:
        for block in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def save_json(p, data):
    p = Path(p)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, allow_nan=False) + "\n")
    tmp.replace(p)


def script_path():
    """Kaggle script kernels have __file__; fall back to argv[0], never NameError."""
    for candidate in (globals().get("__file__"), (sys.argv[0] if sys.argv else None)):
        if candidate:
            path = Path(candidate)
            if path.is_file():
                return path.resolve()
    return None


def tool_digest():
    path = script_path()
    return digest(path) if path else "unavailable"


def plan(n, scenes=SCENES):
    if n not in (1, 2):
        raise Fail("preflight", "gpu-unavailable", f"Expected one or two CUDA devices, found {n}")
    return [[i for i in range(len(scenes)) if i % n == gpu] for gpu in range(n)]


def seeds(scenes=SCENES, variants=VARIANTS):
    return [920000 + i * 100 + j for i in range(len(scenes)) for j in range(len(variants))]


def preflight(n):
    """Fail early, with a class the collector can act on, before spending GPU time."""
    import torch
    if not Path("/kaggle/working").is_dir():
        raise Fail("preflight", "missing-file", "Cloud-only script: run on Kaggle, not a laptop")
    if n < 1 or not torch.cuda.is_available():
        raise Fail("preflight", "gpu-unavailable", "Enable Kaggle GPU accelerator")
    if n not in (1, 2):
        raise Fail("preflight", "gpu-unavailable", f"Expected one or two CUDA devices, found {n}")
    free = shutil.disk_usage("/kaggle/working").free
    if free < MIN_FREE_BYTES:
        raise Fail("preflight", "disk-space", f"Only {free / 1e9:.1f} GB free; SDXL and the batch need about {MIN_FREE_BYTES / 1e9:.0f} GB")
    try:
        socket.create_connection(("huggingface.co", 443), timeout=10).close()
    except OSError as exc:
        raise Fail("preflight", "no-internet", f"Kaggle Internet must be enabled to download the pinned checkpoint ({exc})")
    from PIL import features
    if not features.check("webp"):
        raise Fail("preflight", "webp-encoder", "Pillow in this image cannot write WebP")


def worker(a):
    import torch
    import diffusers
    import transformers
    import numpy as np
    from diffusers import EulerDiscreteScheduler, StableDiffusionXLPipeline
    assert torch.cuda.is_available() and torch.cuda.device_count() == 1
    gpu = torch.cuda.get_device_properties(0)
    out = a.out
    rp = out / f"worker-{a.worker}.json"
    report = {
        "gpuIndex": a.worker,
        "gpuName": gpu.name,
        "vramMiB": round(gpu.total_memory / 1024 ** 2),
        "torch": str(torch.__version__),
        "cuda": torch.version.cuda,
        "diffusers": diffusers.__version__,
        "transformers": transformers.__version__,
        "state": "loading",
        "images": [],
    }
    save_json(rp, report)
    torch.set_num_threads(2)
    stage = "load"
    start = time.monotonic()
    try:
        pipe = StableDiffusionXLPipeline.from_single_file(
            str(a.checkpoint), config=str(a.config), local_files_only=True,
            torch_dtype=torch.float16, add_watermarker=False,
        )
        pipe.scheduler = EulerDiscreteScheduler.from_config(pipe.scheduler.config, timestep_spacing="linspace")
        pipe.to("cuda")
        pipe.set_progress_bar_config(disable=True)
        report["loadSeconds"] = round(time.monotonic() - start, 3)
        report["schedulerConfig"] = dict(pipe.scheduler.config)

        def generate(pipeline, positive_prompt, neg, seed, name=None, **meta):
            nonlocal stage
            stage = "generate"
            torch.cuda.synchronize()
            torch.cuda.reset_peak_memory_stats()
            began = time.monotonic()
            kwargs = dict(prompt=positive_prompt, negative_prompt=neg, guidance_scale=CFG, num_inference_steps=STEPS,
                          generator=torch.Generator(device="cpu").manual_seed(seed), width=WIDTH, height=HEIGHT)
            with torch.inference_mode():
                image = pipeline(**kwargs).images[0]
            torch.cuda.synchronize()
            elapsed = time.monotonic() - began
            if image.size != (WIDTH, HEIGHT):
                raise Fail("generate", "image-invalid", f"Unexpected image dimensions {image.size}")
            pixels = np.asarray(image)
            deviation = float(pixels.std())
            if deviation < 2:
                raise Fail("generate", "image-invalid", f"Nearly flat image (std {deviation:.1f})")
            if name:
                stage = "save"
                dest = out / name
                image.save(dest, format="WEBP", quality=92, method=4)
                # Integrity: the saved file must reopen at the exact production size.
                from PIL import Image
                with Image.open(dest) as check:
                    if check.size != (WIDTH, HEIGHT) or check.format != "WEBP":
                        raise Fail("save", "image-invalid", f"Saved file reopened as {check.format} {check.size}")
                report["images"].append(dict(
                    file=name, seed=seed, seconds=round(elapsed, 3),
                    peakAllocatedMiB=round(torch.cuda.max_memory_allocated() / 1024 ** 2, 2),
                    peakReservedMiB=round(torch.cuda.max_memory_reserved() / 1024 ** 2, 2),
                    bytes=dest.stat().st_size, width=WIDTH, height=HEIGHT,
                    pixelStd=round(deviation, 2), sha256=digest(dest), **meta,
                ))
                save_json(rp, report)
            return image

        scenes = list(SCENES[:PILOT_SCENES]) if a.pilot else list(SCENES)
        variants = tuple(VARIANTS[:PILOT_VARIANTS]) if a.pilot else tuple(VARIANTS)
        if not a.pilot:
            generate(pipe, scenes[0][1] + ", " + STYLE, NEG, 781200)
        report["state"] = "ready"
        save_json(rp, report)
        (out / f"ready-{a.worker}").touch()
        deadline = time.monotonic() + 900
        while not (out / "start").exists():
            if time.monotonic() > deadline:
                raise Fail("generate", "worker-initialization", "Other GPU did not become ready")
            time.sleep(0.5)
        report["state"] = "running"
        report["baselineStart"] = time.time()
        save_json(rp, report)
        for i in plan(a.devices, scenes)[a.worker]:
            scene, desc = scenes[i]
            for j, light in enumerate(variants):
                prompt = f"{desc}, {light}, {STYLE}"
                generate(pipe, prompt, NEG, 920000 + i * 100 + j, f"{scene}-{j + 1}.webp",
                         kind="office-scene", scene=scene, variant=j + 1, prompt=prompt)
        report["baselineEnd"] = time.time()
        report["state"] = "complete"
        save_json(rp, report)
        return 0
    except Exception as exc:
        traceback.print_exc()
        info = failure(exc, stage)
        report.update(state="failed", failure=info)
        print(marker(info), flush=True)
        save_json(rp, report)
        return 1


def worker_tails(out, n, limit=400):
    """Bounded, sanitized tails so a kernel log explains a worker failure."""
    tails = []
    for i in range(n):
        path = out / f"worker-{i}.log"
        try:
            lines = [line for line in path.read_text(errors="replace").splitlines() if line.strip()][-12:]
        except OSError:
            continue
        if lines:
            tails.append(f"worker {i}: " + redact(" | ".join(lines), limit))
    return tails


def read_worker_failure(out, index):
    try:
        data = json.loads((out / f"worker-{index}.json").read_text())
    except (OSError, ValueError):
        return None
    info = data.get("failure")
    if not isinstance(info, dict) or info.get("errorClass") not in LABELS:
        return None
    return {
        "stage": info["stage"] if info.get("stage") in STAGES else "unknown",
        "errorClass": info["errorClass"],
        "errorType": redact(info.get("errorType", "Unknown"), 60),
        "detail": redact(info.get("detail", "")),
    }


def self_test():
    # Bind the actual worker call without importing GPU dependencies. An older
    # signature also named its second positional parameter "prompt" and crashed
    # before generating the first candidate when it received prompt metadata.
    import ast
    import inspect
    tree = ast.parse(Path(__file__).read_text(encoding="utf-8"))
    worker_node = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "worker")
    generate_node = next(node for node in ast.walk(worker_node)
                         if isinstance(node, ast.FunctionDef) and node.name == "generate")
    generate_node.body = [ast.Pass()]
    isolated = {}
    signature_only = ast.fix_missing_locations(ast.Module(body=[generate_node], type_ignores=[]))
    exec(compile(signature_only, "<generate-signature>", "exec"), isolated)
    named_call = next(node for node in ast.walk(worker_node)
                      if isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
                      and node.func.id == "generate" and node.keywords)
    inspect.signature(isolated["generate"]).bind(
        *[None for _ in named_call.args], **{keyword.arg: None for keyword in named_call.keywords})
    scenes, variants = SCENES[:PILOT_SCENES], VARIANTS[:PILOT_VARIANTS]
    assert plan(1) == [[0, 1, 2, 3, 4, 5]] and plan(2) == [[0, 2, 4], [1, 3, 5]]
    assert plan(1, scenes) == [[0, 1]] and plan(2, scenes) == [[0], [1]]
    assert len(set(seeds())) == EXPECTED_PRODUCTION == 24
    assert len(set(seeds(scenes, variants))) == EXPECTED_PILOT == 4
    assert WIDTH * HEIGHT == 768 * 960
    assert label_for(RuntimeError("CUDA out of memory")) == "gpu-memory"
    assert label_for(Fail("preflight", "no-internet", "x")) == "no-internet"
    assert label_for(ValueError("bad scheduler")) == "value-error"
    assert label_for(FileNotFoundError("missing")) == "missing-file"
    assert label_for("KernelWorkerStatus.SENSITIVE") == "unclassified"
    assert "[path]" in redact(r"open C:\Users\owner\secret.txt failed")
    assert "[email]" in redact("contact someone@example.com")
    assert "hidden" in redact("token=abc123")
    info = failure(Fail("download", "download-access", "private path /kaggle/secret"), "download")
    assert set(info) == {"stage", "errorClass", "errorType", "detail"}
    assert "/kaggle" not in info["detail"] and marker(info).startswith(MARKER + " {")
    assert read_worker_failure(Path("/nonexistent"), 0) is None
    assert script_path() is not None
    print("Office batch plan and failure-reporting checks passed; no GPU accessed.")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--self-test", action="store_true")
    p.add_argument("--pilot", action="store_true", help="four images at production size and steps; verifies the whole path cheaply")
    p.add_argument("--worker", type=int)
    p.add_argument("--devices", type=int)
    p.add_argument("--out", type=Path)
    p.add_argument("--checkpoint", type=Path)
    p.add_argument("--config", type=Path)
    a = p.parse_args()
    if a.self_test:
        self_test()
        return 0
    try:
        if a.worker is not None:
            return worker(a)
        started = time.monotonic()
        if not Path("/kaggle/working").is_dir():
            raise Fail("preflight", "missing-file", "Cloud-only script; run on Kaggle, not your laptop")
        import torch
        n = min(torch.cuda.device_count(), 2)
        pilot = bool(a.pilot)
        root = Path("/kaggle/working")
        out = root / ("federalis-office-art-pilot" if pilot else "federalis-office-art")
        # Rerun-safe: a repeated run in the same session clears only our own outputs.
        out.mkdir(parents=True, exist_ok=True)
        image_paths = [out / f"{scene}-{index}.webp" for scene, _ in SCENES
                       for index in range(1, len(VARIANTS)+1)]
        for stale in (list(out.glob("worker-*.json")) + list(out.glob("worker-*.log")) +
                      list(out.glob("ready-*")) + list(out.glob("start")) + image_paths +
                      list(out.glob("report.json")) + list(out.glob("contact-sheet.jpg"))):
            stale.unlink(missing_ok=True)
        scenes = SCENES[:PILOT_SCENES] if pilot else SCENES
        variants = VARIANTS[:PILOT_VARIANTS] if pilot else VARIANTS
        expected = EXPECTED_PILOT if pilot else EXPECTED_PRODUCTION
        report = {
            "schema": 2, "kind": "kaggle-office-art-pilot" if pilot else "kaggle-office-art-v1",
            "mode": "pilot" if pilot else "production", "state": "preparing",
            "observedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "checkpointSha256": CHECKPOINT, "modelRevision": REV, "toolSha256": tool_digest(),
            "pipeline": "diffusers; not bit-identical to ComfyUI",
            "width": WIDTH, "height": HEIGHT, "steps": STEPS, "cfg": CFG,
            "gpuCount": n, "expectedCandidates": expected, "workers": [],
        }
        rp = out / "report.json"
        save_json(rp, report)
        deadline = started + (900 if pilot else 2400)
        procs, logs, stage = [], [], "preflight"
        try:
            preflight(n)
            from huggingface_hub import hf_hub_download, snapshot_download
            stage = "download"
            ck = Path(hf_hub_download(MODEL, "sd_xl_base_1.0.safetensors", revision=REV))
            if digest(ck) != CHECKPOINT:
                raise Fail("download", "checkpoint-mismatch", "Checkpoint hash mismatch")
            config = Path(snapshot_download(MODEL, revision=REV, allow_patterns=[
                "model_index.json", "scheduler/*.json", "unet/config.json", "vae/config.json",
                "text_encoder/config.json", "text_encoder_2/config.json",
                "tokenizer/*", "tokenizer_2/*"]))
            report["downloadAndVerifySeconds"] = round(time.monotonic() - started, 3)
            report["state"] = "running"
            save_json(rp, report)
            stage = "load"
            source = script_path()
            if not source:
                raise Fail("preflight", "missing-file", "Cannot locate the workload script to start workers")
            for i in range(n):
                env = {**os.environ, "CUDA_VISIBLE_DEVICES": str(i), "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1"}
                log = (out / f"worker-{i}.log").open("w")
                logs.append(log)
                args = [sys.executable, str(source), "--worker", str(i), "--devices", str(n), "--out", str(out),
                        "--checkpoint", str(ck), "--config", str(config)]
                if pilot:
                    args.append("--pilot")
                procs.append(subprocess.Popen(args, env=env, stdout=log, stderr=subprocess.STDOUT))
                while not (out / f"ready-{i}").exists():
                    if procs[-1].poll() is not None:
                        info = read_worker_failure(out, i) or failure(
                            Fail("load", "worker-initialization", f"GPU {i} exited during initialization"), "load")
                        raise Fail(info["stage"], info["errorClass"], info["detail"])
                    if time.monotonic() > deadline:
                        raise Fail("load", "worker-initialization", f"GPU {i} did not become ready within 15 minutes")
                    time.sleep(1)
            (out / "start").touch()
            stage = "generate"
            for proc in procs:
                proc.wait(timeout=max(0, deadline - time.monotonic()))
            if any(proc.returncode != 0 for proc in procs):
                failed = next((i for i, proc in enumerate(procs) if proc.returncode != 0), None)
                info = read_worker_failure(out, failed) if failed is not None else None
                if info:
                    raise Fail(info["stage"], info["errorClass"], info["detail"])
                raise Fail("generate", "worker-exception", "A worker exited with a non-zero status")
            report["state"] = "complete"
        except Exception as exc:
            info = failure(exc, "package" if stage == "package" else stage)
            report["state"] = "failed"
            report["failure"] = info
            print(marker(info), flush=True)
        finally:
            for proc in procs:
                if proc.poll() is None:
                    proc.terminate()
            for proc in procs:
                try:
                    proc.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()
            for log in logs:
                log.close()
            for i in range(n):
                f = out / f"worker-{i}.json"
                if f.exists():
                    try:
                        report["workers"].append(json.loads(f.read_text()))
                    except ValueError:
                        pass
            if report["state"] == "failed":
                report.setdefault("failure", {"stage": stage, "errorClass": "unclassified",
                                              "errorType": "Unknown", "detail": "No worker report was written"})
                for tail in worker_tails(out, n):
                    print(tail, flush=True)
                print(marker(report["failure"]), flush=True)
            rows = [r for w in report["workers"] for r in w.get("images", []) if r.get("kind") == "office-scene"]
            report["candidates"] = len(rows)
            report["uniqueHashes"] = len({r["sha256"] for r in rows})
            if report["state"] == "complete" and (len(rows) != expected or report["uniqueHashes"] != len(rows)):
                report.update(state="incomplete", failure=failure(
                    Fail("package", "image-invalid", "Unexpected image count or duplicate content"), "package"))
                print(marker(report["failure"]), flush=True)
            if rows:
                report["perImageMedianSeconds"] = round(statistics.median(r["seconds"] for r in rows), 3)
                report["imagesPerHour"] = round(len(rows) / max(1e-9, sum(r["seconds"] for r in rows)) * 3600, 2)
                try:
                    from PIL import Image, ImageDraw
                    cols = 4
                    cell_w, cell_h = 320, 212
                    names = [r["file"] for r in rows]
                    sheet = Image.new("RGB", (cols * cell_w, ((len(names) + cols - 1) // cols) * cell_h), "#24272d")
                    draw = ImageDraw.Draw(sheet)
                    for k, name in enumerate(names):
                        path = out / name
                        if not path.exists():
                            continue
                        with Image.open(path) as im:
                            sheet.paste(im.convert("RGB").resize((312, 173)), ((k % cols) * cell_w + 4, (k // cols) * cell_h + 4))
                        draw.text(((k % cols) * cell_w + 6, (k // cols) * cell_h + 182), name, fill="#f4f5f7")
                    sheet.save(out / "contact-sheet.jpg", quality=90)
                except Exception as exc:
                    print("contact sheet skipped: " + redact(exc), flush=True)
            report["totalWallSeconds"] = round(time.monotonic() - started, 3)
            report["finishedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            save_json(rp, report)
            archive = root / ("federalis-office-pilot-results.zip" if pilot else "federalis-office-art-results.zip")
            temporary = archive.with_suffix(".tmp")
            try:
                files = [rp, *(out / row["file"] for row in rows)]
                if (out / "contact-sheet.jpg").is_file():
                    files.append(out / "contact-sheet.jpg")
                with zipfile.ZipFile(temporary, "w", zipfile.ZIP_DEFLATED) as z:
                    for path in files:
                        z.write(path, path.name)
                temporary.replace(archive)
            except Exception as exc:
                temporary.unlink(missing_ok=True)
                report.update(state="failed", failure=failure(exc, "package"))
                save_json(rp, report)
                print(marker(report["failure"]), flush=True)
            print(json.dumps(report, indent=2, allow_nan=False), flush=True)
        return 0 if report["state"] == "complete" else 1
    except Exception as exc:
        print(marker(failure(exc, "preflight")), flush=True)
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    sys.exit(main())
