"""Build the deterministic bulk-portrait queue for base #513 (add-only lane).

  python plan.py <repo_root> <out_queue.json> [--batch 1] [--count 12] [--skip-lo 0]

Outputs a JSON job list: new seven-stage identities in the reserved
studio0003-1999 range (native 640x800) and native 640x853 restorations of the
90 small c102_07-36 a/b/c paintings. Nothing is generated or edited here.
Prompts and seeds are fixed so every later batch is reproducible.
"""
import argparse, hashlib, json
from pathlib import Path

STYLE = ("Realistic hand-painted oil portrait, classical commissioned political portrait, matte brushwork, "
         "visible fine oil texture, muted earth tones, subdued dark olive-brown mottled studio backdrop, close head and shoulders, "
         "soft directional light, calm serious expression, looking at the camera, dark tailored business clothes, "
         "no text, no letters, no initials, no signature, no watermark")
NEG = ("cartoon, caricature, anime, vector, sketch, photo, glossy, plastic skin, neon, saturated colors, "
       "text, letters, initials, signature, artist mark, watermark, frame, border, cropped head, profile view, "
       "side view, three-quarter view, extra people, hands, arms, open mouth, teeth, distorted face, deformed, "
       "extra limbs, ugly, famous person, celebrity, uniform, hat, veil, hood, black and white, grayscale, "
       "desaturated, sepia, crossed arms, folded arms, hands in frame")

# Ordered chronological stages a..g = ages 18-24, 25-34, 35-44, 45-54, 55-64, 65-74, 75+.
# Each identity is a fictional person. Tags describe prompt intent, not a measured phenotype.
IDENTITIES = [
    dict(i="studio0003", g=0, sk=[6, 7], hc=0, fh=0, gl=0,
         who="fictional 46-year-old Black woman", face="oval face, high cheekbones, warm brown eyes, deep brown skin",
         hairc="black", hairstyle="short natural curls", beard="", glasses="", earrings="small gold stud earrings",
         clothes="charcoal blazer over a white blouse", build="slender shoulders", seed=3003),
    dict(i="studio0004", g=2, sk=[0, 1], hc=1, fh=1, gl=0,
         who="fictional 48-year-old white man", face="square jaw, broad nose, light blue eyes, fair skin",
         hairc="brown", hairstyle="short side-parted hair", beard="neat short brown beard", glasses="",
         clothes="navy suit, white shirt and dark blue tie", build="broad shoulders", seed=3104),
    dict(i="studio0005", g=0, sk=[2, 3], hc=1, fh=0, gl=1,
         who="fictional 45-year-old Mediterranean woman", face="angular oval face, dark eyes, olive skin",
         hairc="brown", hairstyle="shoulder-length wavy hair", beard="", glasses="thin rectangular glasses",
         clothes="navy blazer over a white blouse", build="slender shoulders", seed=3105),
    dict(i="studio0006", g=2, sk=[4, 5], hc=0, fh=0, gl=0,
         who="fictional 47-year-old South Asian man", face="strong jaw, wide cheeks, brown skin, dark eyes",
         hairc="black", hairstyle="close-cropped hair", beard="clean-shaven face", glasses="",
         clothes="charcoal suit, white shirt and burgundy tie", build="stocky build", seed=3006),
    dict(i="studio0007", g=0, sk=[0, 1], hc=3, fh=0, gl=0,
         who="fictional 42-year-old white woman", face="heart-shaped face, pale blue eyes, fair skin",
         hairc="blonde", hairstyle="chin-length bob", beard="", glasses="",
         clothes="dark grey jacket over a light blue blouse", build="average shoulders", seed=3007),
    dict(i="studio0008", g=2, sk=[1, 2], hc=0, fh=0, gl=1,
         who="fictional 49-year-old East Asian man", face="long narrow face, dark eyes, light olive skin",
         hairc="black", hairstyle="short straight side-parted hair", beard="clean-shaven face",
         glasses="modern square glasses", clothes="dark grey suit, white shirt and navy tie",
         build="lean shoulders", seed=3008),
    dict(i="studio0009", g=0, sk=[4, 5], hc=0, fh=0, gl=0,
         who="fictional 44-year-old Black woman", face="round face, full cheeks, dark brown skin, dark eyes",
         hairc="black", hairstyle="braided updo", beard="", glasses="small gold hoop earrings",
         clothes="black blazer over a cream blouse", build="average shoulders", seed=3009),
    dict(i="studio0010", g=2, sk=[6, 7], hc=0, fh=0, gl=0,
         who="fictional 50-year-old Black man", face="angular cheekbones, deep brown skin, dark eyes",
         hairc="black", hairstyle="short natural coils", beard="clean-shaven face", glasses="",
         clothes="dark navy suit, white shirt and maroon tie", build="broad shoulders", seed=3010,
         neg_young=", beard, mustache, stubble, gray beard, older man",
         neg_all=", full body, standing, landscape, outdoors, sky, mountains, grass, field, hands, waist-up, three piece suit"),
    dict(i="studio0011", g=0, sk=[3, 4], hc=2, fh=0, gl=1,
         who="fictional 43-year-old Latina woman", face="soft oval face, brown eyes, tan skin",
         hairc="auburn", hairstyle="shoulder-length waves", beard="", glasses="subtle oval glasses",
         clothes="burgundy blazer over a white blouse", build="slender shoulders", seed=3111),
    dict(i="studio0012", g=2, sk=[0, 1], hc=2, fh=0, gl=0,
         who="fictional 46-year-old Irish-American man", face="long face, freckled fair skin, pale eyes",
         hairc="auburn", hairstyle="short wavy hair", beard="clean-shaven face", glasses="",
         clothes="forest green jacket, white shirt and dark brown tie", build="lean shoulders", seed=3012),
    dict(i="studio0013", g=0, sk=[1, 2], hc=1, fh=0, gl=0,
         who="fictional 41-year-old East Asian woman", face="heart-shaped face, dark eyes, light olive skin",
         hairc="dark brown", hairstyle="hair pulled into a neat low bun", beard="", glasses="",
         clothes="forest green blazer and white blouse", build="slender shoulders", seed=3113),
    dict(i="studio0014", g=2, sk=[3, 4], hc=1, fh=0, gl=0,
         who="fictional 47-year-old Latino man", face="square face, warm brown eyes, tan skin",
         hairc="brown", hairstyle="short wavy hair", beard="clean-shaven face", glasses="",
         clothes="charcoal suit, white shirt and navy tie", build="stocky build", seed=3214,
         neg_young=", gray hair, salt and pepper hair, gray temples, older man"),
]

# Age prompts for the seven bands. The base (48, stage d) is painted first;
# every other stage is an anchored edit of the base so age does not chain-drift.
AGES = {
    "a": dict(age=22, den=0.80, ip=0.50, from_="d",
              prefix="22 years old, young {who} with a very smooth youthful face, fresh unlined skin, soft features,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", wrinkles, mature skin, older face, gray hair, facial lines"),
    "b": dict(age=28, den=0.70, ip=0.58, from_="d",
              prefix="28 years old, youthful {who} with a smooth face, light adult features, no wrinkles,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", wrinkles, older face, gray hair"),
    "c": dict(age=38, den=0.56, ip=0.72, from_="d",
              prefix="38 years old, mature adult {who} with faint expression lines,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", gray hair, old face"),
    "d": dict(age=48, den=1.0, ip=0.80, from_=None, prefix="",
              cues="48 years old, mature adult face, natural middle-aged skin, composed expression",
              neg_extra=""),
    "e": dict(age=60, den=0.58, ip=0.72, from_="d",
              prefix="60 years old, {who} with clear age lines around the eyes and forehead, some gray in the hair,",
              cues="same facial structure, same clothes",
              neg_extra=", young face, smooth skin"),
    "f": dict(age=70, den=0.70, ip=0.58, from_="d",
              prefix="70 years old, older {who} with deepened facial lines, older sagging skin, gray hair,",
              cues="same facial structure, same clothes",
              neg_extra=", black hair, dark hair, young face, smooth skin"),
    "g": dict(age=85, den=0.75, ip=0.58, from_="d",
              prefix="85 years old, very old {who} with deep wrinkles, thin aged skin, gray or white hair,",
              cues="same facial structure, same clothes",
              neg_extra=", black hair, dark hair, youthful face, smooth skin, young face"),
}
STAGE_ORDER = "abcdefg"
GEN_ORDER = ["d", "c", "b", "a", "e", "f", "g"]

SKIN_WORDS = {0: "fair", 1: "fair", 2: "light olive", 3: "medium olive",
              4: "tan", 5: "dark brown", 6: "deep brown", 7: "deep brown"}
HAIR_COLOR = {0: "black", 1: "brown", 2: "auburn", 3: "blond", 4: "gray"}


def age_hair(d, stage):
    if stage == "e":
        return f"{d['hairc']} {d['hairstyle']} with a little gray at the temples"
    if stage == "f":
        return f"gray {d['hairstyle']}"
    if stage == "g":
        return f"white {d['hairstyle']}"
    return f"{d['hairc']} {d['hairstyle']}"


def age_beard(d, stage):
    if not d["beard"] or d["beard"] == "clean-shaven face":
        return d["beard"]
    if stage == "e":
        return d["beard"].replace(d["hairc"], d["hairc"]) + " with some gray"
    if stage == "f":
        return d["beard"].replace(d["hairc"], "gray")
    if stage == "g":
        return d["beard"].replace(d["hairc"], "white")
    return d["beard"]


def identity_prompt(d, stage):
    if stage == "d":
        who = d["who"]
    else:
        who = d["who"].split(" ", 2)[0] + " " + d["who"].split(" ", 2)[1] + " " + d["who"].split(" ", 2)[2]
        # Replace only the leading age token in "fictional N-year-old ...".
        parts = d["who"].split(" ")
        parts[1] = f"{AGES[stage]['age']}-year-old"
        who = " ".join(parts)
        who = who.replace("woman", "woman").replace("man", "man")
    bits = [f"head and shoulders portrait of a {who}", d["face"], age_hair(d, stage)]
    if d.get("beard"):
        bits.append(age_beard(d, stage))
    if d.get("glasses"):
        bits.append("wearing " + d["glasses"])
    if d.get("earrings"):
        bits.append(d["earrings"])
    bits += [d["clothes"], d["build"], AGES[stage]["cues"]]
    core = ", ".join(bits) + ", neutral composed expression, " + STYLE
    pre = AGES[stage].get("prefix", "").format(who="woman" if d["g"] == 0 else "man").strip()
    return (pre + " " + core).strip() if pre else core


def c102_prompt(e):
    g = "woman" if e["g"] == 0 else "man"
    skin = SKIN_WORDS[e["sk"][0]] + " skin"
    hair = HAIR_COLOR[e["hc"]] + " hair"
    bits = [f"fictional {g}", skin, hair]
    if e["gl"]:
        bits.append("wearing glasses")
    if e["g"] == 2 and e["fh"]:
        bits.append("neat short facial hair")
    return ("High-resolution restoration of exactly the supplied painted portrait of a " + ", ".join(bits) +
            ", preserve the same person, same face, same apparent age, same hairstyle, same glasses, same expression, "
            "same clothes and same mottled olive-brown backdrop, sharpen fine brushwork and facial detail without "
            "changing identity or age, " + STYLE)


def read_catalog(root):
    p = root / "desktop-preview/src/ch102-art-catalog.js"
    txt = p.read_text(encoding="utf-8")
    arr = json.loads(txt[txt.index("["):txt.rindex("]") + 1])
    return {e["i"]: e for e in arr}


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--count", type=int, default=12, help="new identities in this batch")
    ap.add_argument("--skip-lo", type=int, default=0, help="skip first N identities in the batch list")
    args = ap.parse_args()
    root = args.root
    base = root / "desktop-preview/assets/portraits"
    catalog = read_catalog(root)
    queue = dict(schema=1, base="b10b5f6b01b01d5504f5e06a122c41b367ca49c4", style=STYLE, negative=NEG,
                 new=[], repairs=[])
    for d in IDENTITIES[args.skip_lo:args.skip_lo + args.count]:
        assert 3 <= int(d["i"][6:]) <= 1999
        stages = {}
        for st in GEN_ORDER:
            spec = AGES[st]
            source_stage = spec["from_"]
            init = None if source_stage is None else f"{d['i']}{source_stage}.png"
            stages[st] = dict(file=f"{d['i']}{st}.webp", id=d["i"], stage=st, target_age=spec["age"],
                              prompt=identity_prompt(d, st),
                              negative=NEG + AGES[st].get("neg_extra", "") + (d.get("neg_young", "") if st in "abcd" else "") + d.get("neg_all", ""),
                              seed=d["seed"] * 100 + ord(st), width=640, height=800,
                              init=init, anchor=None if init is None else f"{d['i']}d.png",
                              denoise=spec["den"], ip_weight=spec["ip"], steps=28, cfg=6.5,
                              kind="new-base" if init is None else "age-edit")
        entry = dict(i=d["i"], g=d["g"], sk=d["sk"], hc=d["hc"], fh=d["fh"], gl=d["gl"],
                     b=[0, 1, 2, 3, 4, 5, 6], n=7)
        queue["new"].append(dict(entry=entry, seed=d["seed"], description=d["who"],
                                 stages=[stages[st] for st in GEN_ORDER]))
    for n in range(7, 37):
        rid = f"c102_{n:02d}"
        e = catalog[rid]
        for st in "abc":
            f = f"{rid}{st}.webp"
            src = base / f
            queue["repairs"].append(dict(file=f, id=rid, stage=st, prompt=c102_prompt(e), negative=NEG,
                                         seed=1020000 + n * 100 + ord(st), width=640, height=853,
                                         init=str(src.relative_to(root)).replace("\\", "/"), anchor=str(src.relative_to(root)).replace("\\", "/"), denoise=0.42, ip_weight=0.82,
                                         steps=28, cfg=6.5, kind="c102-restore",
                                         original_sha256=sha(src), original_size=[354, 472]))
    args.out.write_text(json.dumps(queue, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(new_identities=len(queue["new"]), new_files=sum(len(x["stages"]) for x in queue["new"]),
                          repairs=len(queue["repairs"]), out=str(args.out))))


if __name__ == "__main__":
    main()
