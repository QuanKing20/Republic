"""Objective style/detail metrics for generated scenes.

    python tools/art/style-metrics.py --reference assets/scenes/president-office.webp \
        --reference assets/scenes/citizen-office.webp --group sdxl=qa-report/art/sdxl ...

Reports colourfulness (Hasler-Süsstrunk), mean luminance, contrast and an edge
density proxy, plus the distance of each group's means from the reference means.
These are screening measurements, not a judgement of artistic quality.
"""
import argparse
import glob
import json
import os

import numpy as np
from PIL import Image


def metrics(path):
    with Image.open(path) as im:
        a = np.asarray(im.convert("RGB"), dtype=np.float64)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    rg, yb = r - g, 0.5 * (r + g) - b
    colorful = float(np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2))
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    # Edge density: share of pixels whose gradient exceeds a fixed threshold.
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    edge = float(((gx + gy) > 18).mean())
    return {"colorfulness": round(colorful, 2), "luminance": round(float(lum.mean()), 2),
            "contrast": round(float(lum.std()), 2), "edge_density": round(edge, 5)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--reference", action="append", default=[])
    ap.add_argument("--group", action="append", default=[], help="name=folder")
    ap.add_argument("--json")
    a = ap.parse_args()

    refs = [metrics(p) for p in a.reference]
    ref_mean = {k: float(np.mean([r[k] for r in refs])) for k in refs[0]} if refs else {}
    out = {"references": [{"file": os.path.basename(p), **m} for p, m in zip(a.reference, refs)],
           "reference_mean": ref_mean, "groups": []}
    for spec in a.group:
        name, folder = spec.split("=", 1)
        rows = []
        for path in sorted(glob.glob(os.path.join(folder, "*.png"))):
            if os.path.basename(path).split("-")[-1] == "999.png":
                continue  # warm-up frame
            rows.append({"file": os.path.basename(path), **metrics(path)})
        keys = [k for k, v in rows[0].items() if isinstance(v, (int, float))] if rows else []
        mean = {k: round(float(np.mean([r[k] for r in rows])), 2) for k in keys} if rows else {}
        dist = round(float(np.sqrt(sum((mean[k] - ref_mean[k]) ** 2 for k in mean))), 2) if mean and ref_mean else None
        out["groups"].append({"name": name, "images": len(rows), "mean": mean, "distance_from_reference": dist, "rows": rows})
        print(f"{name:18} n={len(rows):2}  colorfulness {mean.get('colorfulness')}  luminance {mean.get('luminance')}  contrast {mean.get('contrast')}  edges {mean.get('edge_density')}  dist {dist}")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump(out, fh, indent=1)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
