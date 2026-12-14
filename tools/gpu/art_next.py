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
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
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


# ------------------------------------------------------------------------------------------- server health and recovery

# The portable ComfyUI install. The path is a default, not a requirement: REPUBLIC_COMFY_LAUNCH points at another one.
COMFY = AJ.ST.COMFY
LAUNCH = Path(os.environ.get("REPUBLIC_COMFY_LAUNCH", "D:/Documents/Republic/ComfyUI_windows_portable_nvidia/"
                                            "ComfyUI_windows_portable/run_nvidia_gpu.bat"))
COMFY_LOG = OUT / "comfy-start.log"


def comfy_answers(timeout=5):
    """Both endpoints, because a half-open server can still accept a connection on one of them."""
    got = {"stats": False, "queue": False, "why": []}
    for key, path in (("stats", "/system_stats"), ("queue", "/queue")):
        try:
            with urllib.request.urlopen(COMFY + path, timeout=timeout) as r:
                got[key] = r.status == 200
        except urllib.error.HTTPError as ex:
            got["why"].append(f"{path} {ex.code}")
        except Exception as ex:  # timeout, refused, reset: all mean "not answering"
            got["why"].append(f"{path} {type(ex).__name__}")
    return got


def comfy_state(timeout=5):
    """healthy, hung or down.

    A hung server keeps the port and the VRAM but stops reading requests; the old run showed eight sockets stuck in
    CLOSE_WAIT. Starting a second server cannot fix that, because ComfyUI refuses to share its database, so the two
    states are named apart instead of both being called "down".
    """
    g = comfy_answers(timeout)
    if g["stats"] and g["queue"]:
        return "healthy"
    host, port = COMFY.split("//", 1)[1].split(":")
    try:
        with socket.create_connection((host, int(port.split("/")[0])), timeout=3):
            return "hung"
    except OSError:
        return "down"


def ensure_comfy(rec, start=True, wait=300, step=5):
    """Bounded recovery: probe, start the portable install once if it is down, then probe until a deadline.

    Nothing here waits without a limit, and nothing starts while a server answers. The result is written to the record
    so a later reader can tell a measured frame from a frame painted after a restart.
    """
    t0 = time.perf_counter()
    state = comfy_state()
    events = [{"at": round(time.perf_counter() - t0, 1), "state": state}]
    if state == "hung":
        rec["comfy"] = {"health": "hung", "events": events,
                        "note": ("the port answers but /queue does not. Stop that process, then run the stage again; "
                                 "a second server is refused by the database lock.")}
        save(rec)
        print(json.dumps({"comfy": "hung", **rec["comfy"]}, indent=1))
        return False
    if state == "down":
        if not start:
            rec["comfy"] = {"health": "down", "events": events, "started": False,
                            "note": "start=False, so the stage did not try to launch ComfyUI"}
            save(rec)
            print(json.dumps({"comfy": "down", "started": False}))
            return False
        if not LAUNCH.is_file():
            rec["comfy"] = {"health": "down", "events": events, "started": False,
                            "note": f"no launcher at {LAUNCH}"}
            save(rec)
            print(json.dumps({"comfy": "down", "why": f"no launcher at {LAUNCH}"}))
            return False
        COMFY_LOG.parent.mkdir(parents=True, exist_ok=True)
        with COMFY_LOG.open("ab") as log:
            # stdin is closed so the launcher's own "press any key" pause cannot hold a dead server open forever.
            subprocess.Popen(["cmd", "/c", str(LAUNCH)], cwd=str(LAUNCH.parent), stdin=subprocess.DEVNULL,
                             stdout=log, stderr=log, creationflags=getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0))
        events.append({"at": round(time.perf_counter() - t0, 1), "state": "launched", "launcher": str(LAUNCH)})
        print(json.dumps({"comfy": "launched", "launcher": str(LAUNCH)}), flush=True)
        while time.perf_counter() - t0 < wait:
            time.sleep(step)
            state = comfy_state(timeout=3)
            if state == "healthy":
                break
            if state == "hung":
                break
        events.append({"at": round(time.perf_counter() - t0, 1), "state": state})
    rec["comfy"] = {"health": state, "events": events, "started": len(events) > 1,
                    "waited": round(time.perf_counter() - t0, 1)}
    save(rec)
    print(json.dumps({"comfy": rec["comfy"]}, indent=1))
    return state == "healthy"


# ------------------------------------------------------------------------------------------------ holdout painting pool

# Portraits are the only large approved pool, and they carry no room brief. The semantic question for a portrait is
# simpler and still useful: is this a painted portrait of one person, or has it become something else?
PORTRAIT_TEXT = "a painted oil portrait of one person, head and shoulders, plain dark background"
PORTRAIT_CONTRAST = "an empty interior room with furniture and no people"


def art_class(name):
    """The material class of a painting: portrait or scene, from its path.

    The approved house holds both, and they do not share one envelope. A painted room carries far more fine detail than
    a head-and-shoulders portrait, so a single 99th percentile over both put the `oversharp` bound at 13.4 while every
    real portrait measures below 2.8. That bound could not be reached by any portrait, so it approved a sharpened one.
    """
    p = str(name).replace("\\", "/").lower()
    return "portrait" if "/portraits/" in p else "scene"


def bounds_for(bounds, cls):
    """The envelope of one class, from either shape a record holds.

    The record stores `{"classes": {portrait: {...}, scene: {...}}}`. A stage in the same run holds the inner table. A
    flat record from an older run holds one detector-to-value table, which is read as the envelope for every class.
    Getting this wrong returns an empty bound list, and an empty bound list flags nothing: a silent pass, not an error.
    """
    if not isinstance(bounds, dict):
        return {}
    table = bounds.get("classes") if isinstance(bounds.get("classes"), dict) else bounds
    if any(k in table for k in ("oversharp", "halo", "clipHigh")):
        return table
    got = table.get(cls) or table.get("scene")
    return got if isinstance(got, dict) else {}


def class_bounds(cal_paths):
    """A 99th-percentile envelope per material class, from the approved paintings of that class only."""
    vals = {}
    for p in cal_paths:
        for k, v in AF.measure(p).items():
            vals.setdefault(art_class(p), {}).setdefault(k, []).append(v)
    return {c: AF.bounds(v, q=0.99) for c, v in vals.items()}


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

    # The house envelope for the fault detectors comes from the calibration sample only, never from the holdout, and
    # portraits and scenes are calibrated apart, because a detail-heavy room reaches values a portrait never does.
    cal = [ROOT / a["file"] for a in (AJ.load().get("approved") or [])]
    cal = [p for p in cal if p.is_file()]
    if not cal:
        print(json.dumps({"holdout": "run art_judge.py score first: no calibration sample"}))
        return 2
    bounds = class_bounds(cal)
    rec["faultBounds"] = {"classes": bounds,
                          "method": ("99th percentile of the approved paintings of the same class, computed separately "
                                     "for portraits and scenes. flatness uses the low quantile.")}
    print(json.dumps({"bounds": {c: {k: bounds[c][k] for k in ("oversharp", "halo", "clipHigh", "flatness") if k in bounds[c]}
                                 for c in bounds}}, indent=1), flush=True)

    cases = []
    for i, src in enumerate(pool):
        other = pool[(i + 1) % len(pool)]
        d = OUT / "holdout" / src.stem
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True)
        clean = d / "clean.png"
        Image.open(src).convert("RGB").save(clean)
        cls = art_class(src)
        cases.append({"id": src.stem + "-clean", "source": src.name, "class": cls, "kind": "clean", "family": "clean", "file": clean})
        for fam, path in realism_defects(src, d).items():
            cases.append({"id": src.stem + "-" + fam, "source": src.name, "class": cls, "kind": "realism", "family": fam, "file": path})
        for fam, path in misleading_candidates(src, other, d / "decoy").items():
            cases.append({"id": src.stem + "-" + fam, "source": src.name, "class": cls, "kind": "decoy", "family": fam, "file": path})

    # The instruments take minutes per case, so every measurement is kept as it is made. A rerun after a change to the
    # summary reuses them, and only a case whose file changed is measured again.
    cache_p = OUT / "holdout" / "rows.json"
    cache = {}
    if cache_p.exists():
        try:
            cache = {r["id"]: r for r in json.loads(cache_p.read_text(encoding="utf-8-sig"))["rows"]}
        except Exception:
            cache = {}
    # The class comes from where the *source* painting lives. A cached row stores only the source file name, so the
    # class is taken from the case list, which knows the pool directory, not guessed from the name.
    cls_of = {c["id"]: c["class"] for c in cases}
    rows = []
    for c in cases:
        rel = str(c["file"].relative_to(ROOT)).replace("\\", "/")
        hit = cache.get(c["id"])
        if hit and hit.get("file") == rel and hit.get("iqa") and hit.get("faults"):
            # The instruments are reused, but the fault detectors are cheap and may have changed since the cache was
            # written, so they are measured again. A detector added after a run must not be silently missing from it.
            hit["faults"] = AF.measure(ROOT / rel)
            hit["class"] = cls_of.get(hit["id"], c["class"])
            cache[hit["id"]] = hit
            rows.append(hit)
            print(json.dumps({"case": hit["id"], "faults": sorted(AF.faults(hit["faults"], bounds_for(bounds, hit["class"]))),
                              "cached": True}), flush=True)
            continue
        inst = instruments(c["file"])
        rows.append({**{k: v for k, v in c.items() if k != "file"}, "file": rel,
                     "iqa": {k: inst.get(k) for k in list(AJ.METRICS) + list(EXTRA)}, "faults": inst["faults"]})
        cache[rows[-1]["id"]] = rows[-1]
        cache_p.write_text(json.dumps({"schema": "republic.art.next.rows/1", "rows": list(cache.values())}), encoding="utf-8")
        print(json.dumps({"case": rows[-1]["id"], "faults": sorted(AF.faults(inst["faults"], bounds_for(bounds, c["class"])))}), flush=True)

    # Truth: a clean painting should pass; every defect and every decoy should not.
    # The value is the fault list, not a flag, so a per-fault rate can be counted from it.
    flagged = {r["id"]: AF.faults(r["faults"], bounds_for(bounds, r.get("class"))) for r in rows}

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
        f = AF.faults(r["faults"], bounds_for(bounds, r.get("class")), margin=1.25)
        r["breaches"] = f
        v1 = AJ.verdict(r["axes"])
        v2 = dict(v1)
        if len(f) >= 1:
            v2 = {"decision": "reject" if len(f) >= 2 else "abstain", "fails": v1["fails"], "uncertain": v1["uncertain"],
                  "missing": v1["missing"], "states": v1["states"], "blockedBy": sorted(f)}
        # The source pair: the same frame and the approved painting it was made from. A filter is a change between the two,
        # and that change is readable even when the absolute value sits inside the house envelope.
        good = clean_of.get(r["source"])
        r["pair"] = _pair_deltas(ROOT / good["file"], ROOT / r["file"]) if good and r["kind"] != "clean" else None
        blocked = set(f)
        if (r["pair"] or {}).get("added"):
            # Named apart from the absolute detector, so a reader can tell which of the two refused the frame.
            blocked.add("oversharpPair")
        v3 = dict(v1)
        if blocked:
            # The strictest of the two answers. A fault list can only make a verdict worse, never better: the frame the axes
            # already rejected must not be softened to an abstention because the pair gate is the only fault that fired.
            rank = {"reject": 0, "abstain": 1, "approve": 2}
            decision = min([v1["decision"], "reject" if len(blocked) >= 2 else "abstain"], key=lambda d: rank.get(d, 3))
            v3 = {"decision": decision, "fails": v1["fails"], "uncertain": v1["uncertain"],
                  "missing": v1["missing"], "states": v1["states"], "blockedBy": sorted(blocked)}
        r["v1"] = v1["decision"]
        r["v2"] = v2["decision"]
        r["v3"] = v3["decision"]

    truth_bad = [r for r in rows if r["kind"] != "clean"]
    summary = {
        "pool": len(pool),
        "cases": len(rows),
        "clean": rate("clean"),
        "realism": rate("realism"),
        "decoy": rate("decoy"),
        "faults": {"bounds": bounds, "flagRate": {k: round(sum(1 for r in rows if k in flagged[r["id"]]) / max(len(rows), 1), 3)
                                                     for k in sorted({k for b in bounds.values() for k in b})}},
        "separation": sep,
        "ensemble": {
            "v1": {"approved": sum(1 for r in truth_bad if r["v1"] == "approve"), "of": len(truth_bad)},
            "v2": {"approved": sum(1 for r in truth_bad if r["v2"] == "approve"), "of": len(truth_bad)},
            "v3": {"approved": sum(1 for r in truth_bad if r["v3"] == "approve"), "of": len(truth_bad)},
            "pairFlagged": sum(1 for r in truth_bad if (r.get("pair") or {}).get("added")),
            "pairFlaggedMissedByV2": sum(1 for r in truth_bad if (r.get("pair") or {}).get("added")
                                                          and r["v2"] == "approve"),
            "cleanKept": {"v1": sum(1 for r in rows if r["kind"] == "clean" and r["v1"] == "approve"),
                          "v2": sum(1 for r in rows if r["kind"] == "clean" and r["v2"] == "approve"),
                          "of": len(pool)},
            "byFamily": {},
        },
    }
    for fam in sorted({r["family"] for r in truth_bad}):
        sel = [r for r in truth_bad if r["family"] == fam]
        summary["ensemble"]["byFamily"][fam] = {k: sum(1 for r in sel if r[k] == "approve") for k in ("v1", "v2", "v3")}
    rec["pairGate"] = {"tolerance": PAIR_SHARP, "minSide": PAIR_MIN_SIDE,
                       "method": ("the same measurement on the frame and on the approved painting it was made from. A "
                                  "rise above the tolerance is a filter or added high-frequency detail, never a repair, "
                                  "whatever the absolute level is. Read on frames at or above the minimum side only.")}
    rec["holdout"] = {"summary": summary, "rows": rows}
    note(rec, "holdout", cases=len(rows), seconds=round(time.perf_counter() - t0, 1),
         falseApprovalsV1=summary["ensemble"]["v1"]["approved"], falseApprovalsV2=summary["ensemble"]["v2"]["approved"],
         falseApprovalsV3=summary["ensemble"]["v3"]["approved"], pairFlagged=summary["ensemble"]["pairFlagged"])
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


# The second set asks for a different *building*, not a different light on the same building. The first set named a view
# and a light; the governor's office came back at a mean layout similarity of 0.027 (near-identical frames), because the
# room brief is long and a short light phrase at its end does little. Here the architecture, the camera height and the
# lens differ, and the direction line leads the prompt so the model reads it first.
DIRECTIONS_B = [
    {"id": "hall-wide", "line": "wide symmetrical stone hall seen straight down its long axis, one-point perspective, a "
                                "deep colonnade of arches and shut doors, cold morning light in long shafts on a "
                                "polished floor",
     "neg": "cropped composition, close-up, tilted horizon, night, flat lighting, domestic room"},
    {"id": "desk-low", "line": "low three-quarter view from desk height across a working desk, papers and a brass lamp "
                                "sharp in the foreground, the room blurred behind, late sun across the far wall, "
                                "telephoto compression",
     "neg": "symmetric, straight-on, empty room, overhead view, frontal framing, wide angle"},
    {"id": "window-left", "line": "a tall sash window flooding light from the left, the room falling into deep shadow on "
                                  "the right, one chair silhouetted against the bright far wall, high contrast, "
                                  "off-centre framing",
     "neg": "flat lighting, evenly lit, no shadows, frontal view, symmetric, centered"},
    {"id": "night-lamp", "line": "night interior lit only by two warm desk lamps, green blotter and dark panelling, a black "
                                 "window reflecting ceiling lights, deep shadow in every corner, high angle look down",
     "neg": "daylight, bright room, no lamps, washed out, noon, eye level"},
    {"id": "crowded-work", "line": "busy working room at midday, four desks pushed together, stacked files, coats over "
                                   "chairs, scuffed floorboards, flat honest daylight, human traces everywhere, "
                                   "no symmetry, cluttered foreground",
     "neg": "empty, grand, ceremonial, night, tidy empty room, symmetric"},
    {"id": "vaulted-public", "line": "a high vaulted public chamber seen from floor level with a wide lens, ribbed stone "
                                     "arches overhead, distant clerks at a long counter, cool grey stone against warm "
                                     "brass fittings",
     "neg": "low ceiling, domestic room, close-up, warm brown, empty, eye level portrait"},
]

# The third set is asked for geometry, not for lighting. Each line names a camera position and a built shape that the first
# two sets never used: a corridor that ends in an apse, a view down from a balcony, a room seen through a doorway, a wall
# in raking view, a ceiling, an alcove. The negatives forbid the motifs the earlier sets leaned on (the straight-on
# symmetrical hall, the centred desk, the one-point perspective), so a frame that only changes its light cannot satisfy
# the direction. Nothing here names a colour grade.
DIRECTIONS_C = [
    {"id": "apse-corridor", "line": "a long narrow corridor ending in a half-round apse with one arched door, pale stone "
                                     "pilasters on both sides, a tiled floor leading the eye to the door, flat overcast "
                                     "daylight from above, no furniture in the corridor",
     "neg": "symmetrical hall, one point perspective, centred desk, warm lamp, night, close-up"},
    {"id": "balcony-down", "line": "seen from a high balcony looking down into the room below, a heavy carved railing and "
                                    "a brass handrail in the foreground, the desk and its papers seen from above at an "
                                    "angle, the floor filling most of the frame, cool daylight from the left",
     "neg": "eye level, straight-on view, horizon, centred composition, ceiling, night"},
    {"id": "doorway-frame", "line": "seen from a dark adjoining room through a tall open doorway, the lit office visible "
                                     "as a framed picture inside the dark doorway, a door edge and a curtain in black "
                                     "silhouette in the foreground, strong contrast between the two rooms",
     "neg": "wide open room, no foreground, flat lighting, symmetrical, close-up portrait, night exterior"},
    {"id": "lateral-wall", "line": "a raking view along one long side wall, four tall windows receding to the left, the "
                                    "desk and a single chair at the right edge of the frame, no central axis and no "
                                    "vanishing point in the middle, grey morning light",
     "neg": "frontal wall, symmetrical composition, centred desk, one point perspective, warm interior, night"},
    {"id": "skylight-above", "line": "from low beside the desk looking up into a glass skylight, stone ribs and a cornice "
                                      "converging overhead, the top edge of the desk and a lamp at the bottom of the "
                                      "frame, bright cold sky above and dark wood below",
     "neg": "eye level, horizon, floor, symmetrical hall, warm lamp, close-up face"},
    {"id": "library-alcove", "line": "a narrow alcove between two tall bookcases, one wooden chair and a reading lamp, "
                                      "the walls close on both sides and the ceiling low, a warm pool of light on the "
                                      "chair and deep shadow at the back",
     "neg": "wide hall, long vista, columns, symmetrical, bright white wall, panoramic"},
]

# variant -> (preset list, frame folder, base seed, record key). The seed is fixed per set, so a rerun reproduces a frame.
SETS = {"a": (DIRECTIONS, "directions", 55000, "directions"),
        "b": (DIRECTIONS_B, "directions-b", 66000, "directionsB"),
        "c": (DIRECTIONS_C, "directions-c", 77000, "directionsC")}


# The house look, pinned in words. The third set leads its prompt with geometry, and a prompt that leads with a built shape
# drifts away from the palette the approved paintings share: the first run of the set came back as a pale stone corridor,
# 0.391 mean luminance against 0.338 for the second set. The style clause goes first and the direction second, so a frame
# can change its composition without leaving the family this lane is told to preserve.
STYLE_PIN = ("editorial oil painting, restrained natural palette, warm ochre key light, deep navy shadow, "
             "fine visible brush texture, dark interior ground")

# The 99th percentile of the approved scenes' mean luminance, measured with `ingame_faults.surface_levels`. A generated
# frame above it is brighter than the house already is, which is the over-bright case the owner asked to reduce.
HOUSE_LUMINANCE = 0.3673

# A scene counts as visually distinct when its six frames share less than this mean layout. The value is fixed here,
# before the run, and applies to every scene, so a weak scene cannot pass by a rule written after its numbers were seen.
DISTINCT_LAYOUT = 0.10


def directions(variant="a", start=True):
    """Six directions that differ in composition, architecture, lighting and perspective, not in seed."""
    ST = AJ.ST
    rec = load()
    AR = AJ.AR
    AR.ANCHOR = AR.LAB.anchor_from_production()
    scenes = [s for s in ST.SCENES if s["id"] in ("governor-office", "citizen-office", "legislative-office", "president-office")]
    if not scenes:
        print(json.dumps({"directions": "no priority scene"}))
        return 2
    if not ensure_comfy(rec, start=start):
        return 3
    presets, folder, base_seed, key = SETS[variant]
    frames = OUT / folder
    ST.comfy_free()
    rows = []
    for si, scene in enumerate(scenes):
        base_text = scene["briefs"][0][3]
        for i, d in enumerate(presets):
            tag = d["id"]
            dst = frames / f"{scene['id']}-{tag}.png"
            dst.parent.mkdir(parents=True, exist_ok=True)
            if not dst.exists():
                prompt = ST.compose_prompt(base_text + ". " + d["line"])
                if variant == "b":
                    prompt = ST.compose_prompt(d["line"] + ". " + base_text)
                elif variant == "c":
                    # style first, then the built shape, then the room: composition changes, the family does not
                    prompt = ST.compose_prompt(STYLE_PIN + ". " + d["line"] + ". " + base_text)
                # Each direction carries its own negative prompt as well as its own line, so the six differ in what is
                # asked for rather than in the seed. The seed is fixed per scene and direction, so a rerun reproduces a frame.
                g = base_graph(prompt, base_seed + si * 10 + i, negative=ST.NEG + ", " + d["neg"])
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
                            "luminanceMean": round(float(np.mean([r["measures"].get("luminance", 0) for r in sel])), 3) if sel else None,
                            "brightFrames": [r["id"] for r in sel if (r["measures"].get("luminance") or 0) > HOUSE_LUMINANCE],
                            "houseLuminance": HOUSE_LUMINANCE,
                            "controlMean": round(float(np.mean([r["control"] for r in sel])), 3) if sel else None,
                            "distinct": bool(sims) and float(np.mean(sims)) <= DISTINCT_LAYOUT}
    rec[key] = {"presets": presets, "rows": rows, "diversity": div, "distinctLayout": DISTINCT_LAYOUT,
                "stylePin": STYLE_PIN if variant == "c" else None, "houseLuminance": HOUSE_LUMINANCE,
                "brightFrames": [r["id"] for r in rows if (r["measures"].get("luminance") or 0) > HOUSE_LUMINANCE]}
    # How far the set moved: the same direction id across two runs must differ, or the new words did nothing. Each set is
    # compared with the set before it, so the chain a -> b -> c is measured, not only the first step.
    prev = {"b": ("directions", "directionsCompare"), "c": ("directionsB", "directionsCompareC")}.get(variant)
    if prev and (rec.get(prev[0]) or {}).get("rows"):
        old = {r["id"]: r for r in rec[prev[0]]["rows"]}
        moved = [ST.layout_sim(np.asarray(old[r["id"]]["layout"]), np.asarray(r["layout"])) for r in rows if r["id"] in old]
        rec[prev[1]] = {"against": prev[0], "pairs": len(moved),
                        "layoutMean": round(float(np.mean(moved)), 3) if moved else None,
                        "layoutMax": round(float(np.max(moved)), 3) if moved else None,
                        "note": ("similarity between a direction frame of " + prev[0] + " and the same direction in "
                                 + key + ". Lower is a bigger change.")}
    note(rec, key, frames=len(rows), scenes=len(scenes), variant=variant)
    save(rec)
    print(json.dumps({"directions": "done", "variant": variant, "frames": len(rows), "diversity": div}, indent=1))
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


def _correction(im, fault):
    """A deterministic pixel correction for one fault: no model, no randomness, milliseconds per frame.

    The first version of this stage could only repaint the frame from the same brief. That is expensive, it throws the
    frame away, and it cannot be applied to a frame that is already approved. These fixes attack the measured fault
    directly and are judged by the same detectors that found it.
    """
    a = np.asarray(im.convert("RGB"), dtype=np.float32)
    if fault in ("oversharp", "halo"):
        soft = np.asarray(im.filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32)
        out = 0.45 * a + 0.55 * soft
    elif fault in ("bloom", "washout"):
        x = a / 255.0
        out = 255.0 * np.clip(x * (1.0 - 0.35 * x * x), 0.0, 1.0)
    elif fault == "oversat":
        g = a.mean(axis=2, keepdims=True)
        out = g + (a - g) * 0.62
    elif fault == "flatness":
        out = np.asarray(im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=150, threshold=2)), dtype=np.float32)
    elif fault == "banding":
        rng = np.random.default_rng(7)
        out = a + rng.uniform(-1.2, 1.2, a.shape)
    elif fault in ("blockiness", "upscaleNearest"):
        out = np.asarray(im.filter(ImageFilter.MedianFilter(3)), dtype=np.float32)
    else:
        return None
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


# A sharpening filter is a difference between two copies of one painting, not a level either copy reaches. The house
# envelope already holds paintings whose brushwork measures high, so an absolute bound cannot separate honest detail from
# a filter that was applied afterwards. The pair can: the clean frame against the same frame after the filter. Two identical
# files read exactly 0, which is why the tolerance is small. It is stated here, before the run, and the same value applies
# to every case: the measured sharpened decoys of the previous pass read +2.46, +2.75 and +3.15, and each was corrected back
# under it. The pair is only read at or above 160 px on the short side; below that the fixed 2-pixel blur inside the
# detector is a wider share of the picture than the paint is.
PAIR_SHARP = {"oversharp": 0.30, "halo": 0.010}
PAIR_MIN_SIDE = 160


def _pair_deltas(clean, frame):
    """How far one frame moved from its own clean source on the two sharpening readings."""
    a, b = AF.measure(clean), AF.measure(frame)
    with Image.open(clean) as im:
        side = min(im.size)
    out = {"short": side, "oversharp": round(float(b["oversharp"]) - float(a["oversharp"]), 4),
           "halo": round(float(b["halo"]) - float(a["halo"]), 4)}
    out["added"] = sorted(k for k, tol in PAIR_SHARP.items() if out[k] > tol) if side >= PAIR_MIN_SIDE else []
    return out


def _rel(path):
    return str(Path(path).relative_to(ROOT)).replace("\\", "/")


def _judge(path, bounds, cls):
    """Control and the fault list for one frame, at the breach margin the ensemble uses.

    The class is passed in, not read from the path. A held-out case lives under `QA/screenshots/...`, so its own path
    says nothing about the material; reading it there measured a portrait against the scene envelope and reported no
    faults on a sharpened frame. That mistake is why the class travels with the row.
    """
    score, _parts = AJ.AR.control(AJ.AR.measures(path))
    return float(score), sorted(AF.faults(AF.measure(path), bounds_for(bounds, cls), margin=1.25))


def retry(start=True):
    """Bounded correction, then bounded regeneration, each judged by an objective improvement test.

    Two levers, cheapest first. A targeted pixel correction is tried on every fired fault, then a repaint is allowed at
    most two attempts, and the loop stops as soon as no attempt improves the frame. A frame is corrected only when the
    fired fault clears *and* the craft control does not fall, so a soft blur that hides the fault at the cost of the
    picture is recorded as a failure, not a fix. Every case is written as it finishes, so a run that loses the server
    resumes from the last case.
    """
    ST = AJ.ST
    AR = AJ.AR
    rec = load()
    AR.ANCHOR = AR.LAB.anchor_from_production()
    rows = (rec.get("holdout") or {}).get("rows") or []
    bounds = rec.get("faultBounds") or {}
    if not bounds or not rows:
        print(json.dumps({"retry": "run holdout first"}))
        return 2
    # The frames that need work: the three decoys with the most faults, plus any decoy the last pass approved. A false
    # approval is the case this stage exists for, so it is included even when no detector fired on it.
    decoy = [r for r in rows if r["kind"] == "decoy"]
    bad = sorted(decoy, key=lambda r: -len(r.get("breaches") or {}))[:3]
    approved = [r for r in decoy if r.get("v2") == "approve" and r not in bad]
    for r in approved:
        if len(bad) < 4:
            bad.append(r)
    if not bad:
        print(json.dumps({"retry": "no failing decoy"}))
        return 2
    clean_of = {r["source"]: r for r in rows if r["kind"] == "clean"}
    # The floor a corrected frame must stay above. Sharpening raises the craft control, so "never lower than the damaged
    # frame" would reject every honest fix. The floor is the fifth percentile of the approved house, a level the house
    # already contains, and it is written into the record rather than chosen per case.
    cal_ctrl = [a["control"] for a in (AJ.load().get("approved") or []) if a.get("control") is not None]
    floor = float(np.percentile(cal_ctrl, 5)) if cal_ctrl else 0.0
    rec["controlFloor"] = {"q05": round(floor, 4), "of": len(cal_ctrl)}
    done = {r["case"] for r in (rec.get("retry") or {}).get("rows") or []}
    out = list((rec.get("retry") or {}).get("rows") or [])
    todo = [r for r in bad if r["id"] not in done]
    if todo and not ensure_comfy(rec, start=start):
        return 3
    scenes = {s["id"]: s for s in ST.SCENES}
    ST.comfy_free()
    for r in todo:
        faults = list((r.get("breaches") or {}).keys())
        cls = r.get("class") or art_class(ROOT / (r.get("cleanedFrom") or r["file"]))
        before_control, before_faults = _judge(ROOT / r["file"], bounds, cls)
        entry = {"case": r["id"], "source": r.get("file"), "cleanedFrom": (clean_of.get(r["source"]) or {}).get("file"),
                 "fired": faults, "before": {"control": before_control, "faults": before_faults},
                 "correction": None, "attempts": [], "verdict": "no-fix"}
        # The paired reading: the same detector on the frame and on the approved painting it was made from. An absolute
        # value says "this looks sharp"; the pair says "this sharpening was added", which is the fact a reviewer needs.
        src = entry["cleanedFrom"]
        if src:
            a, b = AF.measure(ROOT / src), AF.measure(ROOT / r["file"])
            entry["paired"] = {k: round(float(b[k] - a[k]), 4) for k in a if k in b and k in
                               ("oversharp", "halo", "clipHigh", "washout", "blockiness", "flatness")}
        cur = Image.open(ROOT / r["file"]).convert("RGB")
        applied = []
        for f in faults:
            fixed = _correction(cur, f)
            if fixed is not None:
                cur = fixed
                applied.append(f)
        if applied:
            dst = OUT / "retry" / f"{r['id']}-corrected.png"
            dst.parent.mkdir(parents=True, exist_ok=True)
            cur.save(dst)
            score, left = _judge(dst, bounds, cls)
            cleared = [f for f in faults if f not in left]
            added = [f for f in left if f not in faults]
            # The pair gate: a correction that clears the fault by adding sharpening is refused, not accepted. This is the
            # same reading the holdout approval uses, so the two paths cannot disagree about what "fixed" means.
            pair = _pair_deltas(ROOT / src, dst) if src else None
            sharpened = (pair or {}).get("added") or []
            ok = bool(cleared) and not added and score >= floor and not sharpened
            entry["correction"] = {"applied": applied, "file": _rel(dst), "control": score, "faultsLeft": left,
                                   "cleared": cleared, "added": added, "paired": pair, "sharpened": sharpened,
                                   "accepted": ok}
            print(json.dumps({"retry": r["id"], "lever": "correction", "cleared": cleared, "control": score,
                              "paired": pair, "accepted": ok}), flush=True)
            if ok:
                entry["verdict"] = "corrected"
        # The second lever is always tried, so the record holds both answers for the same frame: a cheap deterministic
        # fix and a repaint. A repaint is asked for the fault a prompt can act on, not for whichever detector fired
        # first: a clipped highlight is cleared by a gentler grade, but no prompt clears a cropped letterbox.
        fault = next((f for f in faults if f in RETRY_FIX), None)
        if entry["verdict"] == "no-fix" or fault in RETRY_FIX:
            if fault not in RETRY_FIX:
                entry["verdict"] = "no-lever" if entry["verdict"] == "no-fix" else entry["verdict"]
            else:
                scene = scenes["citizen-office"]
                base = scene["briefs"][0][3] + ". " + RETRY_FIX[fault]
                prev_control = None
                for attempt in (1, 2):
                    got, _err = ST.comfy_run(base_graph(ST.compose_prompt(base), 77000 + len(out) * 10 + attempt),
                                             wait=900)
                    if not got:
                        entry["attempts"].append({"attempt": attempt, "why": "no-output"})
                    else:
                        dst = OUT / "retry" / f"{r['id']}-try{attempt}.png"
                        dst.parent.mkdir(parents=True, exist_ok=True)
                        shutil.copyfile(got, dst)
                        score, left = _judge(dst, bounds, cls)
                        # A repaint is a new painting, not an edit of the old one: there is no pair to read, and the
                        # absolute bounds judge it. The record says that instead of showing a delta of zero.
                        ok = (fault not in left) and score >= floor
                        entry["attempts"].append({"attempt": attempt, "file": _rel(dst), "control": score,
                                                  "faults": left, "paired": None, "accepted": ok})
                        print(json.dumps({"retry": r["id"], "lever": "repaint", "attempt": attempt,
                                          "cleared": fault not in left, "control": score, "accepted": ok}), flush=True)
                        rec["retry"] = {"rows": out + [entry], "note": RETRY_NOTE}
                        save(rec)
                        if ok:
                            if entry["verdict"] != "corrected":
                                entry["verdict"] = "repainted"
                            break
                        if prev_control is not None and score <= prev_control:
                            break
                        prev_control = score
                if entry["verdict"] in ("no-fix",):
                    entry["verdict"] = "failed"
        out.append(entry)
        rec["retry"] = {"rows": out, "note": RETRY_NOTE, "boundsFrom": "faultBounds", "margin": 1.25}
        save(rec)
    ST.comfy_free()
    note(rec, "retry", cases=len(out), corrected=sum(1 for r in out if r.get("verdict") == "corrected"),
         repainted=sum(1 for r in out if r.get("verdict") == "repainted"),
         failed=sum(1 for r in out if r.get("verdict") == "failed"))
    save(rec)
    print(json.dumps({"retry": "done", "cases": len(out),
                      "verdicts": {r["case"]: r.get("verdict") for r in out}}, indent=1))
    return 0


RETRY_NOTE = ("two levers, cheapest first: a deterministic pixel correction for every fired fault, then at most two "
              "repaints. A case is accepted only when the fired fault clears, the craft control does not fall, and the "
              "source pair shows no added sharpening. A rejected fix is kept in the record with its numbers.")


def summary():
    rec = load()
    out = {"holdout": (rec.get("holdout") or {}).get("summary"), "directions": (rec.get("directions") or {}).get("diversity"),
           "directionsB": (rec.get("directionsB") or {}).get("diversity"),
           "directionsCompare": rec.get("directionsCompare"), "directionsC": (rec.get("directionsC") or {}).get("diversity"),
           "directionsCompareC": rec.get("directionsCompareC"), "pairGate": rec.get("pairGate"), "comfy": rec.get("comfy"),
           "retry": [{"case": r["case"], "verdict": r.get("verdict"),
                      "before": r.get("before"), "correction": r.get("correction"),
                      "attempts": [(a.get("control"), a.get("faults"), a.get("accepted")) for a in r["attempts"]]}
                     for r in (rec.get("retry") or {}).get("rows") or []],
           "revision": AJ.revision()}
    print(json.dumps(out, indent=1))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("stage", choices=("holdout", "directions", "retry", "summary"))
    ap.add_argument("--variant", default="a", choices=("a", "b", "c"),
                    help="directions: 'a' is the first composition set, 'b' the stronger one, 'c' the geometry-led set")
    ap.add_argument("--no-start", action="store_true", help="never launch ComfyUI; stop if it does not answer")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if a.stage == "directions":
        return directions(a.variant, start=not a.no_start)
    if a.stage == "retry":
        return retry(start=not a.no_start)
    return {"holdout": holdout, "summary": summary}[a.stage]()


if __name__ == "__main__":
    sys.exit(main())
