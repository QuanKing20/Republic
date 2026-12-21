"""Build review contact sheets for the bulk-portrait lane.

  python sheets.py <repo_root> <lane_dir> <queue.json>

Writes JPG review sheets under <lane_dir>/review/ (new identity seven-stage
strips, grouped strips, c102 before/after sheets, complete c102 seven-age
sequence sheets in the production pface.js chronology, gentle-repair sheets
and native-resolution zoom crops).
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

AGES = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}
CH = {"deabfcg": ["d", "e", "a", "b", "f", "c", "g"], "deafbcg": ["d", "e", "a", "f", "b", "c", "g"]}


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


def c102_orders(root):
    orders = {}
    for line in (root / "desktop-preview/src/pface.js").read_text(encoding="utf-8").splitlines():
        if '"deabfcg"' in line:
            names, order = line.split('"')[3].split(), "deabfcg"
        elif '"deafbcg"' in line:
            names, order = line.split('"')[3].split(), "deafbcg"
        else:
            continue
        for token in names:
            if token.startswith("c102_"):
                orders[token] = order
    return orders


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
    # Grouped sheets: 4 identities per page, larger cells for independent review.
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
    # Complete c102 seven-age sequences in the production pface.js chronology.
    orders = c102_orders(root)
    sw, shh, slh = 150, 200, 20
    for page in range(0, len(ids), 6):
        chunk = ids[page:page + 6]
        sheet = Image.new("RGB", (7 * (sw + 4) + 8, len(chunk) * (shh + slh) + 40), (22, 22, 26))
        d = ImageDraw.Draw(sheet)
        d.text((8, 8), "c102 complete production seven-age sequences (chronological left to right); restored a/b/c marked *", fill=(255, 230, 180), font=f_lbl)
        for r, rid in enumerate(chunk):
            for c, st in enumerate(CH[orders.get(rid, "deabfcg")]):
                p = lane / "art/c102" / f"{rid}{st}.webp" if st in "abc" else base / f"{rid}{st}.webp"
                x, y = 8 + c * (sw + 4), 38 + r * (shh + slh)
                if p.exists():
                    sheet.paste(fit(Image.open(p), sw - 4, shh - 4), (x, y))
                mark = "*" if st in "abc" else ""
                d.text((x + 4, y + shh - 12), f"{rid}{st}{mark}", fill=(255, 235, 190) if mark else (220, 220, 220), font=f_small)
        sheet.save(rev / f"c102-seven-{page // 6 + 1}.jpg", quality=90)
    # Gentle-repair before/after sheet for the flagged c102 identities.
    gentle = sorted({j["id"] for j in q["repairs"] if j.get("kind") == "c102-restore-gentle"})
    if gentle:
        gw2, gh3 = 150, 200
        sheet = Image.new("RGB", (6 * (gw2 + 6) + 8, len(gentle) * (2 * gh3 + 28) + 40), (22, 22, 26))
        d = ImageDraw.Draw(sheet)
        d.text((8, 8), "flagged c102 gentle repairs: top row base originals a/b/c; bottom row corrected native 640x853", fill=(255, 230, 180), font=f_lbl)
        for r, rid in enumerate(gentle):
            for c, st in enumerate("abc"):
                for rr, (tag, p) in enumerate([("before", base / f"{rid}{st}.webp"), ("after", lane / "art/c102" / f"{rid}{st}.webp")]):
                    im = Image.open(p)
                    x = 8 + c * (gw2 + 6)
                    y = 38 + r * (2 * gh3 + 28) + rr * (gh3 + 12)
                    sheet.paste(fit(im, gw2 - 4, gh3 - 4), (x, y))
                    d.text((x + 4, y + gh3 - 6), f"{rid}{st} {tag}", fill=(220, 220, 220) if tag == "before" else (255, 235, 190), font=f_small)
        sheet.save(rev / "c102-gentle-before-after.jpg", quality=90)
    # Native-resolution zoom crops: upscaled old vs native repaint for five samples.
    for rid in ["c102_07", "c102_17", "c102_30", "c102_16", "c102_09"]:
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
