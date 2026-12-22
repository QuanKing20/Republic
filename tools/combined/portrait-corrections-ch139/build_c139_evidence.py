"""Build CH139 evidence: contact sheets, manifest, hashes, provenance and verdicts."""
import hashlib, json, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ART = HERE / "art/studio"
REF = HERE / "reference"
REV = HERE / "review"
REV.mkdir(exist_ok=True)
BASE = "4b204ed1c6370b7f41fc6b2c132c19323b747b33"
SOURCE_548 = "895f30c2767e0a4af82dcf745c321b76142d880d"

CORR = {"studio0015": "d", "studio0018": "f", "studio0019": "e", "studio0020": "d",
        "studio0022": "a", "studio0023": "d", "studio0024": "d"}
NEIGH = {"studio0015": ["c", "e"], "studio0018": ["e", "g"], "studio0019": ["d", "f"],
         "studio0020": ["c", "e"], "studio0022": ["b", "c"], "studio0023": ["c", "e"],
         "studio0024": ["c", "e"]}
NOTES = {
    "studio0015d": "Frontal head-and-shoulders framing restored; reads mid-40s between c and e; teal blazer and palette match; resolves 3/4 pose and lower crop.",
    "studio0018f": "Painted olive-brown backdrop and palette now match e/g; reads 70; resolves white backdrop and sketch style break.",
    "studio0019e": "Natural afro with gray streaks kept; hoop earrings and taupe blazer/mustard top match d/f; reads 60; resolves hairstyle, jewelry and age regression.",
    "studio0020d": "Face and shoulders fill the frame at neighbor scale; medium warm palette; navy suit and burgundy tie; reads 48; resolves small dark figure.",
    "studio0022a": "Young 22, full black beard and hair without gray, rectangular glasses retained; resolves gray temples and beard age regression.",
    "studio0023d": "Frontal close portrait, no chair or seated pose; navy blazer, light grey blouse, wavy light blonde hair; reads 48 between c and e.",
    "studio0024d": "Salt-and-pepper wavy hair and beard, mature face; reads 48 between c and e; resolves dark hair/goatee age regression.",
}
AGES = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}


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
receipts = json.loads(Path("D:/tmp/portrait-ch139/receipts.json").read_text())
ch129 = json.loads(Path("D:/tmp/ch129-verdicts.json").read_text())
ch129_items = ch129 if isinstance(ch129, list) else ch129.get("verdicts") or ch129.get("stages")
prior = {(x["identity"], x["stage"]): x for x in ch129_items if x.get("identity") in CORR}
jobs = {j["id"]: j for ent in q["new"] for j in ent["stages"]}

# Contact sheet: corrected ladders
ids = list(CORR)
cw, ch, lh = 180, 225, 20
sh = Image.new("RGB", (7 * (cw + 4) + 8, len(ids) * (ch + lh) + 30), (22, 22, 26))
dr = ImageDraw.Draw(sh)
dr.text((8, 7), "CH139 corrected ladders (* corrected frame; others unchanged #548 reference)", fill=(255, 230, 180), font=font())
for r, eid in enumerate(ids):
    for c, st in enumerate("abcdefg"):
        p = ART / f"{eid}{st}.webp"
        im = Image.open(p)
        x, y = 8 + c * (cw + 4), 30 + r * (ch + lh)
        sh.paste(fit(im, cw - 4, ch - 4), (x, y))
        mark = " *" if st == CORR[eid] else ""
        col = (255, 240, 170) if st == CORR[eid] else (230, 230, 230)
        dr.text((x + 2, y + ch - 2), f"{eid}{st}{mark} age {AGES[st]}", fill=col, font=font())
sh.save(REV / "corrected-ladders.jpg", quality=91)

# Before/after sheet for each rejected frame
bw, bh2, lh2 = 250, 312, 22
s2 = Image.new("RGB", (4 * (bw + 6) + 10, len(ids) * (bh2 + lh2) + 34), (22, 22, 26))
d2 = ImageDraw.Draw(s2)
d2.text((8, 7), "CH139 before -> corrected (left neighbor | #548 rejected | corrected | right neighbor)", fill=(255, 230, 180), font=font(15))
for r, eid in enumerate(ids):
    st = CORR[eid]
    left, right = NEIGH[eid]
    cells = [(REF / eid / f"{eid}{left}.webp", f"neighbor {eid}{left}"),
             (REF / eid / f"{eid}{st}.webp", f"#548 {eid}{st} rejected"),
             (ART / f"{eid}{st}.webp", f"CH139 {eid}{st} corrected"),
             (REF / eid / f"{eid}{right}.webp", f"neighbor {eid}{right}")]
    for c, (p, lbl) in enumerate(cells):
        x, y = 8 + c * (bw + 6), 36 + r * (bh2 + lh2)
        s2.paste(fit(Image.open(p), bw - 6, bh2 - 4), (x, y))
        d2.text((x + 4, y + bh2 - 2), lbl, fill=(230, 226, 214), font=font())
s2.save(REV / "before-after.jpg", quality=91)

# Manifest and individual verdicts
manifest = dict(schema=1, mission="CH139", base_commit=BASE, source_548_commit=SOURCE_548,
                generated_utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                policy="Add-only staged artwork. No runtime, catalog, inventory, launcher or production edits. No production merge.",
                method="Each rejected frame is native 640x800 oil-painted at 640x800 with SDXL base + ViT-H IP-Adapter using "
                       "neighboring stages of the same #548 identity as img2img init and IP-Adapter anchor; no upscaling. "
                       "Other six frames per ladder are byte-identical #548 references.",
                identities=[], totals={})
verdicts = dict(mission="CH139", base_commit=BASE, source_548_commit=SOURCE_548,
                note="Assistant visual verdicts on seven-stage sheets; independent art review pending. Technical checks are automated and separate.",
                stages=[])
total_bytes = 0
unique = set()
for eid in ids:
    st = CORR[eid]
    job = jobs[eid]
    rec = receipts.get(f"{eid}{st}.webp", {})
    row = dict(identity=eid, corrected_stage=st, target_age=AGES[st], stages=[])
    for s in "abcdefg":
        p = ART / f"{eid}{s}.webp"
        im = Image.open(p)
        h = sha(p)
        b = p.stat().st_size
        total_bytes += b
        unique.add(h)
        assert im.size == (640, 800), (p, im.size)
        if s == st:
            pr = prior[(eid, s)]
            src = f"CH139 correction: paint at 640x800 using #548 neighbors {eid}{job['init'][-5]} init and {eid}{job['anchor'][-5]} anchor"
            v = "pass"
            note = NOTES[f"{eid}{s}"]
            prev = dict(sha256=pr["sha256"], verdict=pr["verdict"], note=pr["note"])
            inp = rec.get("inputs")
            secs = rec.get("seconds")
        else:
            src = f"unchanged #548 reference ({SOURCE_548[:7]}:tools/combined/portrait-factory/art/studio/{eid}{s}.webp)"
            pr = prior[(eid, s)]
            v = pr["verdict"]
            note = pr.get("note", "")
            prev = dict(sha256=pr["sha256"], verdict=pr["verdict"], note=pr.get("note", ""))
            inp = None
            secs = None
        row["stages"].append(dict(stage=s, target_age=AGES[s], file=f"art/studio/{eid}{s}.webp",
                                  apply_target=f"desktop-preview/assets/portraits/{eid}{s}.webp",
                                  width=im.size[0], height=im.size[1], bytes=b, sha256=h,
                                  source=src, corrected=(s == st), previous_548=prev,
                                  inputs=inp, seconds=secs,
                                  verdict=v, verdict_scope="assistant visual review, 2026-12-22; independent art review pending",
                                  verdict_note=note))
        verdicts["stages"].append(dict(identity=eid, stage=s, corrected=(s == st), sha256=h,
                                       verdict=v, note=note,
                                       corrected_from=prev if s == st else None))
    manifest["identities"].append(row)
manifest["totals"] = dict(identities=len(ids), corrected_frames=len(ids), files=49,
                          unique_sha256=len(unique), total_bytes=total_bytes,
                          corrected_pass=sum(1 for x in verdicts["stages"] if x["corrected"] and x["verdict"] == "pass"))
(HERE / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
(HERE / "quality-verdicts.json").write_text(json.dumps(verdicts, indent=2) + "\n", encoding="utf-8")
print(json.dumps(manifest["totals"]))
