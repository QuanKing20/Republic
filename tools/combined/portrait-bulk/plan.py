"""Build the deterministic bulk-portrait queue (base #513, add-only lane).

  python plan.py <repo_root> <out_queue.json> [--count 12] [--skip-lo 0]

Outputs a JSON job list: new seven-stage identities in the reserved
studio0003-1999 range (native 640x800) and native 640x853 restorations of the
90 small c102_07-36 a/b/c paintings. Nothing is generated or edited here.
Prompts and seeds are fixed so every later batch is reproducible.

Age stages: stage d (48) is a text-to-image base. Stages a/b/c/e/f/g are
text-to-image paintings with the IP-Adapter anchored to the identity's own d
painting, so the age prompt controls apparent age while the adapter keeps the
same face. Age words deliberately overshoot the band targets slightly.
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
         clothes="dark navy suit, white shirt and maroon tie", build="broad shoulders", seed=3010),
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
         clothes="charcoal suit, white shirt and navy tie", build="stocky build", seed=3214),
    # --- batch 2: studio0015-0020 (same corrected seven-stage pipeline) ---
    dict(i="studio0015", g=0, sk=[0, 1], hc=2, fh=0, gl=0,
         who="fictional 44-year-old white woman", face="oval face, green eyes, fair skin with light freckles",
         hairc="auburn", hairstyle="long straight hair tied back", beard="", glasses="",
         earrings="pearl stud earrings", clothes="teal blazer over a cream blouse", build="slender shoulders", seed=3315),
    dict(i="studio0016", g=2, sk=[5, 6], hc=0, fh=1, gl=0,
         who="fictional 47-year-old Black man", face="strong jawline, deep brown skin, brown eyes",
         hairc="black", hairstyle="short faded haircut", beard="trimmed short black beard", glasses="",
         clothes="charcoal suit, light blue shirt and dark red tie", build="athletic shoulders", seed=3416),
    dict(i="studio0017", g=0, sk=[3, 4], hc=0, fh=0, gl=1,
         who="fictional 43-year-old Southeast Asian woman", face="heart-shaped face, dark brown eyes, warm tan skin",
         hairc="black", hairstyle="shoulder-length straight hair", beard="", glasses="round thin glasses",
         clothes="plum blazer over a pale pink blouse", build="average shoulders", seed=3517),
    dict(i="studio0018", g=2, sk=[1, 2], hc=1, fh=0, gl=0,
         who="fictional 46-year-old Mediterranean man", face="long oval face, hazel eyes, light olive skin",
         hairc="brown", hairstyle="short curly hair", beard="clean-shaven face", glasses="",
         clothes="slate grey suit, white shirt and teal tie", build="lean shoulders", seed=3618),
    dict(i="studio0019", g=0, sk=[6, 7], hc=0, fh=0, gl=0,
         who="fictional 42-year-old Black woman", face="round face, high cheekbones, dark brown eyes, deep brown skin",
         hairc="black", hairstyle="short natural afro", beard="", glasses="",
         earrings="small silver hoop earrings", clothes="mustard blazer over a white blouse", build="average shoulders", seed=3719),
    dict(i="studio0020", g=2, sk=[0, 1], hc=3, fh=1, gl=0,
         who="fictional 45-year-old white man", face="square jaw, grey-blue eyes, fair skin",
         hairc="blond", hairstyle="neat short blond hair", beard="short blond beard", glasses="",
         clothes="navy suit, white shirt and burgundy tie", build="broad shoulders", seed=3820),
]

# Age prompts for the seven bands. The base (48, stage d) is painted first from
# text. Other stages are text-to-image paintings with IP-Adapter anchored to d
# and with an age word slightly past the band target to counter model bias.
AGES = {
    "a": dict(age=22, prompt_age=19, ip=0.30,
              pre="very youthful baby-faced young adult, round full cheeks, smooth porcelain skin with zero lines, bright eyes, fresh complexion, just out of adolescence, no wrinkles, no gray hair,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", middle-aged, mature face, wrinkles, facial lines, crow's feet, gray hair, aged skin, beard stubble, 40 years old, 50 years old, 60 years old, gaunt"),
    "b": dict(age=28, prompt_age=25, ip=0.32,
              pre="young adult, smooth fresh skin, soft youthful facial volume, clear bright eyes, no wrinkles, no lines, no gray hair,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", middle-aged, mature face, wrinkles, facial lines, crow's feet, gray hair, aged skin, 45 years old, 50 years old, 60 years old"),
    "c": dict(age=38, prompt_age=34, ip=0.40,
              pre="adult in the early thirties, smooth skin with only faint expression lines, fresh face, no gray hair,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", gray hair, old face, deep wrinkles, sagging skin, 50 years old, 60 years old"),
    "d": dict(age=48, prompt_age=48, ip=0.80,
              pre="", cues="48 years old, mature adult face, natural middle-aged skin, composed expression", neg_extra=""),
    "e": dict(age=60, prompt_age=63, ip=0.42,
              pre="mature older adult, clear age lines around eyes and forehead, some gray at the temples, older skin,",
              cues="same facial features, same clothes",
              neg_extra=", young face, smooth skin, dark hair, 35 years old, 45 years old"),
    "f": dict(age=70, prompt_age=77, ip=0.24,
              pre="elderly person, deep forehead wrinkles, crow's feet, sagging cheeks and jaw, thin lips, age spots, gray hair,",
              cues="same facial features, same clothes",
              neg_extra=", young face, smooth skin, dark hair, 40 years old, 50 years old, 55 years old, middle-aged"),
    "g": dict(age=85, prompt_age=94, ip=0.12,
              pre="extremely old frail elderly person, heavily wrinkled ancient face, loose sagging skin folds, deep forehead furrows, drooping eyelids, sunken cheeks, thin lips, liver spots, thin papery skin, white hair, near end of life,",
              cues="same facial features, same clothes, frail stooped elderly",
              neg_extra=", young face, smooth skin, youthful, dark hair, 40 years old, 50 years old, 60 years old, 70 years old, 75 years old, middle-aged, muscular, handsome, 80 years old"),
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
        return f"gray {d['hairstyle']}" if d["hairc"] != "gray" else f"{d['hairstyle']}"
    if stage == "g":
        return f"white {d['hairstyle']}"
    return f"{d['hairc']} {d['hairstyle']}"


def age_beard(d, stage):
    b = d.get("beard", "")
    if not b or b == "clean-shaven face":
        return b
    if stage == "e":
        return b + " with some gray"
    if stage == "f":
        return "gray " + b.replace(d["hairc"], "").strip() if d["hairc"] != "gray" else b
    if stage == "g":
        return "white " + b.replace(d["hairc"], "").strip()
    return b


def identity_prompt(d, stage):
    spec = AGES[stage]
    if stage == "d":
        who = d["who"]
        bits = [f"head and shoulders portrait of a {who}", d["face"], age_hair(d, stage)]
        if d.get("beard"):
            bits.append(age_beard(d, stage))
        if d.get("glasses"):
            bits.append("wearing " + d["glasses"])
        if d.get("earrings"):
            bits.append(d["earrings"])
        bits += [d["clothes"], d["build"], spec["cues"]]
        return ", ".join(bits) + ", neutral composed expression, " + STYLE
    parts = d["who"].split(" ")
    parts[1] = f"{spec['prompt_age']}-year-old"
    who = " ".join(parts)
    bits = [f"{spec['prompt_age']}-year-old {who}", d["face"], age_hair(d, stage)]
    if d.get("beard"):
        bits.append(age_beard(d, stage))
    if d.get("glasses"):
        bits.append("wearing " + d["glasses"])
    if d.get("earrings"):
        bits.append(d["earrings"])
    bits += [d["clothes"], d["build"], spec["cues"], "neutral composed expression", STYLE]
    return spec["pre"] + " " + ", ".join(bits)


def c102_prompt(e, gentle=False):
    g = "woman" if e["g"] == 0 else "man"
    skin = SKIN_WORDS[e["sk"][0]] + " skin"
    hair = HAIR_COLOR[e["hc"]] + " hair"
    bits = [f"fictional {g}", skin, hair]
    if e["gl"]:
        bits.append("wearing glasses")
    if e["g"] == 2 and e["fh"]:
        bits.append("neat short facial hair")
    base = "High-resolution restoration of exactly the supplied painted portrait of a " + ", ".join(bits)
    if gentle:
        return (base + ", preserve the same person, same face, same apparent age, same soft facial volumes and soft youthful rendering, "
                "same hairstyle, same glasses, same expression, same clothes and same mottled olive-brown backdrop, sharpen fine "
                "brushwork and facial detail without changing identity or age, do not add wrinkles, age lines, gaunt cheeks or sharp "
                "angular planes, " + STYLE)
    return (base + ", preserve the same person, same face, same apparent age, same hairstyle, same glasses, same expression, "
            "same clothes and same mottled olive-brown backdrop, sharpen fine brushwork and facial detail without "
            "changing identity or age, " + STYLE)


GENTLE_C102 = {"c102_09", "c102_13", "c102_16", "c102_20", "c102_21", "c102_30"}

# Per-file corrections found during visual review (kept explicit so other seeds/receipts stay fixed).
STAGE_FIXES = {
    "studio0004a": dict(prompt_extra=", clearly visible neat short brown mustache and neat short brown beard",
                         neg_remove=[", beard stubble"]),
    "studio0008g": dict(prompt_extra=", close-up head and shoulders portrait, face and shoulders filling the frame, cropped at the upper chest, plain studio backdrop",
                         neg_extra=", full body, standing, seated, sitting, chair, room, legs, lap, hands, knees, waist-up, three-quarter body, visible hands, visible suit jacket buttons",
                         seed_off=1),
    "studio0013g": dict(prompt_extra=", neat dark brown hair pulled into a low bun, no head covering",
                         neg_extra=", headscarf, head wrap, turban, hat, veil, hood, head covering, hair accessory, scarf"),
    "studio0014b": dict(neg_extra=", gray hair, gray temples, white hair, salt and pepper hair"),
    "studio0014c": dict(neg_extra=", gray hair, gray temples, white hair, salt and pepper hair"),
    "studio0017a": dict(prompt_extra=", wearing round thin glasses, visible eyeglasses", ip_weight=0.34,
                         neg_extra=", no glasses, without glasses, bare eyes"),
    "studio0018c": dict(neg_extra=", gray hair, gray temples, white hair, salt and pepper hair"),
    "studio0018d": dict(neg_extra=", gray hair, gray temples, white hair, salt and pepper hair"),
}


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
    ap.add_argument("--count", type=int, default=18, help="new identities in this batch")
    ap.add_argument("--skip-lo", type=int, default=0, help="skip first N identities in the batch list")
    args = ap.parse_args()
    root = args.root
    base = root / "desktop-preview/assets/portraits"
    catalog = read_catalog(root)
    queue = dict(schema=2, base="b10b5f6b01b01d5504f5e06a122c41b367ca49c4", style=STYLE, negative=NEG,
                 new=[], repairs=[])
    for d in IDENTITIES[args.skip_lo:args.skip_lo + args.count]:
        assert 3 <= int(d["i"][6:]) <= 1999
        stages = {}
        for st in GEN_ORDER:
            spec = AGES[st]
            is_base = st == "d"
            fix = STAGE_FIXES.get(f"{d['i']}{st}", {})
            neg_extra = spec.get("neg_extra", "") + fix.get("neg_extra", "")
            if st in "abc" and d.get("beard") and d["beard"] != "clean-shaven face":
                neg_extra += ""  # keep facial hair in every stage
            negative = NEG + neg_extra + (d.get("neg_young", "") if st in "abcd" else "") + d.get("neg_all", "")
            for token in fix.get("neg_remove", []):
                negative = negative.replace(token, "")
            prompt = identity_prompt(d, st) + fix.get("prompt_extra", "")
            stages[st] = dict(file=f"{d['i']}{st}.webp", id=d["i"], stage=st, target_age=spec["age"],
                              prompt=prompt, negative=negative,
                              seed=d["seed"] * 100 + ord(st) + fix.get("seed_off", 0), width=640, height=800,
                              init=None, anchor=None if is_base else f"{d['i']}d.png",
                              denoise=1.0, ip_weight=fix.get("ip_weight", spec["ip"]), steps=28, cfg=6.5,
                              ip_used=not is_base,
                              kind="new-base" if is_base else "age-t2i-ip")
        entry = dict(i=d["i"], g=d["g"], sk=d["sk"], hc=d["hc"], fh=d["fh"], gl=d["gl"],
                     b=[0, 1, 2, 3, 4, 5, 6], n=7)
        queue["new"].append(dict(entry=entry, seed=d["seed"], description=d["who"],
                                 stages=[stages[st] for st in GEN_ORDER]))
    for n in range(7, 37):
        rid = f"c102_{n:02d}"
        e = catalog[rid]
        gentle = rid in GENTLE_C102
        for st in "abc":
            f = f"{rid}{st}.webp"
            src = base / f
            queue["repairs"].append(dict(
                file=f, id=rid, stage=st, prompt=c102_prompt(e, gentle),
                negative=NEG + (", aged, older face, extra wrinkles, deep lines, gaunt, hollow cheeks, exaggerated angular face, sharp cheekbones, changed apparent age, older than original" if gentle else ""),
                seed=1020000 + n * 100 + ord(st), width=640, height=853,
                init=str(src.relative_to(root)).replace("\\", "/"), anchor=str(src.relative_to(root)).replace("\\", "/"),
                denoise=0.30 if gentle else 0.42, ip_weight=0.90 if gentle else 0.82,
                steps=28, cfg=6.5, kind="c102-restore-gentle" if gentle else "c102-restore",
                original_sha256=sha(src), original_size=[354, 472]))
    args.out.write_text(json.dumps(queue, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(new_identities=len(queue["new"]), new_files=sum(len(x["stages"]) for x in queue["new"]),
                          repairs=len(queue["repairs"]), out=str(args.out))))


if __name__ == "__main__":
    main()
