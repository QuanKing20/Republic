"""CH57 portrait contact sheets: original 100, new accepted identities with all five age stages,
combined anchor catalog and top near-pair check. Run: python tools/qa/ch57/portrait-sheets.py
Outputs into docs/ch57/.
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json, re
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / "docs" / "ch57"; OUT.mkdir(parents=True, exist_ok=True)
base_dir = ROOT / "assets" / "portraits"
new_dir = HERE / "portraits"
cat = json.loads((HERE / "catalog-v2.json").read_text(encoding="utf8"))
base_ids = re.findall(r'"i":"([^"]+)"', (base_dir / "index.js").read_text(encoding="utf8"))
new_ids = [e["i"] for e in cat["added"]]
STAGES = "abcde"

def font(sz):
    for p in [r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"]:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()

def path_for(i, stage="b"):
    for d in (new_dir, base_dir):
        p = d / f"{i}{stage}.webp"
        if p.exists(): return p
    return base_dir / f"{i}{stage}.webp"

def grid(items, cols, tw, th, out, title, sub=""):
    pad, lab, top = 12, 24, 60
    rows = (len(items) + cols - 1) // cols
    W = pad + cols * (tw + pad); H = top + rows * (th + lab + pad)
    sheet = Image.new("RGB", (W, H), (20, 17, 14)); d = ImageDraw.Draw(sheet)
    d.text((pad, 10), title, fill=(244, 205, 133), font=font(20))
    if sub: d.text((pad, 36), sub, fill=(196, 184, 166), font=font(12))
    f = font(12)
    for k, (label, p) in enumerate(items):
        x = pad + (k % cols) * (tw + pad); y = top + (k // cols) * (th + lab + pad)
        try:
            im = Image.open(p).convert("RGB"); im.thumbnail((tw, th), Image.LANCZOS)
        except Exception:
            im = Image.new("RGB", (tw, th), (50, 40, 35))
        sheet.paste(im, (x + (tw - im.width) // 2, y))
        d.text((x, y + th + 4), label, fill=(227, 219, 205), font=f)
    sheet.save(out, quality=88)
    print("wrote", out, sheet.size)

# Original 100 anchors
items = [(i, path_for(i, "a" if (base_dir / f"{i}a.webp").exists() else "b")) for i in base_ids]
per = 25
for page in range(0, len(items), per):
    grid(items[page:page + per], 5, 150, 188, OUT / f"catalog-original-{page // per + 1}.jpg",
         f"Original painted catalog · {len(base_ids)} identities · anchors {page + 1}–{min(page + per, len(items))}",
         "Frozen base pool (v1). Existing IDs, files and picks are unchanged.")

# New identities, all five stages
items = []
for i in new_ids:
    for st in STAGES:
        items.append((f"{i} · stage {st}", path_for(i, st)))
per = 15
for page in range(0, len(items), per):
    grid(items[page:page + per], 5, 150, 188, OUT / f"catalog-new-{page // per + 1}.jpg",
         f"CH57 catalog v2 additions · {len(new_ids)} identities × 5 age stages ({page + 1}–{min(page + per, len(items))})",
         "New append-only IDs (cast301–cast312). Author review pending; independent review and owner selection required.")

# New anchors row
grid([(i, path_for(i)) for i in new_ids], 6, 170, 212, OUT / "catalog-new-anchors.jpg",
     f"CH57 new identities at anchor age 42 · {len(new_ids)} added to catalog v2", "Pilot artwork: not merged into production.")

# Combined catalog anchors
allids = base_ids + new_ids
for page in range(0, len(allids), 24):
    chunk = allids[page:page + 24]
    grid([(i, path_for(i)) for i in chunk], 6, 130, 162, OUT / f"catalog-all-{page // 24 + 1}.jpg",
         f"Catalog v2 pool · {len(allids)} identities · anchors {page + 1}–{min(page + 24, len(allids))}",
         "Original 100 plus 12 CH57 additions; default-off package only.")

# Near pairs sheet (top 12 from near-pairs.json)
np_path = HERE / "near-pairs.json"
if np_path.exists():
    pairs = json.loads(np_path.read_text(encoding="utf8"))[:12]
    W, H = 160, 200
    sheet = Image.new("RGB", (W * 4 + 30, H * 6 + 80), (15, 20, 28)); d = ImageDraw.Draw(sheet)
    d.text((12, 10), "CH57 near-pair research check · top 12 closest pairs (32x40 face-crop MAE)", fill=(244, 205, 133), font=font(18))
    d.text((12, 36), "Original 100 + 12 additions. Perceptual research aid only, not identity verification.", fill=(196, 184, 166), font=font(12))
    for k, p in enumerate(pairs):
        x = 10 + (k % 2) * (W * 2 + 10); y = 64 + (k // 2) * H
        for j, i in enumerate([p["a"], p["b"]]):
            im = Image.open(path_for(i)).convert("RGB"); im.thumbnail((W, H), Image.LANCZOS)
            sheet.paste(im, (x + j * W + (W - im.width) // 2, y))
        d.text((x + 4, y + H - 16), f'{p["a"]} / {p["b"]}  MAE {p["mae"]}  corr {p["corr"]}', fill=(244, 205, 133), font=font(11))
    sheet.save(OUT / "near-pairs.jpg", quality=86)
    print("wrote", OUT / "near-pairs.jpg", sheet.size)
