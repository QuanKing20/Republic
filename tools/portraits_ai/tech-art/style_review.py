#!/usr/bin/env python3
"""Hash and describe candidate style-reference images for the portrait factory.

No generation, no downloads, no asset changes. The references are review
candidates only and are explicitly not owner-approved. The review notes record
what the agent observed when viewing the candidate images; they are not a
substitute for named human/owner acceptance.
"""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image
import numpy as np

NOTES = {
    "style-swatch.jpg": {
        "origin": "origin/art-review/local-gpu:review-v3/style-swatch.jpg",
        "role": "palette/texture swatch (candidate only)",
        "suitability": "unsuitable as the sole style reference: it contains colour/texture swatches only, with no face, pose, lighting or framing to guide a portrait model.",
    },
    "new-cast-1.jpg": {
        "origin": "origin/art-review/local-gpu:review-v4/new-cast-1.jpg",
        "role": "six-portrait painted cast sheet (candidate only)",
        "suitability": "useful candidate direction: painted brushwork, warm textured backgrounds, varied ages/wardrobe/poses, clear faces; still unreviewed and not owner-approved.",
    },
    "batch-01-cast-01.jpg": {
        "origin": "local source D:/Documents/Republic/Portrait-Lab-Factory/batch-01/sheets/cast-01.jpg",
        "role": "existing factory contact sheet, 3 identities x 5 stages (review context)",
        "suitability": "closer to the review-v4 warm painterly candidate than batch-09: muted warm backdrop, visible age progression and identity continuity; some stages carry REVIEW flags and are not accepted.",
    },
    "batch-09-cast-01.jpg": {
        "origin": "local source D:/Documents/Republic/Portrait-Lab-Factory-V6/batch-09/sheets/cast-01.jpg",
        "role": "existing factory V6 contact sheet, 3 identities x 5 stages (review context)",
        "suitability": "less close to the warm review-v4 candidate: neutral flat grey studio-backdrop look and smoother rendering; useful as a contrast sample, not a style reference to freeze.",
    },
}


def stats(path):
    blob = path.read_bytes()
    with Image.open(path) as im:
        fmt, size, mode = im.format, im.size, im.mode
        arr = np.asarray(im.convert("RGB").resize((128, 128)), dtype=np.float32) / 255.0
    mean = arr.mean(axis=(0, 1))
    mx = arr.max(axis=2)
    mn = arr.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0).mean()
    return {
        "sha256": hashlib.sha256(blob).hexdigest(),
        "bytes": len(blob),
        "format": fmt,
        "width": size[0],
        "height": size[1],
        "mode": mode,
        "mean_rgb": [round(float(x), 3) for x in mean],
        "mean_saturation": round(float(sat), 3),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", type=Path, default=Path("docs/tech-art/style-references"))
    ap.add_argument("--out", type=Path, default=Path("docs/tech-art/style-reference-review.json"))
    args = ap.parse_args()
    refs = []
    for name, note in NOTES.items():
        p = args.dir / name
        item = {"file": "docs/tech-art/style-references/" + name, "present": p.exists()}
        if p.exists():
            item.update(stats(p))
            item.update(note)
        refs.append(item)
    report = {
        "schema": "republic-tech-art-style-review/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "tool": "tools/portraits_ai/tech-art/style_review.py",
        "review_status": "agent visual observation only; no owner or named human approval",
        "owner_approved_style_reference_present": False,
        "conclusion": "No owner-approved style reference was found. The palette-only swatch is insufficient alone; review-v4 new-cast-1 is the best available candidate painted portrait reference, supported by batch-01 context and contrasted by batch-09. Freeze a named owner-approved reference set before scaling generation. Zero generated or existing candidate art is marked accepted.",
        "references": refs,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
