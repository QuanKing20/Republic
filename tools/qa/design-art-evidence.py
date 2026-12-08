#!/usr/bin/env python3
"""Use the existing DINOv2 style features to triage assets observed in packaged desktop views."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import runpy

from PIL import Image
from huggingface_hub import hf_hub_download
import torch
from transformers import AutoImageProcessor, AutoModel

ROOT = Path(__file__).resolve().parents[2]


def checked(base, relative, expected):
    path = (base / relative).resolve()
    if not path.is_relative_to(base.resolve()):
        raise ValueError("Evidence path escapes its report")
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Hash mismatch for {relative}")
    return data


def run(directory, allow_download):
    gate = runpy.run_path(str(ROOT / "tools/qa/style-neural-gate.py"))
    output = directory / "design-art.json"
    report_file = directory / "visual-findings.json"
    report_bytes = report_file.read_bytes()
    report = json.loads(report_bytes)
    if not report.get("design") or not report["coverage"]["complete"] or output.exists():
        raise ValueError("Use fresh output on a complete packaged desktop report")
    version = {"model": gate["MODEL"], "revision": gate["REVISION"], "local_files_only": not allow_download}
    reference = gate["REFERENCE"]
    refs = [(f"tools/qa/style-reference/positive/{key}.webp", digest) for key, digest in reference.items()]
    assets = {}
    for row in report["scenarios"]:
        if row["view"] != "w1440" or not row.get("evidence"):
            continue
        evidence = json.loads(checked(directory, row["evidence"]["file"], row["evidence"]["sha256"]))
        for item in evidence["snapshot"]["elements"]:
            asset = item["asset"]
            if asset and asset.get("sha256") and re.match(r"assets/(scenes|portraits)/", asset["src"]):
                assets.setdefault(asset["src"], {"sha256": asset["sha256"], "views": set()})["views"].add(row["scenario"])
    scenes = [(name, item["sha256"]) for name, item in sorted(assets.items()) if name.startswith("assets/scenes/")]
    if not scenes:
        raise ValueError("No painted scene was captured in the requested desktop views")
    weights = Path(hf_hub_download(version["model"], "model.safetensors", revision=version["revision"],
                                  local_files_only=version["local_files_only"]))
    model_args = {"revision": version["revision"], "local_files_only": version["local_files_only"], "trust_remote_code": False}
    torch.set_num_threads(2)
    model = AutoModel.from_pretrained(version["model"], use_safetensors=True, **model_args).eval()
    processor = AutoImageProcessor.from_pretrained(version["model"], **model_args)
    portraits = [(name, item["sha256"]) for name, item in sorted(assets.items())
                 if re.fullmatch(r"assets/portraits/[A-Za-z0-9_-]+[a-e]\.webp", name)]
    images = [{"image": Image.open(io.BytesIO(checked(base, name, digest))).convert("RGB")}
              for base, entries in ((ROOT, refs), (directory / "package", scenes + portraits)) for name, digest in entries]
    features = gate["features"](model, processor, images, torch)
    triage = []
    for i, (name, digest) in enumerate(scenes):
        similarities = [{"reference": ref, "cosine": round(float(features[i + len(refs)] @ features[j]), 5)}
                        for j, (ref, ref_digest) in enumerate(refs) if ref_digest != digest]
        triage.append({"asset": name, "sha256": digest, "views": sorted(assets[name]["views"]),
                       "nearestReferences": sorted(similarities, key=lambda row: -row["cosine"])})
    portrait_start = len(refs) + len(scenes)
    portrait_features = features[portrait_start:]
    portrait_rows = []
    for i, (name, digest) in enumerate(portraits):
        identity, age_band = Path(name).stem[:-1], Path(name).stem[-1]
        group = []
        other = []
        for j, (other_name, _) in enumerate(portraits):
            if i == j:
                continue
            other_stem = Path(other_name).stem
            similarity = float(portrait_features[i] @ portrait_features[j])
            if other_stem[:-1] == identity:
                group.append((similarity, other_name))
            elif other_stem[-1] == age_band:
                other.append((similarity, other_name))
        nearest = lambda entries: [{"asset": asset, "cosine": round(cosine, 5)}
                                   for cosine, asset in sorted(entries, reverse=True)[:3]]
        portrait_rows.append({"asset": name, "sha256": digest, "stage": age_band, "views": sorted(assets[name]["views"]),
                              "sameCatalogIdentity": nearest(group), "sameStageOtherCatalogIdentities": nearest(other)})
    by_hash = {}
    for name, asset in assets.items():
        by_hash.setdefault(asset["sha256"], []).append(name)
    result = {"schema": "republic.design.art/1", "revision": report["revision"], "sourceSha256": gate["sha"](report_bytes),
              "model": version["model"], "modelRevision": version["revision"], "weightsSha256": gate["sha"](weights.read_bytes()),
              "referenceHashes": reference, "sceneTriage": triage,
              "exactDuplicateFiles": [names for names in by_hash.values() if len(names) > 1],
              "portraitsInventoried": len(portraits), "portraitTriage": portrait_rows,
              "limits": "Scene similarity is advisory. Portrait neighbors are compared by catalog labels. No pose, actual age, identity, or aesthetic inference."}
    with output.open("x", encoding="utf-8") as file:
        json.dump(result, file, indent=2)
    print(f"{len(triage)} scene records; {result['portraitsInventoried']} distinct portrait files")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(__doc__)
    cli.add_argument("report_directory", type=Path)
    cli.add_argument("--download-weights", action="store_true", help="Allow public pinned model weights to be fetched")
    args = cli.parse_args()
    run(args.report_directory.resolve(), args.download_weights)
