"""Contact sheets in true age order: row 1 = runtime original (if any), row 2 = candidate."""
import argparse, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from PIL import ImageDraw


def sheet(ident, cand_dir, out, h=360, base_dir=RUNTIME):
    chron = chronology_map()
    rows = []
    for d in (base_dir, cand_dir):
        row = []
        for band, l, p in band_files(ident, chron, d):
            if os.path.exists(p):
                im = load(p); im = im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
            else:
                im = Image.new("RGB", (int(h * .8), h), (60, 60, 60))
            ImageDraw.Draw(im).text((6, 6), f"{band} [{l}] {os.path.basename(p)[:-5]}", fill=(255, 255, 0))
            row.append(im)
        rows.append(row)
    W = max(sum(i.width for i in r) for r in rows)
    S = Image.new("RGB", (W, h * 2), (20, 20, 20))
    for ri, r in enumerate(rows):
        x = 0
        for im in r:
            S.paste(im, (x, ri * h)); x += im.width
    S.save(out, quality=88)


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("ident"); a.add_argument("cand_dir"); a.add_argument("out"); a.add_argument("--h", type=int, default=360)
    x = a.parse_args(); sheet(x.ident, x.cand_dir, x.out, x.h)
