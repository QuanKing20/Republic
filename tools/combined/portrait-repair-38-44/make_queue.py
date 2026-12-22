"""Build the self-contained repair queue for studio0038/0039/0044 from #548 base.

Preserves the #548 factory style suffix, model settings (28 steps, CFG 6.5,
640x800, WebP q90/m6) and untargeted stages. Only the five #577 held stages are
included: studio0038 a/b/c, studio0039 d, studio0044 d.
"""
import hashlib
import json
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE_QUEUE = ROOT / "tools" / "combined" / "portrait-factory" / "queue.json"
BASE_COMMIT = "8881b2b422ac5c954bcfdc38bbce61033d179817"

# Exact #577 stage-verdicts.json hashes for the starting #548 bytes.
VERDICTS = {
    "studio0038a": ("hold", "840832a952788063d5ae6a3eb62f0382ea41756e6d0544430c0280de96f70354",
                    "Regenerate a in the d-g backdrop, with the d face, short hair and glasses, age 20-40."),
    "studio0038b": ("hold", "afa1f5f92a5786fd37c9702c2754b4238c166915e2c4c950b6467043333a9bb3",
                    "Regenerate b in the d-g backdrop, with the d face, short hair and glasses, age 20-40."),
    "studio0038c": ("hold", "74f47df188386c7346348a172458f0f57e40b5f64746c88c50476cab2ff98834",
                    "Regenerate c in the d-g backdrop, with the d face, short hair and glasses, age 20-40."),
    "studio0039d": ("hold", "4857ea79211096842973b3322e942b19a55e5872bb9b03ed12949404a6d4bb30",
                    "Regenerate d at the head scale of c and e, same backdrop; face like c."),
    "studio0044d": ("hold", "995ef1cd2cb30e451bbcebb47d703935526b111da14b0f679118bfebfe133d95",
                    "Regenerate d at the head scale of c and e with the c face."),
}

# Prompt prefixes built from the #548 character descriptions; the original
# hand-painted style suffix is appended verbatim from the source stage.
PREFIXES = {
    "studio0038a": (
        "young adult about 22 years old, very short black hair, close-cropped black haircut, visible short "
        "hair on top of head, defined hairline, smooth fresh skin, adult facial structure, clear bright "
        "eyes, no wrinkles, no gray hair, 22-year-old fictional 22-year-old Black man, strong jaw, brown "
        "eyes, dark brown skin, clean-shaven face, wearing round thin glasses, grey suit, white shirt and "
        "burgundy tie, athletic shoulders, same facial features as the 48-year-old portrait, same clothes, "
        "neutral composed expression"
    ),
    "studio0038b": (
        "young adult about 28 years old, very short black hair, close-cropped black haircut, visible short "
        "hair on top of head, defined hairline, smooth fresh skin, adult facial structure, clear bright "
        "eyes, no wrinkles, no lines, no gray hair, 28-year-old fictional 28-year-old Black man, strong "
        "jaw, brown eyes, dark brown skin, clean-shaven face, wearing round thin glasses, grey suit, white "
        "shirt and burgundy tie, athletic shoulders, same facial features as the 48-year-old portrait, same "
        "clothes, neutral composed expression"
    ),
    "studio0038c": (
        "adult about 38 years old, very short black hair, close-cropped black haircut, visible short hair on "
        "top of head, defined hairline, mature adult face, smooth skin with only faint expression lines, "
        "fresh face, no gray hair, 38-year-old fictional 38-year-old Black man, strong jaw, brown eyes, "
        "dark brown skin, clean-shaven face, wearing round thin glasses, grey suit, white shirt and burgundy "
        "tie, athletic shoulders, same facial features as the 48-year-old portrait, same clothes, neutral "
        "composed expression"
    ),
    "studio0039d": (
        "head and shoulders portrait of a fictional 48-year-old South Asian woman, oval face, dark eyes, "
        "brown skin, black hair pulled back with a few gray strands at the temples, small red bindi, "
        "small gold earrings, gold necklace, olive-green blazer over a dark top, mature adult face, "
        "natural middle-aged skin, faint expression lines, same facial features as the 38-year-old "
        "portrait, neutral composed expression"
    ),
    "studio0044d": (
        "head and shoulders portrait of a fictional 48-year-old Black man, broad face, dark eyes, dark "
        "brown skin, short black hair with a hint of gray at the temples, short black beard with a hint of "
        "gray, navy suit, white shirt and dark red tie, broad shoulders, 48 years old, mature adult face, "
        "natural middle-aged skin, faint expression lines around the eyes and forehead, same facial "
        "features as the 38-year-old portrait, neutral composed expression"
    ),
}

EXTRA_NEGATIVE = {
    "studio0038a": (
        "teenage, teenager, boy, child, schoolboy, baby face, bald, bald head, shaved, shaved head, "
        "completely bald, hairless, smooth scalp, receding hairline, long hair, curly hair, beard, "
        "mustache, middle-aged, old, 35 years old, 40 years old, 50 years old, eye bags, nasolabial "
        "folds, forehead lines, photographic, glossy painting, abstract "
        "blocks, bright background, modern office"
    ),
    "studio0038b": (
        "teenage, teenager, boy, child, schoolboy, baby face, bald, bald head, shaved, shaved head, "
        "completely bald, hairless, smooth scalp, receding hairline, long hair, curly hair, beard, "
        "mustache, middle-aged, old, 40 years old, 45 years old, 50 years old, eye bags, nasolabial "
        "folds, forehead lines, photographic, glossy painting, abstract "
        "blocks, bright background, modern office"
    ),
    "studio0038c": (
        "teenage, teenager, boy, child, schoolboy, baby face, bald, bald head, shaved, shaved head, "
        "completely bald, hairless, smooth scalp, receding hairline, long hair, curly hair, beard, "
        "mustache, old, 48 years old, 50 years old, photographic, glossy painting, abstract blocks, "
        "bright background, modern office"
    ),
    "studio0039d": (
        "small figure, full body, seated, standing, distant, dark background, different face, old, "
        "deep wrinkles, gray hair, white hair, photographic, glossy painting, bright red lipstick, long "
        "loose hair, western clothes, green sari"
    ),
    "studio0044d": (
        "small figure, full body, seated, standing, distant, shorter curly hair, afro, different face, "
        "photographic, glossy painting, young, youthful, smooth youthful skin, teenage, baby face, gray "
        "full beard, old man"
    ),
}

# Reference image init/anchor and img2img controls. All other fixed settings
# come from the source #548 stage job.
OVERRIDES = {
    "studio0038a": dict(
        init="reference/studio0038/studio0038d.webp",
        anchor="reference/studio0038/studio0038d.webp",
        denoise=0.90, ip_weight=0.32,
    ),
    "studio0038b": dict(
        init="reference/studio0038/studio0038d.webp",
        anchor="reference/studio0038/studio0038d.webp",
        denoise=0.86, ip_weight=0.34,
    ),
    "studio0038c": dict(
        init="reference/studio0038/studio0038d.webp",
        anchor="reference/studio0038/studio0038d.webp",
        denoise=0.80, ip_weight=0.40,
    ),
    "studio0039d": dict(
        init="reference/studio0039/studio0039e.webp",
        anchor="reference/studio0039/studio0039c.webp",
        denoise=0.59, ip_weight=0.40,
    ),
    "studio0044d": dict(
        init="reference/studio0044/studio0044c.webp",
        anchor="reference/studio0044/studio0044c.webp",
        denoise=0.64, ip_weight=0.42,
    ),
}

TARGETS = [
    ("studio0038", ["a", "b", "c"]),
    ("studio0039", ["d"]),
    ("studio0044", ["d"]),
]


def sha_bytes(data):
    return hashlib.sha256(data).hexdigest()


def sha_file(path):
    return sha_bytes(Path(path).read_bytes())


def main():
    base = json.loads(BASE_QUEUE.read_text(encoding="utf-8"))
    entries = {e["entry"]["i"]: e for e in base["new"]}
    style_marker = "Realistic hand-painted oil portrait"
    jobs = []
    for ident, stages in TARGETS:
        ent = entries[ident]
        for st in stages:
            key = ident + st
            src = next(j for j in ent["stages"] if j["stage"] == st)
            verdict, start_sha, fix = VERDICTS[key]
            base_bytes = subprocess.run(
                ["git", "-C", str(ROOT), "show", f"{BASE_COMMIT}:tools/combined/portrait-factory/art/studio/{src['file']}"],
                check=True, capture_output=True).stdout
            actual = sha_bytes(base_bytes)
            if actual != start_sha:
                raise SystemExit(f"starting hash mismatch for {key}: {actual} != {start_sha}")
            prompt = src["prompt"]
            if style_marker not in prompt:
                raise SystemExit(f"style marker missing in {key}")
            suffix = prompt[prompt.index(style_marker):]
            new_prompt = PREFIXES[key] + ", " + suffix
            neg = src["negative"].rstrip()
            if EXTRA_NEGATIVE[key] not in neg:
                neg = neg + ", " + EXTRA_NEGATIVE[key]
            ov = OVERRIDES[key]
            job = dict(src)
            job.update({
                "prompt": new_prompt,
                "negative": neg,
                "kind": "repair-img2img-ip",
                "init": ov["init"],
                "anchor": ov["anchor"],
                "denoise": ov["denoise"],
                "ip_weight": ov["ip_weight"],
                "starting_sha256": start_sha,
                "source_verdict": verdict,
                "source_fix": fix,
            })
            # Fixed model/quality settings must stay at the #548 values.
            assert job["width"] == 640 and job["height"] == 800
            assert job["steps"] == 28 and job["cfg"] == 6.5
            jobs.append(job)

    out = {
        "schema": "republic-portrait-repair-38-44/1",
        "base": BASE_COMMIT,
        "branch": "freebuff/portrait-repair-38-44",
        "source_queue": "tools/combined/portrait-factory/queue.json",
        "source_queue_sha256": sha_file(BASE_QUEUE),
        "fixed_settings": {
            "checkpoint": "sd_xl_base_1.0.safetensors",
            "clip_vision": "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors",
            "ipadapter": "ip-adapter_sdxl_vit-h.safetensors",
            "steps": 28, "cfg": 6.5, "sampler": "dpmpp_2m", "scheduler": "karras",
            "width": 640, "height": 800, "webp_quality": 90, "webp_method": 6,
        },
        "scope": [f"{i}{s}" for i, sts in TARGETS for s in sts],
        "jobs": jobs,
    }
    (HERE / "queue.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print("wrote", HERE / "queue.json", "jobs", len(jobs))


if __name__ == "__main__":
    main()
