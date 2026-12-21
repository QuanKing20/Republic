"""Prepare a review packet for the master audit's artwork repairs, without inference."""

import argparse
import csv
import hashlib
import json
import random
import subprocess
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

from scene_factory import MODEL, ROOT, SCENES, STYLE

PORTRAITS = {
    "cast220": ("A08", "abcde", "c", "Refine the background and lower garment without changing the face."),
    "cast261": ("A09", "abcde", "c", "Keep the hair silhouette recognizable while allowing natural aging."),
    "cast251": ("A10", "e", "d", "Restore the adjacent stage's clothing design and remove hood drift."),
    "cast253": ("A11", "de", "c", "Make aging between the two late stages gradual."),
    "cast103": ("A12", "e", "d", "Align head and shoulder scale to the adjacent stage."),
    "cast127": ("A13", "de", "c", "Reduce the abrupt late-stage change while retaining age cues."),
    "cast280": ("A14", "e", "d", "Soften only exaggerated lines while retaining late-life age and likeness."),
    "cast238": ("A15", "de", "c", "Retain facial geometry and bring the two expressions into continuity."),
}
SCENE_KEYS = {"campaign-hq": "A23", "economic-office": "A24", "national-atlas": "A25", "news-room": "A26"}
ANCHORS = ("cast028", "cast055", "cast071", "cast116", "cast196", "cast200")
SEEDS = (781201, 781202, 781203)


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def tile(file, dims, crop=False):
    with Image.open(file) as source:
        source.load()
        image = source.convert("RGB")
    if crop:
        return ImageOps.fit(image, dims, Image.Resampling.LANCZOS, centering=(.5, .38))
    image.thumbnail(dims, Image.Resampling.LANCZOS)
    return image


def sheet(out, rows, dims):
    width, height = dims
    canvas = Image.new("RGB", (max(map(len, rows)) * (width + 12), len(rows) * (height + 32)), "#1a1d25")
    draw = ImageDraw.Draw(canvas)
    for i, row in enumerate(rows):
        for j, (label, image) in enumerate(row):
            x, y = j * (width + 12) + 6, i * (height + 32) + 4
            canvas.paste(image, (x + (width - image.width) // 2, y))
            draw.text((x, y + height + 3), label, fill="#f0e6d2")
    canvas.save(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    out = args.out.resolve()
    if out == ROOT or ROOT in out.parents:
        parser.error("Review output belongs outside the game repository")
    out.mkdir(parents=True, exist_ok=False)
    portraits, scenes = ROOT / "assets" / "portraits", ROOT / "assets" / "scenes"
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    originals, matches, portrait_rows, scene_rows = {}, [], [], []

    def record(file):
        key = file.relative_to(ROOT).as_posix()
        if key not in originals:
            with Image.open(file) as source:
                source.load()
                originals[key] = {"sha256": sha(file), "bytes": file.stat().st_size, "size": list(source.size)}
        return key

    for name, (ledger, stages, anchor, edit) in PORTRAITS.items():
        files = {age: portraits / (name + age + ".webp") for age in "abcde"}
        portrait_rows.append([(name + age + (" *" if age in stages else ""), tile(file, (144, 173))) for age, file in files.items()])
        for age in stages:
            for seed in SEEDS:
                matches.append({
                    "id": ledger, "target": record(files[age]), "reference": record(files[anchor]),
                    "adjacentStages": [record(file) for file in files.values()], "seed": seed, "edit": edit,
                    "workflow": "existing factory reference-edit workflow, graph and model digest required before sampling",
                    "control": "same target, reference, seed and workflow with the repair instruction omitted",
                })
    for anchor in ANCHORS:
        files = [portraits / (anchor + age + ".webp") for age in "abcde"]
        for file in files:
            record(file)
        portrait_rows.append([(file.stem, tile(file, (144, 173))) for file in files])
    for name, ledger in SCENE_KEYS.items():
        reference, description = SCENES[name]
        target, ref = scenes / (name + ".webp"), scenes / (reference + ".webp")
        scene_rows.append([(name, tile(target, (390, 220))), (reference, tile(ref, (390, 220)))])
        for seed in SEEDS:
            matches.append({
                "id": ledger, "target": record(target), "reference": record(ref), "seed": seed,
                "model": MODEL, "workflow": "tools/portraits_ai/scene_factory.py", "frame": [1024, 576],
                "steps": 4, "guidance": 1.0, "control": STYLE + description,
                "edit": STYLE + description + ". Match the shipped UI crop and keep the overlay area clear.",
            })
    sheet(out / "portrait-baseline.jpg", portrait_rows, (144, 173))
    sheet(out / "scene-baseline.jpg", scene_rows, (390, 220))

    # CPU-only trial for A12. Preserve the inputs and blind the two matched display crops.
    file = portraits / "cast103e.webp"
    started = time.perf_counter()
    with Image.open(file) as source:
        source = source.convert("RGB")
        w, h = source.size
        inset = (round(w * .04), round(h * .02), round(w * .96), round(h * .94))
        candidate = source.crop(inset)
    cpu_seconds = time.perf_counter() - started
    variants = [("original", source), ("inset", candidate)]
    random.Random(SEEDS[0]).shuffle(variants)
    dims = [(34, 41), (110, 132), (180, 216)]
    crop_paths = []
    for idx, (_, image) in enumerate(variants, 1):
        for w, h in dims:
            card = out / f"A12-review-{idx}-{w}.png"
            ImageOps.fit(image, (w, h), Image.Resampling.LANCZOS, centering=(.5, .38)).save(card)
            crop_paths.append({"file": card.name, "sha256": sha(card)})
    with (out / "human-review.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["ledger", "blind_id", "reviewer", "identity_or_scene", "age_or_function", "style", "framing", "legibility", "decision", "notes"])
        writer.writerows([["A12", f"A12-review-{idx}"] for idx in range(1, 3)])
    result = {
        "revision": revision, "originals": originals, "matched_seed_pairs": matches,
        "workflow_hashes": {name: sha(ROOT / name) for name in (
            "tools/portraits_ai/repair_benchmark.py", "tools/portraits_ai/scene_factory.py"
        )},
        "gpu_jobs_run": 0, "human_review": "pending independent reviewer",
        "cpu_crop_trial": {"seconds": cpu_seconds, "peak_vram_bytes": 0, "inset": inset, "outputs": crop_paths},
    }
    (out / "benchmark.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    (out / "blind-key.json").write_text(json.dumps([name for name, _ in variants]) + "\n", encoding="utf-8")
    print(f"{len(originals)} decoded originals and references, {len(matches)} matched seed pairs, six blind CPU review crops")


if __name__ == "__main__":
    main()
