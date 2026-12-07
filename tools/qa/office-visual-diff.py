"""Compare two Office capture folders image by image.

Byte-hash equality is too strict for a screenshot regression gate: the same
revision can differ by a few anti-aliased pixels between browser launches.
This compares pixels instead and reports, per view: mean absolute error,
the share of pixels that changed at all, and the share that changed strongly.

    python tools/qa/office-visual-diff.py BEFORE_DIR AFTER_DIR [--limit-mae=2]
           [--limit-changed=0.005] [--limit-strong=0.0005] [--json=FILE]

Exit code 1 when any pair exceeds a limit or a file is missing on either side.
"""
import argparse
import json
import os
import sys

import numpy as np
from PIL import Image


def load(path):
    with Image.open(path) as im:
        return np.asarray(im.convert("RGB"), dtype=np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("before")
    ap.add_argument("after")
    ap.add_argument("--limit-mae", type=float, default=2.0)
    ap.add_argument("--limit-changed", type=float, default=0.005)
    ap.add_argument("--limit-strong", type=float, default=0.0005)
    ap.add_argument("--json")
    a = ap.parse_args()

    names = sorted(n for n in os.listdir(a.before) if n.endswith(".png"))
    rows, failures = [], []
    for name in names:
        other = os.path.join(a.after, name)
        if not os.path.exists(other):
            failures.append({"file": name, "reason": "missing in after"})
            continue
        x, y = load(os.path.join(a.before, name)), load(other)
        if x.shape != y.shape:
            failures.append({"file": name, "reason": f"size {x.shape[::-1]} -> {y.shape[::-1]}"})
            continue
        d = np.abs(x - y).mean(axis=2)
        mae = float(d.mean())
        changed = float((d > 4).mean())
        strong = float((d > 32).mean())
        row = {"file": name, "mae": round(mae, 4), "changed": round(changed, 6), "strong": round(strong, 6)}
        rows.append(row)
        if mae > a.limit_mae or changed > a.limit_changed or strong > a.limit_strong:
            failures.append(row)
    extra = sorted(n for n in os.listdir(a.after) if n.endswith(".png") and n not in names)
    for name in extra:
        failures.append({"file": name, "reason": "not in before"})

    report = {"before": a.before, "after": a.after, "compared": len(rows),
              "limits": {"mae": a.limit_mae, "changed": a.limit_changed, "strong": a.limit_strong},
              "worst": sorted(rows, key=lambda r: -r["mae"])[:8], "failures": failures}
    if a.json:
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=1)
    print(json.dumps(report, indent=1))
    if failures:
        print(f"FAIL: {len(failures)} of {len(names) + len(extra)} views differ beyond the limits", file=sys.stderr)
        return 1
    print(f"OK: {len(rows)} views within limits (worst MAE {report['worst'][0]['mae'] if rows else 0})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
