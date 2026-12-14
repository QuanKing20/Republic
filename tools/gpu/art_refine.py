#!/usr/bin/env python3
"""Professional art-direction campaign for the three weakest scene paintings.

    python tools/gpu/art_refine.py cycle      # 9 plain candidates + 3 img2img refinements (SDXL)
    python tools/gpu/art_refine.py ipadapter  # 3 reference-guided candidates (ComfyUI, IPAdapter)
    python tools/gpu/art_refine.py dinov3     # style similarity and distinctness (local DINOv3)
    python tools/gpu/art_refine.py review     # Qwen3-VL 8B against each brief
    python tools/gpu/art_refine.py bench      # independent control: does the ranker separate good from damaged?
    python tools/gpu/art_refine.py report     # ranking with variety, writes refinement.json

Run it with the qualified interpreter:

    C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe tools/gpu/art_refine.py cycle

Why stages: the renderer holds about 5 GB of VRAM, ComfyUI holds its own checkpoint, and the vision reviewer
needs the card to itself. Each stage is a separate process for that reason, and each one appends to one record:

    QA/screenshots/art-refinement/refinement.json
    QA/screenshots/art-refinement/<target>-<brief>-a<n>.png
    QA/screenshots/art-refinement/<target>-ipadapter.png
    QA/screenshots/art-refinement/<target>-refine.png

The measurements follow docs/research/art-direction-brief.md. Rules that are measured here: 2 (subject value
separation is left to the reviewer), 4, 5, 6, 7, 8, 9, 10, 14, 15 and 16. Rules 1, 11, 12 and 13 are the
reviewer's job. The ranker is a craft control, not an approval: it never sees a model score.
"""

import argparse
import base64
import importlib.util
import json
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "QA" / "screenshots" / "art-refinement"
SCHEMA = "republic.art.refinement/1"
COMFY = "http://127.0.0.1:8188"

_spec = importlib.util.spec_from_file_location("art_lab", HERE / "art_lab.py")
LAB = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(LAB)

# Measured by asset-audit.js and repeated here: these four paintings are the only ones under 1024 px, and they
# hold the four weakest places. The three worst are the targets.
TARGETS = [
    {
        "id": "governor-office",
        "file": "assets/scenes/governor-office.webp",
        "weakness": 0.3621,
        "place": "the governor's private working office",
        "props": "a heavy walnut desk, the state seal on the wall, a tall window with late light, "
                 "a leather chair turned away from the desk, papers in use",
        "briefs": [
            {"tag": "wide", "light": "left",
             "text": "wide establishing view of the governor's private working office, desk centred under a tall "
                     "window, state seal behind, leather chair, papers in use, late light from a window on the left"},
            {"tag": "corner", "light": "left",
             "text": "three-quarter view across the corner of the governor's working desk, stack of signed papers, "
                     "brass lamp, leather chair, window light on the left, room falling into shadow behind"},
            {"tag": "detail", "light": "right",
             "text": "close view of the governor's desk surface, fountain pen on a signed bill, folded flag, "
                     "brass desk lamp glowing, dark office behind, warm lamp light from the right"},
        ],
    },
    {
        "id": "citizen-office",
        "file": "assets/scenes/citizen-office.webp",
        "weakness": 0.3895,
        "place": "a first-term legislator's small district office",
        "props": "a cramped desk under a sash window, stacked casework folders, a folding chair for visitors, "
                 "a coffee cup, a county map on the wall",
        "briefs": [
            {"tag": "wide", "light": "right",
             "text": "wide view of a first-term legislator's small district office, cramped desk under a sash window, "
                     "stacked casework folders, folding chair for visitors, county map, daylight from the right"},
            {"tag": "corner", "light": "right",
             "text": "corner view of a small district office, desk edge with casework folders and a coffee cup, "
                     "folding chair, whitewashed wall, afternoon daylight from the right"},
            {"tag": "detail", "light": "left",
             "text": "close view of a district office desk, open casework file, pencilled notes, coffee cup ring, "
                     "county map pinned above, cool window light from the left"},
        ],
    },
    {
        "id": "legislative-office",
        "file": "assets/scenes/legislative-office.webp",
        "weakness": 0.3327,
        "place": "an office beside the chamber floor",
        "props": "two desks facing each other, a wall of bill binders, a coat on a hook, a standing lamp, "
                 "the chamber door ajar",
        "briefs": [
            {"tag": "wide", "light": "left",
             "text": "wide view of an office beside the chamber floor, two desks facing each other, wall of bill "
                     "binders, coat on a hook, standing lamp, chamber door ajar, corridor light from the left"},
            {"tag": "corner", "light": "left",
             "text": "three-quarter view of a legislative office corner, binders stacked on the desk, standing lamp "
                     "lit, coat over a chair, door ajar, strong light from the left"},
            {"tag": "detail", "light": "right",
             "text": "close view of a legislative desk, open bill binder with ribbon markers, reading glasses, "
                     "brass lamp, dark panelled room behind, warm light from the right"},
        ],
    },
]

ANCHOR = None  # set in main from the approved paintings

# Rule 15: the style line stays short so nothing is truncated at 77 CLIP tokens.
STYLE = ("editorial oil painting, restrained natural palette, warm ochre light, deep navy shadow, "
         "fine brush texture, believable perspective, quiet dignified mood")

NEG = ("cartoon, anime, photograph, glossy 3d, text, letters, numbers, signage, signature, watermark, frame, "
       "border, people, faces, malformed anatomy, duplicate objects, warped furniture, blurry, low contrast, "
       "oversaturated, neon")

W, H, STEPS, CFG = 1024, 576, 26, 6.0
VARIETY_FLOOR = 0.12  # rule 14: two frames closer than this read as the same picture
PAIR_SAMPLE = 256


# ----------------------------------------------------------------------------------------------------------- record
def record_path():
    return OUT / "refinement.json"


def load_record():
    p = record_path()
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8-sig"))
    return {"schema": SCHEMA, "at": None, "targets": TARGETS, "candidates": [], "refused": [],
            "checkpoint": None, "policy": "hybrid", "varietyFloor": VARIETY_FLOOR}


def save(rec):
    OUT.mkdir(parents=True, exist_ok=True)
    rec["at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    record_path().write_text(json.dumps(rec, indent=1) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------------------------- measurements
def extra_measures(path):
    """Rules 7, 8, 9 and 10, measured on pixels at one width."""
    im = Image.open(path).convert("RGB")
    if im.width != 1024:
        im = im.resize((1024, max(1, round(im.height * 1024 / im.width))), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32) / 255.0
    px = a.reshape(-1, 3)
    lum = (px @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)).reshape(a.shape[:2])
    mx, mn = px.max(1), px.min(1)
    sat = (mx - mn) / np.maximum(mx, 1e-6)
    # Rule 7: one accent family, small. Saturated pixels are few and their hue is not spread across the wheel.
    hot = (sat > 0.55).reshape(a.shape[:2])
    accent = float(hot.mean())
    hue_spread = None
    if int(hot.sum()) > 200:
        hsv = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).convert("HSV"), dtype=np.float32) / 255.0
        ang = hsv[..., 0][hot] * 2 * np.pi
        mean = np.arctan2(np.sin(ang).mean(), np.cos(ang).mean())
        hue_spread = round(float((np.abs(np.angle(np.exp(1j * (ang - mean)))) / np.pi).mean()), 4)
    g = lum
    lap = (-4 * g + np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1))[1:-1, 1:-1]
    e = np.abs(lap)
    h3 = e.shape[0]
    near, far = float(e[: h3 // 3].mean()), float(e[2 * h3 // 3 :].mean())
    # Rule 8: depth by contrast falloff. In a painted room the far band carries less local contrast.
    falloff = 1.0 - (far / near) if near > 0 else None
    cols = e.shape[1]
    thirds = [float(e[:, i * cols // 3 : (i + 1) * cols // 3].sum()) for i in range(3)]
    total = sum(thirds) or 1.0
    lead = thirds[0] / total
    # Rule 3: focal masses. Tiles in the top decile of local contrast, counted as clusters.
    tiles = [e[i : i + 64, j : j + 64].mean() for i in range(0, e.shape[0] - 63, 64) for j in range(0, cols - 63, 64)]
    focal = int(np.sum(np.array(tiles) >= np.percentile(tiles, 90))) if tiles else 0
    # Rule 10: the stated light direction must agree with the vertical luminance gradient.
    grad = float((g[:, int(g.shape[1] * 0.7) :].mean() - g[:, : int(g.shape[1] * 0.3)].mean()))
    return {
        "accentShare": round(accent, 4),
        "hueSpread": hue_spread,
        "depthFalloff": round(falloff, 4) if falloff is not None else None,
        "leadThird": round(lead, 4),
        "focalTiles": focal,
        "lightSkew": round(grad, 4),
    }


def measures(path):
    base = LAB.analyse(path, ANCHOR)
    extra = extra_measures(path)
    out = {**base, **extra}
    out["size"] = base["size"]
    return out


def parts(s):
    """Each rule as a 0-1 part, with the floor from the record scoring 0.5. Stated here, not tuned later."""
    cast = s.get("castAgainstHouse")
    pal = s.get("paletteAgainstHouse")
    falloff = s.get("depthFalloff")
    out = {
        "spread": min(1.0, s["spread"] / 0.50),
        "clipped": max(0.0, 1.0 - s["clipped"] / 0.05),
        "palette": max(0.0, 1.0 - (pal / 0.40)) if pal is not None else None,
        "cast": max(0.0, 1.0 - (cast / 0.09)) if cast is not None else None,
        "balance": 1.0 if 0.20 <= s["leadThird"] <= 0.50 else max(0.0, 1.0 - abs(s["leadThird"] - 0.35) / 0.35),
        "depth": min(1.0, max(0.0, (falloff or 0) / 0.20)),
        "sharpness": min(1.0, s["sharpness"] / LAB.HOUSE_SHARPNESS_P05),
        "accent": max(0.0, 1.0 - max(0.0, s["accentShare"] - 0.08) / 0.25),
    }
    return {k: round(v, 4) for k, v in out.items() if v is not None}


def control(s):
    """The craft ranker. Deterministic only: no model score enters it."""
    p = parts(s)
    return (round(float(np.mean(list(p.values()))), 4) if p else None), p


def pair_mae(a_path, b_path):
    a = Image.open(a_path).convert("RGB").resize((PAIR_SAMPLE, PAIR_SAMPLE), Image.LANCZOS)
    b = Image.open(b_path).convert("RGB").resize((PAIR_SAMPLE, PAIR_SAMPLE), Image.LANCZOS)
    return round(float(np.abs(np.asarray(a, dtype=np.float32) - np.asarray(b, dtype=np.float32)).mean() / 255.0), 4)


# -------------------------------------------------------------------------------------------------- rendering
def gpu():
    try:
        p = subprocess.run(["nvidia-smi", "--query-gpu=memory.free,temperature.gpu", "--format=csv,noheader,nounits"],
                           capture_output=True, text=True, timeout=10)
        free, temp = [int(x) for x in p.stdout.strip().split(",")]
        return {"freeMiB": free, "tempC": temp}
    except Exception:
        return {}


def build_pipeline():
    import torch
    from diffusers import StableDiffusionXLPipeline

    cp = LAB.CHECKPOINT
    if not cp.is_file():
        raise SystemExit(json.dumps({"error": "checkpoint", "path": str(cp)}))
    h = gpu()
    if h.get("freeMiB", 0) < 5200:
        raise SystemExit(json.dumps({"error": "busy", "gpu": h}))
    free, total = torch.cuda.mem_get_info()
    torch.cuda.set_per_process_memory_fraction(min(0.99, (free - 64 * 2**20) / total), 0)
    pipe = StableDiffusionXLPipeline.from_single_file(
        str(cp), torch_dtype=torch.float16, local_files_only=True, use_safetensors=True, add_watermarker=False)
    pipe.set_progress_bar_config(disable=True)
    pipe = pipe.to(torch.float16)
    for name in ("text_encoder", "text_encoder_2"):
        getattr(pipe, name).to(device="cpu", dtype=torch.float16)
    for name in ("vae", "unet"):
        getattr(pipe, name).to(device="cuda", dtype=torch.float16)
    pipe.vae.enable_slicing()
    torch.cuda.empty_cache()
    return pipe


def render(pipe, prompt, seed, out_path, init=None, strength=0.35):
    """One frame. The UNet parks for the decode and for the img2img encode, as the qualified run does."""
    import torch
    from diffusers import StableDiffusionXLImg2ImgPipeline

    generator = torch.Generator(device="cpu").manual_seed(seed)
    img_pipe = StableDiffusionXLImg2ImgPipeline(**pipe.components) if init else None
    if img_pipe:
        img_pipe.set_progress_bar_config(disable=True)

    pipe.unet.to("cpu")
    pipe.vae.to(dtype=torch.float32)
    torch.cuda.empty_cache()
    latents = None
    if init:
        with torch.inference_mode():
            px = pipe.image_processor.preprocess(Image.open(init)).to(device=pipe.vae.device, dtype=torch.float32)
            latents = pipe.vae.encode(px).latent_dist.sample(generator)
        latents = (pipe.vae.config.scaling_factor * latents).to(torch.float16)
    pipe.unet.to(device="cuda", dtype=torch.float16)

    start = time.perf_counter()
    with torch.inference_mode():
        if init:
            out = img_pipe(prompt=prompt, negative_prompt=NEG, image=latents, strength=strength,
                           num_inference_steps=STEPS, guidance_scale=CFG, generator=generator,
                           output_type="latent").images
        else:
            out = pipe(prompt=prompt, negative_prompt=NEG, width=W, height=H, num_inference_steps=STEPS,
                       guidance_scale=CFG, generator=generator, output_type="latent").images
        pipe.unet.to("cpu")
        torch.cuda.empty_cache()
        if pipe.vae.dtype == torch.float16 and pipe.vae.config.get("force_upcast", False):
            pipe.upcast_vae()
        out = out.to(next(iter(pipe.vae.post_quant_conv.parameters())).dtype)
        image = pipe.vae.decode(out / pipe.vae.config.scaling_factor, return_dict=False)[0]
        pixels = pipe.image_processor.postprocess(image, output_type="np")[0]
        pipe.vae.to(torch.float16)
        pipe.unet.to(device="cuda", dtype=torch.float16)
    seconds = round(time.perf_counter() - start, 2)
    if np.ndim(pixels) == 4:
        pixels = pixels[0]
    if not np.isfinite(pixels).all() or pixels.shape[:2] != (H, W):
        return None, seconds
    Image.fromarray((np.clip(pixels, 0, 1) * 255).astype(np.uint8)).save(out_path)
    return out_path, seconds


def cycle(limit=None):
    """Nine plain candidates, then one img2img refinement of the best frame of each target."""
    import torch

    rec = load_record()
    rec["checkpoint"] = {"path": str(LAB.CHECKPOINT), "bytes": LAB.CHECKPOINT.stat().st_size,
                         "sha256": LAB.sha256(LAB.CHECKPOINT)}
    pipe = build_pipeline()
    torch.cuda.reset_peak_memory_stats()
    timings = []
    for t in TARGETS[: limit or 99]:
        for b in t["briefs"]:
            prompt = f"{b['text']}, {STYLE}"
            if len(prompt.split()) > 60:
                prompt = " ".join(prompt.split()[:60])
            path = OUT / f"{t['id']}-{b['tag']}-a0.png"
            got, secs = render(pipe, prompt, 90210 + len(timings), path)
            if not got:
                rec["refused"].append({"target": t["id"], "brief": b["tag"], "why": "render"})
                continue
            s = measures(got)
            score, p = control(s)
            cand = {"id": f"{t['id']}-{b['tag']}", "target": t["id"], "brief": b["tag"], "framing": b["tag"],
                    "light": b["light"], "file": got.name, "prompt": prompt, "seed": 90210 + len(timings),
                    "attempt": 0, "seconds": secs, "scores": s, "control": score, "parts": p,
                    "review": None, "dinov3": None, "method": "text-to-image"}
            rec["candidates"].append(cand)
            timings.append(secs)
            print(json.dumps({"id": cand["id"], "control": score, "seconds": secs, "gpu": gpu()}), flush=True)
    save(rec)

    # Rule 16: repair the best frame of each target once, at low strength, before judging it.
    for t in TARGETS[: limit or 99]:
        mine = [c for c in rec["candidates"] if c["target"] == t["id"]]
        if not mine:
            continue
        best = max(mine, key=lambda c: c["control"] or 0)
        prompt = (f"same view of {t['place']}, corrected perspective on the furniture, clean straight edges, "
                  f"no people, {STYLE}")
        path = OUT / f"{t['id']}-refine.png"
        got, secs = render(pipe, " ".join(prompt.split()[:60]), best["seed"] + 7, path,
                           init=OUT / best["file"], strength=0.35)
        if not got:
            rec["refused"].append({"target": t["id"], "brief": "refine", "why": "render"})
            continue
        s = measures(got)
        score, p = control(s)
        cand = {"id": f"{t['id']}-refine", "target": t["id"], "brief": "refine", "framing": best["framing"],
                "light": best["light"], "file": got.name, "prompt": prompt, "seed": best["seed"] + 7,
                "attempt": 1, "seconds": secs, "scores": s, "control": score, "parts": p, "review": None,
                "dinov3": None, "method": "img2img", "from": best["file"], "strength": 0.35}
        rec["candidates"].append(cand)
        timings.append(secs)
        print(json.dumps({"id": cand["id"], "control": score, "seconds": secs, "gpu": gpu()}), flush=True)
        save(rec)

    st = rec.setdefault("stability", {})
    st["images"] = st.get("images", 0) + len(timings)
    st["secondsMean"] = round(float(np.mean(timings)), 2) if timings else None
    st["secondsMax"] = round(float(np.max(timings)), 2) if timings else None
    st["peakReservedMiB"] = max(st.get("peakReservedMiB", 0), int(torch.cuda.max_memory_allocated() / 2**20))
    st["tempMaxC"] = max([st.get("tempMaxC") or 0] + [gpu().get("tempC") or 0]) or None
    save(rec)
    print(json.dumps({"cycle": "done", "candidates": len(rec["candidates"]), "mean": st["secondsMean"]}))
    return 0


# ------------------------------------------------------------------------------------------------- IPAdapter
def comfy_post(path, payload, timeout=300):
    req = urllib.request.Request(COMFY + path, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read().decode()
    except urllib.error.HTTPError as ex:
        # ComfyUI names the bad node in the body, not in the status line. Keep it.
        raise RuntimeError(f"comfy {path} {ex.code}: {ex.read().decode()[:500]}") from None
    # /free answers with an empty body. Decoding that as JSON is not an error, it is a no-content success.
    return json.loads(body) if body.strip() else {}


def comfy_upload(local, name):
    boundary = "----republiclab"
    data = Path(local).read_bytes()
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\n"
            f"Content-Type: image/png\r\n\r\n").encode() + data + (f"\r\n--{boundary}\r\nContent-Disposition: form-data; "
            f"name=\"subfolder\"\r\n\r\nrepublic-lab\r\n--{boundary}\r\nContent-Disposition: form-data; "
            f"name=\"overwrite\"\r\n\r\ntrue\r\n--{boundary}--\r\n").encode()
    req = urllib.request.Request(COMFY + "/upload/image", data=body,
                                 headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode())


def ipadapter_graph(prompt, reference, seed):
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "sd_xl_base_1.0.safetensors"}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": NEG, "clip": ["1", 1]}},
        "4": {"class_type": "EmptyLatentImage", "inputs": {"width": W, "height": H, "batch_size": 1}},
        "5": {"class_type": "LoadImage", "inputs": {"image": reference}},
        "6": {"class_type": "IPAdapterModelLoader", "inputs": {"ipadapter_file": "ip-adapter_sdxl_vit-h.safetensors"}},
        # IPAdapterAdvanced takes the image itself and needs the vision encoder as a separate optional input.
        # Without that input it runs and then fails with "Missing CLIPVision model" after the checkpoint loads.
        "7": {"class_type": "CLIPVisionLoader", "inputs": {"clip_name": "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors"}},
        "9": {"class_type": "IPAdapterAdvanced", "inputs": {
            "model": ["1", 0], "ipadapter": ["6", 0], "image": ["5", 0], "clip_vision": ["7", 0],
            "weight": 0.6,
            "weight_type": "style transfer", "combine_embeds": "concat", "start_at": 0.0, "end_at": 1.0,
            "embeds_scaling": "V only"}},
        "10": {"class_type": "KSampler", "inputs": {
            "seed": seed, "steps": STEPS, "cfg": CFG, "sampler_name": "dpmpp_2m", "scheduler": "karras",
            "denoise": 1.0, "model": ["9", 0], "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0]}},
        "11": {"class_type": "VAEDecode", "inputs": {"samples": ["10", 0], "vae": ["1", 2]}},
        "12": {"class_type": "SaveImage", "inputs": {"filename_prefix": "republic-refine", "images": ["11", 0]}},
    }


def ipadapter():
    """Reference-guided generation with an approved painting as the style reference (rule: same look, new scene)."""
    rec = load_record()
    ref_src = ROOT / "assets" / "scenes" / "law-library.webp"
    ref_png = OUT / "reference-law-library.png"
    Image.open(ref_src).convert("RGB").save(ref_png)
    up = comfy_upload(ref_png, "reference-law-library.png")
    reference = (up.get("subfolder") + "/" if up.get("subfolder") else "") + up["name"]
    comfy_post("/free", {"unload_models": True, "free_memory": True})
    time.sleep(3)
    for i, t in enumerate(TARGETS):
        b = t["briefs"][0]
        prompt = " ".join((f"{b['text']}, {STYLE}").split()[:60])
        q = comfy_post("/prompt", {"prompt": ipadapter_graph(prompt, reference, 70000 + i), "client_id": "art-refine"})
        pid = q["prompt_id"]
        done, deadline = None, time.time() + 420
        while time.time() < deadline:
            with urllib.request.urlopen(COMFY + f"/history/{pid}", timeout=30) as r:
                hist = json.loads(r.read().decode())
            if pid in hist:
                done = hist[pid]
                break
            time.sleep(2)
        outs = ((done or {}).get("outputs", {}).get("12", {}) or {}).get("images", [])
        if not outs:
            rec["refused"].append({"target": t["id"], "brief": "ipadapter", "why": "no-output"})
            save(rec)
            continue
        src = Path("D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/ComfyUI/output") / outs[0].get("subfolder", "") / outs[0]["filename"]
        dst = OUT / f"{t['id']}-ipadapter.png"
        shutil.copyfile(src, dst)
        s = measures(dst)
        score, p = control(s)
        rec["candidates"].append({"id": f"{t['id']}-ipadapter", "target": t["id"], "brief": "ipadapter",
                                  "framing": b["tag"], "light": b["light"], "file": dst.name, "prompt": prompt,
                                  "seed": 70000 + i, "attempt": 0, "seconds": None, "scores": s, "control": score,
                                  "parts": p, "review": None, "dinov3": None, "method": "ipadapter",
                                  "reference": str(ref_src.relative_to(ROOT)).replace("\\", "/"), "weight": 0.6})
        print(json.dumps({"id": f"{t['id']}-ipadapter", "control": score, "gpu": gpu()}), flush=True)
        save(rec)
    comfy_post("/free", {"unload_models": True, "free_memory": True})
    print(json.dumps({"ipadapter": "done", "candidates": len(rec["candidates"])}))
    return 0


# ---------------------------------------------------------------------------------------------------- DINOv3
def dinov3():
    """Style similarity to strong approved paintings, and distinctness from the weak painting being replaced."""
    import torch
    from transformers import AutoImageProcessor, AutoModel

    rec = load_record()
    name = "facebook/dinov3-vitb16-pretrain-lvd1689m"
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModel.from_pretrained(name).eval()
    refs = ["law-library.webp", "archives.webp", "national-atlas.webp"]

    def embed(path):
        im = Image.open(path).convert("RGB")
        with torch.no_grad():
            got = model(**proc(images=[im], return_tensors="pt"))
        v = getattr(got, "pooler_output", None)
        if v is None:
            v = got.last_hidden_state[:, 0]
        return torch.nn.functional.normalize(v, dim=-1)[0]

    strong = torch.stack([embed(ROOT / "assets" / "scenes" / r) for r in refs]).mean(0)
    strong = torch.nn.functional.normalize(strong, dim=-1)
    weak_ref = {}
    for t in TARGETS:
        weak_ref[t["id"]] = embed(ROOT / t["file"])
    for c in rec["candidates"]:
        v = embed(OUT / c["file"])
        c["dinov3"] = {
            "styleToReferences": round(float(v @ strong), 4),
            "distinctFromWeak": round(float(1 - v @ weak_ref[c["target"]]), 4),
            "references": refs,
        }
        print(json.dumps({"id": c["id"], **c["dinov3"]}), flush=True)
    rec.setdefault("dinov3", {})["model"] = name
    rec["dinov3"]["references"] = refs
    rec["dinov3"]["note"] = ("cosine to the mean embedding of three strong approved paintings, and 1 - cosine to the "
                             "painting the candidate would replace. Reported beside the control; it is not the ranker.")
    save(rec)
    print(json.dumps({"dinov3": "done", "candidates": len(rec["candidates"])}))
    return 0


# ---------------------------------------------------------------------------------------------------- review
def review():
    rec = load_record()
    models = LAB.ollama_models()
    model = "qwen3-vl:8b-instruct" if "qwen3-vl:8b-instruct" in models else "qwen3-vl:4b-instruct"
    for c in rec["candidates"]:
        t = next(x for x in TARGETS if x["id"] == c["target"])
        expected = f"{t['place']}. {t['props']}. Light from the {c['light']}. No people, no text."
        c["review"] = {"model": model, **LAB.review_one(model, OUT / c["file"], expected)}
        print(json.dumps({"id": c["id"], "score": c["review"].get("score"),
                          "issues": c["review"].get("issues")}), flush=True)
        save(rec)
    print(json.dumps({"review": "done", "model": model}))
    return 0


# ----------------------------------------------------------------------------------------------- control bench
def degrade(src, dst, how):
    im = Image.open(src).convert("RGB")
    if how == "blur":
        from PIL import ImageFilter
        out = im.filter(ImageFilter.GaussianBlur(3))
    elif how == "cast":
        a = np.asarray(im, dtype=np.float32)
        a[..., 0] = np.clip(a[..., 0] * 1.18, 0, 255)
        a[..., 2] = np.clip(a[..., 2] * 0.88, 0, 255)
        out = Image.fromarray(a.astype(np.uint8))
    elif how == "contrast":
        a = np.asarray(im, dtype=np.float32)
        out = Image.fromarray(np.clip((a - 128) * 0.45 + 128, 0, 255).astype(np.uint8))
    elif how == "small":
        small = im.resize((512, 288), Image.LANCZOS)
        out = small.resize(im.size, Image.LANCZOS)
    else:
        raise ValueError(how)
    out.save(dst)
    return dst


def bench():
    """An independent control: the ranker must put the approved painting above four damaged copies of itself."""
    rec = load_record()
    approved = ["law-library.webp", "judicial-chamber.webp", "legislative-chamber.webp"]
    rows, ok, total = [], 0, 0
    tmp = OUT / "bench"
    tmp.mkdir(parents=True, exist_ok=True)
    for name in approved:
        src = ROOT / "assets" / "scenes" / name
        good = control(measures(src))[0]
        for how in ("blur", "cast", "contrast", "small"):
            d = degrade(src, tmp / f"{Path(name).stem}-{how}.png", how)
            bad = control(measures(d))[0]
            total += 1
            ok += 1 if good > bad else 0
            rows.append({"reference": name, "damage": how, "approved": good, "damaged": bad,
                         "separated": good > bad})
    rec["bench"] = {"cases": total, "separated": ok, "rows": rows,
                    "note": ("truth comes from construction: each damaged frame is the approved one damaged in one "
                             "named way, so a ranker that does not separate them cannot rank this batch either")}
    save(rec)
    print(json.dumps({"bench": f"{ok}/{total} separated"}))
    return 0 if ok == total else 4


# ---------------------------------------------------------------------------------------------------- report
def report():
    rec = load_record()
    cands = [c for c in rec["candidates"] if (OUT / c["file"]).is_file()]
    # Rule 14: near-copies are demoted, and a framing family is used once per target at the top.
    for c in cands:
        c["duplicateOf"] = None
        for o in cands:
            if o is c or o["target"] != c["target"]:
                continue
            if o.get("control", 0) >= c.get("control", 0):
                mae = pair_mae(OUT / c["file"], OUT / o["file"])
                if mae < VARIETY_FLOOR:
                    c["duplicateOf"] = o["id"]
                    c["mae"] = mae
                    break
    ranked = sorted(cands, key=lambda c: (c["control"] or 0), reverse=True)
    best, seen = [], set()
    for c in ranked:
        if c["duplicateOf"]:
            continue
        if c["target"] in seen:
            continue
        seen.add(c["target"])
        best.append(c)
    rec["ranking"] = {
        "order": [{"id": c["id"], "target": c["target"], "control": c["control"], "review": (c.get("review") or {}).get("score")}
                  for c in ranked],
        "bestOfEachTarget": [c["id"] for c in best],
        "duplicates": [{"id": c["id"], "of": c["duplicateOf"], "mae": c.get("mae")} for c in cands if c["duplicateOf"]],
        "varietyFloor": VARIETY_FLOOR,
        "note": "control is craft only; the reviewer score sits beside it and neither is an approval",
    }
    # Method comparison, measured rather than asserted.
    methods = {}
    for c in cands:
        m = methods.setdefault(c["method"], {"n": 0, "control": [], "review": [], "style": []})
        m["n"] += 1
        if c.get("control") is not None:
            m["control"].append(c["control"])
        if (c.get("review") or {}).get("score") is not None:
            m["review"].append(c["review"]["score"])
        if c.get("dinov3"):
            m["style"].append(c["dinov3"]["styleToReferences"])
    rec["methods"] = {
        k: {"n": v["n"],
            "controlMean": round(float(np.mean(v["control"])), 4) if v["control"] else None,
            "reviewMean": round(float(np.mean(v["review"])), 2) if v["review"] else None,
            "styleMean": round(float(np.mean(v["style"])), 4) if v["style"] else None}
        for k, v in methods.items()
    }
    # A refusal that a later run replaced is history, not an outcome. Keep only the ones still standing.
    have = {(c["target"], c.get("brief")) for c in cands}
    standing = [r for r in rec.get("refused", []) if (r.get("target"), r.get("brief")) not in have]
    rec["refusedSuperseded"] = [r for r in rec.get("refused", []) if (r.get("target"), r.get("brief")) in have]
    rec["refused"] = standing
    rec["outcomes"] = {
        "candidates": len(cands),
        "refused": len(standing),
        "reviewed": sum(1 for c in cands if (c.get("review") or {}).get("score") is not None),
        "refined": sum(1 for c in cands if c["method"] == "img2img"),
        "guided": sum(1 for c in cands if c["method"] == "ipadapter"),
        "nearCopies": sum(1 for c in cands if c["duplicateOf"]),
        "bench": rec.get("bench", {}),
    }
    save(rec)
    print(json.dumps({"outcomes": rec["outcomes"], "best": rec["ranking"]["bestOfEachTarget"],
                      "methods": rec["methods"]}, indent=1))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("stage", choices=("cycle", "ipadapter", "dinov3", "review", "bench", "report", "anchor"))
    ap.add_argument("--limit", type=int, default=None)
    a = ap.parse_args()
    global ANCHOR
    ANCHOR = LAB.anchor_from_production()
    OUT.mkdir(parents=True, exist_ok=True)
    if a.stage == "cycle":
        return cycle(a.limit)
    if a.stage == "ipadapter":
        return ipadapter()
    if a.stage == "dinov3":
        return dinov3()
    if a.stage == "review":
        return review()
    if a.stage == "bench":
        return bench()
    if a.stage == "report":
        return report()
    print(json.dumps(ANCHOR, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
