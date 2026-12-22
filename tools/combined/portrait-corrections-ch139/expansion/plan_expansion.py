"""CH139 separate younger identity expansion batch: studio2041-2046 (six families).

Youth-anchored seven-stage ladders: stage a is a text-to-image young adult base (22),
b/c anchor to a, d is a text-to-image middle-age base (48), e/f/g anchor to d.
Native 640x800, no upscaling. Staged artwork only.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = "4b204ed1c6370b7f41fc6b2c132c19323b747b33"
STYLE = ("Realistic hand-painted oil portrait, classical commissioned political portrait, matte brushwork, "
         "visible fine oil texture, muted earth tones, subdued dark olive-brown mottled studio backdrop, close head and shoulders, "
         "soft directional light, calm serious expression, looking at the camera, dark tailored business clothes, "
         "no text, no letters, no initials, no signature, no watermark")
NEG = ("cartoon, caricature, anime, vector, sketch, photo, glossy, plastic skin, neon, saturated colors, "
       "text, letters, initials, signature, artist mark, watermark, frame, border, cropped head, profile view, "
       "side view, three-quarter view, extra people, hands, arms, open mouth, teeth, distorted face, deformed, "
       "extra limbs, ugly, famous person, celebrity, uniform, hat, veil, hood, black and white, grayscale, "
       "desaturated, sepia, crossed arms, folded arms, hands in frame")
HAIRC = {0: "black", 1: "brown", 2: "auburn", 3: "blond", 4: "gray"}

# id, g, sk, hc, fh, gl, who(d), face, hairstyle, beard, glasses, earrings, clothes, build, seed
TABLE = [
    ("studio2061", 0, [5, 6], 0, 0, 0, "fictional 44-year-old Black woman", "round face, high cheekbones, warm brown eyes, deep brown skin",
     "short natural coils", "", "", "small gold hoop earrings", "teal blazer over a cream blouse", "slender shoulders", 92061),
    ("studio2062", 2, [2, 3], 0, 0, 0, "fictional 43-year-old East Asian man", "oval face, dark almond eyes, light olive skin",
     "short straight black hair", "clean-shaven face", "", "", "charcoal suit, white shirt and navy tie", "lean shoulders", 92062),
    ("studio2063", 0, [3, 4], 1, 0, 0, "fictional 42-year-old Latina woman", "soft oval face, hazel eyes, warm tan skin",
     "long wavy brown hair", "", "", "small turquoise stud earrings", "burgundy blazer over an ivory blouse", "average shoulders", 92063),
    ("studio2064", 2, [0, 1], 2, 0, 0, "fictional 41-year-old white man", "long face, blue eyes, fair skin with light freckles",
     "short wavy auburn hair", "clean-shaven face", "", "", "forest green jacket, white shirt and brown tie", "lean shoulders", 92064),
]

AGES = {
    "a": dict(age=22, pa=22, ip=0.35,
              pre="young adult in the early twenties, adult facial structure and proportions, smooth fresh skin, bright eyes, no wrinkles, no gray hair, not a child, not a schoolboy, not a schoolgirl,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", child, boy, girl, teenager, baby face, 12 years old, 14 years old, 16 years old, schoolchild, wrinkles, facial lines, crow's feet, gray hair, aged skin, 40 years old, 50 years old, 60 years old"),
    "b": dict(age=28, pa=27, ip=0.40,
              pre="young adult, smooth fresh skin, soft youthful facial volume, clear bright eyes, no wrinkles, no lines, no gray hair,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", child, teenager, baby face, middle-aged, mature face, wrinkles, facial lines, crow's feet, gray hair, aged skin, 45 years old, 50 years old, 60 years old"),
    "c": dict(age=38, pa=35, ip=0.42,
              pre="adult in the mid-thirties, mature adult facial structure, fine expression lines around eyes, fresh face, no gray hair,",
              cues="same facial features, same clothes, no gray hair",
              neg_extra=", child, teenager, 20 years old, 25 years old, baby face, gray hair, old face, deep wrinkles, sagging skin, 50 years old, 60 years old"),
    "d": dict(age=48, pa=48, ip=0.80,
              pre="", cues="48 years old, mature adult face, natural middle-aged skin, composed expression", neg_extra=""),
    "e": dict(age=60, pa=63, ip=0.42,
              pre="mature older adult, clear age lines around eyes and forehead, some gray at the temples, older skin,",
              cues="same facial features, same clothes",
              neg_extra=", young face, smooth skin, dark hair, 35 years old, 45 years old"),
    "f": dict(age=70, pa=77, ip=0.24,
              pre="elderly person, deep forehead wrinkles, crow's feet, sagging cheeks and jaw, thin lips, age spots, gray hair,",
              cues="same facial features, same clothes",
              neg_extra=", young face, smooth skin, dark hair, 40 years old, 50 years old, 55 years old, middle-aged"),
    "g": dict(age=85, pa=94, ip=0.12,
              pre="extremely old frail elderly person, heavily wrinkled ancient face, loose sagging skin folds, deep forehead furrows, drooping eyelids, sunken cheeks, thin lips, liver spots, thin papery skin, white hair, near end of life,",
              cues="same facial features, same clothes, frail stooped elderly",
              neg_extra=", young face, smooth skin, youthful, dark hair, 40 years old, 50 years old, 60 years old, 70 years old, 75 years old, middle-aged, muscular, handsome, 80 years old"),
}
ORDER = ["a", "b", "c", "d", "e", "f", "g"]
FIX = {
    "studio2061a": dict(seed_off=3, pe=", single portrait of one woman, one face, close head and shoulders, teal blazer over cream blouse, plain dark olive-brown mottled studio backdrop, matte oil painting", ne=", collage, grid, multiple people, multiple views, text, document, page, contact sheet, side view, back view, inset, panel, tiles, duplicate faces, different clothes"),
    "studio2061b": dict(seed_off=3, pe=", single portrait of one woman, one face, close head and shoulders, teal blazer over cream blouse, plain dark olive-brown mottled studio backdrop, matte oil painting", ne=", collage, grid, multiple people, multiple views, text, document, page, contact sheet, side view, back view, inset, panel, tiles, duplicate faces, different clothes"),
    "studio2061c": dict(pe=", single portrait of one woman, one face, plain dark olive-brown mottled studio backdrop, close head and shoulders, teal blazer over cream blouse", ne=", collage, grid, multiple people, light background, beige background"),
    "studio2062a": dict(seed_off=3, pe=", single portrait of one adult man, male, masculine jawline, short straight black hair, one face, plain solid studio backdrop, close head and shoulders, charcoal suit white shirt navy tie, subdued dark olive-brown mottled backdrop, matte oil painting", ne=", woman, female, feminine, girl, pale skin, bow tie, collage, grid, multiple people, contact sheet, strip, split image, panels, tiles, inset, duplicate faces, white background, light gray background"),
    "studio2062b": dict(seed_off=3, pe=", single portrait of one adult man, male, masculine jawline, short straight black hair, one face, subdued dark olive-brown mottled studio backdrop, close head and shoulders, charcoal suit white shirt navy tie, matte brushwork", ne=", woman, female, feminine, girl, pale skin, bow tie, white background, light gray background, pale background, studio backdrop lights, collage, grid"),
    "studio2062c": dict(seed_off=3, pe=", single portrait of one adult man, male, masculine jawline, short straight black hair, one face, subdued dark olive-brown mottled studio backdrop, close head and shoulders, charcoal suit white shirt navy tie, matte brushwork", ne=", woman, female, feminine, girl, pale skin, bow tie, white background, light gray background, pale background, collage, grid"),
    "studio2062g": dict(seed_off=3, pe=", single very elderly man, one face, close head and shoulders portrait, face and shoulders filling the frame, plain dark olive-brown mottled studio backdrop, full rectangular painted canvas, matte oil painting", ne=", collage, grid, multiple people, four portraits, split image, panel, tiles, inset, duplicate faces, diptych, contact sheet, oval frame, arched border, vignette, circular frame, dark corners, frame, border, seated, full body, small figure"),
    "studio2063a": dict(seed_off=1, pe=", single portrait of one woman, one face, plain dark olive-brown mottled studio backdrop, close head and shoulders, burgundy blazer over ivory blouse", ne=", white blotch, white background, white fabric, light background, smoke, abstract white shapes, collage, grid, multiple people"),
    "studio2063b": dict(pe=", single portrait of one woman, one face, plain dark olive-brown mottled studio backdrop, close head and shoulders, burgundy blazer over ivory blouse", ne=", white background, white fabric, light background, pale background, collage, grid, multiple people"),
    "studio2063c": dict(pe=", single portrait of one woman, one face, plain dark olive-brown mottled studio backdrop, close head and shoulders, burgundy blazer over ivory blouse", ne=", white background, light background, collage, grid"),
    "studio2063d": dict(seed_off=1, pe=", full painted background, no white edge, no white border, matte oil painting", ne=", white edge, white border, white bar, white band, white strip, unpainted canvas, raw canvas edge, frame, border"),
}


def age_hair(d, st):
    if st == "e":
        return f"{d['hairc']} {d['hairstyle']} with a little gray at the temples"
    if st == "f":
        return f"gray {d['hairstyle']}"
    if st == "g":
        return f"white {d['hairstyle']}"
    return f"{d['hairc']} {d['hairstyle']}"


def prompt(d, st):
    spec = AGES[st]
    if st == "d":
        bits = [f"head and shoulders portrait of a {d['who']}", d["face"], age_hair(d, st)]
        if d.get("beard"):
            bits.append(d["beard"])
        bits += [d["clothes"], d["build"], spec["cues"]]
        return ", ".join(bits) + ", neutral composed expression, " + STYLE
    parts = d["who"].split(" ")
    parts[1] = f"{spec['pa']}-year-old"
    who = " ".join(parts)
    bits = [f"{spec['pa']}-year-old {who}", d["face"], age_hair(d, st)]
    if d.get("beard"):
        bits.append(d["beard"])
    bits += [d["clothes"], d["build"], spec["cues"], "neutral composed expression", STYLE]
    return spec["pre"] + " " + ", ".join(bits)


queue = dict(schema=4, base=BASE, new=[], repairs=[])
catalog = []
for (eid, g, sk, hc, fh, gl, who, face, hairstyle, beard, glasses, earrings, clothes, build, seed) in TABLE:
    d = dict(i=eid, g=g, sk=sk, hc=hc, fh=fh, gl=gl, who=who, face=face, hairc=HAIRC[hc], hairstyle=hairstyle,
             beard=beard, glasses=glasses, earrings=earrings, clothes=clothes, build=build, seed=seed)
    stages = []
    for st in ORDER:
        spec = AGES[st]
        fix = FIX.get(f"{eid}{st}", {})
        neg_extra = spec["neg_extra"] + fix.get("ne", "")
        if d.get("beard") == "clean-shaven face" and st in "abc":
            neg_extra += ", mustache, beard, goatee, stubble, facial hair"
        if st == "d":
            base, anchor, ipw, kind = True, None, spec["ip"], "new-base"
        elif st == "a":
            base, anchor, ipw, kind = True, None, 0.0, "new-base"
        elif st in "bc":
            base, anchor, ipw, kind = False, f"{eid}a.png", spec["ip"], "age-t2i-ip"
        else:
            base, anchor, ipw, kind = False, f"{eid}d.png", spec["ip"], "age-t2i-ip"
        stages.append(dict(file=f"{eid}{st}.webp", id=eid, stage=st, target_age=spec["age"],
                           prompt=prompt(d, st) + fix.get("pe", ""), negative=NEG + neg_extra,
                           seed=seed * 100 + ord(st) + fix.get("seed_off", 0), width=640, height=800, init=None, anchor=anchor,
                           denoise=1.0, ip_weight=ipw, steps=28, cfg=6.5, ip_used=not base, kind=kind))
    queue["new"].append(dict(entry=dict(i=eid, g=g, sk=sk, hc=hc, fh=fh, gl=gl, b=[0, 1, 2, 3, 4, 5, 6], n=7),
                             seed=seed, description=who, stages=stages))
    catalog.append(dict(i=eid, g=g, sk=sk, hc=hc, fh=fh, gl=gl, b=[0, 1, 2, 3, 4, 5, 6], n=7))

(HERE / "queue.json").write_text(json.dumps(queue, indent=2) + "\n", encoding="utf-8")
(HERE / "catalog-append.json").write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
print("wrote", HERE / "queue.json", "identities", len(queue["new"]), "files", sum(len(x["stages"]) for x in queue["new"]))
