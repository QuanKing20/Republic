"""Build evidence for the CH139 separate younger identity expansion batch."""
import hashlib, json, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ART = HERE / "art/studio"
REV = HERE / "review"
REV.mkdir(exist_ok=True)
BASE = "4b204ed1c6370b7f41fc6b2c132c19323b747b33"
IDS = ["studio2061", "studio2062", "studio2063", "studio2064"]
AGES = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}
NOTES = {
    "studio2061": "Pass with advisory: a is a closer 3/4 young portrait and a-c have lighter backdrop than d-g; single portraits, no collage, progressive 22-85.",
    "studio2062": "Pass: male identity restored in a-c, single frames throughout, g full portrait; progressive 22-85.",
    "studio2063": "Pass with advisory: single young portraits a-c, d white edge removed, progressive 22-85.",
    "studio2064": "Pass: clear young adult a-c and mature d-g, stable palette and progressive 22-85.",
}


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def font(sz=13):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/arial.ttf", sz)
    except Exception:
        return ImageFont.load_default()


def fit(im, w, h):
    im = im.convert("RGB")
    im.thumbnail((w, h))
    c = Image.new("RGB", (w, h), (20, 20, 24))
    c.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    return c


q = json.loads((HERE / "queue.json").read_text())
receipts = json.loads(Path("D:/tmp/portrait-ch139-exp/receipts.json").read_text())
jobs = {j["file"]: j for ent in q["new"] for j in ent["stages"]}

cw, ch, lh = 190, 238, 21
sh = Image.new("RGB", (7 * (cw + 4) + 8, len(IDS) * (ch + lh) + 30), (22, 22, 26))
d = ImageDraw.Draw(sh)
d.text((8, 7), "CH139 separate younger identity expansion: studio2061-2064 (22 to 85)", fill=(255, 230, 180), font=font(15))
manifest = dict(schema=1, mission="CH139-younger-expansion", base_commit=BASE,
                generated_utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                policy="Add-only staged artwork; runtime catalog/runtime/inventory untouched; no production merge.",
                method="Youth-anchored ladders: stage a text-to-image young adult base; b/c IP-Adapter anchored to a; d text-to-image middle-age base; e/f/g anchored to d. Native 640x800, no upscaling.",
                identities=[], totals={})
verdicts = dict(mission="CH139-younger-expansion", base_commit=BASE,
                note="Assistant visual review of seven-stage sheets, 2026-12-22; independent art review pending.",
                stages=[])
total = 0
unique = set()
for eid in IDS:
    row = dict(identity=eid, stages=[])
    for st in "abcdefg":
        p = ART / f"{eid}{st}.webp"
        im = Image.open(p)
        assert im.size == (640, 800), (p, im.size)
        h = sha(p)
        b = p.stat().st_size
        rec = receipts.get(f"{eid}{st}.webp", {})
        total += b
        unique.add(h)
        y = 30 + IDS.index(eid) * (ch + lh)
        x = 8 + "abcdefg".index(st) * (cw + 4)
        sh.paste(fit(im, cw - 4, ch - 4), (x, y))
        d.text((x + 2, y + ch - 2), f"{eid}{st} age {AGES[st]}", fill=(230, 230, 230), font=font())
        verdicts["stages"].append(dict(identity=eid, stage=st, file=f"art/studio/{eid}{st}.webp", sha256=h,
                                       verdict="pass" if eid != "studio2061" else "pass-advisory",
                                       note=NOTES[eid]))
        row["stages"].append(dict(stage=st, target_age=AGES[st], file=f"art/studio/{eid}{st}.webp",
                                  apply_target=f"desktop-preview/assets/portraits/{eid}{st}.webp",
                                  width=im.size[0], height=im.size[1], bytes=b, sha256=h,
                                  source=f"CH139 expansion {jobs[f'{eid}{st}.webp']['kind']}",
                                  inputs=rec.get("inputs"), seconds=rec.get("seconds"),
                                  verdict="pass-advisory" if eid == "studio2061" else "pass",
                                  verdict_note=NOTES[eid]))
    manifest["identities"].append(row)
sh.save(REV / "younger-expansion.jpg", quality=91)
manifest["totals"] = dict(identities=len(IDS), files=28, unique_sha256=len(unique), total_bytes=total)
(HERE / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
(HERE / "quality-verdicts.json").write_text(json.dumps(verdicts, indent=2) + "\n", encoding="utf-8")
print(json.dumps(manifest["totals"]))
