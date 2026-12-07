"""Derive ControlNet control images from a reference artwork.

    python tools/art/make-controls.py assets/scenes/president-office.webp \
        --out=<ComfyUI>/input/republic-ref --size=1024x576

Writes `reference.png` (the IP-Adapter reference, resized to the target frame),
`canny.png` (OpenCV Canny at 100/200 thresholds) and `depth.png` (DPT-Hybrid
MiDaS via transformers). The depth model is downloaded from Hugging Face by
transformers on first use; nothing else is installed.
"""
import argparse
import os

import cv2
import numpy as np
from PIL import Image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("reference")
    ap.add_argument("--out", required=True)
    ap.add_argument("--size", default="1024x576")
    a = ap.parse_args()
    w, h = (int(v) for v in a.size.lower().split("x"))
    os.makedirs(a.out, exist_ok=True)

    src = Image.open(a.reference).convert("RGB")
    # Cover-crop to the generation frame so the reference and control maps share
    # one composition.
    scale = max(w / src.width, h / src.height)
    rw, rh = round(src.width * scale), round(src.height * scale)
    resized = src.resize((rw, rh), Image.LANCZOS)
    left, top = (rw - w) // 2, (rh - h) // 2
    frame = resized.crop((left, top, left + w, top + h))
    frame.save(os.path.join(a.out, "reference.png"))

    gray = cv2.cvtColor(np.array(frame), cv2.COLOR_RGB2GRAY)
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 1.4), 100, 200)
    cv2.imwrite(os.path.join(a.out, "canny.png"), edges)

    from transformers import pipeline
    depth = pipeline("depth-estimation", model="Intel/dpt-hybrid-midas")
    result = depth(frame)
    # The pipeline returns a PIL depth map already normalised to 0-255.
    result["depth"].convert("L").resize((w, h)).save(os.path.join(a.out, "depth.png"))
    print("wrote reference.png, canny.png, depth.png to", a.out)


if __name__ == "__main__":
    main()
