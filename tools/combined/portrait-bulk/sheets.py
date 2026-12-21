"""Build review contact sheets for the bulk-portrait lane.

  python sheets.py <repo_root> <lane_dir> <queue.json>

Writes JPG review sheets under <lane_dir>/review/ (new identity seven-stage
strips, c102 before/after sheets, native-resolution zoom crops).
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
    root, lane, q = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), json.loads(Path(sys.argv[3]).read_text())
    rev = lane / "review"
    (rev / "new").mkdir(parents=True, exist_ok=True)
    base = root / "desktop-preview/assets/portraits"
    f_small, f_lbl = font(13), font(15)
    # New identity strips (larger per identity) and a master sheet.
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
    # c102 before/after sheets: 6 identities per sheet, 2 columns x 3 rows.
    ids = sorted({j["id"] for j in q["repairs"]})
    bw, bh, lab = 150, 200, 18
    block_w, block_h = 3 * bw + 8, 2 * bh + 2 * lab + 10
    for page in range(0, len(ids), 6):
        chunk = ids[page:page + 6]
        sheet = Image.new("RGB", (2 * block_w + 12, 3 * block_h + 8), (22, 22, 26))
        d = ImageDraw.Draw(sheet)
        for k, rid in enumerate(chunk):
            ox = (k % 2) * (block_w + 6) + 4
            oy = (k // 2) * (block_h + 4) + 4
            d.text((ox + 2, oy), f"{rid}: before (354x472, enlarged) / after native 640x853", fill=(240, 226, 190), font=f_lbl)
            for col, st in enumerate("abc"):
                before = base / f"{rid}{st}.webp"
                after = lane / "art/c102" / f"{rid}{st}.webp"
                if before.exists():
                    sheet.paste(fit(Image.open(before), bw - 4, bh - 2), (ox + col * bw + 2, oy + lab + 2))
                if after.exists():
                    sheet.paste(fit(Image.open(after), bw - 4, bh - 2), (ox + col * bw + 2, oy + lab + bh + lab + 4))
                d.text((ox + col * bw + 6, oy + lab + bh - lab + 2), f"before {st}", fill=(200, 200, 200), font=f_small)
                d.text((ox + col * bw + 6, oy + lab + 2 * bh + 2), f"after {st}", fill=(255, 235, 190), font=f_small)
        sheet.save(rev / f"c102-before-after-{page // 6 + 1}.jpg", quality=90)
    # Native-resolution zoom crops: upscaled old vs native repaint for three samples.
    for rid in ["c102_07", "c102_17", "c102_30"]:
        old = Image.open(base / f"{rid}a.webp").convert("RGB").resize((640, 853), Image.LANCZOS)
        new = Image.open(lane / "art/c102" / f"{rid}a.webp").convert("RGB")
        box = (150, 120, 490, 560)
        sheet = Image.new("RGB", (690, 450), (18, 18, 22))
        sheet.paste(old.crop(box), (0, 0))
        sheet.paste(new.crop(box), (350, 0))
        dd = ImageDraw.Draw(sheet)
        dd.text((8, 6), f"{rid}a before: 354x472 enlarged", fill=(230, 230, 230), font=f_lbl)
        dd.text((358, 6), f"{rid}a after: native 640x853", fill=(255, 232, 180), font=f_lbl)
        sheet.save(rev / f"c102-native-zoom-{rid}.jpg", quality=93)
    print("sheets written to", rev)


if __name__ == "__main__":
    main()
