"""CH53 contact sheets from docs/ch53/screenshots. Run with pillow: python tools/qa/ch53/contact-sheet.py"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SHOTS = ROOT / "docs" / "ch53" / "screenshots"
OUT = ROOT / "docs" / "ch53"
SIZES = ["1280x720", "1440x900", "1920x1080", "2560x1600"]
MODES = ["baseline", "A", "B", "C"]

def font(sz):
    for p in [r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"]:
        try:
            return ImageFont.truetype(p, sz)
        except Exception:
            pass
    return ImageFont.load_default()

def sheet(items, cols, tw, th, out, title):
    rows = (len(items) + cols - 1) // cols
    pad, lab = 14, 28
    W = cols * (tw + pad) + pad
    H = 54 + rows * (th + lab + pad) + pad
    im = Image.new("RGB", (W, H), (12, 17, 24))
    dr = ImageDraw.Draw(im)
    dr.text((pad, 14), title, fill=(244, 205, 133), font=font(22))
    f = font(14)
    for i, (label, path) in enumerate(items):
        if not path.exists():
            continue
        x = pad + (i % cols) * (tw + pad)
        y = 54 + (i // cols) * (th + lab + pad)
        t = Image.open(path).convert("RGB")
        t.thumbnail((tw, th), Image.LANCZOS)
        ox = x + (tw - t.width) // 2
        oy = y + (th - t.height) // 2
        im.paste(t, (ox, oy))
        dr.text((x, y + th + 5), label, fill=(227, 219, 205), font=f)
    im.save(out, quality=88)
    print("wrote", out, im.size)

for state in ["sparse", "rich"]:
    items = []
    for sz in SIZES:
        for mode in MODES:
            items.append((f"{state} · {mode} · {sz}", SHOTS / f"{state}-{mode}-{sz}.jpg"))
    sheet(items, 4, 480, 300, OUT / f"contact-{state}.jpg", f"CH53 People redesign — {state} state · four desktop sizes")

items = []
for state in ["sparse", "rich"]:
    for mode in MODES:
        items.append((f"{state} · {mode} · 1440x900", SHOTS / f"{state}-{mode}-1440x900.jpg"))
sheet(items, 4, 480, 300, OUT / "contact-1440.jpg", "CH53 People redesign — matched 1440x900 comparison")

extras = sorted(SHOTS.glob("*-1440x900.jpg"))
extra_items = [(p.stem.replace("-1440x900", ""), p) for p in extras if any(k in p.stem for k in ["-empty-", "-former-", "-modal-"])]
if extra_items:
    sheet(extra_items, 3, 480, 300, OUT / "contact-extras.jpg", "CH53 empty states, Former & candidates and modal dossier")
