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
OUT = ROOT / "QA" / "screenshots" / "art-next" / "ingame-faults.json"

# The detectors were calibrated on paintings 640 to 1024 px on the short side. A region shown at 96 px is a different
# measurement: the fixed 2 px blur inside `oversharp` is relatively much wider on a small crop, so the ratio rises for
# reasons that have nothing to do with paint. Below this short side the region is measured and shown, but its breach is
# not counted as material, and the source portrait it draws from is judged instead.
MIN_SIDE = 160

# Mean relative luminance at which a region reads as a white background rather than a lit surface. WCAG relative
# luminance runs 0 (black) to 1 (white); 0.30 is roughly the sRGB value 0.58, the point where dark ink on it needs the
# large-text allowance to stay legible. It is a stated reporting level, not a threshold the pipeline acts on.
BRIGHT = 0.30

# The detectors where an absolute level means something on any material, so a breach is reported for every kind.
MATERIAL = ("clipHigh", "clipLow", "washout", "oversharp", "banding", "blockiness", "letterbox", "upscaleNearest")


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


def run(screens, record, out, margin=1.0):
    screens, record, out = Path(screens), Path(record), Path(out)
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
        bound = bound_for(kind)
        got = evaluate(path, bound, margin=margin)
        values, breaches = got["values"], got["breaches"]
        with Image.open(path) as im:
            short = min(im.size)
        small = short < MIN_SIDE
        hard = {} if small else {k: v for k, v in breaches.items() if k in MATERIAL}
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
                     "short": short, "tooSmall": small, "sources": sources,
                     "values": {k: round(v, 4) for k, v in values.items()},
                     "breaches": breaches,
                     # A bound from painted work applied to vector art measures the material, not a defect.
                     "vectorOnly": sorted(breaches) if kind == "vector" else [],
                     "material": sorted(hard)})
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
        "tooSmall": [{"screen": r["screen"], "short": r["short"], "note": "region measured, not counted as material"}
                    for r in rows if r["tooSmall"]],
        "sourceBreaches": {s["file"]: s["breaches"] for r in rows for s in r["sources"]
                           if s.get("breaches")},
        "worst": max(rows, key=lambda r: len(r["material"]))["screen"] if rows else None,
    }
    rec = {"schema": "republic.art.ingame-faults/1", "screens": rel(screens), "boundsFrom": rel(record),
           "summary": summary, "rows": rows}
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
    a = ap.parse_args()
    run(a.screens, a.record, a.out, margin=a.margin)
    return 0


if __name__ == "__main__":
    sys.exit(main())
