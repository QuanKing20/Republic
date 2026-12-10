#!/usr/bin/env python3
"""Make 640px JPEG copies of the held-out captures for the local Qwen run.

This is preparation, not a second capture: every JPEG is a resized copy of a committed PNG.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
L2 = ROOT / "qa-report" / "art-critic" / "l2"
INST = ROOT / "qa-report" / "art-critic" / "institutional"
OUT = L2 / "qwen-heldout"

FILES = {
    "l2-pres-21-1440": L2 / "l2-pres-21-1440.png",
    "l2-gov-21-1440": L2 / "l2-gov-21-1440.png",
    "l2-obs-21-1440": L2 / "l2-obs-21-1440.png",
    "l2-pres-21-1920": L2 / "l2-pres-21-1920.png",
    "institutional-executive-generic-1440": INST / "institutional-institutional-executive-generic-1440.png",
    "institutional-courts-1440": INST / "institutional-institutional-courts-1440.png",
    "institutional-news-1440": INST / "institutional-institutional-news-1440.png",
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    made = []
    for name, src in FILES.items():
        if not src.exists():
            raise SystemExit("missing capture: " + str(src))
        im = Image.open(src).convert("RGB")
        w = 640
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(OUT / (name + ".jpg"), quality=82)
        made.append(name)
    print({"dir": str(OUT), "images": made})


if __name__ == "__main__":
    main()
