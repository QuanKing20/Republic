"""Measure WebP quality 90/95 against lossless PNG masters.

    python tools/art/webp-check.py qa-report/art/sdxl [--json=qa-report/art/webp.json]

For each master this reports the PNG size, the WebP size at the master's own
resolution and at a display size (960 px wide), and PSNR against the master, so
the encoding decision rests on measured fidelity instead of file size alone.
Approved production assets are never rewritten: the script only writes into the
report folder.
"""
import argparse
import io
import json
import os
import sys

import numpy as np
from PIL import Image


def psnr(a, b):
    a, b = np.asarray(a, np.float64), np.asarray(b, np.float64)
    if a.shape != b.shape:
        return None
    mse = float(((a - b) ** 2).mean())
    return None if mse == 0 else round(10 * np.log10(255.0 ** 2 / mse), 2)


def encode(im, quality):
    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=quality, method=6)
    return buf.getvalue()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--json")
    ap.add_argument("--display-width", type=int, default=960)
    a = ap.parse_args()
    rows = []
    for name in sorted(n for n in os.listdir(a.folder) if n.lower().endswith(".png")):
        path = os.path.join(a.folder, name)
        master = Image.open(path).convert("RGB")
        row = {"file": name, "size": list(master.size), "png_bytes": os.path.getsize(path), "encodings": []}
        for width in (master.size[0], a.display_width):
            if width > master.size[0]:
                continue
            img = master if width == master.size[0] else master.resize(
                (width, round(master.size[1] * width / master.size[0])), Image.LANCZOS)
            for q in (90, 95):
                data = encode(img, q)
                back = Image.open(io.BytesIO(data)).convert("RGB")
                row["encodings"].append({
                    "width": width, "quality": q, "webp_bytes": len(data),
                    "ratio": round(len(data) / row["png_bytes"], 4),
                    "psnr": psnr(img, back),
                })
        rows.append(row)
    best = {"q90_960": [], "q95_960": []}
    for r in rows:
        for e in r["encodings"]:
            if e["width"] == a.display_width:
                best[f"q{e['quality']}_960"].append((e["webp_bytes"], e["psnr"]))
    summary = {}
    for k, vals in best.items():
        if vals:
            summary[k] = {"mean_kb": round(sum(v[0] for v in vals) / len(vals) / 1024, 1),
                          "min_psnr": min(v[1] for v in vals if v[1] is not None)}
    report = {"folder": a.folder, "display_width": a.display_width, "rows": rows, "summary": summary,
              "note": "Approved assets are not re-encoded; this measures the option only."}
    if a.json:
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=1)
    print(json.dumps(summary, indent=1))
    for r in rows[:3]:
        print(r["file"], r["size"], r["png_bytes"], [(e["width"], e["quality"], e["webp_bytes"], e["psnr"]) for e in r["encodings"]])
    return 0


if __name__ == "__main__":
    sys.exit(main())
