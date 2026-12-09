#!/usr/bin/env python3
"""DINOv2/v3 similarity for the independent art-critic pilot.

DINO is a general visual encoder. It measures whether two screens look like the same kind of object; it does not
measure beauty, taste, hierarchy or whether an owner would approve. The critic uses it only to detect near-duplicate
screens and to describe how close a screen sits to the rest of the captured corpus. A low similarity is not a defect.

Weights are read from the local Hugging Face cache (`local_files_only=True`); no image leaves the machine.
  python tools/qa/art-critic/dino_embed.py --limit=3
  python tools/qa/art-critic/dino_embed.py
"""
import argparse, json, sys, time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModel

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "qa-report" / "art-critic"
MODELS = [
    ("dinov2", "facebook/dinov2-small"),
    ("dinov3", "facebook/dinov3-vits16-pretrain-lvd1689m"),
]


def local_snapshot(model_id):
    """Resolve the weights from the local cache even when its refs/ entry is absent."""
    cache = Path.home() / ".cache" / "huggingface" / "hub" / ("models--" + model_id.replace("/", "--")) / "snapshots"
    if cache.is_dir():
        snaps = sorted(p for p in cache.iterdir() if p.is_dir())
        if snaps:
            return str(snaps[-1])
    return model_id


def load_model(model_id, device):
    path = local_snapshot(model_id)
    proc = AutoImageProcessor.from_pretrained(path, local_files_only=True)
    model = AutoModel.from_pretrained(path, local_files_only=True).to(device).eval()
    return proc, model


def embed(proc, model, paths, device):
    vecs = []
    with torch.no_grad():
        for p in paths:
            img = Image.open(p).convert("RGB")
            batch = proc(images=img, return_tensors="pt").to(device)
            out = model(**batch)
            v = out.last_hidden_state[:, 0]
            v = torch.nn.functional.normalize(v, dim=-1)
            vecs.append(v.cpu().numpy()[0])
    return np.stack(vecs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--device", default="auto")
    args = ap.parse_args()

    evidence = json.loads((OUT / "evidence.json").read_text(encoding="utf-8"))
    cases = evidence["cases"][: args.limit or None]
    paths = [ROOT / c["image"] for c in cases]
    ids = [c["id"] for c in cases]
    device = "cuda" if args.device in ("auto", "cuda") and torch.cuda.is_available() else "cpu"

    # Small JPEG copies for the local Qwen comparison calls. This is prep, not a second screenshot.
    qdir = OUT / "qwen"
    qdir.mkdir(parents=True, exist_ok=True)
    for c in cases:
        im = Image.open(ROOT / c["image"]).convert("RGB")
        w = 640
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(qdir / (c["id"] + ".jpg"), quality=82)

    result = {"schema": "republic.art.critic.dino/1", "device": device, "models": {}, "errors": {}, "images": ids,
              "cosine": {}, "distinctiveness": {}, "duplicates": [], "qwen_images": str(qdir.relative_to(ROOT)).replace("\\", "/")}
    for name, model_id in MODELS:
        t0 = time.time()
        try:
            proc, model = load_model(model_id, device)
        except Exception as e:  # a missing or unsupported local model is reported, never replaced by a fake score
            result["errors"][name] = str(e)[:300]
            continue
        try:
            X = embed(proc, model, paths, device)
        except Exception as e:
            result["errors"][name] = "embed failed: " + str(e)[:300]
            continue
        sim = X @ X.T
        pairs = {}
        for i in range(len(ids)):
            for j in range(i + 1, len(ids)):
                pairs[ids[i] + "|" + ids[j]] = round(float(sim[i, j]), 4)
        result["models"][name] = {"id": model_id, "dim": int(X.shape[1]), "seconds": round(time.time() - t0, 1)}
        result["cosine"][name] = pairs
        mean = (sim.sum(axis=1) - 1) / max(1, len(ids) - 1)
        result["distinctiveness"][name] = {ids[i]: {"meanSimilarity": round(float(mean[i]), 4)} for i in range(len(ids))}
        for k, v in pairs.items():
            if v >= 0.995:
                result["duplicates"].append({"model": name, "pair": k, "cosine": v})
    (OUT / "dino.json").write_text(json.dumps(result, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({"device": device, "models": {k: v["seconds"] for k, v in result["models"].items()},
                      "errors": result["errors"], "duplicates": len(result["duplicates"]), "images": len(ids)}))


if __name__ == "__main__":
    main()
