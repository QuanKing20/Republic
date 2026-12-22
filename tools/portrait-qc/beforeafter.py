"""Before/after ladders: for each identity, row 1 = original runtime ladder, row 2 = candidate ladder, both in true age order.
usage: beforeafter.py out.jpg <old_dir> <new_dir> <pface.js> id [id ...] [--w 200]"""
import argparse, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from PIL import ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("old"); ap.add_argument("new"); ap.add_argument("pface"); ap.add_argument("ids", nargs="+"); ap.add_argument("--w", type=int, default=200)
a = ap.parse_args(); chron = chronology_map(a.pface); w = a.w; h = int(w * 1.25)
S = Image.new("RGB", (7 * w, 2 * len(a.ids) * h), (15, 15, 15))
for r, i in enumerate(a.ids):
    for k, d in enumerate((a.old, a.new)):
        for c, (band, l, p) in enumerate(band_files(i, chron, d)):
            ok = os.path.exists(p); im = load(p).resize((w, h), Image.LANCZOS) if ok else Image.new("RGB", (w, h), (70, 0, 0))
            dr = ImageDraw.Draw(im); dr.rectangle((0, 0, w, 13), fill=(0, 0, 0))
            dr.text((3, 2), f"{'OLD' if k == 0 else 'NEW'} {i[-5:]} {band} [{l}] {sha256(p)[:5] if ok else ''}", fill=(255, 255, 0) if k else (160, 220, 255))
            S.paste(im, (c * w, (2 * r + k) * h))
S.save(a.out, quality=88)
