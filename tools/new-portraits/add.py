"""Adds an approved batch of new portraits.   python3 tools/new-portraits/add.py art/new-portraits/batch-02.json <folder with the 768x960 pictures>

The batch file names each approved person and what the drawing shows (h: hair, skin and color as in CW_LOOKS of castwall.js; g: glasses 0/1;
f: first age with facial hair, 0 for always, null for none; ages: the file letters from 22 to 80, read from the review PDF). Nothing is written unless every person has all seven ages at full size.
A person who is already in keeps the same names, so a corrected picture simply replaces the older one. Masters stay outside the repository.
People the game never had also need a catalog entry in the list "new": {"i": name, "g": 0 woman or 2 man, "sk": skin tones 0-7, "hc": hair 0 black 1 brown 2 red 3 blond, "fh", "gl": 0/1, "b": [0,1,2,3,4,5,6], "n": 7}.
Afterwards run: node tools/new-portraits/index.js"""
import json, re, sys
from pathlib import Path
from PIL import Image

SIZE, QUALITY = (768, 960), 90
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "desktop-preview/assets/portraits-new"

def main(batch, folder):
    data = json.loads(Path(batch).read_text())
    people, fresh = data["people"], {e["i"] for e in data.get("new", [])}
    old = {p.stem for p in (ROOT / "desktop-preview/assets/portraits").glob("*.webp")} | {p.stem for p in (ROOT / "desktop-preview/assets/judges/portraits").glob("*.webp")}
    bad, todo = [], []
    for who, lab in people.items():
        if not re.fullmatch(r"[SMLCURB][lmd][krb]", lab.get("h", "")) or lab.get("g") not in (0, 1) or "f" not in lab or lab["f"] not in (None, 0, 22, 30, 40, 50, 60, 70, 80):
            bad.append(f"{who}: say what the drawing shows (h, g and f)")
        if sorted(lab.get("ages", "")) != sorted("defg" if who.startswith("bench") else "abcdefg"): bad.append(f"{who}: give the file letters in age order (ages)")
        for letter in "defg" if who.startswith("bench") else "abcdefg":
            f = Path(folder) / f"{who}{letter}.webp"
            if who + letter not in old and who not in fresh: bad.append(f"{f.name}: nobody in the game has this name")
            elif not f.is_file(): bad.append(f"{f.name}: missing")
            elif Image.open(f).size != SIZE: bad.append(f"{f.name}: {Image.open(f).size}, expected {SIZE}")
            else: todo.append(f)
    if bad: sys.exit("Nothing was added:\n  " + "\n  ".join(bad))
    OUT.mkdir(parents=True, exist_ok=True)
    for f in todo: Image.open(f).convert("RGB").save(OUT / f.name, "WEBP", quality=QUALITY, method=6)
    print(f"{len(people)} people, {len(todo)} pictures, {sum((OUT / f.name).stat().st_size for f in todo) / 1e6:.1f} MB")

if __name__ == "__main__":
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(*sys.argv[1:])
