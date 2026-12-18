"""CH57 local portrait catalog pilot. Uses the existing validated Republic portrait factory
(SDXL base + IP-Adapter, same V6 prompts/refs/seeds and img2img aging). No downloads, no paid
APIs, no game files changed. Resumable raw PNGs; review/framing matches the factory 6.1 rules.
"""
import argparse, gc, hashlib, importlib.util, json, math, os, sys, time
from pathlib import Path
from datetime import datetime, timezone

def load_factory(path):
    spec = importlib.util.spec_from_file_location("republic_factory", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--ids", default="")
    ap.add_argument("--factory", default=r"D:/Documents/Republic/Republic-Portrait-Factory.py")
    ap.add_argument("--max-temp", type=int, default=0)
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    for d in ("raw", "framed", "sheets"): (out / d).mkdir(exist_ok=True)
    os.environ.setdefault("HF_HOME", r"D:/Documents/Republic/Republic-Model-Cache")
    os.environ.setdefault("HF_HUB_OFFLINE", "1")
    f = load_factory(a.factory)
    specs = json.loads(Path(a.spec).read_text(encoding="utf-8"))
    if a.ids:
        keep = set(a.ids.split(","))
        specs = [s for s in specs if s["id"] in keep]
    rows = []
    for s in specs:
        row = dict(s["factory"]); row["id"] = s["id"]
        rows.append(row)
    log_path = out / "timing.jsonl"
    def log(obj):
        with log_path.open("a", encoding="utf-8") as fh: fh.write(json.dumps(obj) + "\n")
    import torch
    from PIL import Image
    print("env", json.dumps({"python": sys.executable, "torch": torch.__version__, "cuda": torch.cuda.is_available(), "device": torch.cuda.get_device_name(0) if torch.cuda.is_available() else None, "hf_home": os.environ["HF_HOME"]}), flush=True)
    if not torch.cuda.is_available(): raise RuntimeError("CUDA unavailable")
    # ---------- base anchors ----------
    bases = [(p, out) for p in rows if not f.valid_raw(f.raw_path(p, f.AGES[f.band(p['age'])], out))]
    if bases:
        refs = [Image.open(__import__("io").BytesIO(__import__("base64").b64decode(s))).convert("RGB") for s in f.REFS]
        t0 = time.monotonic(); print("loading base pipeline...", flush=True)
        pipe = f.load_pipe(False, True)
        print("base pipeline loaded", round(time.monotonic() - t0, 1), "s", flush=True)
        try:
            for p, o in bases:
                age = f.AGES[f.band(p["age"])]; prompt = f.age_prompt(p, age); negative = f.negative_for(p, age); f.check_prompt(pipe, prompt, negative)
                pipe.set_ip_adapter_scale({"up": {"block_0": [0.0, 0.30, 0.0]}})
                t0 = time.monotonic()
                with torch.inference_mode():
                    im = pipe(prompt=prompt, negative_prompt=negative, ip_adapter_image=refs[p["ref"]], width=768, height=960, num_inference_steps=32, guidance_scale=6.5, generator=torch.Generator(device="cpu").manual_seed(p["seed"])).images[0]
                f.save_image(im, f.raw_path(p, age, o)); dt = time.monotonic() - t0
                rec = {"kind": "base", "id": p["id"], "age": age, "seconds": round(dt, 2), "peak_alloc_mb": round(torch.cuda.max_memory_allocated() / 2**20), "peak_reserved_mb": round(torch.cuda.max_memory_reserved() / 2**20), "prompt": prompt}
                log(rec); print("BASE", p["id"], age, round(dt, 1), "s", "peak", rec["peak_alloc_mb"], "MB", flush=True)
        finally:
            del pipe; gc.collect(); torch.cuda.empty_cache()
    # ---------- age stages ----------
    jobs = [(p, age) for p in rows for age in f.AGES if age != f.AGES[f.band(p["age"])] and not f.valid_raw(f.raw_path(p, age, out))]
    if jobs:
        t0 = time.monotonic(); print("loading img2img pipeline...", flush=True)
        pipe = f.load_pipe(True, True)
        print("img2img pipeline loaded", round(time.monotonic() - t0, 1), "s", flush=True)
        try:
            for p, age in jobs:
                prompt = f.age_prompt(p, age, True); negative = f.negative_for(p, age, True); f.check_prompt(pipe, prompt, negative)
                strength = f.age_strength(p["age"], age); scale = .25 if abs(p["age"] - age) >= 30 else .35
                pipe.set_ip_adapter_scale({"up": {"block_0": [0.0, scale, 0.0]}})
                with Image.open(f.raw_path(p, f.AGES[f.band(p["age"])], out)) as im: anchor = im.convert("RGB")
                t0 = time.monotonic()
                with torch.inference_mode():
                    im = pipe(prompt=prompt, negative_prompt=negative, image=anchor, ip_adapter_image=anchor, strength=strength, num_inference_steps=36, guidance_scale=6.5, generator=torch.Generator(device="cpu").manual_seed(p["seed"] + age * 31)).images[0]
                f.save_image(im, f.raw_path(p, age, out)); dt = time.monotonic() - t0
                rec = {"kind": "age", "id": p["id"], "age": age, "seconds": round(dt, 2), "strength": strength, "ip_scale": scale, "peak_alloc_mb": round(torch.cuda.max_memory_allocated() / 2**20), "peak_reserved_mb": round(torch.cuda.max_memory_reserved() / 2**20)}
                log(rec); print("AGE", p["id"], age, round(dt, 1), "s", flush=True)
        finally:
            del pipe; gc.collect(); torch.cuda.empty_cache()
    # ---------- review / framing (factory 6.1 rules) ----------
    import cv2, numpy as np
    from PIL import Image, ImageDraw
    # The validated factory review uses OpenCV 4.12 CascadeClassifier. If the active venv resolves
    # OpenCV 5.1 (which removed that class), fall back to conservative full-frame 4:5 resize and
    # record the limitation instead of inventing a detector or changing the artwork.
    cascade = None
    if hasattr(cv2, "CascadeClassifier"):
        c = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        if not c.empty(): cascade = c
    framing_mode = "factory-6.1" if cascade is not None else "conservative-no-crop-resize"
    results = []; sheets = []
    for p in rows:
        for age in f.AGES:
            name = f"{p['id']}-{age}"; path = out / "raw" / (name + ".png")
            if not path.is_file(): continue
            with Image.open(path) as img:
                im = img.convert("RGB")
                if cascade is not None:
                    gray = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2GRAY)
                    boxes = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(45, 45))
                    im, flags, crop = f.frame(im, boxes)
                    geometry = None if len(boxes) != 1 else dict(face_width=round(float(boxes[0][2]) / 768, 3), face_center_x=round(float(boxes[0][0] + boxes[0][2] / 2) / 768, 3), face_top=round(float(boxes[0][1]) / 960, 3))
                else:
                    boxes = []; flags = []; crop = None; geometry = None
                    im = im.resize((640, 800), Image.Resampling.LANCZOS)
                im.save(out / "framed" / (name + ".webp"), quality=86, method=6)
            results.append(dict(id=p["id"], target_age=age, original_age=p["age"], anchor=age == f.AGES[f.band(p["age"])], flags=flags, crop=crop, status="unreviewed", geometry=geometry, framing=framing_mode, strength=None if age == f.AGES[f.band(p["age"])] else f.age_strength(p["age"], age)))
    for page in range(math.ceil(len(rows) / 3)):
        group = rows[page * 3:page * 3 + 3]; sheet = Image.new("RGB", (1250, 36 + len(group) * 338), (32, 29, 25)); d = ImageDraw.Draw(sheet)
        d.text((12, 10), f"Republic CH57 pilot | age targets only | original anchor marked *", fill="#eadac4")
        for r, p in enumerate(group):
            for c, age in enumerate(f.AGES):
                x = c * 250; y = 36 + r * 338; name = f"{p['id']}-{age}"
                with Image.open(out / "framed" / (name + ".webp")) as img:
                    im = img.convert("RGB"); im.thumbnail((244, 300)); sheet.paste(im, (x + (250 - im.width) // 2, y))
                record = next((a for a in results if a["id"] == p["id"] and a["target_age"] == age), None)
                label = f"{p['id']} | {age}" + (" *" if record and record["anchor"] else "") + (" | REVIEW" if record and record["flags"] else "")
                d.text((x + 5, y + 303), label, fill="#eadac4")
        dest = out / "sheets" / f"pilot-{page + 1:02d}.jpg"; sheet.save(dest, quality=88); sheets.append(dest.name)
    timings = [json.loads(x) for x in log_path.read_text(encoding="utf-8").splitlines()] if log_path.exists() else []
    meta = dict(schema="republic-ch57-pilot/1", generated_utc=datetime.now(timezone.utc).isoformat(), status="Unreviewed artwork; reviewer judgment pending. Do not ship or merge.", model=f.MODEL, adapter=f.WEIGHT, factory_script_sha256=hashlib.sha256(Path(a.factory).read_bytes()).hexdigest(), factory_version=6, framing_mode=framing_mode, framing_note=("OpenCV 4.12 CascadeClassifier rules" if framing_mode == "factory-6.1" else "OpenCV 5.1 removed CascadeClassifier; frames are conservative no-crop 4:5 resizes from 768x960 to 640x800 and require manual visual framing review."), age_targets=f.AGES, identities=rows, meta_tags={s["id"]: s["meta"] for s in specs}, targets={s["id"]: s.get("target", "") for s in specs}, images=results, sheets=sheets, flagged=sum(bool(x["flags"]) for x in results), timing={"runs": len(timings), "base": [t for t in timings if t["kind"] == "base"], "age": [t for t in timings if t["kind"] == "age"]}, storage={"raw_bytes": sum(p.stat().st_size for p in (out / "raw").glob("*.png") if p.stem.rsplit("-", 1)[0] in {p["id"] for p in rows}), "framed_bytes": sum(p.stat().st_size for p in (out / "framed").glob("*.webp") if p.stem.rsplit("-", 1)[0] in {p["id"] for p in rows})})
    (out / "manifest.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    cards = "".join(f'<h2>{Path(s).stem}</h2><img src="sheets/{s}">' for s in sheets)
    (out / "Review.html").write_text('<!doctype html><meta charset="utf-8"><title>Republic CH57 review</title><style>body{background:#201d19;color:#eadac4;font:16px Georgia;max-width:1280px;margin:30px auto}img{width:100%}</style><h1>Republic CH57 pilot</h1><p>Unreviewed; age targets not verified. * original anchor.</p>' + cards, encoding="utf-8")
    print("REVIEW_COMPLETE", json.dumps({"identities": len(rows), "images": len(results), "flagged": meta["flagged"], "sheets": sheets, "storage": meta["storage"]}), flush=True)
    for x in results:
        if x["flags"]: print("FLAG", x["id"], x["target_age"], x["flags"], flush=True)

if __name__ == "__main__":
    main()
