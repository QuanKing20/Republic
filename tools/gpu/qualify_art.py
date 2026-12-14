"""Fixed inputs from 86859c6b. Local safetensors only. No server or custom workflow execution."""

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
# model:            every module in system RAM, one moved to the GPU per call (diffusers default for a small card)
# sequential:       one layer at a time, least VRAM, most traffic
# none:             the whole pipeline on the GPU, no RAM residency
# hybrid:           UNet and VAE on the GPU, both text encoders on the CPU, no per-step transfer
POLICIES = ("model", "sequential", "none", "hybrid")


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


def physical():
    """Available system RAM in MiB. Model offload lives in RAM, so a flat frame here explains a stalled stage."""
    try:
        import ctypes

        class Status(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        s = Status()
        s.dwLength = ctypes.sizeof(Status)
        if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(s)):
            return None
        return [round(s.ullAvailPhys / 2**20), s.dwMemoryLoad]
    except Exception:
        return None


class Progress:
    """One line per event, flushed. A killed stage must still say where it stopped."""

    def __init__(self, path):
        self.path = Path(path) if path else None
        self.start = time.monotonic()
        self.count = 0
        if self.path:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            self.path.write_text("", encoding="utf8")

    def write(self, event, **fields):
        self.count += 1
        row = dict(t=round(time.monotonic() - self.start, 3), e=event)
        row.update({k: v for k, v in fields.items() if v is not None})
        if "r" not in row:
            row["r"] = physical()
        if "m" not in row:
            try:
                import torch

                if torch.cuda.is_available():
                    free, _ = torch.cuda.mem_get_info()
                    row["m"] = [
                        round(torch.cuda.memory_allocated() / 2**20),
                        round(torch.cuda.max_memory_reserved() / 2**20),
                        round(free / 2**20),
                    ]
            except Exception:
                pass
        if self.path:
            with self.path.open("a", encoding="utf8") as f:
                f.write(json.dumps(row, allow_nan=False) + "\n")
        return row


def enable_tiles(pipe):
    pipe.vae.enable_tiling()


def apply_policy(pipe, policy, progress=None):
    """Place modules for a card with little free VRAM. The measurement picks the winner."""
    import torch

    def move(module, device, dtype=torch.float16):
        # The dtype goes in the same call as the device. From a meta device the module is materialised by this call, and
        # this is the only point where the float32 cast of the checkpoint can be turned into float16 for good.
        module.to(device=device, dtype=dtype)
        if progress:
            progress.write(
                "moved",
                mod=device,
                allocated=round(torch.cuda.memory_allocated() / 2**20),
            )

    if policy == "none":
        pipe.to("cuda")
    elif policy == "sequential":
        pipe.enable_sequential_cpu_offload()
    elif policy == "hybrid":
        # Both encoders stay on the CPU in float16, which is the dtype the prompt path hands to the UNet. Measured: in
        # float32 the denoiser receives float32 embeddings beside float16 weights and the call fails outright.
        for name in ("text_encoder", "text_encoder_2"):
            move(getattr(pipe, name), "cpu")
            # A dtype-only pass after the move. Measured: without it the candidate environment sometimes leaves a CLIP
            # submodule in float32, and the first denoise step stops on a float32 input beside a float16 weight.
            getattr(pipe, name).to(torch.float16)
        for name in ("vae", "unet"):
            move(getattr(pipe, name), "cuda")
    else:
        pipe.enable_model_cpu_offload()
    torch.cuda.empty_cache()


PROBE = dict(width=256, height=320, steps=4, first=True, last=True)


def render(checkpoint, mode, out, progress=None, policy=None, profile=None):
    import numpy as np
    import torch
    from diffusers import StableDiffusionXLImg2ImgPipeline, StableDiffusionXLPipeline
    from PIL import Image

    p = progress or Progress(None)
    policy = policy or os.environ.get("REPUBLIC_SDXL_POLICY", "model")
    width = (profile or {}).get("width", WIDTH)
    height = (profile or {}).get("height", HEIGHT)
    steps = (profile or {}).get("steps", STEPS)
    if policy not in POLICIES:
        return {"error": "policy"}
    if checkpoint.suffix.lower() != ".safetensors" or not sdxl_candidate(checkpoint):
        return {"error": "invalid-sdxl"}
    config = out / "config"
    if not (config / "model_index.json").is_file():
        return {"error": "sdxl-config"}
    # WDDM will happily overcommit VRAM into the pagefile and turn a memory shortfall into a silent 30 minute stall.
    # A fraction of what is free makes the allocator raise instead, so a small card fails fast and says why.
    free, total = torch.cuda.mem_get_info()
    torch.cuda.set_per_process_memory_fraction(min(0.99, (free - 64 * 2**20) / total), 0)
    p.write("cap", freeMiB=round(free / 2**20))
    p.write("hash_start", bytes=checkpoint.stat().st_size)
    checkpoint_id = digest(checkpoint)
    p.write("hash_done")
    # Use verified SDXL configuration from the controller.
    p.write("load_start", policy=policy)
    # Measured: low_cpu_mem_usage turns the load into meta init plus a state-dict copy, and the copy is float32, which
    # is 13.8 GB in a 15.4 GB machine. Without it the load honours torch_dtype and the pipeline is 6.9 GB of float16.
    pipe = StableDiffusionXLPipeline.from_single_file(
        str(checkpoint),
        config=str(config),
        torch_dtype=torch.float16,
        local_files_only=True,
        use_safetensors=True,
        add_watermarker=False,
    )
    pipe.set_progress_bar_config(disable=True)
    # A meta-device load takes the dtype from the shipped config, which is float32 for this checkpoint. 13.8 GB of
    # float32 in a 15.4 GB machine is what pages the stage to disk, so the cast is explicit and measured here.
    loaded = str(next(pipe.unet.parameters()).dtype)
    pipe = pipe.to(torch.float16)
    torch.cuda.empty_cache()
    p.write(
        "load_done",
        dtype=str(next(pipe.unet.parameters()).dtype).replace("torch.", ""),
        was=loaded.replace("torch.", ""),
    )
    img = StableDiffusionXLImg2ImgPipeline.from_pipe(pipe)
    img.set_progress_bar_config(disable=True)
    # Decode in slices: the same pixels, a fraction of the peak, which is what makes an 8 GB card survive 960 px.
    pipe.vae.enable_slicing()
    if mode == "tiled":
        enable_tiles(pipe)
    if torch.cuda.mem_get_info()[0] < 5 * 1024**3:
        p.write("exit", why="busy")
        return {"error": "busy"}
    fixture = (
        Image.open(
            Path(__file__).resolve().parents[2] / "assets/portraits/cast106a.webp"
        )
        .convert("RGB")
        .resize((width, height))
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
    if profile and not profile.get("last", True):
        cases = cases[:-1]
    apply_policy(pipe, policy, p)
    placed = {}
    for name in ("unet", "vae", "text_encoder", "text_encoder_2"):
        module = getattr(pipe, name, None)
        try:
            first = next(module.parameters())
            placed[name] = [
                str(first.device),
                str(first.dtype).replace("torch.", ""),
                round(
                    sum(x.numel() for x in module.parameters())
                    * first.element_size()
                    / 2**20
                ),
            ]
        except (AttributeError, StopIteration, TypeError):
            pass
    p.write("offload_done", policy=policy, mods=placed)
    rows = []
    for i, (seed, prompt) in enumerate(cases):
        if i == 4 and policy != "hybrid":
            pipe.remove_all_hooks()
            apply_policy(img, policy, p)
        generator = torch.Generator(device="cpu").manual_seed(seed)
        runner, options = (
            (img, dict(image=fixture, strength=0.65))
            if i == 4
            else (pipe, dict(width=width, height=height))
        )
        if policy == "hybrid" and i == 4:
            # The image-to-image encode and the resident UNet do not fit together on this card. Encode with the UNet
            # parked, then hand the pipeline the latents: a four-channel image skips its internal encode, and the
            # generator is the same object in the same order, so the figure is the one the plain path would make.
            pipe.unet.to("cpu")
            pipe.vae.to(dtype=torch.float32)
            torch.cuda.empty_cache()
            with torch.inference_mode():
                pixels_in = pipe.image_processor.preprocess(fixture).to(
                    device=pipe.vae.device, dtype=torch.float32
                )
                latents_in = pipe.vae.encode(pixels_in).latent_dist.sample(generator)
            latents_in = (pipe.vae.config.scaling_factor * latents_in).to(torch.float16)
            pipe.unet.to(device="cuda", dtype=torch.float16)
            options = dict(image=latents_in, strength=0.65)
            p.write("encoded", i=i, shape=list(latents_in.shape))
        runner.set_progress_bar_config(disable=True)

        def step(pipe_, index, timestep, kwargs, i=i):
            if not index % 5 or index == steps - 1:
                p.write("step", i=i, n=index + 1, of=steps)
            return kwargs

        torch.cuda.synchronize()
        torch.cuda.reset_peak_memory_stats()
        p.write("image_start", i=i, seed=seed, steps=steps)
        start = time.perf_counter()
        with torch.inference_mode():
            if policy == "hybrid":
                # The 4.9 GB UNet and the decode of a 960 px frame do not fit on this card at the same time, so the UNet
                # steps aside for the decode. Two copies of a 4.9 GB module cost about a second; a failed decode costs
                # the whole stage.
                latents = runner(
                    prompt=prompt,
                    negative_prompt=NEG,
                    num_inference_steps=steps,
                    guidance_scale=CFG,
                    generator=generator,
                    output_type="latent",
                    callback_on_step_end=step,
                    **options,
                ).images
                pipe.unet.to("cpu")
                torch.cuda.empty_cache()
                p.write("parked", i=i)
                # The pipeline upcasts this VAE for decode; a manual decode has to do the same or float16 overflows to
                # NaN at 960 px. Measured: without this line every image fails the finite check.
                if pipe.vae.dtype == torch.float16 and pipe.vae.config.get(
                    "force_upcast", False
                ):
                    pipe.upcast_vae()
                # The VAE stays float32 after the first upcast, so the latents follow its dtype on every image.
                latents = latents.to(
                    next(iter(pipe.vae.post_quant_conv.parameters())).dtype
                )
                image = pipe.vae.decode(
                    latents / pipe.vae.config.scaling_factor, return_dict=False
                )[0]
                pixels = pipe.image_processor.postprocess(image, output_type="np")[0]
                # Back to float16 for the next image: an image-to-image encode at float32 is the one peak that does
                # not fit beside the resident UNet.
                pipe.vae.to(torch.float16)
                pipe.unet.to(device="cuda", dtype=torch.float16)
            else:
                pixels = runner(
                    prompt=prompt,
                    negative_prompt=NEG,
                    num_inference_steps=steps,
                    guidance_scale=CFG,
                    generator=generator,
                    output_type="np",
                    callback_on_step_end=step,
                    **options,
                ).images[0]
        torch.cuda.synchronize()
        elapsed = time.perf_counter() - start
        p.write(
            "image_done", i=i, s=round(elapsed, 3), shape=list(np.shape(pixels))
        )
        if np.ndim(pixels) == 4:
            pixels = pixels[0]
        if not np.isfinite(pixels).all() or pixels.shape != (height, width, 3):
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
    p.write("exit", why="done", events=p.count)
    return dict(
        checkpoint=checkpoint_id,
        config=digest(config / "model_index.json"),
        policy=policy,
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
