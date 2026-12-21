"""Build review contact sheets for the CH120 portrait factory.

  python sheets.py <repo_root> <lane_dir> <queue.json>

Writes JPG review sheets under <lane_dir>/review/: per-identity seven-stage
strips, grouped four-identity sheets and the master contact sheet.
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

AGES = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}


def font(size=14):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/arial.ttf", size)
    except Exception:
        return ImageFont.load_default()


def fit(im, w, h):
    im = im.convert("RGB")
    im.thumbnail((w, h))
    canvas = Image.new("RGB", (w, h), (20, 20, 24))
    canvas.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    return canvas


def main():
    lane, q = Path(sys.argv[2]).resolve(), json.loads(Path(sys.argv[3]).read_text())
    rev = lane / "review"
    (rev / "new").mkdir(parents=True, exist_ok=True)
    f_small, f_lbl = font(13), font(15)
    cw, ch, lh = 180, 225, 20
    master = Image.new("RGB", (7 * cw, len(q["new"]) * (ch + lh)), (22, 22, 26))
    draw = ImageDraw.Draw(master)
    for row, ent in enumerate(q["new"]):
        eid = ent["entry"]["i"]
        strip = Image.new("RGB", (7 * 250, 320 + 26), (22, 22, 26))
        ds = ImageDraw.Draw(strip)
        for col, st in enumerate("abcdefg"):
            src = lane / "art/studio" / f"{eid}{st}.webp"
            if not src.exists():
                continue
            im = Image.open(src)
            master.paste(fit(im, cw - 6, ch - 4), (col * cw + 3, row * (ch + lh) + 2))
            draw.text((col * cw + 6, row * (ch + lh) + ch - 2), f"{eid}{st}  age {AGES[st]}", fill=(230, 226, 214), font=f_small)
            strip.paste(fit(im, 242, 305), (col * 250 + 4, 4))
            ds.text((col * 250 + 8, 310), f"{eid}{st}  target age {AGES[st]}", fill=(230, 226, 214), font=f_lbl)
        strip.save(rev / "new" / f"{eid}.jpg", quality=91)
    master.save(rev / "new-identities.jpg", quality=89)
    new_ids = [ent["entry"]["i"] for ent in q["new"]]
    gw, gh2, lh2 = 260, 325, 24
    for page in range(0, len(new_ids), 4):
        chunk = new_ids[page:page + 4]
        sheet = Image.new("RGB", (7 * gw + 8, len(chunk) * (gh2 + lh2) + 34), (22, 22, 26))
        d = ImageDraw.Draw(sheet)
        d.text((8, 7), "new identities: seven chronological stages a-g (target ages 22 28 38 48 60 70 85)", fill=(255, 230, 180), font=f_lbl)
        for r, eid in enumerate(chunk):
            for c, st in enumerate("abcdefg"):
                src = lane / "art/studio" / f"{eid}{st}.webp"
                if not src.exists():
                    continue
                im = Image.open(src)
                x, y = 4 + c * gw, 34 + r * (gh2 + lh2)
                sheet.paste(fit(im, gw - 6, gh2 - 4), (x, y))
                d.text((x + 4, y + gh2 - 2), f"{eid}{st}  target age {AGES[st]}", fill=(230, 226, 214), font=f_small)
        sheet.save(rev / f"new-group-{page // 4 + 1}.jpg", quality=91)
    print("sheets written to", rev)


if __name__ == "__main__":
    main()
