"""Fixed inputs from 86859c6b. Local safetensors only. No server or custom workflow execution."""

import gc
import hashlib
import json
import os
import time
from pathlib import Path

CASES = [
    (
        781201,
        "a 34-year-old woman with dark brown skin and short natural curls, navy blazer",
    ),
    (
        781202,
        "a 52-year-old man with light skin, dark hair streaked with grey, glasses, charcoal suit",
    ),
    (
        781203,
        "a 69-year-old woman with East Asian features, silver hair, dark business suit",
    ),
]
STYLE = "formal editorial oil painting of a fictional American politician, centered head and shoulders, subtle brush texture, realistic anatomy, restrained natural colors, dark navy studio background, soft frontal lighting, dignified neutral expression, space above head"
NEG = "cartoon, anime, photograph, glossy 3D, malformed anatomy, asymmetrical eyes, text, signature, watermark, cropped head, hands, frame"
WIDTH, HEIGHT, STEPS, CFG = 768, 960, 20, 6.0


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(b)
    return h.hexdigest()


def checkpoints(root):
    d = root / "models" / "checkpoints"
    return sorted(
        p for p in d.rglob("*.safetensors") if p.is_file() and not p.is_symlink()
    )


def sdxl_candidate(path):
    """Bounded header-only architecture hint; actual loader must verify SDXL."""
    try:
        with path.open("rb") as f:
            n = int.from_bytes(f.read(8), "little")
            if not 2 <= n <= 16 * 1024 * 1024 or n + 8 > path.stat().st_size:
                return False
            h = json.loads(f.read(n))
        if not isinstance(h, dict):
            return False

        def shape(key):
            return h.get(key, {}).get("shape", [])

        return (
            shape("model.diffusion_model.label_emb.0.0.weight") == [1280, 2816]
            and shape("model.diffusion_model.input_blocks.0.0.weight") == [320, 4, 3, 3]
            and any(k.startswith("conditioner.embedders.0.") for k in h)
            and any(k.startswith("conditioner.embedders.1.") for k in h)
            and any(k.startswith("first_stage_model.") for k in h)
        )
    except (OSError, ValueError, TypeError, AttributeError):
        return False


def enable_tiles(pipe):
    pipe.vae.enable_tiling()


def progress(mode, *parts):
    if os.environ.get("REPUBLIC_PROGRESS") == "1":
        print(mode, *parts, flush=True)


def render(checkpoint, mode, out):
    import numpy as np
    import torch
    from diffusers import StableDiffusionXLImg2ImgPipeline, StableDiffusionXLPipeline
    from PIL import Image

    if checkpoint.suffix.lower() != ".safetensors" or not sdxl_candidate(checkpoint):
        return {"error": "invalid-sdxl"}
    checkpoint_id = digest(checkpoint)
    # Use verified SDXL configuration from the controller.
    config = out / "config"
    if not (config / "model_index.json").is_file():
        return {"error": "sdxl-config"}
    progress(mode, "loading checkpoint")

    def load(cls):
        # low_cpu_mem_usage streams one component at a time. Without it the 6.9 GB checkpoint plus its
        # converted copies peak above 10 GB of RAM on a 16 GB laptop and the machine pages for minutes.
        # One pipeline at a time: two pipelines sharing modules with accelerate hooks stall the first
        # denoising step until the stage timeout. Measured on the RTX 5070 Laptop (8 GB): each stall is
        # >30 min, each fresh load is about 2 s, and a 20-step image completes in 15-30 s.
        common = dict(
            config=str(config),
            torch_dtype=torch.float16,
            local_files_only=True,
            use_safetensors=True,
            add_watermarker=False,
        )
        try:
            pipe = cls.from_single_file(str(checkpoint), low_cpu_mem_usage=True, **common)
        except TypeError:  # older diffusers without the streaming loader
            pipe = cls.from_single_file(str(checkpoint), **common)
        # diffusers 0.43 moved slicing from the pipeline to the VAE object.
        if hasattr(pipe.vae, "enable_slicing"):
            pipe.vae.enable_slicing()
        if mode == "tiled":
            enable_tiles(pipe)
        pipe.enable_model_cpu_offload()
        return pipe

    def release(pipe):
        pipe.remove_all_hooks()
        del pipe
        gc.collect()
        torch.cuda.empty_cache()

    pipe = load(StableDiffusionXLPipeline)
    progress(mode, "model loaded")
    if torch.cuda.mem_get_info()[0] < 5 * 1024**3:
        return {"error": "busy"}
    fixture = (
        Image.open(
            Path(__file__).resolve().parents[2] / "assets/portraits/cast106a.webp"
        )
        .convert("RGB")
        .resize((WIDTH, HEIGHT))
    )
    cases = [
        (781200, STYLE),
        (781201, CASES[0][1] + ", " + STYLE),
        (
            781203,
            "painted scene of a state capitol building, trees, dusk, navy and gold palette",
        ),
        (781201, CASES[0][1] + ", " + STYLE),
        (781202, STYLE),
    ]
    rows = []
    for i, (seed, prompt) in enumerate(cases):
        if i == 4:
            # Image-to-image gets its own pipeline, built after the base one is gone.
            release(pipe)
            pipe = load(StableDiffusionXLImg2ImgPipeline)
            progress(mode, "image2image pipeline loaded")
        runner, options = (
            (pipe, dict(image=fixture, strength=0.65))
            if i == 4
            else (pipe, dict(width=WIDTH, height=HEIGHT))
        )
        torch.cuda.synchronize()
        torch.cuda.reset_peak_memory_stats()
        start = time.perf_counter()
        with torch.inference_mode():
            pixels = runner(
                prompt=prompt,
                negative_prompt=NEG,
                num_inference_steps=STEPS,
                guidance_scale=CFG,
                generator=torch.Generator(device="cpu").manual_seed(seed),
                output_type="np",
                **options,
            ).images[0]
        torch.cuda.synchronize()
        elapsed = time.perf_counter() - start
        progress(mode, "image", i + 1, "of", len(cases), round(elapsed, 1), "s")
        if not np.isfinite(pixels).all() or pixels.shape != (HEIGHT, WIDTH, 3):
            return {"error": "pixels"}
        if not i:
            continue
        png = out / f"{mode}-{i}.png"
        Image.fromarray(np.rint(pixels.clip(0, 1) * 255).astype("uint8")).save(png)
        rows.append(
            dict(
                seed=seed,
                seconds=elapsed,
                reserved=torch.cuda.max_memory_reserved() / 2**20,
                allocated=torch.cuda.max_memory_allocated() / 2**20,
                spread=float(pixels.std()),
                clipped=float(((pixels <= 0.01) | (pixels >= 0.99)).mean()),
                sha=digest(png),
            )
        )
    return dict(
        checkpoint=checkpoint_id,
        config=digest(config / "model_index.json"),
        images=rows,
    )


def differences(out, left, right):
    import numpy as np
    from PIL import Image

    def rgb(name, i):
        with Image.open(out / f"{name}-{i}.png") as im:
            return np.asarray(im, dtype=np.float32) / 255

    return dict(
        mae=[float(np.abs(rgb(left, i) - rgb(right, i)).mean()) for i in range(1, 5)],
        repeat=float(np.abs(rgb(right, 1) - rgb(right, 3)).mean()),
    )
