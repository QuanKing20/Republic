#!/usr/bin/env python3
"""The fault detectors read on real gameplay screens, not only on a painting in a folder.

`art_faults.py` measures a file. `art_next.py` measures a file the art lab painted. Neither answers the question the
player actually sees: what does the art measure like **where the game puts it**? This script takes the screen captures
that `tools/qa/art-director/ingame-art.js --screens=all` records, runs the same detectors on each art region, and
compares them with the same house bounds the holdout bench uses, so a screen is judged by the rule the paintings were
judged by and not by a second, private rule.

Two things it reports that a painting bench cannot:

* **brightness in the interface.** Mean WCAG relative luminance of the art region. A near-white painting behind dark
  ink is the failure a metric that only looks at the painting cannot see. `BRIGHT` names the level that reads as a white
  background; the clipHigh breach names paint that is burned out.
* **kind.** A painted hero, a painted portrait and a vector diagram are not the same material. The painting bounds are
  transferred to all three, so the record names the kind and the report separates them. A vector diagram that is
  flatter than any approved painting is a true measurement and a weak fault: it is listed under `vectorOnly`.

    python tools/gpu/ingame_faults.py                       # read the committed captures
    python tools/gpu/ingame_faults.py --screens DIR/screens.json --out FILE

Exit codes: 0 when every captured screen was measured, 2 when a capture or its record is missing. A missing file is
never a pass, and a detector is never replaced by a zero.
"""

import argparse
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
_spec = importlib.util.spec_from_file_location("art_faults", HERE / "art_faults.py")
AF = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(AF)

SCREENS = ROOT / "QA" / "screenshots" / "art-next" / "ingame-screens" / "screens.json"
RECORD = ROOT / "QA" / "screenshots" / "art-next" / "next.json"
JUDGE = ROOT / "QA" / "screenshots" / "art-judgment" / "judgment.json"
OUT = ROOT / "QA" / "screenshots" / "art-next" / "ingame-faults.json"

# The detectors were calibrated on paintings 640 to 1024 px on the short side. A region shown at 96 px is a different
# measurement: the fixed 2 px blur inside `oversharp` is relatively much wider on a small crop, so the ratio rises for
# reasons that have nothing to do with paint. Below this short side the region is judged against the approved paintings
# **resized to the same size** — a small painting, not a large one — so the comparison is like for like and the region
# still counts as material. The source portrait it draws from is listed as well.
MIN_SIDE = 160
# Below this short side a size-matched envelope stops being a measurement: at 42 px the 2-pixel blur inside the detectors
# is wider than the features they look for, and the crop has been resampled so hard that a "breach" would describe the
# browser, not the paint. Such a region is shown with its readings and named as not counted.
MIN_CALIBRATED = 64
# The margin a small region must pass, the same one the approval path uses (1.25). A reading that would survive approval
# must not fire here, or the in-game report would have the laxer rule.
SMALL_MARGIN = 1.25

# The class of a painting, from where it lives. The same rule `art_next.py` uses, kept here so this tool needs no model.
def art_class(p):
    return "portrait" if "/portraits/" in str(p).replace("\\", "/").lower() else "scene"


def approved_paths():
    """The approved paintings, read from the judgment record.

    No torch, no CLIP: only the file names are needed, and a missing record is reported as a missing reference rather than
    silently switching the whole report to the full-size bounds.
    """
    if not JUDGE.is_file():
        return []
    try:
        rec = json.loads(JUDGE.read_text(encoding="utf-8-sig"))
    except Exception:
        return []
    out = []
    for a in rec.get("approved") or []:
        p = ROOT / str(a.get("file") or "")
        if a.get("file") and p.is_file():
            out.append(p)
    return out


def measure_image(im):
    """Every detector on a picture already in memory.

    `art_faults.measure` takes a path and opens the file, which would mean writing 97 resized copies to disk for every
    region size. The detectors themselves take an image, so they are called here directly.
    """
    out = {name: float(fn(im)) for name, fn in AF.DETECTORS.items()}
    out["clipHigh"], out["clipLow"] = AF.clipping(im)
    return out


def resized_bounds(paths, short, cache=None):
    """The house envelope for the approved paintings shrunk to the size the game shows.

    Each approved painting is resized to the region's short side and measured, and the 99th percentile of that class at
    that size becomes the bound. That is the honest fix for a scale-dependent detector: not a wider margin, but the same
    question asked of a picture at the same size. Results are cached per size, because one sweep shows several regions of
    the same size.
    """
    cache = {} if cache is None else cache
    if short in cache:
        return cache[short]
    vals = {}
    for p in paths:
        try:
            im = Image.open(p).convert("RGB")
        except Exception:
            continue
        w, h = im.size
        if min(w, h) <= short:
            continue  # already at or below the size shown; enlarging it would invent detail, not measure it
        scale = short / min(w, h)
        small = im.resize((max(8, round(w * scale)), max(8, round(h * scale))), Image.LANCZOS)
        for k, v in measure_image(small).items():
            vals.setdefault(art_class(p), {}).setdefault(k, []).append(v)
    table = {c: AF.bounds(v, q=0.99) for c, v in vals.items()}
    cache[short] = table
    return table


def surface_levels(paths):
    """The 99th percentile of the approved paintings' mean luminance, per class.

    A surface brighter than the brightest approved painting of its own kind is a brightness defect the house itself does
    not have, which is a different statement from "this is over the reporting level".
    """
    vals = {}
    for p in paths:
        try:
            vals.setdefault(art_class(p), []).append(luminance(p))
        except Exception:
            continue
    return {c: round(float(np.percentile(v, 99)), 4) for c, v in vals.items() if v}

# Mean relative luminance at which a region reads as a white background rather than a lit surface. WCAG relative
# luminance runs 0 (black) to 1 (white); 0.30 is roughly the sRGB value 0.58, the point where dark ink on it needs the
# large-text allowance to stay legible. It is a stated reporting level, not a threshold the pipeline acts on.
BRIGHT = 0.30

# The detectors where an absolute level means something on any material, so a breach is reported for every kind.
MATERIAL = ("clipHigh", "clipLow", "washout", "oversharp", "banding", "blockiness", "letterbox", "upscaleNearest")

# Diagnosis and correction in one language: the op named here is the one `art_next._correction` applies for that fault, so
# the studio does not tell a reviewer to "fix sharpness" while the retry stage does something else. A fault that no pixel op
# can clear says so, instead of naming a lever that would make the picture worse.
FAULT_FIX = {
    "oversharp": "soften: 0.45 frame + 0.55 gaussian 0.8",
    "halo": "soften: 0.45 frame + 0.55 gaussian 0.8",
    "washout": "grade down: x * (1 - 0.35 x^2)",
    "bloom": "grade down: x * (1 - 0.35 x^2)",
    "oversat": "desaturate to 0.62 of the colour distance",
    "flatness": "local contrast: unsharp r1.6 / 150% / threshold 2",
    "banding": "dither: +-1.2 levels, fixed seed",
    "blockiness": "median 3x3",
    "upscaleNearest": "median 3x3",
    "clipHigh": "no pixel op: repaint with a gentler exposure",
    "clipLow": "no pixel op: repaint with a lift in the shadows",
    "letterbox": "no pixel op: the frame is cropped; repaint at the target aspect",
    "brightSurface": "no pixel op: repaint darker, or move it out of the text",
}


def luminance(path):
    """Mean WCAG relative luminance of the region, computed on linear light rather than on sRGB bytes."""
    a = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64) / 255.0
    lin = np.where(a <= 0.03928, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    return round(float(0.2126 * lin[:, :, 0].mean() + 0.7152 * lin[:, :, 1].mean() + 0.0722 * lin[:, :, 2].mean()), 4)


def evaluate(path, bound, margin=1.0):
    """Every detector plus luminance and the breached bounds, for one art region."""
    values = AF.measure(path)
    values["luminance"] = luminance(path)
    return {"values": values, "breaches": AF.faults(values, bound, margin=margin)}


def resolve(shot, screens):
    """The record stores repository-relative paths. A test fixture stores them beside its own record."""
    p = Path(shot)
    if p.is_absolute():
        return p
    for base in (ROOT, screens.parent):
        if (base / p).is_file():
            return base / p
    return ROOT / p


def stop(why):
    print(why)
    raise SystemExit(2)


def rel(p):
    try:
        return str(Path(p).relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        return str(p)


def run(screens, record, out, margin=1.0, scale=1.0):
    """Measure every captured art region.

    `scale` is the device pixel ratio of the capture. A retina grid draws a 96 CSS px portrait at 192 pixels, and the
    detectors in that file are looking at pixels: judged at 192 px the region would be compared with a full-size painting,
    which is the same scale artefact the small-region envelope exists to remove. The size that decides the envelope is the
    size the player sees, so the class envelope is read at `short / scale` and the pixel size is kept for the record.
    """
    scale = float(scale or 1.0)
    if not (scale > 0):
        stop(f"--scale must be a positive device pixel ratio, not {scale}")
    screens, record, out = Path(screens), Path(record), Path(out)
    cal = approved_paths()
    levels = surface_levels(cal)
    size_cache = {}
    if not screens.is_file():
        stop(f"no screen capture record at {screens}; run ingame-art.js --screens=all first")
    if not record.is_file():
        stop(f"no house bounds in {record}")
    house = json.loads(record.read_text(encoding="utf-8-sig"))
    table = house.get("faultBounds") or {}
    classes = table.get("classes") if isinstance(table.get("classes"), dict) else None

    def bound_for(kind):
        """The envelope of the material on screen: a portrait is not judged by what a painted room reaches."""
        if classes:
            return classes.get("portrait" if kind == "portrait" else "scene") or {}
        return table

    bound = bound_for("painting")
    if not bound:
        stop(f"{record} has no faultBounds: the bounds are the house envelope and cannot be skipped")
    cap = json.loads(screens.read_text(encoding="utf-8-sig"))
    rows, missing = [], []
    for r in cap.get("rows") or []:
        shot = r.get("shot")
        if not shot:
            missing.append({"screen": r.get("screen"), "why": "no capture: " + str(r.get("selector"))})
            continue
        path = resolve(shot, screens)
        if not path.is_file():
            missing.append({"screen": r.get("screen"), "why": f"file gone: {shot}"})
            continue
        kind = r.get("kind") or "unknown"
        with Image.open(path) as im:
            short = min(im.size)
        # The size the player sees, not the number of pixels the screen used to draw it.
        css_short = max(1, int(round(short / scale)))
        small = css_short < MIN_SIDE
        cls = "portrait" if kind == "portrait" else "scene"
        # A small region is judged against approved paintings at its own size, and must pass the same margin the approval
        # path uses. A region too small to calibrate is shown with its readings and is not counted.
        calibrated = bool(cal) and css_short >= MIN_CALIBRATED
        if small and calibrated:
            bound = resized_bounds(cal, css_short, size_cache).get(cls) or bound_for(kind)
            bounds_from = f"approved paintings resized to {css_short} px"
            use_margin = max(margin, SMALL_MARGIN)
        else:
            bound = bound_for(kind)
            bounds_from = ("approved paintings at full size" if not small else
                           f"{css_short} px is below the {MIN_CALIBRATED} px calibration floor: class bound, not counted")
            use_margin = margin
        got = evaluate(path, bound, margin=use_margin)
        values, breaches = got["values"], got["breaches"]
        # Only painted material that could be measured counts. A vector diagram has no paint in it, so its readings stay in
        # `vectorOnly`: a flat grey plan is not a flat painting, and a diagram is not a banded sky.
        counted = kind in ("painting", "portrait") and (not small or calibrated)
        hard = {k: v for k, v in breaches.items() if k in MATERIAL} if counted else {}
        # A painted surface brighter than any approved painting of its class is the over-bright case this report exists to
        # name. Vector art is exempt: a white diagram is a diagram.
        level = levels.get(cls)
        surface = bool(level is not None and values["luminance"] > level)
        if surface and counted and "brightSurface" not in hard:
            hard["brightSurface"] = round(float(values["luminance"]) - float(level), 4)
        # How far over the bound, so a marginal reading is not read as a gross one. `flatness` is inverted: less detail
        # than the house is the fault, so its severity is bound over value.
        over = {}
        for k in hard:
            if k == "brightSurface":
                over[k] = round(float(values["luminance"]) / float(level), 2) if level else None
                continue
            b = bound.get(k)
            if not b:
                continue
            v = float(values.get(k, 0.0))
            over[k] = round((b / v) if (k == "flatness" and v > 0) else (v / b), 2)
        # The paintings a small region is drawn from are at full size, so they can be judged by the bounds directly.
        sources = []
        for s in (r.get("portraits") or [])[:3]:
            sp = ROOT / s
            if sp.is_file():
                v = AF.measure(sp)
                sources.append({"file": s, "short": min(Image.open(sp).size),
                                "oversharp": round(float(v.get("oversharp", 0)), 3),
                                "breaches": sorted(AF.faults(v, bound_for("portrait")))})
            else:
                sources.append({"file": s, "why": "file gone"})
        rows.append({"screen": r.get("screen"), "tab": r.get("tab"), "kind": kind, "selector": r.get("selector"),
                     "count": r.get("count"), "shot": shot, "full": r.get("full"),
                     "rect": r.get("rect"), "portraits": r.get("portraits") or [],
                     "luminance": values["luminance"], "bright": values["luminance"] > BRIGHT,
                     "short": short, "scale": scale, "cssShort": css_short,
                     "small": small, "calibrated": calibrated, "counted": counted, "sources": sources,
                     "boundsFrom": bounds_from, "margin": use_margin, "surfaceLevel": level, "surfaceBreach": surface,
                     "values": {k: round(v, 4) for k, v in values.items()},
                     "breaches": breaches,
                     # A bound from painted work applied to vector art measures the material, not a defect.
                     "vectorOnly": sorted(breaches) if kind == "vector" else [],
                     "material": sorted(hard), "over": over,
                     # What to do about each fault, in the retry stage's own words. A fault that no pixel op can clear is
                     # named as a repaint, so the report never asks for a correction that would damage the picture.
                     "advice": [{"fault": k, "fix": FAULT_FIX.get(k, "review: no known correction")} for k in sorted(hard)]})
    if missing:
        print(json.dumps({"missing": missing}, indent=1))
        raise SystemExit(2)
    judged = [r for r in rows if r["kind"] in ("painting", "portrait")]
    painted_breaches = sorted({k for r in judged for k in r["material"]})
    summary = {
        "screens": len(rows),
        "byKind": {k: sum(1 for r in rows if r["kind"] == k) for k in sorted({r["kind"] for r in rows})},
        "bounds": {"classes": classes} if classes else bound,
        "brightLevel": BRIGHT,
        "darkest": min(rows, key=lambda r: r["luminance"])["screen"] if rows else None,
        "brightest": max(rows, key=lambda r: r["luminance"])["screen"] if rows else None,
        "brightScreens": [{"screen": r["screen"], "luminance": r["luminance"]} for r in rows if r["bright"]],
        "clipHigh": [{"screen": r["screen"], "kind": r["kind"], "value": r["values"].get("clipHigh")}
                     for r in rows if "clipHigh" in r["breaches"]],
        "oversharp": [{"screen": r["screen"], "kind": r["kind"], "value": r["values"].get("oversharp")}
                      for r in rows if "oversharp" in r["breaches"]],
        "flatness": [{"screen": r["screen"], "kind": r["kind"], "value": r["values"].get("flatness")}
                     for r in rows if "flatness" in r["breaches"]],
        "paintedBreaches": painted_breaches,
        "surfaceLevel": levels,
        "surfaceMethod": ("99th percentile of the approved paintings' mean relative luminance, per class. A painted region "
                          "above it is brighter than the house already is; vector art is exempt."),
        "brightSurfaces": [{"screen": r["screen"], "kind": r["kind"], "luminance": r["luminance"],
                            "level": r["surfaceLevel"]} for r in rows if r["surfaceBreach"]],
        "smallRegions": [{"screen": r["screen"], "short": r["short"], "cssShort": r["cssShort"],
                          "scale": r["scale"], "boundsFrom": r["boundsFrom"],
                          "calibrated": r["calibrated"], "counted": r["counted"], "margin": r["margin"]}
                         for r in rows if r["small"]],
        "uncalibrated": [{"screen": r["screen"], "short": r["short"],
                          "why": f"below the {MIN_CALIBRATED} px calibration floor"} for r in rows if r["small"] and not r["calibrated"]],
        "sizeBounds": {str(k): {c: v for c, v in t.items()} for k, t in size_cache.items()},
        "sourceBreaches": {s["file"]: s["breaches"] for r in rows for s in r["sources"]
                           if s.get("breaches")},
        "worst": max(rows, key=lambda r: len(r["material"]))["screen"] if rows else None,
    }
    advice = {}
    for r in rows:
        for a in r["advice"]:
            advice[a["fault"]] = advice.get(a["fault"], 0) + 1
    summary["advice"] = dict(sorted(advice.items()))
    rec = {"schema": "republic.art.ingame-faults/1", "screens": rel(screens), "boundsFrom": rel(record),
           "scale": scale, "summary": summary, "rows": rows}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(rec, indent=1), encoding="utf-8")
    print(json.dumps({"wrote": rel(out), **summary}, indent=1))
    return rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--screens", default=str(SCREENS))
    ap.add_argument("--record", default=str(RECORD))
    ap.add_argument("--out", default=str(OUT))
    ap.add_argument("--margin", type=float, default=1.0)
    ap.add_argument("--scale", type=float, default=1.0,
                    help="device pixel ratio of the capture; the envelope is read at the CSS size")
    a = ap.parse_args()
    run(a.screens, a.record, a.out, margin=a.margin, scale=a.scale)
    return 0


if __name__ == "__main__":
    sys.exit(main())
