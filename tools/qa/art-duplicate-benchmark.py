#!/usr/bin/env python3
"""Measure near-duplicate triage against exact hashes on isolated portrait families."""

import argparse
import hashlib
import importlib.metadata
import io
import json
from pathlib import Path
import re
import runpy
import subprocess
import sys
import time
from types import SimpleNamespace

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
DINO3 = ("facebook/dinov3-vits16-pretrain-lvd1689m", "114c1379950215c8b35dfcd4e90a5c251dde0d32")
BANDS = {"sha256": 0, "dhash": 1 / 64, "phash": 1 / 64, "orb": 0.02,
         "dinov2": 0.005, "dinov3": 0.005}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def corpus(root):
    """Use one age per identity per split, with another age as a distinct-art negative."""
    assets = root / "assets/portraits"
    families = []
    for file in assets.glob("cast*a.webp"):
        if re.fullmatch(r"cast\d+a\.webp", file.name) and file.with_name(file.stem[:-1] + "e.webp").is_file():
            families.append(file.stem[:-1])
    families = sorted(families, key=lambda name: sha(("republic-tech-169/" + name).encode()))[:36]
    if len(families) != 36:
        raise ValueError("Expected at least 36 complete portrait families")

    images, sources, seen_bytes, seen_pixels = {}, {}, set(), set()
    splits = {}
    for split, group in (("calibration", families[:12]), ("holdout", families[12:])):
        pairs = []
        for index, name in enumerate(group):
            for age in ("a", "e"):
                key = name + age
                raw = (assets / (key + ".webp")).read_bytes()
                with Image.open(io.BytesIO(raw)) as source:
                    image = source.convert("RGB")
                digest = sha(raw)
                pixel_digest = sha(str(image.size).encode() + image.tobytes())
                if digest in seen_bytes or pixel_digest in seen_pixels:
                    raise ValueError("Identical source images would invalidate a negative or cross the split")
                seen_bytes.add(digest)
                seen_pixels.add(pixel_digest)
                images[key], sources[key] = (digest, image), digest
            key = name + "a"
            original = images[key][1]
            w, h = original.size
            jpeg = io.BytesIO()
            original.save(jpeg, format="JPEG", quality=45)
            with Image.open(jpeg) as source:
                compressed = source.convert("RGB")
            variants = {
                "jpeg": compressed,
                "resize": original.resize((w // 2, h // 2), Image.Resampling.LANCZOS),
                "light": ImageEnhance.Brightness(original).enhance(0.76),
                "crop": original.crop((w // 9, h // 10, w, h * 9 // 10)),
            }
            for kind, image in variants.items():
                variant = key + "/" + kind
                images[variant] = (sha(jpeg.getvalue()) if kind == "jpeg" else sha(image.tobytes()), image)
                pairs.append((key, variant, kind, True))
            pairs.append((key, name + "e", "same-identity-different-art", False))
            for offset in (1, 5, 9):
                other = group[(index + offset) % len(group)] + "a"
                pairs.append((key, other, "different-identity", False))
        splits[split] = pairs
    return images, sources, splits


def dhash(image):
    pixels = image.convert("L").resize((9, 8), Image.Resampling.LANCZOS).tobytes()
    return tuple(pixels[y * 9 + x] > pixels[y * 9 + x + 1] for y in range(8) for x in range(8))


def hamming(left, right):
    return sum(a != b for a, b in zip(left, right, strict=True)) / len(left)


def image_distances(method, images, device):
    if method == "sha256":
        return lambda a, b: float(images[a][0] != images[b][0]), {}, None
    if method == "dhash":
        hashes = {key: dhash(image) for key, (_, image) in images.items()}
        return lambda a, b: hamming(hashes[a], hashes[b]), {}, None
    if method == "phash":
        import imagehash
        hashes = {key: imagehash.phash(image) for key, (_, image) in images.items()}
        return lambda a, b: (hashes[a] - hashes[b]) / 64, {"ImageHash": importlib.metadata.version("ImageHash")}, None
    if method == "orb":
        import cv2
        import numpy as np
        cv2.setNumThreads(2)
        orb = cv2.ORB_create(nfeatures=350)
        matcher = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
        descriptors = {
            key: orb.detectAndCompute(np.asarray(image.convert("L")), None)[1]
            for key, (_, image) in images.items()
        }

        def distance(a, b):
            left, right = descriptors[a], descriptors[b]
            if left is None or right is None:
                return None
            # Evaluate both directions to make descriptor ties order-independent.
            counts = [sum(match.distance <= 48 for match in matcher.match(x, y))
                      for x, y in ((left, right), (right, left))]
            return 1 - min(counts) / min(len(left), len(right))

        return distance, {"opencv": cv2.__version__}, None

    import torch
    import transformers
    from huggingface_hub import hf_hub_download

    gate = runpy.run_path(str(ROOT / "tools/qa/style-neural-gate.py"))
    name, revision = DINO3 if method == "dinov3" else (gate["MODEL"], gate["REVISION"])
    torch.set_num_threads(2)
    if device == "cuda":
        if not torch.cuda.is_available():
            raise RuntimeError("CUDA unavailable in this Python environment. Re-run with --device cpu.")
        torch.cuda.reset_peak_memory_stats()
    opts = {"revision": revision, "local_files_only": True, "trust_remote_code": False}
    weights = Path(hf_hub_download(name, "model.safetensors", revision=revision, local_files_only=True))
    model = transformers.AutoModel.from_pretrained(name, use_safetensors=True, **opts).eval().to(device)
    processor = transformers.AutoImageProcessor.from_pretrained(name, **opts)
    registers = getattr(model.config, "num_register_tokens", 0)

    def encode(**inputs):
        out = model(**{key: value.to(device) if torch.is_tensor(value) else value for key, value in inputs.items()})
        if not registers:
            return out
        # The existing feature extractor already skips CLS. Remove DINOv3 register tokens here.
        return SimpleNamespace(hidden_states=[layer[:, registers:] for layer in out.hidden_states])

    vectors = dict(zip(images, gate["features"](encode, processor, [{"image": im} for _, im in images.values()], torch),
                       strict=True))
    with weights.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    metadata = {"torch": torch.__version__, "transformers": transformers.__version__, "model": name,
                "revision": revision, "weightsBytes": weights.stat().st_size, "weightsSha256": digest}
    peak = torch.cuda.max_memory_reserved() if device == "cuda" else None
    return lambda a, b: max(0.0, 1 - float(vectors[a] @ vectors[b])), metadata, peak


def decision(value, threshold, band):
    if value is None:
        return None
    if value <= threshold - band:
        return True
    if value > threshold + band:
        return False
    return None


def metrics(rows, threshold, band):
    counts = dict(tp=0, fp=0, tn=0, fn=0, abstainPositive=0, abstainNegative=0)
    for _, _, _, expected, distance in rows:
        predicted = decision(distance, threshold, band)
        key = ("abstainPositive" if expected else "abstainNegative") if predicted is None else (
            ("tp" if expected else "fp") if predicted else ("fn" if expected else "tn"))
        counts[key] += 1
    tp, fp, fn = (counts[k] for k in ("tp", "fp", "fn"))
    abstain = counts["abstainPositive"] + counts["abstainNegative"]
    return dict(counts, precision=tp / (tp + fp) if tp + fp else None,
                recall=tp / (tp + fn + counts["abstainPositive"]),
                abstention=abstain / len(rows))


def calibrate(rows, band):
    # Threshold ties favor higher precision, then a stricter cutoff.
    cutoffs = sorted({0, *(value + band for *_, value in rows if value is not None)})

    def quality(cutoff):
        result = metrics(rows, cutoff, band)
        precision, recall = result["precision"] or 0, result["recall"]
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0
        return f1, precision, -cutoff

    return max(cutoffs, key=quality)


def peak_rss():
    if sys.platform == "win32":
        try:
            import psutil
        except ImportError:
            return None
        return psutil.Process().memory_info().peak_wset
    import resource
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return rss if sys.platform == "darwin" else rss * 1024


def run(method, device):
    started = time.perf_counter()
    images, sources, splits = corpus(ROOT)
    build_time = time.perf_counter()
    distance, metadata, peak_vram = image_distances(method, images, device)
    feature_time = time.perf_counter()
    calibration = [(*row, distance(*row[:2])) for row in splits["calibration"]]
    band = BANDS[method]
    threshold = calibrate(calibration, band) if method != "sha256" else 0
    holdout = [(*row, distance(*row[:2])) for row in splits["holdout"]]
    reverse_agree = sum(decision(distance(b, a), threshold, band) == decision(value, threshold, band)
                        for a, b, _, _, value in holdout)
    same = sorted({row[0] for row in holdout})
    classes = sorted({row[2] for row in holdout})
    phases = {"corpus": build_time - started, "features": feature_time - build_time,
              "scoringAndControls": time.perf_counter() - feature_time}
    return {
        "schema": "republic.art-duplicates/1",
        "head": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
        "benchmarkSha256": sha(Path(__file__).read_bytes()),
        "method": method, "device": device, "versions": dict(metadata, Pillow=Image.__version__),
        "threshold": threshold, "abstentionHalfBand": band, "phasesSeconds": phases,
        "peakRssBytes": peak_rss(), "peakCudaAllocatorReservedBytes": peak_vram,
        "sourceSha256": sources, "fixtureSha256": {key: digest for key, (digest, _) in images.items()},
        "calibration": metrics(calibration, threshold, band), "holdout": metrics(holdout, threshold, band),
        "controls": {"sameImageCorrect": sum(decision(distance(a, a), threshold, band) is True for a in same),
                     "sameImageCount": len(same), "reversedAgreement": reverse_agree, "reversedCount": len(holdout)},
        "byTransform": {
            key: {label: sum(decision(row[-1], threshold, band) is prediction for row in holdout if row[2] == key)
                  for label, prediction in (("match", True), ("different", False), ("abstain", None))}
            for key in classes
        },
        "pairs": {"calibration": calibration, "holdout": holdout},
        "limits": "Synthetic derivatives and catalog negatives. Pairs share sources; treat identities as the sampling unit.",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--method", required=True, choices=BANDS)
    parser.add_argument("--device", choices=("cpu", "cuda"), default="cpu")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    if args.device == "cuda" and args.method not in ("dinov2", "dinov3"):
        parser.error("Only DINO features support --device cuda")
    if args.out.exists():
        parser.error("Choose a fresh report path")
    try:
        report = run(args.method, args.device)
    except (ImportError, OSError, RuntimeError) as error:
        parser.exit(1, f"Benchmark blocked: {error}\n")
    with args.out.open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2, allow_nan=False)
        output.write("\n")
    print(json.dumps({"method": args.method, "holdout": report["holdout"], "controls": report["controls"]}))
