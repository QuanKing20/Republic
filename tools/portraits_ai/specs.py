"""Builds the prompt list for the AI portrait library (see docs/research/portrait-ai.md).
Each entry carries tags the game uses to pick a portrait: g (0 feminine, 2 masculine), sk (skin group 0-4), band (age band 0-2),
hc (hair colour group), fh (facial hair), gl (glasses). Usage: python3 specs.py out.json [per_cell=3]"""
import json, sys, random
R = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
SKIN = [  # (label used in the prompt, game skin indexes it stands for)
    ("a light-skinned white", [0, 1]), ("a tan Latino or Mediterranean", [2, 3]), ("a light brown South Asian or Middle Eastern", [3, 4]),
    ("a East Asian", [1, 2]), ("a dark brown Black", [5, 6, 7])]
BANDS = [("34 year old", 0), ("52 year old", 1), ("69 year old", 2)]
HAIR_F = [("short brown hair", "brown"), ("shoulder-length auburn hair", "red"), ("long dark hair", "black"), ("a blonde bob", "blond"), ("short natural curls", "black"), ("a neat bun", "brown")]
HAIR_M = [("short brown hair", "brown"), ("short black hair", "black"), ("short light brown hair", "blond"), ("a receding hairline", "brown"), ("short curly hair", "black"), ("a side part", "brown")]
CLOTH_F = ["a dark navy blazer and white blouse", "a charcoal blazer and white blouse", "a black blazer and light blue blouse", "a dark grey jacket and a pearl necklace"]
CLOTH_M = ["a dark navy suit, white shirt and blue tie", "a charcoal suit, white shirt and dark red tie", "a dark grey suit, white shirt and navy tie", "a black suit and white shirt with open collar"]
STYLE = ("formal oil painting portrait, realistic face, subtle brush strokes, muted natural colors, "
         "head and shoulders framing with the head centered and space above it, facing the camera straight on, "
         "plain solid dark navy blue studio backdrop, soft even frontal lighting")
NEG = ("green background, olive, yellow background, teal, purple, pink, orange background, saturated, neon, cartoon, anime, 3d render, deformed, blurry, "
       "text, signature, watermark, frame, border, close-up, cropped head, profile view, side view, three-quarter view, arms, hands, extra limbs, ugly, teeth")
def build(per=3, seed0=1000, tag='a'):
    out = []; n = 0
    for g in (0, 2):
        for si, (sl, sks) in enumerate(SKIN):
            for bi, (al, band) in enumerate(BANDS):
                for k in range(per):
                    hair, hc = R.choice(HAIR_F if g == 0 else HAIR_M); fh = 0; gl = 1 if R.random() < .25 else 0
                    if g == 2 and band >= 1 and R.random() < .3: fh = 1
                    if band == 2: hair, hc = ("white hair" if "bun" not in hair else "white hair in a bun"), "grey"
                    elif band == 1 and R.random() < .5: hair, hc = ("grey-streaked " + hair), hc
                    who = "woman" if g == 0 else "man"
                    d = f"{sl} {who}, {al}, with {hair}" + (", wearing glasses" if gl else "") + (", with a short trimmed beard" if fh else "")
                    cl = R.choice(CLOTH_F if g == 0 else CLOTH_M)
                    out.append({"id": f"{tag}{n:04d}", "prompt": f"head and shoulders portrait of {d}, wearing {cl}, neutral calm expression, looking at camera, {STYLE}",
                                "neg": NEG, "seed": seed0 + n, "tags": {"g": g, "sk": sks, "band": band, "hc": hc if band < 2 else "grey", "fh": fh, "gl": gl}})
                    n += 1
    return out
if __name__ == "__main__":
    s = build(int(sys.argv[2]) if len(sys.argv) > 2 else 3, int(sys.argv[3]) if len(sys.argv) > 3 else 1000, sys.argv[4] if len(sys.argv) > 4 else 'a'); json.dump(s, open(sys.argv[1], "w"), indent=1); print(len(s), "specs")

# ---- sketch-guided library (current method): middle-aged bases (band 1) painted over a layout sketch; the other two ages come from image-to-image.
def build_sketch(per=5, seed0=5000, tag='p'):
    global R
    out = []; n = 0
    for s in build(per, seed0, tag):
        t = s["tags"]
        if t["band"] != 1: continue
        sk = R.choice(t["sk"]); hc = t["hc"] if t["hc"] != "grey" else "brown"
        s = dict(s); s["id"] = f"{tag}{n:04d}"; n += 1
        s["sketch"] = {"sk": sk, "hc": hc, "g": t["g"], "blur": 14}; s["strength"] = .9
        s["prompt"] = s["prompt"].replace("formal oil painting portrait, realistic face, subtle brush strokes", "photorealistic oil painting portrait, detailed realistic skin texture, natural facial features, visible brush strokes")
        s["tags"] = dict(t, hc=hc); out.append(s)
    return out
if __name__ == "__main__" and len(sys.argv) > 2 and sys.argv[1] == "--sketch":
    pass
