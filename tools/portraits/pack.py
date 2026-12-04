"""Convert rendered portrait PNGs to small WebP files for the game. Usage: python3 pack.py <png_dir> <out_dir> [width=320]"""
import sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 320
os.makedirs(out, exist_ok=True); n = 0
for f in sorted(os.listdir(src)):
    if not f.endswith(".png"): continue
    d = os.path.join(out, f[:-4] + ".webp")
    if os.path.exists(d) and os.path.getmtime(d) >= os.path.getmtime(os.path.join(src, f)): continue
    im = Image.open(os.path.join(src, f)).convert("RGBA"); h = round(im.height * W / im.width)
    im.resize((W, h), Image.LANCZOS).save(d, "WEBP", quality=82, method=6); n += 1
print("packed", n, "files;", sum(os.path.getsize(os.path.join(out, x)) for x in os.listdir(out)) // 1024, "KB total")
