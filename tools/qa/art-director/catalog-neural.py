#!/usr/bin/env python3
"""Whole-catalog neural artwork examination for the Art Director (#169).

catalog.js measures every painted asset with the reviewer's deterministic descriptors: resolution, crop,
contrast, palette, edge structure. This script asks a different question with a different instrument:
does the active catalog *look like one body of work*? It encodes every normalised asset with DINOv2-small
(the same frozen encoder the style gate uses), then reports, per kind:

  * coverage      — how many of the catalog's assets were actually encoded, not how many exist;
  * outliers      — assets far from the centroid of their own kind, where a wrong crop, an unretouched
                    render or a different painting technique shows up;
  * duplicates    — pairs whose embeddings are indistinguishable, which usually means one file was painted
                    twice or a variant was copied instead of drawn;
  * separation    — how far apart the kinds sit from each other, so a scene that reads as a portrait is

DINOv2 is a general visual encoder, not an aesthetic judge. Nothing here ranks taste, certifies a drawing or
rejects an asset: the report is descriptive, advisory, and says so. No image leaves the machine; weights are
read from the local Hugging Face cache with `local_files_only=True` and inference is CPU-only.

  python tools/qa/art-director/catalog-neural.py            (run it with the interpreter that has torch)
  python tools/qa/art-director/catalog-neural.py --limit=40 (smoke test)
"""
import argparse, json, sys, time
from pathlib import Path

import numpy as np

MODEL = "facebook/dinov2-small"
MODELS = {"facebook/dinov2-small": "facebook/dinov2-small", "dinov3": "facebook/dinov3-vits16-pretrain-lvd1689m"}
# A pair this close is the same picture to the encoder. Set conservatively: 0.995 cosine on DINOv2 CLS
# already means near-identical paint, and anything looser starts flagging two portraits of one actor.
DUPLICATE = 0.995
# An asset beyond this many standard deviations from its kind's centroid is reported for a human look.
OUTLIER_SD = 2.5


def fail(root, why, detail=None):
    report = {
        "schema": "republic.art.catalog-neural/1",
        "mode": "neural-catalog-screening",
        "model": MODEL,
        "status": "blocked",
        "advisory": True,
        "error": why,
        "detail": detail,
        "limitations": [
            "DINOv2 is a general visual encoder, not an aesthetic expert.",
            "Embedding distance measures visual consistency, not quality or historical accuracy.",
        ],
    }
    out = root / (args.out if "args" in globals() and getattr(args, "out", None) else "qa-report/art-director/catalog-neural")
    out.mkdir(parents=True, exist_ok=True)
    (out / "report.json").write_text(json.dumps(report, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({"status": "blocked", "error": why, "detail": detail}, indent=1))
    return 0  # a blocked screen is a reported result, not a crash: the caller inspects `status`


def local_snapshot():
    """The owner's downloaded weights live in the Hugging Face cache without a refs/main entry, so the repo id
    does not resolve offline. Point the loader at the snapshot directory itself, and keep the repo id as the
    fallback for a machine whose cache is complete."""
    import os
    base = Path(os.environ.get("HF_HOME", Path.home() / ".cache" / "huggingface")) / "hub" / ("models--" + args.model.replace("/", "--")) / "snapshots"
    if base.exists():
        snaps = sorted([d for d in base.iterdir() if (d / "config.json").exists()], key=lambda d: d.stat().st_mtime, reverse=True)
        if snaps:
            return str(snaps[0])
    return MODEL


def unit(v):
    return v / max(float(np.linalg.norm(v)), 1e-12)


def main(root):
    index_file = root / "qa-report" / "art-director" / "catalog" / "index.json"
    if not index_file.exists():
        return fail(root, "no normalised catalog", "run: node tools/qa/art-director/catalog.js --normalise")
    entries = json.loads(index_file.read_text(encoding="utf-8"))["assets"]
    limit = args.limit or len(entries)
    entries = entries[:limit]

    try:
        import torch
        from PIL import Image
        from transformers import AutoImageProcessor, AutoModel
    except Exception as e:  # torch/transformers/PIL missing in this interpreter
        return fail(root, "no torch/transformers/PIL in this Python", "%s: %s" % (type(e).__name__, e))

    torch.set_num_threads(min(4, max(1, (torch.get_num_threads() or 4))))
    model_id = MODELS.get(args.model, args.model)
    args.model = model_id
    weights = args.weights or local_snapshot()
    try:
        proc = AutoImageProcessor.from_pretrained(weights, local_files_only=True)
        model = AutoModel.from_pretrained(weights, local_files_only=True).eval()
    except Exception as e:
        return fail(root, "model weights unavailable offline", "%s: %s" % (type(e).__name__, e))

    started = time.time()
    vectors, used, missing = [], [], []
    for i, e in enumerate(entries):
        path = root / e["png"]
        if not path.exists():
            missing.append(e["file"])
            continue
        with Image.open(path) as im:
            px = proc(images=im.convert("RGB"), return_tensors="pt")["pixel_values"]
        with torch.inference_mode():
            out = model(pixel_values=px)
        vec = out.pooler_output[0] if getattr(out, "pooler_output", None) is not None else out.last_hidden_state[:, 0].mean(dim=1)[0]
        vectors.append(unit(np.asarray(vec, dtype=np.float64)))
        used.append(e)
        if (i + 1) % 50 == 0:
            print("encoded %d/%d (%.1fs)" % (i + 1, len(entries), time.time() - started), flush=True)

    if not vectors:
        return fail(root, "no asset could be encoded")
    X = np.vstack(vectors)
    kinds = sorted({e["kind"] for e in used})
    summary, outliers, report_entries = {}, [], []
    for kind in kinds:
        idx = [i for i, e in enumerate(used) if e["kind"] == kind]
        C = X[idx]
        centroid = unit(C.mean(axis=0))
        d = 1.0 - C @ centroid
        sd = float(d.std()) or 1e-9
        flags = [(used[idx[j]]["file"], float(d[j]), float((d[j] - d.mean()) / sd)) for j in range(len(idx)) if (d[j] - d.mean()) / sd >= OUTLIER_SD]
        flags.sort(key=lambda t: -t[1])
        for f, dist, z in flags[:5]:
            outliers.append({"kind": kind, "file": f, "distance": round(dist, 5), "sd": round(z, 2)})
        summary[kind] = {
            "examined": len(idx),
            "maxDistance": round(float(d.max()), 5),
            "meanDistance": round(float(d.mean()), 5),
            "outliers": [{"file": f, "sd": round(z, 2)} for f, _, z in flags[:5]],
        }
    # duplicates are only meaningful inside one kind: a scene and a portrait should not be near-identical,
    # and if they are that is a separation defect, which the cross-kind figure below reports instead.
    dups = []
    for kind in kinds:
        idx = [i for i, e in enumerate(used) if e["kind"] == kind]
        for a in range(len(idx)):
            for b in range(a + 1, len(idx)):
                if float(X[idx[a]] @ X[idx[b]]) >= DUPLICATE:
                    dups.append({"kind": kind, "a": used[idx[a]]["file"], "b": used[idx[b]]["file"],
                                 "cosine": round(float(X[idx[a]] @ X[idx[b]]), 5)})
    dups.sort(key=lambda d: -d["cosine"])

    centroids = {k: unit(X[[i for i, e in enumerate(used) if e["kind"] == k]].mean(axis=0)) for k in kinds}
    pairs = []
    for i, a in enumerate(kinds):
        for b in kinds[i + 1:]:
            pairs.append({"a": a, "b": b, "centroidCosine": round(float(centroids[a] @ centroids[b]), 4)})

    # Per-asset vectors travel with the report so a later session can re-query without re-encoding.
    for i, e in enumerate(used):
        report_entries.append({"file": e["file"], "kind": e["kind"], "sha": e["sha"], "vector": [round(float(v), 5) for v in X[i]]})

    report = {
        "schema": "republic.art.catalog-neural/1",
        "mode": "neural-catalog-screening",
        "model": model_id,
        "weights": str(weights),
        "status": "screened",
        "advisory": True,
        "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "coverage": {
            "examined": len(used), "catalog": len(entries), "missing": missing[:20], "missingTotal": len(missing),
            "share": round(len(used) / max(len(entries), 1), 4),
        },
        "kinds": summary,
        "outliers": outliers,
        "duplicates": dups[:20],
        "duplicateTotal": len(dups),
        "separation": pairs,
        "indicators": [{"key": k, "speaksTo": "visual consistency of the %s catalog" % k, "cannotSay": "whether the artwork is any good"} for k in kinds],
        "entries": report_entries,
        "seconds": round(time.time() - started, 1),
        "limitations": [
            "DINOv2 is a general visual encoder, not an aesthetic expert; distance measures consistency, not quality.",
            "The centroid is the catalog's own average, so a uniformly wrong technique would not be flagged.",
            "CPU inference on downscaled 320px copies; fine detail and brushwork are not resolved.",
            "Duplicate threshold %.3f cosine: two portraits of one character are expected to sit close." % DUPLICATE,
        ],
    }
    out = root / (args.out if "args" in globals() and getattr(args, "out", None) else "qa-report/art-director/catalog-neural")
    out.mkdir(parents=True, exist_ok=True)
    (out / "report.json").write_text(json.dumps(report, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": report["status"], "coverage": report["coverage"],
        "kinds": {k: {"examined": v["examined"], "outliers": len(v["outliers"])} for k, v in summary.items()},
        "duplicates": report["duplicateTotal"], "seconds": report["seconds"],
    }, indent=1))
    return 0


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[3])
    p.add_argument("--limit", type=int, default=0)
    p.add_argument("--weights", default="", help="snapshot directory or repo id (default: the local HF cache)")
    p.add_argument("--model", default=MODEL, help="repo id: facebook/dinov2-small or dinov3 (dinov3-vits16)")
    p.add_argument("--out", default="qa-report/art-director/catalog-neural", help="report directory")
    args = p.parse_args()
    sys.exit(main(args.root.resolve()))
