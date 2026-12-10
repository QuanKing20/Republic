#!/usr/bin/env python3
"""DINO similarity for the family-aware critic pilot.

Similarity is evidence only: it can show that two workspaces look like the same object or that a family screen is
close to the Executive reference. It cannot approve or reject a design. The family rubric makes the decision from
the workspace's own record. View crops are used so the shared shell does not dominate the comparison.
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModel

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "qa-report" / "art-critic" / "institutional"
EVID = ROOT / "tools" / "qa" / "art-critic" / "evidence"
MODELS = [("dinov2", "facebook/dinov2-small"), ("dinov3", "facebook/dinov3-vits16-pretrain-lvd1689m")]
L_IMAGE = EVID / "candidate-l-1440.png"


def local_snapshot(model_id):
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
            v = torch.nn.functional.normalize(out.last_hidden_state[:, 0], dim=-1)
            vecs.append(v.cpu().numpy()[0])
    return np.stack(vecs)


def l_view_crop():
    """Crop the L main view from its 1440 capture; the shell is shared and would inflate similarity."""
    if not L_IMAGE.exists():
        return None
    img = Image.open(L_IMAGE).convert("RGB")
    # The prior L capture has a 233px rail and a 100px shell header; the main view ends above the 829px bar.
    box = (233, 100, min(img.width, 1407), min(img.height, 829))
    p = OUT / "l-reference-view.png"
    img.crop(box).save(p)
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--device", default="auto")
    args = ap.parse_args()
    report = json.loads((OUT / "institutional-capture.json").read_text(encoding="utf-8"))
    cases = [c for c in report["cases"] if c.get("viewImage")]
    paths = [ROOT / c["viewImage"] for c in cases]
    ids = [c["id"] for c in cases]
    lpath = l_view_crop()
    # Small copies for local Qwen; this is preparation, not a second capture.
    qdir = OUT / "qwen"
    qdir.mkdir(parents=True, exist_ok=True)
    for c, p in zip(cases, paths):
        im = Image.open(p).convert("RGB")
        w = 640
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(qdir / (c["id"] + ".jpg"), quality=82)
    if lpath:
        cases.append({"id": "executive-l-reference", "tab": "Executive", "variant": "reference"})
        paths.append(lpath)
        ids.append("executive-l-reference")
    device = "cuda" if args.device in ("auto", "cuda") and torch.cuda.is_available() else "cpu"
    result = {"schema": "republic.art.critic.institutional-dino/1", "device": device, "models": {}, "errors": {},
              "images": ids, "cosine": {}, "crossFamily": {}, "duplicates": [], "lSimilarity": {},
              "note": "Similarity only. The family rubric alone decides fit, generic structure and reuse."}
    for name, model_id in MODELS:
        t0 = time.time()
        try:
            proc, model = load_model(model_id, device)
            X = embed(proc, model, paths, device)
        except Exception as e:
            result["errors"][name] = str(e)[:400]
            continue
        sim = X @ X.T
        pairs = {}
        for i in range(len(ids)):
            for j in range(i + 1, len(ids)):
                pairs[ids[i] + "|" + ids[j]] = round(float(sim[i, j]), 4)
        result["models"][name] = {"id": model_id, "dim": int(X.shape[1]), "seconds": round(time.time() - t0, 1)}
        result["cosine"][name] = pairs
        tabs = {c["id"]: c.get("tab") for c in cases}
        within, cross = [], []
        for i in range(len(ids)):
            for j in range(i + 1, len(ids)):
                if tabs[ids[i]] == tabs[ids[j]]:
                    within.append(float(sim[i, j]))
                else:
                    cross.append(float(sim[i, j]))
        result["crossFamily"][name] = {
            "withinMean": round(float(np.mean(within)), 4) if within else None,
            "crossMean": round(float(np.mean(cross)), 4) if cross else None,
            "withinCount": len(within), "crossCount": len(cross),
        }
        for k, v in pairs.items():
            if v >= 0.995:
                result["duplicates"].append({"model": name, "pair": k, "cosine": v})
        lrow = ids.index("executive-l-reference") if "executive-l-reference" in ids else None
        if lrow is not None:
            result["lSimilarity"][name] = {
                c["id"]: round(float(sim[lrow, ids.index(c["id"])]), 4)
                for c in cases if c["id"] != "executive-l-reference" and c.get("tab") != "Executive"
            }
    (OUT / "dino-institutional.json").write_text(json.dumps(result, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({"device": device, "models": result["models"], "errors": result["errors"],
                      "duplicates": len(result["duplicates"]), "crossFamily": result["crossFamily"]}))


if __name__ == "__main__":
    main()
