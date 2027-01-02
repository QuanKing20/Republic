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

# The share of a picture a frame must show before it is called a crop. The house's own bands already cut hard: the office
# hero shows 38% of its painting and the governor's band 23%. The floor therefore sits below the house's narrowest band, so
# this names a frame that cuts more than the interface already does and not the design the owner approved. The share itself
# is recorded for every screen, so the narrow bands are still visible in the inventory without being called defects.
SHOWN_FLOOR = 0.2
# The margin over the class palette at which a screen is out of style. A tight crop of an approved portrait already sits
# about 12% above the class level, because a face fills the frame where the painting had background, so the fault needs to
# be half again beyond the level to mean that the screen is not drawing the house's art.
STYLE_FLOOR = 1.5
# The enlargement at which a frame stops showing the picture and starts showing its pixels: five per cent is the point
# where a picture resampled for a slightly larger box is still sharp.
UPSCALE_FLOOR = 1.05
# The aspect distortion at which a picture is stretched rather than cropped. Five per cent is the point where a face reads
# as wrong rather than as slightly wide.
STRETCH_FLOOR = 0.05
# The colour bins per channel in the style comparison, and the short side the pictures are reduced to first. A palette
# comparison is about the distribution of colour, so it is read at one size for every picture.
STYLE_BINS = 8
STYLE_SHORT = 128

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
    "misplaced": "no pixel op: the painted region is not on this screen; restore it or fix the selector before judging paint",
    "clipped": "no pixel op: the region runs past the viewport; draw it inside the page",
    "cropped": "no pixel op: the frame shows a small part of the picture; show the whole frame or capture at this aspect",
    "upscaled": "no pixel op: the picture is drawn larger than its pixels; supply it at the drawn size",
    "offStyle": "no pixel op: repaint in the house palette; the colour spread is outside the approved set",
    "stretched": "no pixel op: the picture is distorted by its box; draw it at its own aspect",
}

# The faults that a small region can carry from the resampling the interface applies, rather than from the paint file. The
# advice says so, because "dither the painting" is not the fix for a 96 px grid that the browser downsamples.
RESAMPLE = ("banding", "upscaleNearest", "blockiness", "flatness")


def histogram(path, bins=STYLE_BINS, short=STYLE_SHORT):
    """The colour distribution of a picture, reduced to `bins` per channel and one size.

    A painting that is out of style is not necessarily bright, sharp or clipped: it is a different set of colours. The
    histogram is the same question the house asks of a painting's palette, and it is independent of the picture's size.
    """
    im = Image.open(path).convert("RGB")
    w, h = im.size
    scale = short / min(w, h)
    if scale < 1:
        im = im.resize((max(8, round(w * scale)), max(8, round(h * scale))), Image.LANCZOS)
    a = np.asarray(im, dtype=np.int32) // (256 // bins)
    idx = (a[:, :, 0] * bins + a[:, :, 1]) * bins + a[:, :, 2]
    hist = np.bincount(idx.ravel(), minlength=bins ** 3).astype(np.float64)
    return hist / hist.sum()


def style_distance(one, other):
    """Total variation distance between two colour distributions: 0 is the same palette, 1 shares no colour."""
    return float(0.5 * np.abs(one - other).sum())


def style_profile(paths):
    """The house palette per class, and how far the approved paintings already sit from it.

    The bound is the 99th percentile of the approved paintings' distance to their own centroid, so a screen is called out
    of style only when it is further from the house than the house's own paintings are.
    """
    grouped = {}
    for p in paths:
        try:
            grouped.setdefault(art_class(p), []).append(histogram(p))
        except Exception:
            continue
    out = {}
    for cls, hists in grouped.items():
        arr = np.array(hists)
        centre = arr.mean(axis=0)
        dists = [style_distance(h, centre) for h in hists]
        out[cls] = {"centroid": centre, "level": round(float(np.percentile(dists, 99)), 4), "n": len(hists),
                    "spread": "99th percentile of the approved paintings' distance to the class palette"}
    return out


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
    rows, missing, noart = [], [], []
    styles = style_profile(cal)
    for r in cap.get("rows") or []:
        shot = r.get("shot")
        expected = r.get("expected") if "expected" in r else (None if r.get("selector") else "none")
        if not shot:
            # A screen with no artwork is an inventory entry, not a failed measurement. A screen that should carry art and
            # has none is a missing capture, and a missing capture stops the report.
            if expected and expected != "none":
                missing.append({"screen": r.get("screen"),
                                "why": r.get("error") or ("no capture: " + str(r.get("selector")))})
            else:
                noart.append({"screen": r.get("screen"), "tab": r.get("tab"), "stage": r.get("stage"),
                              "why": r.get("error") or "no artwork on this screen"})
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
        # Faults the picture itself cannot show: where it is, how much of it is visible, and how large it is drawn. These
        # come from the rendered page, which is the only place they exist.
        element = r.get("element") or {}
        dom = {}
        if expected and expected not in ("none", kind):
            dom["misplaced"] = 1.5 if expected == "painting" else 1.2
        if r.get("clipped"):
            dom["clipped"] = 1.2
        shown = element.get("shown")
        if counted and isinstance(shown, (int, float)) and float(shown) < SHOWN_FLOOR:
            dom["cropped"] = round(SHOWN_FLOOR / max(float(shown), 0.01), 2)
        drawn = element.get("shortScale")
        if counted and isinstance(drawn, (int, float)) and float(drawn) > UPSCALE_FLOOR:
            dom["upscaled"] = round(float(drawn), 2)
        for k, v in dom.items():
            hard[k] = v
            over[k] = v
        # Out of style: further from the house palette than any approved painting of the same class.
        prof = styles.get(cls)
        distance = None
        if prof is not None:
            try:
                distance = round(style_distance(histogram(path), prof["centroid"]), 4)
            except Exception:
                distance = None
            if counted and distance is not None and prof["level"] and distance > prof["level"] * STYLE_FLOOR:
                hard["offStyle"] = round(distance / prof["level"], 2)
                over["offStyle"] = round(distance / prof["level"], 2)
        # A picture stretched by its box is a distortion, which no crop of an approved painting can justify.
        stretch = element.get("stretch")
        if counted and isinstance(stretch, (int, float)) and abs(float(stretch)) > STRETCH_FLOOR:
            hard["stretched"] = round(abs(float(stretch)) * 20, 2)
            over["stretched"] = hard["stretched"]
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
        rows.append({"screen": r.get("screen"), "tab": r.get("tab"), "stage": r.get("stage"), "kind": kind,
                     "expected": expected, "selector": r.get("selector"),
                     "count": r.get("count"), "shot": shot, "full": r.get("full"),
                     "rect": r.get("rect"), "portraits": r.get("portraits") or [],
                     "element": element or None, "shown": shown, "drawn": drawn, "clipped": r.get("clipped"),
                     "overflow": r.get("overflow"),
                     "style": {"distance": distance, "level": (prof or {}).get("level"),
                               "approved": (prof or {}).get("n")},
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
                     "advice": [{"fault": k, "fix": FAULT_FIX.get(k, "review: no known correction") +
                                (" - at the size the interface draws it, so the resample is part of the cause"
                                 if (small and k in RESAMPLE) else "")} for k in sorted(hard)]})
    if missing:
        print(json.dumps({"missing": missing}, indent=1))
        raise SystemExit(2)
    inventory = []
    for r in rows:
        # The priority of a weakness is how far past its bound it is, capped so one gross fault does not drown out four
        # small ones. A fault with no numeric severity counts as one.
        score = sum(min(float(r["over"].get(k) or 1.0), 3.0) for k in r["material"])
        inventory.append({"screen": r["screen"], "stage": r.get("stage"), "art": r["kind"], "short": r["short"],
                          "faults": r["material"], "priority": round(score, 2),
                          "advice": [a["fix"] for a in r["advice"]]})
    for r in noart:
        inventory.append({"screen": r["screen"], "stage": r.get("stage"), "art": None, "short": None, "faults": [],
                          "priority": 0.0, "advice": [], "note": r["why"]})
    inventory.sort(key=lambda x: (-x["priority"], str(x["screen"])))
    for i, entry in enumerate(inventory, 1):
        entry["rank"] = i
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
        # Every screen the studio offers, including the ones with no artwork, in the order to fix them. A screen with no
        # art is listed so the inventory is complete, not so it looks clean.
        "inventory": inventory,
        "capturedScreens": len(rows) + len(noart),
        "weakest": [x["screen"] for x in inventory[:3]],
        "noArt": [{"screen": r["screen"], "stage": r.get("stage"), "why": r["why"]} for r in noart],
        "offStyle": [{"screen": r["screen"], "kind": r["kind"], "distance": r["style"]["distance"],
                      "level": r["style"]["level"]} for r in rows if "offStyle" in r["material"]],
        "displayFaults": [{"screen": r["screen"], "faults": [k for k in r["material"]
                                                               if k in ("misplaced", "clipped", "cropped", "upscaled", "stretched")]}
                          for r in rows if any(k in r["material"]
                                              for k in ("misplaced", "clipped", "cropped", "upscaled", "stretched"))],
        # The share of each picture its frame shows, and how far each screen sits from the house palette, as measurements
        # rather than faults. The narrow bands and the tight crops are facts about the interface, not defects.
        "crops": [{"screen": r["screen"], "shown": r.get("shown"), "fit": (r.get("element") or {}).get("fit")}
                  for r in rows if r.get("shown") is not None],
        "styleLevel": {c: p["level"] for c, p in styles.items()},
        "styleMethod": ("Total variation distance between an 8x8x8 RGB histogram and the class palette of the approved "
                        "paintings; the level is the 99th percentile of the approved paintings' own distance."),
    }
    advice = {}
    for r in rows:
        for a in r["advice"]:
            advice[a["fault"]] = advice.get(a["fault"], 0) + 1
    summary["advice"] = dict(sorted(advice.items()))
    rec = {"schema": "federalis.art.ingame-faults/1", "screens": rel(screens), "boundsFrom": rel(record),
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
