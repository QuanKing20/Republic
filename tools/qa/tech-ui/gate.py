"""Completeness gate for TECH-UI evidence. Fails closed: empty, partial, blank or unmeasured evidence is a failure.
Usage: python3 gate.py RECEIPT.json   (screenshots are read relative to the receipt's directory)"""
import json, sys, pathlib, itertools
from PIL import Image, ImageStat

def check(rec, base):
    errs = []
    req = rec.get("required") or {}
    comps, states = req.get("components") or [], req.get("states") or []
    widths, zooms = req.get("widths") or [], req.get("zooms") or []
    if not (comps and states and widths and zooms): errs.append("required matrix missing")
    cases = rec.get("cases") or []
    if not cases: errs.append("no cases")
    want = {(z, w, h, s) for z in zooms for w, h in widths for s in states}
    if len(want) != len(zooms) * len(widths) * len(states) or len(want) != 48: errs.append(f"expected matrix is {len(want)} cases, not 48")
    got = [(c.get("zoom"), c.get("w"), c.get("h"), c.get("state")) for c in cases]
    if len(set(got)) != len(got): errs.append("duplicate case")
    miss = want - set(got)
    if miss: errs.append(f"missing {len(miss)} cases, e.g. {sorted(miss, key=str)[0]}")
    for c in cases:
        k = f"{c.get('zoom')}%/{c.get('w')}/{c.get('state')}"
        shot = base / (c.get("shot") or "__none__")
        if not shot.is_file(): errs.append(f"{k}: screenshot missing"); 
        else:
            try:
                im = Image.open(shot); im.load()
                if im.size[0] != c["w"]: errs.append(f"{k}: image width {im.size[0]} != {c['w']}")
                if im.size[1] < 300: errs.append(f"{k}: image too short")
                if max(ImageStat.Stat(im.convert('L')).stddev) < 3: errs.append(f"{k}: near-blank screenshot")
            except Exception as e: errs.append(f"{k}: undecodable screenshot ({e})")
        if (c.get("textNodes") or 0) < 30: errs.append(f"{k}: too little text measured ({c.get('textNodes')})")
        if set(comps) - set(c.get("comps") or []): errs.append(f"{k}: components missing {sorted(set(comps) - set(c.get('comps') or []))}")
        if c.get("pairCount") != 12 or (c.get("minTokenRatio") or 0) < 4.5: errs.append(f"{k}: token contrast pairs unmeasured or below 4.5")
        for f in ("docOverflow", "tiny", "lowContrast", "clipped", "unnamedCount", "smallTargets", "portraitSizeMismatch", "portraitMissing", "failures"):
            if f not in c: errs.append(f"{k}: field {f} absent")
        if c.get("state") == "failure":
            if (c.get("portraitMissing") or 0) < 1: errs.append(f"{k}: portrait-gap control not detected")
        elif c.get("portraitMissing"): errs.append(f"{k}: portrait gap outside the failure demo")
        if c.get("failures"): errs.append(f"{k}: {c['failures']}")
        if c.get("unmeasured"): errs.append(f"{k}: {c['unmeasured']} text nodes with unmeasurable background")
    kb = rec.get("keyboard") or {}
    for f in ("firstIsSkipLink", "allHaveOutline", "allInView", "noTrap", "stateByKeyboard", "reducedMotionStatic"):
        if kb.get(f) is not True: errs.append(f"keyboard.{f} not true")
    if not (kb.get("expectedStops") and kb.get("reached") == kb.get("expectedStops") == kb.get("uniqueStops")): errs.append("keyboard stops incomplete")
    if (kb.get("tabArrows") or {}).get("ok") is not True: errs.append("tab arrow keys")
    if rec.get("errors"): errs.append(f"{len(rec['errors'])} page errors")
    if rec.get("negativeControlDetected") is not True: errs.append("negative control not detected")
    return errs

if __name__ == "__main__":
    p = pathlib.Path(sys.argv[1]); errs = check(json.loads(p.read_text()), p.parent)
    print(json.dumps({"errors": errs[:40], "count": len(errs), "pass": not errs}, indent=1))
    sys.exit(1 if errs else 0)
