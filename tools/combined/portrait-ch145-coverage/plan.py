"""Deterministic queue for CH145 demand-led portrait families.

  python plan.py <out_queue.json>

Two new seven-age identities (stage a youngest, g oldest) for the two highest
unmet appearance requests rechecked on exact pin aa9614ab:
  civic4304  feminine, medium-dark skin (sk 5), brown hair (hc 1), clean-shaven, no glasses
  civic4305  feminine, light-medium skin (sk 3), red hair (hc 2), clean-shaven, no glasses

Fixed model/quality settings from the existing local portrait factory:
SDXL base sd_xl_base_1.0.safetensors, ViT-H CLIP vision, ViT-H IP-Adapter,
28 steps, CFG 6.5, dpmpp_2m/karras, native 640x800 (SDXL latent 640x816
center-cropped to 640x800, no upscaling). Stage d is a text-to-image base;
stage a is re-anchored to d to keep the same face; b/c anchor to a; e/f/g
anchor to d. Only installed local ComfyUI resources are used.
"""
import argparse
import json
from pathlib import Path

PIN = "aa9614abc6947886206272fddb882d678404b88d"
STYLE = ("Realistic hand-painted oil portrait, classical commissioned political portrait, matte brushwork, "
         "visible fine oil texture, muted earth tones, subdued dark olive-brown mottled studio backdrop, close head and shoulders, "
         "soft directional light, calm serious expression, looking at the camera, dark tailored business clothes, "
         "no text, no letters, no initials, no signature, no watermark")
NEG = ("cartoon, caricature, anime, vector, sketch, photo, glossy, plastic skin, neon, saturated colors, "
       "text, letters, initials, signature, artist mark, watermark, frame, border, cropped head, profile view, "
       "side view, three-quarter view, extra people, hands, arms, open mouth, teeth, distorted face, deformed, "
       "extra limbs, ugly, famous person, celebrity, uniform, hat, veil, hood, black and white, grayscale, "
       "desaturated, sepia, crossed arms, folded arms, hands in frame, glasses, eyeglasses, spectacles, "
       "sunglasses, beard, mustache, goatee, facial hair, beard stubble")

IDENTITIES = [
    dict(
        i="civic4304", g=0, sk=[5], hc=1, fh=0, gl=0,
        who="fictional 44-year-old dark-skinned brown woman",
        face="deep medium-dark brown skin, rich brown complexion, brown-skinned woman with medium-dark brown skin, warm dark brown eyes, oval face, high cheekbones, soft natural brows",
        hairc="brown", hairstyle="shoulder-length wavy hair",
        hair_note=", clearly brown hair, warm chestnut brown hair, medium brown hair",
        earrings="small gold stud earrings",
        clothes="burgundy blazer over a cream blouse", build="average shoulders",
        seed=4304,
        request="feminine medium-dark skin (5), brown hair, no facial hair, no glasses",
        neg_extra=", caucasian, european, light complexion, fair skin, pale skin, light skin, white skin, porcelain skin, olive skin, tan skin, light brown skin, rosy pink cheeks",
        stage_neg={"a": ", gray hair, blonde hair, red hair, black hair, olive skin, tan skin",
                   "b": ", gray hair, blonde hair, red hair, black hair, olive skin, tan skin",
                   "c": ", gray hair, blonde hair, red hair, black hair, olive skin, tan skin",
                   "d": ", blonde hair, red hair, black hair, olive skin, tan skin",
                   "e": ", blonde hair, red hair, black hair, olive skin, tan skin",
                   "f": ", brown hair, black hair, red hair, olive skin, tan skin",
                   "g": ", brown hair, dark hair, black hair, red hair, olive skin, tan skin"},
    ),
    dict(
        i="civic4305", g=0, sk=[3], hc=2, fh=0, gl=0,
        who="fictional 44-year-old woman",
        face="light-medium warm skin with light freckles, green eyes, heart-shaped face, defined cheekbones, soft arched brows, natural red eyebrows",
        hairc="red", hairstyle="shoulder-length wavy hair",
        hair_note=", vivid copper red hair, clearly red hair, bright auburn red hair",
        earrings="small pearl stud earrings",
        clothes="forest green blazer over a cream blouse", build="average shoulders",
        seed=4305,
        request="feminine light-medium skin (3), red hair, no facial hair, no glasses",
        neg_extra="",
        stage_neg={"a": ", brown hair, dark hair, black hair, blonde hair, gray hair, dark eyebrows, burgundy blazer, red jacket, turtleneck, high collar",
                   "b": ", brown hair, dark hair, black hair, blonde hair, gray hair, dark eyebrows, burgundy blazer, red jacket, turtleneck, high collar",
                   "c": ", brown hair, dark hair, black hair, blonde hair, gray hair, dark eyebrows, burgundy blazer, red jacket, turtleneck, high collar",
                   "d": ", brown hair, dark hair, black hair, blonde hair, dark eyebrows, burgundy blazer, red jacket, turtleneck, high collar",
                   "e": ", brown hair, dark hair, black hair, blonde hair, burgundy blazer, red jacket, turtleneck, high collar",
                   "f": ", red hair, brown hair, dark hair, black hair, burgundy blazer, red jacket, turtleneck, high collar",
                   "g": ", gray hair, red hair, brown hair, dark hair, black hair, smooth skin, burgundy blazer, red jacket, turtleneck, high collar"},
    ),
]

AGES = {
    "a": dict(age=22, prompt_age=21, ip=0.45,
              pre="very youthful young adult in her early twenties, smooth fresh skin with no lines, bright eyes, full youthful cheeks, no wrinkles, no gray hair,",
              cues="same facial features, same hair colour, same clothes, no gray hair",
              neg_extra=", middle-aged, mature face, wrinkles, facial lines, crow's feet, gray hair, aged skin, 35 years old, 40 years old, 50 years old, 60 years old, gaunt"),
    "b": dict(age=28, prompt_age=27, ip=0.40,
              pre="young adult, smooth fresh skin, soft youthful facial volume, clear bright eyes, no wrinkles, no lines, no gray hair,",
              cues="same facial features, same hair colour, same clothes, no gray hair",
              neg_extra=", middle-aged, mature face, wrinkles, facial lines, crow's feet, gray hair, aged skin, 40 years old, 50 years old, 60 years old"),
    "c": dict(age=38, prompt_age=36, ip=0.46,
              pre="adult in her mid thirties, smooth skin with only faint expression lines, fresh face, no gray hair,",
              cues="same facial features, same hair colour, same clothes, no gray hair",
              neg_extra=", gray hair, old face, deep wrinkles, sagging skin, 50 years old, 60 years old"),
    "d": dict(age=48, prompt_age=48, ip=0.0,
              pre="", cues="48 years old, mature adult face, natural middle-aged skin, composed expression", neg_extra=""),
    "e": dict(age=60, prompt_age=64, ip=0.40,
              pre="mature older adult, clear age lines around eyes and forehead, some gray at the temples, older skin, slightly looser jawline,",
              cues="same facial features, same clothes, same hair colour with a little gray at the temples",
              neg_extra=", young face, smooth skin, 30 years old, 35 years old, 40 years old, 45 years old"),
    "f": dict(age=70, prompt_age=78, ip=0.22,
              pre="elderly person, deep forehead wrinkles, crow's feet, sagging cheeks and jaw, thin lips, age spots, gray hair,",
              cues="same facial features, same clothes, gray hair",
              neg_extra=", young face, smooth skin, 40 years old, 50 years old, 55 years old, middle-aged"),
    "g": dict(age=85, prompt_age=95, ip=0.10,
              pre="extremely old frail elderly person, heavily wrinkled ancient face, loose sagging skin folds, deep forehead furrows, drooping eyelids, sunken cheeks, thin lips, liver spots, thin papery skin, snowy white hair, near end of life,",
              cues="same facial features, same clothes, white hair, frail stooped elderly",
              neg_extra=", young face, smooth skin, youthful, 40 years old, 50 years old, 60 years old, 70 years old, 75 years old, middle-aged, muscular, handsome, 80 years old"),
}

# Stage d is the first generated base; a anchors to d; b/c anchor to a; e/f/g anchor to d.
ORDER = ["d", "a", "b", "c", "e", "f", "g"]
ANCHOR = {"d": None, "a": "d", "b": "a", "c": "a", "e": "d", "f": "d", "g": "d"}

# QA pass 3 accepted overrides for the two oldest frames (regeneration tested in work/test4, work/test5).
STAGE_OVERRIDES = {
  "civic4304g.webp": {
    "prompt": "extremely old frail elderly person, heavily wrinkled ancient face, loose sagging skin folds, deep forehead furrows, drooping eyelids, sunken cheeks, thin lips, liver spots, thin papery skin, snowy white hair, near end of life, wearing a burgundy blazer over a cream blouse, same head and shoulders framing and scale as the other stages, 95-year-old fictional 95-year-old dark-skinned brown woman, deep medium-dark brown skin, rich brown complexion, brown-skinned woman with medium-dark brown skin, warm dark brown eyes, oval face, high cheekbones, soft natural brows, white shoulder-length wavy hair, clean-shaven smooth face, no facial hair, small gold stud earrings, burgundy blazer over a cream blouse, average shoulders, same facial features, same clothes, white hair, frail stooped elderly, neutral composed expression, Realistic hand-painted oil portrait, classical commissioned political portrait, matte brushwork, visible fine oil texture, muted earth tones, subdued dark olive-brown mottled studio backdrop, close head and shoulders, soft directional light, calm serious expression, looking at the camera, dark tailored business clothes, no text, no letters, no initials, no signature, no watermark",
    "negative": "cartoon, caricature, anime, vector, sketch, photo, glossy, plastic skin, neon, saturated colors, text, letters, initials, signature, artist mark, watermark, frame, border, cropped head, profile view, side view, three-quarter view, extra people, hands, arms, open mouth, teeth, distorted face, deformed, extra limbs, ugly, famous person, celebrity, uniform, hat, veil, hood, black and white, grayscale, desaturated, sepia, crossed arms, folded arms, hands in frame, glasses, eyeglasses, spectacles, sunglasses, beard, mustache, goatee, facial hair, beard stubble, young face, smooth skin, youthful, 40 years old, 50 years old, 60 years old, 70 years old, 75 years old, middle-aged, muscular, handsome, 80 years old, caucasian, european, light complexion, fair skin, pale skin, light skin, white skin, porcelain skin, olive skin, tan skin, light brown skin, rosy pink cheeks, brown hair, dark hair, black hair, red hair, beige cardigan, tan jacket, brown cardigan, cream cardigan, giant face, extreme close-up, cropped shoulders",
    "seed": 4304108,
    "ip_weight": 0.14
  },
  "civic4305g.webp": {
    "prompt": "head and shoulders portrait of a very old gaunt 88-year-old fictional woman with light-medium warm skin, faint freckles, green eyes, heart-shaped face, hollow sunken cheeks, deep forehead wrinkles, crow's feet, sagging jawline, age spots, thin lips, papery wrinkled skin, white shoulder-length wavy hair, white hair, elderly white hair, clean-shaven smooth face, no facial hair, small pearl stud earrings, forest green blazer over a cream blouse, average shoulders, same facial features, same clothes, frail stooped elderly, neutral composed expression, Realistic hand-painted oil portrait, classical commissioned political portrait, matte brushwork, visible fine oil texture, muted earth tones, subdued dark olive-brown mottled studio backdrop, close head and shoulders, soft directional light, calm serious expression, looking at the camera, dark tailored business clothes, no text, no letters, no initials, no signature, no watermark",
    "negative": "cartoon, caricature, anime, vector, sketch, photo, glossy, plastic skin, neon, saturated colors, text, letters, initials, signature, artist mark, watermark, frame, border, cropped head, profile view, side view, three-quarter view, extra people, hands, arms, open mouth, teeth, distorted face, deformed, extra limbs, ugly, famous person, celebrity, uniform, hat, veil, hood, black and white, grayscale, desaturated, sepia, crossed arms, folded arms, hands in frame, glasses, eyeglasses, spectacles, sunglasses, beard, mustache, goatee, facial hair, beard stubble, young face, smooth skin, youthful, 40 years old, 50 years old, 60 years old, 70 years old, 75 years old, middle-aged, muscular, handsome, 80 years old, red hair, brown hair, black hair, burgundy blazer, red jacket, turtleneck, high collar, brown hair, black hair, auburn hair, red hair, dark hair, necklace, pearl necklace, dangling earrings, drop earrings, beige cardigan, tan jacket, cream shawl, shawl, 50 years old, 60 years old, 65 years old, 70 years old, 75 years old, 80 years old",
    "seed": 4305132,
    "ip_weight": 0.15
  }
}


def hair_phrase(d, stage):
    hc = d["hairc"]
    if stage == "e":
        return f"{hc} {d['hairstyle']} with a little gray at the temples"
    if stage == "f":
        return f"gray {d['hairstyle']}"
    if stage == "g":
        return f"white {d['hairstyle']}"
    return f"{hc} {d['hairstyle']}"


def prompt_for(d, stage):
    spec = AGES[stage]
    pa = spec["prompt_age"]
    note = d["hair_note"] if stage in "abcd" else (", clearly " + d["hairc"] + " hair" if stage == "e" else "")
    if stage == "d":
        bits = [f"head and shoulders portrait of a {d['who']}", d["face"], hair_phrase(d, stage) + note,
                "clean-shaven smooth face, no facial hair", d["earrings"], d["clothes"], d["build"],
                spec["cues"], "neutral composed expression", STYLE]
        return ", ".join(bits)
    who = d["who"].replace("44-year-old", f"{pa}-year-old")
    bits = [f"{pa}-year-old {who}", d["face"], hair_phrase(d, stage) + note,
            "clean-shaven smooth face, no facial hair", d["earrings"], d["clothes"], d["build"],
            spec["cues"], "neutral composed expression", STYLE]
    return spec["pre"] + " " + ", ".join(bits)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=Path)
    args = ap.parse_args()
    jobs = []
    for d in IDENTITIES:
        eid = d["i"]
        for st in ORDER:
            spec = AGES[st]
            anchor = ANCHOR[st]
            neg = NEG + spec["neg_extra"] + d.get("neg_extra", "")
            extra = d.get("stage_neg", {}).get(st)
            if extra:
                # de-duplicate tokens already present
                for tok in [t.strip() for t in extra.split(",") if t.strip()]:
                    if tok not in [x.strip() for x in neg.split(",")]:
                        neg += ", " + tok
            fn = f"{eid}{st}.webp"
            ovr = STAGE_OVERRIDES.get(fn, {})
            job = dict(
                file=fn, id=eid, stage=st, target_age=spec["age"],
                prompt=ovr.get("prompt", prompt_for(d, st)), negative=ovr.get("negative", neg),
                seed=ovr.get("seed", d["seed"] * 1000 + ord(st)),
                width=640, height=800, steps=28, cfg=6.5,
                denoise=1.0,
                anchor=f"{eid}{anchor}.png" if anchor else None,
                ip_weight=ovr.get("ip_weight", spec["ip"] if anchor else 0.0),
                ip_used=bool(anchor),
                kind="new-base" if not anchor else "age-t2i-ip",
            )
            jobs.append(job)
    out = dict(
        schema="republic-portrait-ch145-coverage/1",
        pin=PIN,
        branch="freebuff/ch145-coverage-art-1222",
        style=STYLE, negative=NEG,
        settings=dict(checkpoint="sd_xl_base_1.0.safetensors",
                      clip_vision="CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors",
                      ipadapter="ip-adapter_sdxl_vit-h.safetensors",
                      steps=28, cfg=6.5, sampler="dpmpp_2m", scheduler="karras",
                      width=640, height=800, webp_quality=90, webp_method=6),
        identities=[dict(entry=dict(i=d["i"], g=d["g"], sk=d["sk"], hc=d["hc"], fh=d["fh"], gl=d["gl"],
                                    b=[0, 1, 2, 3, 4, 5, 6], n=7),
                         description=d["who"], request=d["request"], seed=d["seed"],
                         visualTraits=d["face"] + ", " + d["hairc"] + " " + d["hairstyle"]
                                     + ", " + d["earrings"] + ", " + d["clothes"])
                    for d in IDENTITIES],
        jobs=jobs,
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(identities=len(IDENTITIES), jobs=len(jobs), out=str(args.out))))


if __name__ == "__main__":
    main()
