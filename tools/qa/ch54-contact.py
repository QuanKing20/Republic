# Builds per-scenario contact sheets (Original, A, B, C at 1440x900) from the ch54-shots.js output folder.
# Usage: python3 tools/qa/ch54-contact.py qa/ch54
import sys, os
from PIL import Image, ImageDraw
d = sys.argv[1] if len(sys.argv) > 1 else "qa/ch54"
for sc in ["sparse", "mid", "governor", "former", "president-race"]:
    for t in ["Elections", "Office"]:
        ims = [Image.open(f"{d}/{sc}-{t}-{v}-1440.jpg") for v in range(4)]
        w, h = ims[0].size; tw, th = w // 2, h // 2
        sheet = Image.new("RGB", (tw * 2 + 30, th * 2 + 30), (20, 20, 20))
        for i, im in enumerate(ims):
            im = im.resize((tw, th), Image.LANCZOS); g = ImageDraw.Draw(im); g.rectangle([0, 0, 120, 22], fill=(0, 0, 0))
            g.text((6, 5), f"{t}: {['Original','A','B','C'][i]}", fill=(255, 220, 120))
            sheet.paste(im, (10 + (i % 2) * (tw + 10), 10 + (i // 2) * (th + 10)))
        sheet.save(f"{d}/contact-{sc}-{t}.jpg", quality=80)
