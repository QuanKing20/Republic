"""Build the deterministic portrait-factory queue for base 2a552c0d (CH120).

  python plan.py <repo_root> <out_queue.json> [--count N] [--skip-lo N]

Outputs a JSON job list: new seven-stage identities in studio0015-0064
(native 640x800). Nothing is generated or edited here. Prompts and seeds are
fixed so every batch is reproducible.

Age stages: stage d (48) is a text-to-image base. Stages a/b/c/e/f/g are
text-to-image paintings with the IP-Adapter anchored to the identity's own d
painting, so the age prompt controls apparent age while the adapter keeps the
same face. Age words deliberately overshoot the band targets slightly.
"""
import argparse, json
from pathlib import Path

BASE = "2a552c0d7db40a8d88d9d57363578dfefe54ceeb"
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

# (id, g, sk, hc, fh, gl, who, face, hairstyle, beard, glasses, earrings, clothes, build, seed)
TABLE = [
    ("studio0015", 0, [0, 1], 2, 0, 0, "fictional 44-year-old white woman", "oval face, green eyes, fair skin with light freckles", "long straight hair tied back", "", "", "pearl stud earrings", "teal blazer over a cream blouse", "slender shoulders", 3315),
    ("studio0016", 2, [5, 6], 0, 1, 0, "fictional 47-year-old Black man", "strong jawline, deep brown skin, brown eyes", "short faded haircut", "trimmed short black beard", "", "", "charcoal suit, light blue shirt and dark red tie", "athletic shoulders", 3416),
    ("studio0017", 0, [3, 4], 0, 0, 1, "fictional 43-year-old Southeast Asian woman", "heart-shaped face, dark brown eyes, warm tan skin", "shoulder-length straight hair", "", "round thin glasses", "", "plum blazer over a pale pink blouse", "average shoulders", 3517),
    ("studio0018", 2, [1, 2], 1, 0, 0, "fictional 46-year-old Mediterranean man", "long oval face, hazel eyes, light olive skin", "short curly hair", "clean-shaven face", "", "", "slate grey suit, white shirt and teal tie", "lean shoulders", 3618),
    ("studio0019", 0, [6, 7], 0, 0, 0, "fictional 42-year-old Black woman", "round face, high cheekbones, dark brown eyes, deep brown skin", "short natural afro", "", "", "small silver hoop earrings", "mustard blazer over a white blouse", "average shoulders", 3719),
    ("studio0020", 2, [0, 1], 3, 0, 0, "fictional 45-year-old white man", "square jaw, grey-blue eyes, fair skin", "neat short blond hair", "", "", "", "navy suit, white shirt and burgundy tie", "broad shoulders", 3820),
    ("studio0021", 0, [1, 2], 0, 0, 1, "fictional 46-year-old East Asian woman", "oval face, dark almond eyes, light olive skin", "sleek shoulder-length black hair", "", "thin gold-rimmed glasses", "small pearl earrings", "emerald green blazer over a white blouse", "slender shoulders", 3921),
    ("studio0022", 2, [4, 5], 0, 1, 1, "fictional 48-year-old South Asian man", "broad face, brown skin, dark eyes", "short black hair", "full black beard", "rectangular glasses", "", "grey suit, white shirt and burgundy tie", "stocky build", 4022),
    ("studio0023", 0, [0, 1], 3, 0, 0, "fictional 41-year-old white woman", "soft oval face, blue eyes, fair skin", "short wavy blonde hair", "", "", "small diamond stud earrings", "dark navy blazer over a light grey blouse", "average shoulders", 4123),
    ("studio0024", 2, [3, 4], 1, 1, 0, "fictional 44-year-old Latino man", "square face, warm brown eyes, tan skin", "short wavy brown hair", "neat short brown beard", "", "", "charcoal suit, white shirt and rust tie", "average shoulders", 4224),
    ("studio0025", 0, [4, 5], 0, 0, 1, "fictional 45-year-old Latina woman", "full cheeks, warm brown eyes, tan skin", "long dark wavy hair", "", "thin round glasses", "small gold hoop earrings", "burgundy blazer over a cream blouse", "average shoulders", 4325),
    ("studio0026", 2, [0, 1], 2, 0, 1, "fictional 46-year-old Irish-American man", "long face, freckled fair skin, pale eyes", "short wavy auburn hair", "clean-shaven face", "thin oval glasses", "", "forest green jacket, white shirt and brown tie", "lean shoulders", 4426),
    ("studio0027", 0, [6, 7], 0, 0, 0, "fictional 48-year-old Black woman", "heart-shaped face, dark eyes, deep brown skin", "braided crown updo", "", "", "gold drop earrings", "black blazer over a cream blouse", "average shoulders", 4527),
    ("studio0028", 2, [1, 2], 0, 0, 0, "fictional 44-year-old East Asian man", "strong jawline, dark eyes, light olive skin", "neat short black side-parted hair", "clean-shaven face", "", "", "charcoal suit, white shirt and navy tie", "lean shoulders", 4628),
    ("studio0029", 0, [2, 3], 2, 0, 0, "fictional 47-year-old Mediterranean woman", "angular oval face, dark eyes, olive skin", "shoulder-length wavy auburn hair", "", "", "small gold stud earrings", "navy blazer over a white blouse", "slender shoulders", 4729),
    ("studio0030", 2, [6, 7], 0, 1, 0, "fictional 49-year-old Black man", "broad nose, deep brown skin, dark eyes", "very short black hair", "short black goatee", "", "", "dark navy suit, white shirt and maroon tie", "broad shoulders", 4830),
    ("studio0031", 0, [0, 1], 1, 0, 0, "fictional 43-year-old white woman", "heart-shaped face, grey eyes, fair skin", "chin-length brown bob", "", "", "small stud earrings", "dark grey jacket over a light blue blouse", "average shoulders", 4931),
    ("studio0032", 2, [4, 5], 0, 0, 1, "fictional 45-year-old Southeast Asian man", "oval face, brown eyes, tan skin", "short black hair", "clean-shaven face", "modern square glasses", "", "slate suit, white shirt and teal tie", "average shoulders", 5032),
    ("studio0033", 0, [5, 6], 0, 0, 0, "fictional 41-year-old Black woman", "oval face, high cheekbones, warm brown eyes, dark brown skin", "short natural curls", "", "", "small gold hoop earrings", "teal blazer over a white blouse", "slender shoulders", 5133),
    ("studio0034", 2, [0, 1], 1, 1, 0, "fictional 47-year-old white man", "square jaw, blue eyes, fair skin", "short side-parted brown hair", "neat short brown beard", "", "", "navy suit, white shirt and blue tie", "broad shoulders", 5234),
    ("studio0035", 0, [3, 4], 0, 0, 1, "fictional 44-year-old East Asian woman", "round face, dark eyes, tan skin", "hair pulled into a neat low bun", "", "thin rectangular glasses", "small pearl earrings", "forest green blazer over a white blouse", "slender shoulders", 5335),
    ("studio0036", 2, [3, 4], 0, 1, 0, "fictional 46-year-old Latino man", "square face, warm brown eyes, tan skin", "short dark hair", "neat short black beard", "", "", "charcoal suit, light blue shirt and navy tie", "stocky build", 5436),
    ("studio0037", 0, [0, 1], 3, 0, 0, "fictional 45-year-old white woman", "oval face, blue eyes, fair skin", "shoulder-length blonde hair", "", "", "small earrings", "dark grey blazer over a burgundy blouse", "average shoulders", 5537),
    ("studio0038", 2, [5, 6], 0, 0, 1, "fictional 43-year-old Black man", "strong jaw, brown eyes, dark brown skin", "short faded haircut", "clean-shaven face", "round thin glasses", "", "grey suit, white shirt and burgundy tie", "athletic shoulders", 5638),
    ("studio0039", 0, [4, 5], 0, 0, 0, "fictional 47-year-old South Asian woman", "oval face, dark eyes, brown skin", "long braided black hair", "", "", "small gold earrings", "plum blazer over a cream blouse", "average shoulders", 5739),
    ("studio0040", 2, [2, 3], 2, 1, 0, "fictional 48-year-old Mediterranean man", "angular face, dark eyes, olive skin", "short curly auburn hair", "short auburn beard", "", "", "charcoal suit, white shirt and dark red tie", "lean shoulders", 5840),
    ("studio0041", 0, [6, 7], 0, 0, 1, "fictional 46-year-old Black woman", "round face, full cheeks, dark eyes, deep brown skin", "braided updo", "", "thin round glasses", "small gold earrings", "mustard blazer over a white blouse", "average shoulders", 5941),
    ("studio0042", 2, [0, 1], 3, 0, 0, "fictional 44-year-old white man", "long face, blue eyes, fair skin", "short side-parted blond hair", "clean-shaven face", "", "", "forest green jacket, white shirt and brown tie", "lean shoulders", 6042),
    ("studio0043", 0, [1, 2], 1, 0, 0, "fictional 42-year-old Latina woman", "soft oval face, brown eyes, light olive skin", "shoulder-length wavy brown hair", "", "", "small earrings", "burgundy blazer over a white blouse", "slender shoulders", 6143),
    ("studio0044", 2, [4, 5], 0, 1, 0, "fictional 45-year-old Black man", "broad face, dark eyes, dark brown skin", "short natural coils", "short black beard", "", "", "navy suit, white shirt and blue tie", "broad shoulders", 6244),
    ("studio0045", 0, [0, 1], 2, 0, 0, "fictional 48-year-old white woman", "oval face, green eyes, fair skin", "hair pulled into a loose bun", "", "", "pearl earrings", "dark grey jacket over a cream blouse", "average shoulders", 6345),
    ("studio0046", 2, [1, 2], 0, 0, 1, "fictional 46-year-old East Asian man", "long narrow face, dark eyes, light olive skin", "short straight black hair", "clean-shaven face", "thin rectangular glasses", "", "slate suit, white shirt and navy tie", "lean shoulders", 6446),
    ("studio0047", 0, [5, 6], 0, 0, 0, "fictional 44-year-old Black woman", "heart-shaped face, warm brown eyes, dark brown skin", "short natural afro", "", "", "small silver hoop earrings", "teal blazer over a pale pink blouse", "average shoulders", 6547),
    ("studio0048", 2, [2, 3], 0, 1, 0, "fictional 47-year-old South Asian man", "strong jaw, brown eyes, olive skin", "short black hair", "neat short black beard", "", "", "charcoal suit, white shirt and maroon tie", "stocky build", 6648),
    ("studio0049", 0, [0, 1], 1, 0, 1, "fictional 43-year-old white woman", "heart-shaped face, hazel eyes, fair skin", "chin-length brown bob", "", "thin oval glasses", "small stud earrings", "navy blazer over a light blue blouse", "slender shoulders", 6749),
    ("studio0050", 2, [4, 5], 0, 0, 0, "fictional 45-year-old South Asian man", "oval face, brown eyes, tan skin", "short black hair", "clean-shaven face", "", "", "dark grey suit, white shirt and burgundy tie", "lean shoulders", 6850),
    ("studio0051", 0, [6, 7], 0, 0, 0, "fictional 49-year-old Black woman", "oval face, dark eyes, deep brown skin", "shoulder-length natural twists", "", "", "small gold hoop earrings", "black blazer over a cream blouse", "average shoulders", 6951),
    ("studio0052", 2, [0, 1], 2, 1, 0, "fictional 46-year-old white man", "square jaw, pale eyes, fair skin", "short wavy auburn hair", "neat short auburn beard", "", "", "charcoal suit, light blue shirt and navy tie", "broad shoulders", 7052),
    ("studio0053", 0, [1, 2], 0, 0, 0, "fictional 40-year-old Southeast Asian woman", "round face, dark eyes, light olive skin", "shoulder-length straight black hair", "", "", "small pearl earrings", "plum blazer over a white blouse", "slender shoulders", 7153),
    ("studio0054", 2, [3, 4], 1, 0, 0, "fictional 48-year-old Latino man", "oval face, brown eyes, tan skin", "short wavy brown hair", "clean-shaven face", "", "", "navy suit, white shirt and brown tie", "stocky build", 7254),
    ("studio0055", 0, [4, 5], 0, 0, 1, "fictional 46-year-old South Asian woman", "oval face, dark eyes, brown skin", "hair pulled into a neat low bun", "", "round thin glasses", "small gold stud earrings", "forest green blazer over a cream blouse", "average shoulders", 7355),
    ("studio0056", 2, [6, 7], 0, 1, 1, "fictional 50-year-old Black man", "broad nose, dark eyes, deep brown skin", "close-cropped black hair", "short black beard", "modern square glasses", "", "grey suit, white shirt and burgundy tie", "broad shoulders", 7456),
    ("studio0057", 0, [0, 1], 3, 0, 0, "fictional 45-year-old white woman", "oval face, blue eyes, fair skin", "short wavy blonde hair", "", "", "pearl stud earrings", "teal blazer over a white blouse", "average shoulders", 7557),
    ("studio0058", 2, [1, 2], 1, 1, 0, "fictional 44-year-old white man", "long face, blue eyes, fair skin", "short curly brown hair", "short brown beard", "", "", "navy suit, white shirt and dark red tie", "lean shoulders", 7658),
    ("studio0059", 0, [5, 6], 0, 0, 0, "fictional 47-year-old Black woman", "round face, full cheeks, dark eyes, dark brown skin", "braided crown updo", "", "", "gold drop earrings", "mustard blazer over a white blouse", "average shoulders", 7759),
    ("studio0060", 2, [2, 3], 2, 0, 1, "fictional 46-year-old Mediterranean man", "angular oval face, dark eyes, olive skin", "short side-parted auburn hair", "clean-shaven face", "round glasses", "", "slate suit, white shirt and teal tie", "lean shoulders", 7860),
    ("studio0061", 0, [0, 1], 1, 0, 0, "fictional 42-year-old white woman", "heart-shaped face, grey eyes, fair skin", "chin-length brown bob", "", "", "small earrings", "burgundy blazer over a cream blouse", "slender shoulders", 7961),
    ("studio0062", 2, [4, 5], 0, 0, 0, "fictional 47-year-old South Asian man", "square face, brown eyes, tan skin", "short black hair", "clean-shaven face", "", "", "charcoal suit, white shirt and burgundy tie", "average shoulders", 8062),
    ("studio0063", 0, [1, 2], 0, 0, 0, "fictional 48-year-old East Asian woman", "oval face, dark eyes, light olive skin", "shoulder-length black hair", "", "", "pearl stud earrings", "navy blazer over a pale pink blouse", "slender shoulders", 8163),
    ("studio0064", 2, [5, 6], 0, 1, 0, "fictional 46-year-old Black man", "strong jawline, brown eyes, dark brown skin", "short natural coils", "short black beard", "", "", "charcoal suit, light blue shirt and navy tie", "athletic shoulders", 8264),
]

IDENTITIES = []
for (i, g, sk, hc, fh, gl, who, face, hairstyle, beard, glasses, earrings, clothes, build, seed) in TABLE:
    d = dict(i=i, g=g, sk=sk, hc=hc, fh=fh, gl=gl, who=who, face=face, hairc=HAIRC[hc],
             hairstyle=hairstyle, beard=beard, glasses=glasses, clothes=clothes, build=build, seed=seed)
    if earrings:
        d["earrings"] = earrings
    IDENTITIES.append(d)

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
GEN_ORDER = ["d", "c", "b", "a", "e", "f", "g"]

STAGE_FIXES = {
    "studio0015b": dict(prompt_extra=", youthful 28-year-old appearance, no wrinkles, no gray hair, smooth skin, same framing and scale as the other stages",
                         neg_extra=", mature face, wrinkles, gray hair, 45 years old, 50 years old"),
    "studio0015c": dict(prompt_age=36, anchor="a", init_stage="d", denoise=0.32, prompt_extra=", clearly 38 years old, late thirties appearance, mature adult facial structure, fine expression lines around eyes, subtle nasolabial folds, no gray hair, same framing and scale",
                         neg_extra=", teenage, 20 years old, 25 years old, 30 years old, youthful, baby face, gray hair, 45 years old, 50 years old, 55 years old, deep wrinkles", ip_weight=0.45),
    "studio0015d": dict(prompt_extra=", clearly 48 years old, mature middle-aged face, visible age lines and slight gray at temples, same framing and scale"),
    "studio0016a": dict(prompt_extra=", youthful 22-year-old appearance, smooth young skin, no beard stubble, no gray hair"),
    "studio0016b": dict(prompt_extra=", youthful 28-year-old appearance, smooth skin, no gray hair, same framing and scale",
                         neg_extra=", 35 years old, 40 years old, mature face, gray hair"),
    "studio0016c": dict(prompt_age=36, anchor="a", init_stage="d", denoise=0.48, prompt_extra=", close-up head and shoulders portrait, face and shoulders filling the frame, cropped at the upper chest, same framing and scale as the other stages, clearly 38 years old, late thirties appearance, mature adult facial structure, fine expression lines, no gray hair",
                         neg_extra=", teenage, 20 years old, 25 years old, 30 years old, youthful, baby face, full body, waist-up, zoomed out, small face, room, chair, gray hair, deep wrinkles, 45 years old, 50 years old, 55 years old", ip_weight=0.45),
    "studio0018c": dict(prompt_extra=", clearly younger early thirties appearance, smooth skin, no gray hair, no gray temples",
                         neg_extra=", gray hair, gray temples, white hair, salt and pepper hair, 45 years old, 50 years old, mature face"),
    "studio0018d": dict(prompt_extra=", clearly middle-aged 48 years old, mature face, slight age lines, no gray hair, no gray temples",
                         neg_extra=", gray hair, gray temples, white hair, salt and pepper hair"),
    "studio0018f": dict(prompt_extra=", head and shoulders close-up portrait, uniformly painted full background, no white edge, no unpainted border, tie fully visible, same framing and scale",
                         neg_extra=", white edge, white border, white band, unpainted canvas, raw canvas edge, cropped tie, discontinuity, seam", seed_off=1),
    "studio0019b": dict(prompt_extra=", youthful 28-year-old appearance, smooth fresh skin, no wrinkles, same framing and scale",
                         neg_extra=", 35 years old, 40 years old, mature face, gray hair"),
    "studio0019g": dict(prompt_extra=", head and shoulders portrait, face smaller in frame showing shoulders, same framing and scale as the other stages",
                         neg_extra=", extreme close-up, giant face, face filling frame, cropped chin, cropped forehead", seed_off=1),
    "studio0021b": dict(prompt_extra=", youthful 28-year-old appearance, smooth fresh skin, no wrinkles, same framing and scale",
                         neg_extra=", 35 years old, 40 years old, mature face, gray hair"),
    "studio0021g": dict(prompt_extra=", close-up head and shoulders portrait, face and shoulders filling the frame, cropped at the upper chest, same framing and scale as the other stages, no chair",
                         neg_extra=", full body, seated, sitting, chair, room, legs, lap, hands, knees, waist-up, three-quarter body, visible hands, armrests, wide shot, zoomed out", seed_off=1),
    "studio0022a": dict(prompt_extra=", full black beard without gray, no gray temples, dark hair, youthful 22-year-old appearance, wearing dark rectangular glasses, visible eyeglasses, unframed close-up",
                         neg_extra=", gray beard, gray temples, white hair, salt and pepper, picture frame, no glasses, without glasses, bare eyes"),
    "studio0022b": dict(prompt_extra=", full black beard without gray, no gray temples, dark hair, youthful 28-year-old appearance, wearing dark rectangular glasses, visible eyeglasses, same framing",
                         neg_extra=", gray beard, gray temples, white hair, salt and pepper, 40 years old, 45 years old, no glasses, without glasses, bare eyes"),
    "studio0022c": dict(prompt_extra=", full black beard without gray, no gray temples, dark hair, early thirties appearance, wearing dark rectangular glasses, visible eyeglasses, same framing",
                         neg_extra=", gray beard, gray temples, white hair, salt and pepper, 45 years old, 50 years old, mature face, no glasses, without glasses, bare eyes", ip_weight=0.45),
    "studio0023d": dict(prompt_extra=", close-up head and shoulders portrait, face and shoulders filling the frame, cropped at the upper chest, same framing and scale as the other stages",
                         neg_extra=", full body, waist-up, zoomed out, small face, room, chair, legs, hands", seed_off=1),
    "studio0023g": dict(prompt_extra=", head and shoulders portrait, face and shoulders visible, same framing and scale as the other stages, plain studio backdrop",
                         neg_extra=", extreme close-up, giant face, face filling frame, cropped chin, cropped forehead", seed_off=1),
    "studio0024a": dict(prompt_extra=", neat short dark brown beard without gray, dark brown hair, youthful 22-year-old appearance",
                         neg_extra=", gray beard, white beard, gray hair, salt and pepper, mature face"),
    "studio0024b": dict(prompt_extra=", neat short dark brown beard without gray, dark brown hair, youthful 28-year-old appearance, same framing",
                         neg_extra=", gray beard, white beard, gray hair, salt and pepper, 40 years old, 45 years old"),
    "studio0024c": dict(prompt_extra=", neat short dark brown beard without gray, dark brown hair, early thirties appearance, same framing",
                         neg_extra=", gray beard, white beard, gray hair, salt and pepper, 45 years old, 50 years old, mature face"),
    "studio0024g": dict(prompt_extra=", head and shoulders portrait, face and shoulders visible, same framing and scale as the other stages",
                         neg_extra=", extreme close-up, giant face, face filling frame, cropped chin, cropped forehead", seed_off=1),
    "studio0017a": dict(prompt_extra=", wearing round thin glasses, visible eyeglasses", ip_weight=0.34,
                         neg_extra=", no glasses, without glasses, bare eyes"),
    "studio0035a": dict(anchor="d", ip_weight=0.45, seed_off=2, prompt_extra=", wearing thin rectangular glasses, clear visible eyeglasses on face, glasses frames, subdued dark olive-brown mottled studio oil painting backdrop, matte brushwork",
                         neg_extra=", no glasses, without glasses, bare eyes, light background, gray background, illustration, flat colors, red seal, stamp, signature"),
    "studio0035b": dict(prompt_extra=", wearing thin rectangular glasses, visible eyeglasses",
                         neg_extra=", no glasses, without glasses, bare eyes"),
    "studio0036a": dict(anchor="d", ip_weight=0.45, seed_off=1, prompt_extra=", full short black beard covering jaw and chin, dark mustache, clearly visible beard", neg_remove=[", beard stubble"]),
    "studio0038a": dict(anchor="d", ip_weight=0.45, seed_off=1, prompt_extra=", wearing round thin glasses, clear visible eyeglasses on face, glasses frames", neg_extra=", no glasses, without glasses, bare eyes"),
    "studio0040a": dict(anchor="d", ip_weight=0.55, seed_off=2, prompt_age=22, prompt_extra=", thick short auburn beard and mustache, full reddish-brown beard covering jaw and chin, clearly visible beard", neg_remove=[", beard stubble"]),
    "studio0042a": dict(anchor="d", ip_weight=0.30, prompt_age=22, prompt_extra=", young adult man in his early twenties, mature adult jawline, not a boy, forest green jacket, white shirt and brown tie", neg_extra=", child, boy, teenager, baby face, 14 years old, 16 years old, schoolboy"),
    "studio0042b": dict(anchor="a", init_stage="d", denoise=0.58, ip_weight=0.45, prompt_age=28, prompt_extra=", clearly 28-year-old adult man, mature adult facial structure, not a boy, forest green jacket, white shirt and brown tie", neg_extra=", child, boy, teenager, baby face, 14 years old, 16 years old, 20 years old, schoolboy"),
    "studio0042c": dict(anchor="a", init_stage="d", denoise=0.38, ip_weight=0.45, prompt_age=36, prompt_extra=", clearly late thirties adult man, mature adult facial structure, fine expression lines around eyes, not a boy, forest green jacket, white shirt and brown tie", neg_extra=", child, boy, teenager, baby face, 14 years old, 16 years old, 20 years old, 25 years old, schoolboy"),
    "studio0041a": dict(anchor="d", ip_weight=0.45, seed_off=1, prompt_extra=", wearing thin round glasses, clear visible eyeglasses on face, glasses frames", neg_extra=", no glasses, without glasses, bare eyes"),
    "studio0044a": dict(anchor="d", ip_weight=0.45, seed_off=1, prompt_extra=", full short black beard covering jaw and chin, dark mustache, clearly visible beard", neg_remove=[", beard stubble"]),
    "studio0036b": dict(prompt_extra=", neat short black beard and mustache, clearly visible beard", neg_remove=[", beard stubble"]),
    "studio0036c": dict(prompt_extra=", neat short black beard and mustache, clearly visible beard", neg_remove=[", beard stubble"]),
    "studio0030a": dict(prompt_extra=", neat short black goatee and mustache", neg_remove=[", beard stubble"]),
    "studio0034a": dict(prompt_extra=", neat short brown beard and mustache", neg_remove=[", beard stubble"]),
    "studio0028g": dict(prompt_extra=", single very elderly man about 85 years old, white hair, deep wrinkles, plain solid studio backdrop", neg_extra=", white paint, white blobs, white splatter, abstract white patches", seed_off=2),
    "studio0029d": dict(prompt_extra=", head and shoulders close-up portrait, cropped at upper chest, shoulders only, no hands visible", neg_extra=", hand, hands, fingers, arm, arms, wrist, folded hands, waist", seed_off=1),
    "studio0026g": dict(prompt_extra=", single elderly man, one face, close-up head and shoulders portrait, plain studio backdrop",
                         neg_extra=", multiple people, grid, collage, split image, four portraits, panel, tiles, duplicate faces, inset, diptych", seed_off=1),
    "studio0021f": dict(prompt_extra=", close-up head and shoulders portrait, face and shoulders filling the frame, cropped at the upper chest, plain studio backdrop, no chair",
                         neg_extra=", full body, seated, sitting, chair, room, legs, lap, hands, knees, waist-up, three-quarter body, visible hands, armrests", seed_off=1),
    "studio0024d": dict(neg_extra=", white bar, white border, white band, caption, text, frame, border, picture frame"),
    "studio0024f": dict(prompt_extra=", close-up head and shoulders portrait, face and shoulders filling the frame, cropped at the upper chest, plain studio backdrop, no chair",
                         neg_extra=", full body, seated, sitting, chair, room, legs, lap, hands, knees, waist-up, three-quarter body, visible hands, armrests", seed_off=1),
}

# CH140: exact #577 stage-verdicts fixes. The passing adult stage d is both the
# identity anchor (IP-Adapter) and the init painting; only the failed a/b/c stages
# are regenerated. Passing stages and their hair, glasses and jewelry are untouched.
_CH140_COMMON = dict(force_anchor=True, anchor="d", init_stage="d", seed_off=1)
for _st, _pa, _den, _pre, _extra, _neg in [
    ("a", 22, 0.70,
     "young adult man about 22 years old, smooth young skin, mature adult jaw and brow, no wrinkles, no gray hair,",
     ", full short black beard and mustache, short flat-top haircut with faded sides, charcoal suit with light blue shirt and dark red striped tie, same strong jawline brow and nose as the 48-year-old portrait, clearly a 22-year-old young adult man, not a teenager, painted oil portrait",
     ", teenager, 16 years old, 17 years old, 18 years old, schoolboy, boy, clean-shaven, no beard, mustache only, round face, baby face, different person, afro, curly hair, high top fade, pale background"),
]:
    STAGE_FIXES[f"studio0016{_st}"] = dict(_CH140_COMMON, prompt_age=_pa, denoise=_den, ip_weight=0.62,
        pre_override=_pre, prompt_extra=_extra, neg_extra=_neg, neg_remove=[", beard stubble"],
        ov_who="fictional 47-year-old Black man", ov_face="strong jawline, deep brown skin, brown eyes",
        ov_hairstyle="short flat-top haircut with faded sides", ov_hairc="black",
        ov_beard="trimmed short black beard", ov_glasses="", ov_earrings="",
        ov_clothes="charcoal suit, light blue shirt and dark red striped tie", ov_build="athletic shoulders")

_CH140_21 = dict(ov_who="fictional 46-year-old East Asian woman",
                 ov_face="oval face, dark almond eyes, light olive skin",
                 ov_hairstyle="sleek chin-length black bob, side-parted", ov_hairc="black",
                 ov_glasses="black rectangular glasses", ov_earrings="small pearl stud earrings",
                 ov_clothes="dark olive-green blazer over a black top", ov_build="slender shoulders")
for _st, _pa, _den, _pre, _extra, _neg in [
    ("a", 22, 0.78,
     "young adult woman about 22 years old, smooth fresh skin, adult facial structure, no wrinkles, no gray hair,",
     ", clearly a 22-year-old young adult woman, same face as the 48-year-old portrait, black rectangular glasses, sleek chin-length black bob, small pearl stud earrings, dark olive-green blazer over a black top, warm tan mottled painted studio backdrop, matte oil brushwork, soft natural lips",
     ", gold-rimmed glasses, wire glasses, round glasses, updo, bun, gold drop earrings, long hair, shoulder-length hair, pale backdrop, curtain, bright red lipstick, teenage, girl, child, different person"),
    ("b", 28, 0.58,
     "young adult woman about 28 years old, smooth fresh skin, adult facial structure, no wrinkles, no gray hair,",
     ", clearly a 28-year-old young adult woman, same face as the 48-year-old portrait, black rectangular glasses, sleek chin-length black bob, small pearl stud earrings, dark olive-green blazer over a black top, warm tan mottled painted studio backdrop, matte oil brushwork, soft natural lips",
     ", gold-rimmed glasses, wire glasses, round glasses, updo, bun, gold drop earrings, long hair, shoulder-length hair, pale backdrop, curtain, bright red lipstick, teenage, girl, child, different person, 40 years old, 45 years old"),
    ("c", 34, 0.36,
     "adult woman in her early thirties, smooth skin with faint expression lines, no gray hair,",
     ", clearly a 34-year-old adult woman in her early thirties, same face as the 48-year-old portrait, black rectangular glasses, sleek chin-length black bob, small pearl stud earrings, dark olive-green blazer over a black top, plain smooth warm tan mottled studio backdrop, matte oil brushwork, soft natural lips, no ornaments, no cracks, no peeling texture, no gold leaf",
     ", gold-rimmed glasses, wire glasses, round glasses, updo, bun, gold drop earrings, long hair, shoulder-length hair, pale backdrop, curtain, bright red lipstick, teenage, girl, child, different person, 45 years old, 50 years old, deep wrinkles, gold leaf, cracked paint, peeling texture, textured wall, bright gold background, ornaments, debris"),
]:
    STAGE_FIXES[f"studio0021{_st}"] = dict(_CH140_COMMON, **_CH140_21, prompt_age=_pa, denoise=_den, ip_weight=0.55,
        pre_override=_pre, prompt_extra=_extra, neg_extra=_neg)
STAGE_FIXES["studio0021c"]["seed_off"] = 2

_CH140_35 = dict(ov_who="fictional 44-year-old East Asian woman",
                 ov_face="round face, dark eyes, tan skin",
                 ov_hairstyle="chin-length black bob, side-parted", ov_hairc="black",
                 ov_glasses="narrow black rectangular glasses", ov_earrings="small pearl stud earrings",
                 ov_clothes="dark olive-green blazer over a cream high-neck blouse", ov_build="slender shoulders")
for _st, _pa, _den, _pre, _extra, _neg in [
    ("a", 22, 0.78,
     "young adult woman about 22 years old, smooth fresh skin, adult facial structure, no wrinkles, no gray hair,",
     ", clearly a 22-year-old young adult woman, same face as the 48-year-old portrait, chin-length black bob, narrow black rectangular glasses, small pearl stud earrings, dark olive-green blazer over a cream high-neck blouse, dark olive-brown painted studio backdrop, matte oil brushwork, softer muted rose lips, close head and shoulders portrait",
     ", standing pose, standing, full body, waist-up, folded hands, curtain, pale background, light background, high bun, updo, bun, round wire glasses, gold drop earrings, bright red lipstick, red lips, teenage, girl, child, different person, flat illustration, saturated, red seal, stamp"),
    ("b", 28, 0.60,
     "young adult woman about 28 years old, smooth fresh skin, adult facial structure, no wrinkles, no gray hair,",
     ", clearly a 28-year-old young adult woman, same face as the 48-year-old portrait, chin-length black bob, narrow black rectangular glasses, small pearl stud earrings, dark olive-green blazer over a cream high-neck blouse, dark olive-brown painted studio backdrop, matte oil brushwork, softer muted rose lips, close head and shoulders portrait",
     ", standing pose, standing, full body, waist-up, folded hands, curtain, pale background, light background, high bun, updo, bun, round wire glasses, gold drop earrings, bright red lipstick, red lips, teenage, girl, child, different person, flat illustration, saturated, red seal, stamp, 45 years old, 50 years old"),
    ("c", 36, 0.36,
     "adult woman in her middle thirties, smooth skin with faint expression lines, no gray hair,",
     ", clearly a 36-year-old adult woman, same face as the 48-year-old portrait, chin-length black bob, narrow black rectangular glasses, small pearl stud earrings, dark olive-green blazer over a cream high-neck blouse, plain smooth dark olive-brown studio backdrop, matte oil brushwork, softer muted rose lips, close head and shoulders portrait, no ornaments, no cracks, no peeling texture, no gold leaf",
     ", standing pose, standing, full body, waist-up, folded hands, curtain, pale background, light background, high bun, updo, bun, round wire glasses, gold drop earrings, bright red lipstick, red lips, teenage, girl, child, different person, flat illustration, saturated, red seal, stamp, 45 years old, 50 years old, 55 years old, deep wrinkles, gold leaf, cracked paint, peeling texture, textured wall, bright gold background, ornaments, debris"),
]:
    STAGE_FIXES[f"studio0035{_st}"] = dict(_CH140_COMMON, **_CH140_35, prompt_age=_pa, denoise=_den, ip_weight=0.55,
        pre_override=_pre, prompt_extra=_extra, neg_extra=_neg)
STAGE_FIXES["studio0035c"]["seed_off"] = 2

_CH140_37 = dict(ov_who="fictional 45-year-old white woman",
                 ov_face="oval face, blue eyes, fair skin",
                 ov_hairstyle="chin-length wavy blonde bob, side-parted", ov_hairc="blond",
                 ov_glasses="", ov_earrings="small dark gold drop earrings",
                 ov_clothes="burgundy blazer with dark navy collar over a dark blouse", ov_build="average shoulders")
for _st, _pa, _den, _pre, _extra, _neg in [
    ("a", 22, 0.78,
     "young adult woman about 22 years old, adult facial structure, smooth fresh skin, subtle natural makeup, no wrinkles, no gray hair,",
     ", clearly a 22-year-old young adult woman, same face as the 48-year-old portrait, chin-length wavy blonde bob, blue eyes, small dark gold drop earrings, burgundy blazer with dark navy collar over a dark blouse, warm brown and olive mottled painted studio backdrop, matte oil brushwork, soft natural makeup, subtle lips, head and shoulders portrait",
     ", shoulder-length hair, long hair, long blonde hair, teenage, girl, child, schoolgirl, pale gray blazer, white blouse, red backdrop, reddish background, flat backdrop, photographic, photo, smooth plastic skin, different person"),
    ("b", 28, 0.60,
     "young adult woman about 28 years old, smooth fresh skin, adult facial structure, no wrinkles, no gray hair,",
     ", clearly a 28-year-old young adult woman, same face as the 48-year-old portrait, chin-length wavy blonde bob, blue eyes, small dark gold drop earrings, burgundy blazer with dark navy collar over a dark blouse, warm brown and olive mottled painted studio backdrop, matte oil brushwork, soft natural makeup, subtle lips, head and shoulders portrait",
     ", shoulder-length hair, long hair, long blonde hair, teenage, girl, child, schoolgirl, pale gray blazer, white blouse, red backdrop, reddish background, flat backdrop, photographic, photo, smooth plastic skin, different person, 40 years old, 45 years old"),
    ("c", 34, 0.36,
     "adult woman in her early-to-mid thirties, smooth skin with faint expression lines, no gray hair,",
     ", clearly a 34-year-old adult woman in her early thirties, same face as the 48-year-old portrait, chin-length wavy blonde bob, blue eyes, small dark gold drop earrings, burgundy blazer with dark navy collar over a dark blouse, plain smooth warm brown and olive mottled studio backdrop, matte oil brushwork, soft natural makeup, subtle lips, head and shoulders portrait, no ornaments, no cracks, no peeling texture, no gold leaf",
     ", shoulder-length hair, long hair, long blonde hair, teenage, girl, child, schoolgirl, pale gray blazer, white blouse, red backdrop, reddish background, flat backdrop, photographic, photo, smooth plastic skin, different person, 40 years old, 45 years old, 50 years old, deep wrinkles, gold leaf, cracked paint, peeling texture, textured wall, bright gold background, ornaments, debris"),
]:
    STAGE_FIXES[f"studio0037{_st}"] = dict(_CH140_COMMON, **_CH140_37, prompt_age=_pa, denoise=_den, ip_weight=0.55,
        pre_override=_pre, prompt_extra=_extra, neg_extra=_neg)
STAGE_FIXES["studio0037c"]["seed_off"] = 2

IDENTITY_FIXES = {
    "studio0015": dict(youth_base=True),
    "studio0016": dict(youth_base=True),
    "studio0019": dict(youth_base=True),
    "studio0021": dict(youth_base=True),
    "studio0022": dict(youth_base=True, prompt_extra=", unframed close-up head and shoulders portrait, plain studio backdrop, no picture frame, no border",
                        neg_extra=", ornate frame, picture frame, gold frame, wooden frame, framed painting, picture border, mat, mount, passepartout, canvas edge, text, plaque", seed_off=1),
    "studio0024": dict(youth_base=True, seed_off=1),
    "studio0028": dict(prompt_extra=", clean-shaven face, smooth upper lip, no mustache, no beard, no stubble",
                        neg_extra=", mustache, beard, stubble, facial hair, goatee, bright white background, smoke, paint splatter, messy background"),
    "studio0029": dict(prompt_extra=", head and shoulders portrait, cropped at the chest, no hands, no arms in frame",
                        neg_extra=", hands, arms, folded arms, fingers, waist-up, full body"),
    "studio0032": dict(prompt_extra=", clean-shaven face, smooth upper lip, no mustache, no beard, no stubble",
                        neg_extra=", mustache, beard, stubble, facial hair, goatee"),
}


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


def identity_prompt(d, stage, prompt_age=None, pre_override=None):
    spec = AGES[stage]
    pa = prompt_age or spec["prompt_age"]
    pre = spec["pre"] if pre_override is None else pre_override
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
    parts[1] = f"{pa}-year-old"
    who = " ".join(parts)
    bits = [f"{pa}-year-old {who}", d["face"], age_hair(d, stage)]
    if d.get("beard"):
        bits.append(age_beard(d, stage))
    if d.get("glasses"):
        bits.append("wearing " + d["glasses"])
    if d.get("earrings"):
        bits.append(d["earrings"])
    bits += [d["clothes"], d["build"], spec["cues"], "neutral composed expression", STYLE]
    return pre + " " + ", ".join(bits)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--count", type=int, default=50, help="identities in this queue")
    ap.add_argument("--skip-lo", type=int, default=0)
    args = ap.parse_args()
    queue = dict(schema=3, base=BASE, style=STYLE, negative=NEG, new=[], repairs=[])
    for d in IDENTITIES[args.skip_lo:args.skip_lo + args.count]:
        eid = d["i"]
        assert 15 <= int(eid[6:]) <= 64, f"id outside studio0015-0064: {eid}"
        stages = {}
        ident_fix = dict(IDENTITY_FIXES.get(eid, {}))
        youth = bool(ident_fix.pop("youth_base", int(eid[6:]) >= 35))
        order = ["a", "d", "b", "c", "e", "f", "g"] if youth else GEN_ORDER
        for st in order:
            spec = AGES[st]
            fix = dict(ident_fix)
            fix.update(STAGE_FIXES.get(f"{eid}{st}", {}))
            if int(eid[6:]) >= 37 and st in "abc":
                if d["fh"] == 1 and d.get("beard"):
                    fix["prompt_extra"] = fix.get("prompt_extra", "") + f", neat {d['beard']} clearly visible, beard and mustache"
                    fix.setdefault("neg_remove", []).append(", beard stubble")
                    if int(eid[6:]) >= 45:
                        fix["prompt_extra"] += f", full {d['beard']} covering jaw and chin, dark mustache, clearly visible beard"
                if d["gl"] == 1 and d.get("glasses"):
                    fix["prompt_extra"] = fix.get("prompt_extra", "") + f", wearing {d['glasses']}, visible eyeglasses"
                    fix["neg_extra"] = fix.get("neg_extra", "") + ", no glasses, without glasses, bare eyes"
                    if int(eid[6:]) >= 45:
                        fix["prompt_extra"] += ", clear visible eyeglasses on face, glasses frames"
            if int(eid[6:]) >= 45 and st == "a":
                fix.setdefault("prompt_age", 21)
                if d["fh"] == 1 or d["gl"] == 1:
                    fix.setdefault("seed_off", 1)
            neg_extra = spec.get("neg_extra", "") + fix.get("neg_extra", "")
            negative = NEG + neg_extra + (d.get("neg_young", "") if st in "abcd" else "") + d.get("neg_all", "")
            for token in fix.get("neg_remove", []):
                negative = negative.replace(token, "")
            d_stage = dict(d)
            for feature in ("who", "face", "hairstyle", "hairc", "beard", "glasses", "earrings", "clothes", "build"):
                if f"ov_{feature}" in fix:
                    d_stage[feature] = fix[f"ov_{feature}"]
            prompt = identity_prompt(d_stage, st, fix.get("prompt_age"), fix.get("pre_override")) + fix.get("prompt_extra", "")
            if st == "d":
                is_base, anchor, ipw = True, None, fix.get("ip_weight", spec["ip"])
            elif fix.get("force_anchor"):
                is_base, anchor = False, f"{eid}{fix.get('anchor', 'd')}.png"
                ipw = fix.get("ip_weight", spec["ip"])
            elif st == "a" and youth:
                is_base, anchor, ipw = True, None, 0.0
            elif st in "bc" and youth:
                is_base, anchor = False, f"{eid}a.png"
                ipw = fix.get("ip_weight", 0.38 if st == "b" else 0.45)
            else:
                is_base, anchor, ipw = False, f"{eid}d.png", fix.get("ip_weight", spec["ip"])
            if fix.get("anchor") and not is_base:
                anchor = f"{eid}{fix['anchor']}.png"
            stages[st] = dict(file=f"{eid}{st}.webp", id=eid, stage=st, target_age=spec["age"],
                              prompt=prompt, negative=negative,
                              seed=d["seed"] * 100 + ord(st) + fix.get("seed_off", 0), width=640, height=800,
                              init=f"{eid}{fix['init_stage']}.png" if fix.get("init_stage") else None, anchor=anchor,
                              denoise=fix.get("denoise", 1.0), ip_weight=ipw, steps=28, cfg=6.5,
                              ip_used=not is_base,
                              kind="new-base" if is_base else "age-t2i-ip")
        entry = dict(i=eid, g=d["g"], sk=d["sk"], hc=d["hc"], fh=d["fh"], gl=d["gl"],
                     b=[0, 1, 2, 3, 4, 5, 6], n=7)
        queue["new"].append(dict(entry=entry, seed=d["seed"], description=d["who"],
                                 stages=[stages[st] for st in order]))
    args.out.write_text(json.dumps(queue, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(new_identities=len(queue["new"]), new_files=sum(len(x["stages"]) for x in queue["new"]),
                          out=str(args.out))))


if __name__ == "__main__":
    main()
