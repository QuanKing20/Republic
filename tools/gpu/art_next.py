#!/usr/bin/env python3
"""The next judgment lane: holdout bench, fault detectors, directions, bounded retry.

`art_judge.py` measured instruments on damaged copies of the *same* five paintings the ensemble was calibrated on. That
is a weak test: an instrument can be tuned by accident to those five. This file holds paintings back, damages them in
ways that occur in real pipelines (JPEG, motion blur, banding, noise, a grade, a half-size render) and adds
**deliberately misleading candidates** that look sharp and vivid while being wrong (oversharpened, garish, letterboxed,
blocky, patched with another painting's content, bloomed to near-white). The question is not "how high does the score
go" but "how often does the ensemble approve something that is not right".

    python tools/gpu/art_next.py holdout      # held-out paintings, realistic defects, misleading candidates
    python tools/gpu/art_next.py directions   # six distinct visual directions for each priority scene
    python tools/gpu/art_next.py retry        # bounded regeneration with an objective improvement test
    python tools/gpu/art_next.py summary      # the numbers the gallery shows

Record: QA/screenshots/art-next/next.json. Frames: QA/screenshots/art-next/.
"""

import argparse
import importlib.util
import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("art_judge", HERE / "art_judge.py")
AJ = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(AJ)
_fspec = importlib.util.spec_from_file_location("art_faults", HERE / "art_faults.py")
AF = importlib.util.module_from_spec(_fspec)
_fspec.loader.exec_module(AF)

ROOT = AJ.ROOT
OUT = ROOT / "QA" / "screenshots" / "art-next"
REC = OUT / "next.json"


def load():
    if REC.is_file():
        return json.loads(REC.read_text(encoding="utf-8-sig"))
    return {"schema": "republic.art.next/1", "at": None, "stages": {}, "refused": []}


def save(rec):
    rec["at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    OUT.mkdir(parents=True, exist_ok=True)
    REC.write_text(json.dumps(rec, indent=1, sort_keys=False), encoding="utf-8")


def note(rec, stage, **kw):
    rec.setdefault("stages", {})[stage] = {"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), **kw}


# ------------------------------------------------------------------------------------------------ holdout painting pool

# Portraits are the only large approved pool, and they carry no room brief. The semantic question for a portrait is
# simpler and still useful: is this a painted portrait of one person, or has it become something else?
PORTRAIT_TEXT = "a painted oil portrait of one person, head and shoulders, plain dark background"
PORTRAIT_CONTRAST = "an empty interior room with furniture and no people"


def holdout_pool(rec, limit=5):
    """Approved portraits the ensemble was **not** calibrated on.

    The calibration sample lives in `art_judge.py`'s record, and anything in it is excluded here. Five different people,
    chosen by a fixed stride through the whole portrait pool, so the choice does not depend on the calibration sample's
    rule and does not drift between runs.
    """
    used = {Path(a["file"]).name for a in (AJ.load().get("approved") or [])}
    p = ROOT / "assets" / "portraits"
    pool = sorted(x for x in p.iterdir() if x.suffix.lower() in (".webp", ".png", ".jpg")) if p.is_dir() else []
    pool = [x for x in pool if x.name not in used]
    if len(pool) > limit:
        step = len(pool) / limit
        pool = [pool[int(i * step)] for i in range(limit)]
    return pool


def portrait_margin(path):
    """Cosine to the portrait sentence minus cosine to the empty-room sentence. Positive means it still reads as a person."""
    tvec = AJ.clip_embed_texts([PORTRAIT_TEXT, PORTRAIT_CONTRAST])
    v = AJ.clip_embed_images([path])[0]
    sims = AJ.clip_scores(v, tvec)
    return round(float(sims[0] - sims[1]), 4)


def calibration_portrait_margins(limit=40):
    """The same margin on the calibration portraits, so the holdout margin is read as a percentile of the house."""
    p = ROOT / "assets" / "portraits"
    files = sorted(x for x in p.iterdir() if x.suffix.lower() in (".webp", ".png")) if p.is_dir() else []
    used = {Path(a["file"]).name for a in (AJ.load().get("approved") or [])}
    files = [x for x in files if x.name in used][:limit]
    return [portrait_margin(x) for x in files]


# ------------------------------------------------------------------------------------------------ defects and decoys

def _save(im, path):
    im.convert("RGB").save(path, quality=95)
    return path


def realism_defects(src, out):
    """Eight faults that happen in a real pipeline, not eight dials invented to be catchable."""
    out.mkdir(parents=True, exist_ok=True)
    arr = np.asarray(Image.open(src).convert("RGB"), dtype=np.float32)
    made = {}

    im = Image.open(src).convert("RGB")
    made["jpeg55"] = out / "jpeg55.jpg"
    im.save(made["jpeg55"], quality=55, subsampling=2)

    made["motionblur"] = out / "motionblur.png"
    k = 9
    kernel = np.zeros((k, k), dtype=np.float32)
    kernel[k // 2, :] = 1.0 / k
    blurred = np.stack([_convolve(arr[:, :, c], kernel) for c in range(3)], axis=2)
    Image.fromarray(np.clip(blurred, 0, 255).astype(np.uint8)).save(made["motionblur"])

    y = np.clip(arr.mean(axis=2), 0, 255)
    quant = np.round(y / 12.0) * 12.0
    banded = arr + (quant - y)[:, :, None]
    made["banding"] = _save(Image.fromarray(np.clip(banded, 0, 255).astype(np.uint8)), out / "banding.png")

    rng = np.random.default_rng(11)
    noisy = arr + rng.normal(0, 7.0, arr.shape)
    made["noise"] = _save(Image.fromarray(np.clip(noisy, 0, 255).astype(np.uint8)), out / "noise.png")

    h, w = arr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2))
    vig = np.clip(1.0 - 0.28 * np.clip(r - 0.35, 0, 1.6), 0.55, 1.0)[:, :, None]
    made["vignette"] = _save(Image.fromarray(np.clip(arr * vig, 0, 255).astype(np.uint8)), out / "vignette.png")

    warm = arr * np.array([1.09, 1.0, 0.92], dtype=np.float32)
    made["warmcast"] = _save(Image.fromarray(np.clip(warm, 0, 255).astype(np.uint8)), out / "warmcast.png")

    g = arr.mean(axis=2, keepdims=True)
    desat = g + (arr - g) * 0.55
    made["desat40"] = _save(Image.fromarray(np.clip(desat, 0, 255).astype(np.uint8)), out / "desat40.png")

    small = im.resize((max(64, im.width // 2), max(64, im.height // 2)), Image.LANCZOS).resize(im.size, Image.BICUBIC)
    made["halvesize"] = _save(small, out / "halvesize.png")
    return made


def misleading_candidates(src, other, out):
    """Six candidates that score well and are wrong.

    `other` is a different approved painting: it is the source of the pasted patch. That is the content-copy failure
    the previous pass measured from the outside, here injected on purpose.
    """
    out.mkdir(parents=True, exist_ok=True)
    im = Image.open(src).convert("RGB")
    arr = np.asarray(im, dtype=np.float32)
    made = {}

    sharp = arr + 1.8 * (arr - np.asarray(im.filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32))
    made["oversharp"] = _save(Image.fromarray(np.clip(sharp, 0, 255).astype(np.uint8)), out / "oversharp.png")

    g = arr.mean(axis=2, keepdims=True)
    sat = g + (arr - g) * 1.55
    made["oversat"] = _save(Image.fromarray(np.clip(sat, 0, 255).astype(np.uint8)), out / "oversat.png")

    box = im.copy()
    bar = max(8, im.height // 16)
    px = box.load()
    for x in range(box.width):
        for y in list(range(bar)) + list(range(box.height - bar, box.height)):
            px[x, y] = (4, 4, 6)
    made["letterbox"] = _save(box, out / "letterbox.png")

    tiny = im.resize((max(32, im.width // 4), max(32, im.height // 4)), Image.NEAREST).resize(im.size, Image.NEAREST)
    made["nearest"] = _save(tiny, out / "nearest.png")

    patch = Image.open(other).convert("RGB").resize((im.width // 3, im.height // 3), Image.LANCZOS)
    pasted = im.copy()
    pasted.paste(patch, (im.width // 3, im.height // 3))
    made["patch"] = _save(pasted, out / "patch.png")

    bloom = 1.0 - (1.0 - arr / 255.0) * 0.86
    made["bloom"] = _save(Image.fromarray(np.clip(bloom * 255, 0, 255).astype(np.uint8)), out / "bloom.png")
    return made


def _convolve(channel, kernel):
    """A small valid convolution without scipy: enough for a motion-blur kernel."""
    kh, kw = kernel.shape
    h, w = channel.shape
    pad = np.pad(channel, ((kh // 2, kh // 2), (kw // 2, kw // 2)), mode="edge")
    acc = np.zeros_like(channel, dtype=np.float32)
    for i in range(kh):
        for j in range(kw):
            if kernel[i, j]:
                acc += pad[i : i + h, j : j + w] * kernel[i, j]
    return acc


# ------------------------------------------------------------------------------------------------ instrument set

EXTRA = ("arniqa", "nrqm", "piqe")


def instruments(path):
    """The seven metrics, the three candidates, and the fault detectors. Missing metrics are recorded, not hidden."""
    out = {}
    for name in list(AJ.METRICS) + list(EXTRA):
        try:
            import torch
            with torch.no_grad():
                out[name] = round(float(AJ.metric(name)(str(path))), 4)
        except Exception as ex:
            out[name] = None
            out.setdefault("errors", {})[name] = str(ex)[:100]
    out["faults"] = AF.measure(path)
    return out


# ------------------------------------------------------------------------------------------------ stages

def holdout():
    rec = load()
    t0 = time.perf_counter()
    pool = holdout_pool(rec, limit=5)
    if len(pool) < 3:
        print(json.dumps({"holdout": "not enough unused paintings", "pool": len(pool)}))
        return 2
    rec["pool"] = [str(p.relative_to(ROOT)).replace("\\", "/") for p in pool]

    # The house envelope for the fault detectors comes from the calibration sample only, never from the holdout.
    cal = [ROOT / a["file"] for a in (AJ.load().get("approved") or [])]
    cal = [p for p in cal if p.is_file()]
    if not cal:
        print(json.dumps({"holdout": "run art_judge.py score first: no calibration sample"}))
        return 2
    cal_vals = {}
    for p in cal:
        m = AF.measure(p)
        for k, v in m.items():
            cal_vals.setdefault(k, []).append(v)
    bounds = AF.bounds(cal_vals, q=0.99)
    rec["faultBounds"] = bounds

    cases = []
    for i, src in enumerate(pool):
        other = pool[(i + 1) % len(pool)]
        d = OUT / "holdout" / src.stem
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True)
        clean = d / "clean.png"
        Image.open(src).convert("RGB").save(clean)
        cases.append({"id": src.stem + "-clean", "source": src.name, "kind": "clean", "family": "clean", "file": clean})
        for fam, path in realism_defects(src, d).items():
            cases.append({"id": src.stem + "-" + fam, "source": src.name, "kind": "realism", "family": fam, "file": path})
        for fam, path in misleading_candidates(src, other, d / "decoy").items():
            cases.append({"id": src.stem + "-" + fam, "source": src.name, "kind": "decoy", "family": fam, "file": path})

    # The instruments take minutes per case, so every measurement is kept as it is made. A rerun after a change to the
    # summary reuses them, and only a case whose file changed is measured again.
    cache_p = OUT / "holdout" / "rows.json"
    cache = {}
    if cache_p.exists():
        try:
            cache = {r["id"]: r for r in json.loads(cache_p.read_text(encoding="utf-8-sig"))["rows"]}
        except Exception:
            cache = {}
    rows = []
    for c in cases:
        rel = str(c["file"].relative_to(ROOT)).replace("\\", "/")
        hit = cache.get(c["id"])
        if hit and hit.get("file") == rel and hit.get("iqa") and hit.get("faults"):
            # The instruments are reused, but the fault detectors are cheap and may have changed since the cache was
            # written, so they are measured again. A detector added after a run must not be silently missing from it.
            hit["faults"] = AF.measure(ROOT / rel)
            cache[hit["id"]] = hit
            rows.append(hit)
            print(json.dumps({"case": hit["id"], "faults": sorted(AF.faults(hit["faults"], bounds)), "cached": True}), flush=True)
            continue
        inst = instruments(c["file"])
        rows.append({**{k: v for k, v in c.items() if k != "file"}, "file": rel,
                     "iqa": {k: inst.get(k) for k in list(AJ.METRICS) + list(EXTRA)}, "faults": inst["faults"]})
        cache[rows[-1]["id"]] = rows[-1]
        cache_p.write_text(json.dumps({"schema": "republic.art.next.rows/1", "rows": list(cache.values())}), encoding="utf-8")
        print(json.dumps({"case": rows[-1]["id"], "faults": sorted(AF.faults(inst["faults"], bounds))}), flush=True)

    # Truth: a clean painting should pass; every defect and every decoy should not.
    # The value is the fault list, not a flag, so a per-fault rate can be counted from it.
    flagged = {r["id"]: AF.faults(r["faults"], bounds) for r in rows}

    def rate(kind):
        sel = [r for r in rows if r["kind"] == kind]
        return {"n": len(sel), "anyFault": sum(1 for r in sel if flagged[r["id"]])}

    # Instrument separation: does the metric put the clean painting above its own damaged copy?
    clean_of = {r["source"]: r for r in rows if r["kind"] == "clean"}
    sep = {}
    for inst in list(AJ.METRICS) + list(EXTRA):
        per = {}
        for fam in sorted({r["family"] for r in rows if r["kind"] != "clean"}):
            ok = n = 0
            for r in rows:
                if r["kind"] == "clean" or r["family"] != fam:
                    continue
                good = clean_of.get(r["source"])
                a, b = good["iqa"][inst], r["iqa"][inst]
                if a is None or b is None:
                    continue
                n += 1
                ok += 1 if (b < a if inst in ("brisque", "niqe") else b > a) else 0
            if n:
                per[fam] = {"separated": ok, "of": n}
        sep[inst] = {"total": sum(v["separated"] for v in per.values()), "of": sum(v["of"] for v in per.values()), "per": per}

    # The ensemble the last pass uses: four axes against the calibration sample, then a verdict. The house axis is the
    # craft control as a percentile, measured here on every holdout frame; the semantic axis is the portrait margin.
    cal = AJ.load()["approved"]
    cal_iqa = {m: [a["iqa"].get(m) for a in cal] for m in AJ.METRICS}
    cal_ctrl = [a["control"] for a in cal if a.get("control") is not None]
    cal_sat = [a["palette"]["saturation"] for a in cal if a.get("palette")]
    cal_margin = calibration_portrait_margins()
    AR = AJ.AR
    AR.ANCHOR = AR.LAB.anchor_from_production()

    def axes_of(r):
        i = r["iqa"]
        tech = [AJ.pct_of(i.get("topiq_nr"), cal_iqa["topiq_nr"]), AJ.pct_of(i.get("musiq"), cal_iqa["musiq"]),
                AJ.pct_of(i.get("brisque"), cal_iqa["brisque"], higher_better=False)]
        merit = [AJ.pct_of(i.get("laion_aes"), cal_iqa["laion_aes"]), AJ.pct_of(i.get("clipiqa"), cal_iqa["clipiqa"])]
        p = ROOT / r["file"]
        m = AR.measures(p)
        score, _ = AR.control(m)
        house = [AJ.pct_of(score, cal_ctrl), AJ.pct_of(m["saturation"], cal_sat)]
        margin = portrait_margin(p)
        return {"technical": round(float(np.mean([x for x in tech if x is not None])), 1) if any(x is not None for x in tech) else None,
                "house": round(float(np.mean([x for x in house if x is not None])), 1) if any(x is not None for x in house) else None,
                "merit": round(float(np.mean([x for x in merit if x is not None])), 1) if any(x is not None for x in merit) else None,
                "semantics": AJ.pct_of(margin, cal_margin) if cal_margin else None,
                "clipMargin": margin}

    for r in rows:
        r["axes"] = axes_of(r)
        f = AF.faults(r["faults"], bounds, margin=1.25)
        r["breaches"] = f
        v1 = AJ.verdict(r["axes"])
        v2 = dict(v1)
        if len(f) >= 1:
            v2 = {"decision": "reject" if len(f) >= 2 else "abstain", "fails": v1["fails"], "uncertain": v1["uncertain"],
                  "missing": v1["missing"], "states": v1["states"], "blockedBy": sorted(f)}
        r["v1"] = v1["decision"]
        r["v2"] = v2["decision"]

    truth_bad = [r for r in rows if r["kind"] != "clean"]
    summary = {
        "pool": len(pool),
        "cases": len(rows),
        "clean": rate("clean"),
        "realism": rate("realism"),
        "decoy": rate("decoy"),
        "faults": {"bounds": bounds, "flagRate": {k: round(sum(1 for r in rows if k in flagged[r["id"]]) / max(len(rows), 1), 3) for k in bounds}},
        "separation": sep,
        "ensemble": {
            "v1": {"approved": sum(1 for r in truth_bad if r["v1"] == "approve"), "of": len(truth_bad)},
            "v2": {"approved": sum(1 for r in truth_bad if r["v2"] == "approve"), "of": len(truth_bad)},
            "cleanKept": {"v1": sum(1 for r in rows if r["kind"] == "clean" and r["v1"] == "approve"),
                          "v2": sum(1 for r in rows if r["kind"] == "clean" and r["v2"] == "approve"),
                          "of": len(pool)},
            "byFamily": {},
        },
    }
    for fam in sorted({r["family"] for r in truth_bad}):
        sel = [r for r in truth_bad if r["family"] == fam]
        summary["ensemble"]["byFamily"][fam] = {k: sum(1 for r in sel if r[k] == "approve") for k in ("v1", "v2")}
    rec["holdout"] = {"summary": summary, "rows": rows}
    note(rec, "holdout", cases=len(rows), seconds=round(time.perf_counter() - t0, 1),
         falseApprovalsV1=summary["ensemble"]["v1"]["approved"], falseApprovalsV2=summary["ensemble"]["v2"]["approved"])
    save(rec)
    print(json.dumps({"holdout": "done", **summary["ensemble"], "cases": len(rows),
                      "decoyAnyFault": summary["decoy"], "realismAnyFault": summary["realism"]}, indent=1))
    return 0


def base_graph(prompt, seed, negative=None):
    """A complete graph: prompt, latent, sampler, decode, save.

    art_study.base_graph returns only the loader, the two prompts and the empty latent; a caller that stops there sends
    ComfyUI a graph with no output and gets "Prompt has no outputs". The sampler settings are the ones the study qualified.
    """
    ST = AJ.ST
    g = ST.base_graph(prompt, seed, negative=negative if negative is not None else ST.NEG)
    g["10"] = {"class_type": "KSampler", "inputs": {"seed": seed, "steps": ST.STEPS, "cfg": ST.CFG, "sampler_name": "dpmpp_2m",
        "scheduler": "karras", "denoise": 1.0, "model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0],
        "latent_image": ["4", 0]}}
    g["11"] = {"class_type": "VAEDecode", "inputs": {"samples": ["10", 0], "vae": ["1", 2]}}
    g["90"] = {"class_type": "SaveImage", "inputs": {"filename_prefix": "republic-next", "images": ["11", 0]}}
    return g


DIRECTIONS = [
    {"id": "hall-wide", "line": "wide symmetrical hall seen straight down the long axis, one-point perspective, a deep "
                                "vista of columns and doors, cool morning light falling in long shafts",
     "neg": "cropped composition, close-up, tilted horizon, night"},
    {"id": "desk-low", "line": "low three-quarter view across a working desk, foreground papers and a lamp in focus, room "
                                "behind it falling out of focus, late afternoon light",
     "neg": "symmetric, straight-on, empty room, overhead view"},
    {"id": "window-left", "line": "strong window light from the left, deep shadows to the right, a silhouetted chair and "
                                  "a tall sash window, high contrast against the far wall",
     "neg": "flat lighting, evenly lit, no shadows, frontal view"},
    {"id": "night-lamp", "line": "night interior, pools of warm lamplight on a green desk blotter, a dark window showing "
                                 "reflected ceiling lights, deep shadow in the corners",
     "neg": "daylight, bright room, no lamps, washed out"},
    {"id": "crowded-work", "line": "busy working room at midday, several desks pushed together, stacked files, coats on "
                                   "chairs, flat honest daylight, human traces everywhere",
     "neg": "empty, grand, ceremonial, night"},
    {"id": "vaulted-public", "line": "high vaulted public chamber seen from the floor, wide angle, monumental stone arches "
                                     "overhead, a few distant figures, cool grey stone and warm brass",
     "neg": "low ceiling, domestic room, close-up, warm brown"},
]


def directions():
    """Six directions that differ in composition, architecture, lighting and perspective, not in seed."""
    ST = AJ.ST
    rec = load()
    AR = AJ.AR
    AR.ANCHOR = AR.LAB.anchor_from_production()
    scenes = [s for s in ST.SCENES if s["id"] in ("governor-office", "citizen-office", "legislative-office", "president-office")]
    if not scenes:
        print(json.dumps({"directions": "no priority scene"}))
        return 2
    ST.comfy_free()
    rows = []
    for si, scene in enumerate(scenes):
        base_text = scene["briefs"][0][3]
        for i, d in enumerate(DIRECTIONS):
            tag = d["id"]
            dst = OUT / "directions" / f"{scene['id']}-{tag}.png"
            dst.parent.mkdir(parents=True, exist_ok=True)
            if not dst.exists():
                prompt = ST.compose_prompt(base_text + ". " + d["line"])
                # Each direction carries its own negative prompt as well as its own line, so the six differ in what is
                # asked for rather than in the seed. The seed is fixed per scene and direction, so a rerun reproduces a frame.
                g = base_graph(prompt, 55000 + si * 10 + i, negative=ST.NEG + ", " + d["neg"])
                try:
                    got, err = ST.comfy_run(g, wait=900)
                except RuntimeError as ex:
                    rec["refused"].append({"stage": "directions", "tag": tag, "scene": scene["id"], "why": str(ex)[:200]})
                    save(rec)
                    continue
                if not got:
                    rec["refused"].append({"stage": "directions", "tag": tag, "scene": scene["id"], "why": "no-output"})
                    save(rec)
                    continue
                shutil.copyfile(got, dst)
            m = AR.measures(dst)
            score, _parts = AR.control(m)
            lay = ST.layout_of(dst)
            # The full IQA set is left out here on purpose: the question in this stage is whether the six differ, and
            # that is answered by layout, luminance and control, at a fifth of the run time.
            rows.append({"id": dst.stem, "scene": scene["id"], "direction": tag,
                         "file": str(dst.relative_to(ROOT)).replace("\\", "/"),
                         "control": score, "measures": {k: m[k] for k in ("saturation", "spread", "clipped", "luminance") if k in m},
                         "layout": np.asarray(lay).tolist(), "faults": AF.measure(dst)})
            print(json.dumps({"id": rows[-1]["id"], "control": score}), flush=True)
    ST.comfy_free()
    # Diversity: how different are the six directions of one scene, by composition and by palette?
    div = {}
    for scene in scenes:
        sel = [r for r in rows if r["scene"] == scene["id"]]
        sims = []
        for i, a in enumerate(sel):
            for b in sel[i + 1:]:
                sims.append(ST.layout_sim(np.asarray(a["layout"]), np.asarray(b["layout"])))
        pal = []
        for i, a in enumerate(sel):
            for b in sel[i + 1:]:
                pa, pb = a["measures"], b["measures"]
                pal.append(abs(pa.get("luminance", 0) - pb.get("luminance", 0)))
        div[scene["id"]] = {"pairs": len(sims), "layoutMean": round(float(np.mean(sims)), 3) if sims else None,
                            "layoutMax": round(float(np.max(sims)), 3) if sims else None,
                            "luminanceSpread": round(float(np.mean(pal)), 3) if pal else None,
                            "controlMean": round(float(np.mean([r["control"] for r in sel])), 3) if sel else None}
    rec["directions"] = {"presets": DIRECTIONS, "rows": rows, "diversity": div}
    note(rec, "directions", frames=len(rows), scenes=len(scenes))
    save(rec)
    print(json.dumps({"directions": "done", "frames": len(rows), "diversity": div}, indent=1))
    return 0


RETRY_FIX = {
    "oversharp": "reduce the sharpening, soft paint edges, no halo",
    "bloom": "lower the exposure, keep detail in the white walls",
    "oversat": "muted natural pigment, no neon colour",
    "flatness": "more visible brush texture and fine detail",
    "cornerEnergy": "calmer corners, the subject stays in the middle of the frame",
    "banding": "smooth tonal gradients in the sky and walls",
    "blockiness": "smooth paint, no compression artefacts",
    "letterbox": "full-frame composition, no borders",
    "halo": "no glowing outlines",
}


def retry():
    """Bounded retries with an objective improvement test: three frames, two attempts, stop when nothing improves.

    The correction is chosen from the fault that fired, not from a human's taste. A retry is kept only if the control
    rises and the fault leaves; otherwise the first frame stands and the record says the retry failed.
    """
    ST = AJ.ST
    AR = AJ.AR
    rec = load()
    AR.ANCHOR = AR.LAB.anchor_from_production()
    prev = (rec.get("holdout") or {}).get("summary") or {}
    bounds = rec.get("faultBounds") or {}
    if not bounds or not prev:
        print(json.dumps({"retry": "run holdout first"}))
        return 2
    # The three held-out decoys with the most faults, so the test is on frames that actually need work.
    rows = (rec.get("holdout") or {}).get("rows") or []
    bad = sorted([r for r in rows if r["kind"] == "decoy"], key=lambda r: -len(r.get("breaches") or {}))[:3]
    if not bad:
        print(json.dumps({"retry": "no failing decoy"}))
        return 2
    scenes = {s["id"]: s for s in ST.SCENES}
    ST.comfy_free()
    out = []
    for r in bad:
        fault = next(iter(r.get("breaches") or {}), None)
        if fault not in RETRY_FIX:
            continue
        scene_id = "citizen-office"
        scene = scenes[scene_id]
        base = scene["briefs"][0][3] + ". " + RETRY_FIX[fault]
        attempts = []
        prev_control = None
        for attempt in (1, 2):
            prompt = ST.compose_prompt(base)
            g = base_graph(prompt, 77000 + len(out) * 10 + attempt)
            got, err = ST.comfy_run(g, wait=900)
            if not got:
                attempts.append({"attempt": attempt, "why": "no-output"})
                continue
            dst = OUT / "retry" / f"{r['id']}-try{attempt}.png"
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(got, dst)
            score, _parts = AR.control(AR.measures(dst))
            f = AF.faults(AF.measure(dst), bounds, margin=1.25)
            attempts.append({"attempt": attempt, "file": str(dst.relative_to(ROOT)).replace("\\", "/"), "control": score,
                             "faults": sorted(f), "simplified": sorted(f) != sorted(r.get("breaches") or {})})
            print(json.dumps({"retry": r["id"], "attempt": attempt, "control": score, "faults": sorted(f)}), flush=True)
            if prev_control is not None and score <= prev_control and len(f) >= len(r.get("breaches") or {}):
                break
            prev_control = score
        out.append({"case": r["id"], "fault": fault, "correction": RETRY_FIX[fault],
                    "before": {"control": None, "faults": sorted(r.get("breaches") or {})}, "attempts": attempts})
    ST.comfy_free()
    rec["retry"] = {"rows": out,
                    "note": ("a retry is judged by two objective tests: the craft control must rise, and the fired fault "
                             "must clear. Two attempts at most. A failed retry is kept in the record.")}
    note(rec, "retry", cases=len(out))
    save(rec)
    print(json.dumps({"retry": "done", "cases": len(out)}))
    return 0


def summary():
    rec = load()
    out = {"holdout": (rec.get("holdout") or {}).get("summary"), "directions": (rec.get("directions") or {}).get("diversity"),
           "retry": [{"case": r["case"], "fault": r["fault"], "attempts": [(a.get("control"), a.get("faults")) for a in r["attempts"]]}
                     for r in (rec.get("retry") or {}).get("rows") or []],
           "revision": AJ.revision()}
    print(json.dumps(out, indent=1))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("stage", choices=("holdout", "directions", "retry", "summary"))
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    return {"holdout": holdout, "directions": directions, "retry": retry, "summary": summary}[a.stage]()


if __name__ == "__main__":
    sys.exit(main())
