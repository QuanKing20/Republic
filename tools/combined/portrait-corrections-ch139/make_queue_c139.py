"""Build CH139 correction jobs from exact #548 reference ladders.

Each rejected frame is repainted at 640x800 using neighboring stages of the
same identity as img2img init and IP-Adapter reference.
"""
import json
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
REF = HERE / "reference"
PNG = HERE / "reference_png"
PNG.mkdir(exist_ok=True)
for p in sorted(REF.rglob("*.webp")):
    out = PNG / p.parent.name / (p.stem + ".png")
    out.parent.mkdir(exist_ok=True)
    Image.open(p).convert("RGB").save(out)

STYLE = ("Realistic hand-painted oil portrait, classical commissioned political portrait, matte brushwork, "
         "visible fine oil texture, muted earth tones, subdued dark olive-brown mottled studio backdrop, close head and shoulders, "
         "soft directional light, calm serious expression, looking at the camera, dark tailored business clothes, "
         "no text, no letters, no initials, no signature, no watermark")
NEG = ("cartoon, caricature, anime, vector, sketch, photo, glossy, plastic skin, neon, saturated colors, "
       "text, letters, initials, signature, artist mark, watermark, frame, border, cropped head, profile view, "
       "side view, three-quarter view, extra people, hands, arms, open mouth, teeth, distorted face, deformed, "
       "extra limbs, ugly, famous person, celebrity, uniform, hat, veil, hood, black and white, grayscale, "
       "desaturated, sepia, crossed arms, folded arms, hands in frame")


def ref(eid, st):
    return str(PNG / eid / f"{eid}{st}.png").replace("\\", "/")


JOBS = [
    dict(id="studio0015", stage="d", init="c", anchor="c", denoise=0.58, ip=0.40, seed_off=100,
         prompt=("head and shoulders portrait of a fictional 48-year-old white woman, oval face, green eyes, fair skin with light freckles, "
                 "long straight hair tied back, pearl stud earrings, teal blazer over a cream blouse, slender shoulders, clearly 48 years old, "
                 "mature middle-aged face, fine expression lines around eyes, slight maturity, frontal view, face and shoulders centered and filling the frame, "
                 "same close head-and-shoulders framing and scale as the other stages, neutral composed expression, ") + STYLE,
         neg_extra=", three-quarter body, turned shoulders, lower crop, waist-up, seated, chair, room, full body, small figure, zoomed out, dark lighting"),
    dict(id="studio0018", stage="f", init="e", anchor="e", denoise=0.55, ip=0.35, seed_off=200,
         prompt=("head and shoulders portrait of a fictional 70-year-old Mediterranean man, long oval face, hazel eyes, light olive skin, short curly gray hair, "
                 "clean-shaven face, slate grey suit, white shirt and teal tie, lean shoulders, clearly 70 years old, elderly person, deep forehead wrinkles, "
                 "crow's feet, sagging cheeks and jaw, gray eyebrows, frontal view, close head and shoulders filling the frame, same framing and scale, "
                 "muted olive-brown mottled painted backdrop, neutral composed expression, ") + STYLE,
         neg_extra=", white background, white backdrop, bright background, pale background, sketch, drawing, pencil, watercolor, illustration, flat colors, line art, younger, dark hair"),
    dict(id="studio0019", stage="e", init="f", anchor="f", denoise=0.55, ip=0.40, seed_off=300,
         prompt=("head and shoulders portrait of a fictional 60-year-old Black woman, round face, high cheekbones, dark brown eyes, deep brown skin, "
                 "short natural afro with gray streaks at the temples, small silver hoop earrings, taupe brown blazer over a mustard yellow blouse, average shoulders, "
                 "clearly 60 years old, mature older adult, fine age lines around eyes and forehead, frontal view, close head and shoulders filling the frame, "
                 "same framing and scale, neutral composed expression, ") + STYLE,
         neg_extra=", side-swept hair, straight hair, wig, long hair, different earrings, necklace, huge earrings, bare shoulders, younger, 40 years old, 45 years old, smooth skin, dark hair"),
    dict(id="studio0020", stage="d", init="c", anchor="c", denoise=0.58, ip=0.35, seed_off=400,
         prompt=("head and shoulders portrait of a fictional 48-year-old white man, square jaw, grey-blue eyes, fair skin, neat short blond hair with a little gray at the temples, "
                 "clean-shaven face, navy suit, white shirt and burgundy tie, broad shoulders, clearly 48 years old, mature middle-aged face, fine expression lines, "
                 "frontal view, close-up head and shoulders portrait, face and shoulders filling the frame, cropped at upper chest, same scale and framing as the other stages, "
                 "medium warm painterly lighting, neutral composed expression, ") + STYLE,
         neg_extra=", small figure, zoomed out, distant, full body, waist-up, seated, chair, room, dark shadow, underexposed, black background, younger, 35 years old"),
    dict(id="studio0022", stage="a", init="b", anchor="b", denoise=0.55, ip=0.40, seed_off=500,
         prompt=("head and shoulders portrait of a fictional 22-year-old South Asian man, broad face, brown skin, dark eyes, short black hair, "
                 "full black beard without any gray, dark mustache, no gray temples, wearing dark rectangular glasses, visible eyeglasses, grey suit, white shirt and burgundy tie, "
                 "stocky build, youthful 22-year-old appearance, smooth young adult skin, no wrinkles, frontal view, close head and shoulders filling the frame, "
                 "same framing and scale, neutral composed expression, ") + STYLE,
         neg_extra=", gray hair, gray beard, gray temples, white hair, white beard, salt and pepper, mature face, 35 years old, 40 years old, 45 years old, wrinkles, no glasses, without glasses, bare eyes"),
    dict(id="studio0023", stage="d", init="c", anchor="c", denoise=0.58, ip=0.35, seed_off=600,
         prompt=("head and shoulders portrait of a fictional 48-year-old white woman, soft oval face, blue eyes, fair skin, short wavy light blonde hair, small diamond stud earrings, "
                 "dark navy blazer over a light grey blouse, average shoulders, clearly 48 years old, mature middle-aged face, fine expression lines around eyes, "
                 "frontal view, close-up head and shoulders portrait, face and shoulders filling the frame, cropped at upper chest, same scale and framing as the other stages, "
                 "medium warm painterly lighting, neutral composed expression, ") + STYLE,
         neg_extra=", seated, sitting, chair, three-quarter pose, turned body, full body, waist-up, small figure, zoomed out, dark background, dark lighting, hands, arms"),
    dict(id="studio0024", stage="d", init="e", anchor="c", denoise=0.52, ip=0.35, seed_off=700,
         prompt=("head and shoulders portrait of a fictional 48-year-old Latino man, square face, warm brown eyes, tan skin, short wavy brown hair with gray at the temples, "
                 "short brown beard with gray streaks, salt-and-pepper beard, charcoal suit, white shirt and rust tie, average shoulders, clearly 48 years old, mature middle-aged face, "
                 "fine expression lines around eyes and forehead, frontal view, close head and shoulders filling the frame, same framing and scale, neutral composed expression, ") + STYLE,
         neg_extra=", dark young hair, black goatee only, clean-shaven, 30 years old, 35 years old, younger face, smooth skin, white beard"),
]

queue = dict(schema=4, base="4b204ed1c6370b7f41fc6b2c132c19323b747b33", new=[], repairs=[])
for j in JOBS:
    eid, st = j["id"], j["stage"]
    job = dict(
        file=f"{eid}{st}.webp", id=eid, stage=st, target_age={"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}[st],
        prompt=j["prompt"], negative=NEG + j["neg_extra"], seed=3315 + int(eid[6:]) * 10 + ord(st) + j["seed_off"],
        width=640, height=800, init=ref(eid, j["init"]), anchor=ref(eid, j["anchor"]),
        denoise=j["denoise"], ip_weight=j["ip"], steps=28, cfg=6.5, ip_used=True, kind="ch139-correction",
    )
    queue["new"].append(dict(entry=dict(i=eid), seed=job["seed"], description="CH139 correction", stages=[job]))

(HERE / "queue.json").write_text(json.dumps(queue, indent=2) + "\n", encoding="utf-8")
print("wrote", HERE / "queue.json", "jobs", len(JOBS))
