"""Replay the 147fae5b portrait benchmark without Git, Cairo or network dependencies."""

import hashlib
import io
import json
import re
import statistics
import time
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
WEIGHTS = "4610ad75edef83e75afdebf162d148dc628045ea6cbb83d67d4708c709c4f91d"
FIXTURES = "996f7ea326760c94c48896ae85ae4b33f163e78d650604879dd20d7a639f6304"
DINO3 = (
    "facebook/dinov3-vits16-pretrain-lvd1689m",
    "114c1379950215c8b35dfcd4e90a5c251dde0d32",
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def corpus(root):
    """Use one age per identity per split, with another age as a distinct-art negative."""
    assets = root / "assets/portraits"
    families = []
    for file in assets.glob("cast*a.webp"):
        if (
            re.fullmatch(r"cast\d+a\.webp", file.name)
            and file.with_name(file.stem[:-1] + "e.webp").is_file()
        ):
            families.append(file.stem[:-1])
    families = sorted(
        families, key=lambda name: sha(("republic-tech-169/" + name).encode())
    )[:36]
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
                    raise ValueError(
                        "Identical source images would invalidate a negative or cross the split"
                    )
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
                images[variant] = (
                    sha(jpeg.getvalue()) if kind == "jpeg" else sha(image.tobytes()),
                    image,
                )
                pairs.append((key, variant, kind, True))
            pairs.append((key, name + "e", "same-identity-different-art", False))
            for offset in (1, 5, 9):
                other = group[(index + offset) % len(group)] + "a"
                pairs.append((key, other, "different-identity", False))
        splits[split] = pairs
    return images, sources, splits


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
        key = (
            ("abstainPositive" if expected else "abstainNegative")
            if predicted is None
            else (
                ("tp" if expected else "fp")
                if predicted
                else ("fn" if expected else "tn")
            )
        )
        counts[key] += 1
    tp, fp, fn = (counts[k] for k in ("tp", "fp", "fn"))
    abstain = counts["abstainPositive"] + counts["abstainNegative"]
    return dict(
        counts,
        precision=tp / (tp + fp) if tp + fp else None,
        recall=tp / (tp + fn + counts["abstainPositive"]),
        abstention=abstain / len(rows),
    )


def calibrate(rows, band):
    # Threshold ties favor higher precision, then a stricter cutoff.
    cutoffs = sorted({0, *(value + band for *_, value in rows if value is not None)})

    def quality(cutoff):
        result = metrics(rows, cutoff, band)
        precision, recall = result["precision"] or 0, result["recall"]
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0
        return f1, precision, -cutoff

    return max(cutoffs, key=quality)


def normalize(x):
    return x / max(float(np.linalg.norm(x)), 1e-12)


def features(model, processor, records, torch):
    # Content-biased late CLS is not the only signal: summarize middle-layer patch
    # means and standard deviations to represent texture/material statistics.
    chunks = []
    for i in range(0, len(records), 8):
        ims = [
            r["image"].resize((224, 224), Image.Resampling.BILINEAR)
            for r in records[i : i + 8]
        ]
        inputs = processor(
            images=ims, return_tensors="pt", do_resize=False, do_center_crop=False
        )
        with torch.inference_mode():
            out = model(**inputs, output_hidden_states=True)
        for j in range(len(ims)):
            parts = []
            for layer in (3, 6, 9):
                x = out.hidden_states[layer][j, 1:].float().cpu().numpy()
                parts.extend([normalize(x.mean(axis=0)), normalize(x.std(axis=0))])
            chunks.append(normalize(np.concatenate(parts)))
    return np.stack(chunks)


def manifest(images, sources):
    return sha(
        json.dumps(
            [sources, {k: h for k, (h, _) in images.items()}], sort_keys=True
        ).encode()
    )


def replay():
    import torch
    import transformers
    from huggingface_hub import hf_hub_download

    images, sources, splits = corpus(ROOT)
    if manifest(images, sources) != FIXTURES:
        return {"error": "fixture-drift"}
    name, revision = DINO3
    weights = Path(
        hf_hub_download(
            name, "model.safetensors", revision=revision, local_files_only=True
        )
    )
    if sha(weights.read_bytes()) != WEIGHTS:
        return {"error": "weights-drift"}
    opts = dict(local_files_only=True, trust_remote_code=False)
    torch.set_num_threads(2)
    torch.cuda.reset_peak_memory_stats()
    model = (
        transformers.AutoModel.from_pretrained(
            weights.parent, use_safetensors=True, **opts
        )
        .eval()
        .to("cuda")
    )
    processor = transformers.AutoImageProcessor.from_pretrained(weights.parent, **opts)
    registers = model.config.num_register_tokens

    def encode(**inputs):
        out = model(
            **{k: v.cuda() if torch.is_tensor(v) else v for k, v in inputs.items()}
        )
        return SimpleNamespace(
            hidden_states=[layer[:, registers:] for layer in out.hidden_states]
        )

    records = [{"image": im} for _, im in images.values()]
    features(encode, processor, records[:8], torch)
    times = []
    first = None
    for index in range(3):
        torch.cuda.synchronize()
        start = time.perf_counter()
        output = features(encode, processor, records, torch)
        torch.cuda.synchronize()
        times.append(time.perf_counter() - start)
        if (
            not np.isfinite(output).all()
            or np.min(np.linalg.norm(output, axis=1)) < 0.99
        ):
            return {"error": "nonfinite-or-empty"}
        if index and not np.allclose(output, first, rtol=1e-4, atol=1e-5):
            return {"error": "unstable"}
        if not index:
            first = output
    v = dict(zip(images, first, strict=True))

    def rows(group):
        return [
            (*row, max(0.0, 1 - float(v[row[0]] @ v[row[1]]))) for row in splits[group]
        ]

    threshold = calibrate(rows("calibration"), 0.005)
    return dict(
        weights=WEIGHTS,
        fixtures=FIXTURES,
        times=times,
        reserved=torch.cuda.max_memory_reserved() / 2**20,
        holdout=metrics(rows("holdout"), threshold, 0.005),
        threshold=threshold,
        stable=True,
    )


def micro():
    """Tiny random DINOv3 on real inputs. Architecture and SDPA check only."""
    import torch
    import torchvision
    import transformers

    torch.set_num_threads(2)
    from transformers import DINOv3ViTConfig, DINOv3ViTModel

    images, sources, _ = corpus(ROOT)
    assert manifest(images, sources) == FIXTURES
    batch = (
        torch.tensor(
            np.stack(
                [np.asarray(x.resize((224, 224))) for _, x in list(images.values())[:8]]
            )
        )
        .permute(0, 3, 1, 2)
        .float()
        / 255
    )
    report = dict(
        torch=torch.__version__,
        vision=torchvision.__version__,
        transformers=transformers.__version__,
        fixtures=FIXTURES,
    )
    for method in ["eager", "sdpa"]:
        torch.manual_seed(37)
        config = DINOv3ViTConfig(
            hidden_size=96,
            intermediate_size=192,
            num_hidden_layers=3,
            num_attention_heads=4,
            attn_implementation=method,
        )
        model = DINOv3ViTModel(config).eval()
        if model.config._attn_implementation != method:
            raise ValueError(method)
        times = []
        with torch.inference_mode():
            initial = None
            for i in range(13):
                start = time.perf_counter()
                result = model(batch).last_hidden_state
                times.append((time.perf_counter() - start) * 1000)
                if not torch.isfinite(result).all():
                    raise ValueError("invalid")
                if i and not torch.equal(initial, result):
                    raise ValueError("unstable")
                initial = result
        report[method] = dict(
            medianMs=statistics.median(times[2:]),
            samplesMs=times[2:],
            sha256=sha(result.numpy().tobytes()),
        )
        if method == "eager":
            baseline = result
        else:
            torch.testing.assert_close(result, baseline, atol=1e-4, rtol=1e-4)
    return report


if __name__ == "__main__":
    print(json.dumps(micro()))
