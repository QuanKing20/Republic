"""Seven-age ladder sheets: one row per identity, columns in TRUE age order (from pface.js), headed with band, letter and hash prefix.
usage: ladder.py out.jpg <dir>:<id> [<dir>:<id> ...]  [--w 280]"""
import argparse, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from PIL import ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("items", nargs="+"); ap.add_argument("--w", type=int, default=280); ap.add_argument("--pface", default=PFACE)
a = ap.parse_args(); chron = chronology_map(a.pface); w = a.w; h = int(w * 1.25)
S = Image.new("RGB", (7 * w, len(a.items) * h), (15, 15, 15))
for r, it in enumerate(a.items):
    d, i = it.rsplit(":", 1)
    for c, (band, l, p) in enumerate(band_files(i, chron, d)):
        im = load(p).resize((w, h), Image.LANCZOS) if os.path.exists(p) else Image.new("RGB", (w, h), (70, 0, 0))
        dr = ImageDraw.Draw(im); dr.rectangle((0, 0, w, 14), fill=(0, 0, 0)); dr.text((3, 2), f"{i} {band} [{l}] {sha256(p)[:6] if os.path.exists(p) else 'MISSING'}", fill=(255, 255, 0))
        S.paste(im, (c * w, r * h))
S.save(a.out, quality=88)
