#!/usr/bin/env python3
"""Offline validation harness for a fixed 12-identity x 5-stage portrait panel.

It validates decode, filenames/stages, dimensions/aspect ratio, duplicate
payloads, manifest flags/crop, metadata completeness and an advisory
continuity diagnostic. It cannot prove identity consistency, style quality or
human acceptance; those remain human review gates.

Positive case: first 12 automated-preview-eligible identities from the local
inventory (existing source samples, explicitly not human-approved).
Negative controls: missing stage, duplicate payload, wrong aspect/dimension,
flagged/cropped metadata and identity swap. All controls are run against the
same harness; source files are never modified (mutations occur in temp copies
or in-memory candidate records).
"""
import argparse
import copy
import hashlib
import json
import math
import shutil
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image
import numpy as np

AGES = (28, 42, 57, 72, 85)
DEFAULT_IDS = ["unique05", "new22", "new09", "new23", "cast025", "cast028",
               "cast031", "cast032", "cast041", "cast046", "cast047", "cast049"]
CONTINUITY_MIN_PAIR = 0.55
CONTINUITY_MIN_MEAN = 0.65


def sha256_file(p):
    """Raw bytes for image files (used for duplicate detection)."""
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def canonical_sha256(p):
    data = Path(p).read_bytes()
    if Path(p).suffix.lower() in (".js", ".json", ".md", ".py", ".txt", ".css", ".html"):
        data = data.replace(b"\r\n", b"\n")
    return hashlib.sha256(data).hexdigest()


def thumb_vector(path):
    im = Image.open(path).convert("RGB").resize((32, 40))
    a = np.asarray(im, dtype=np.float32) / 255.0
    a = a - a.mean(axis=(0, 1), keepdims=True)
    a = a / (a.std() + 1e-6)
    return a.flatten()


def cosine(a, b):
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    return float(np.dot(a, b) / denom) if denom else 0.0


def validate(entries, expected_identities=12, min_dim=200, min_pair=CONTINUITY_MIN_PAIR,
             min_mean=CONTINUITY_MIN_MEAN):
    """Validate a candidate set. entries: [{id, metadata, stages:[{age, path, flags, crop}]}]."""
    failures = []
    review_flags = []
    decoded = 0
    crop_records = 0
    details = []
    hashes = {}

    if len(entries) != expected_identities:
        failures.append({"code": "identity_count", "detail": "expected %d identities, got %d" % (
            expected_identities, len(entries))})
    ids = [e.get("id") for e in entries]
    if len(set(ids)) != len(ids):
        failures.append({"code": "duplicate_identity_id", "detail": "identity ids are not unique"})

    for entry in entries:
        ident = entry.get("id")
        md = entry.get("metadata")
        if not md or md.get("n") != 5 or md.get("b") != [0, 1, 2, 3, 4]:
            failures.append({"code": "metadata_incomplete", "identity": ident})
        stages = {s.get("age"): s for s in entry.get("stages", [])}
        if set(stages) != set(AGES):
            failures.append({"code": "stage_set", "identity": ident,
                             "found": sorted(stages), "expected": list(AGES)})
        vecs = []
        for age in AGES:
            st = stages.get(age)
            if not st:
                continue
            if st.get("flags"):
                failures.append({"code": "flagged_asset", "identity": ident, "age": age,
                                 "flags": st.get("flags")})
            crop = st.get("crop")
            if crop is not None:
                # A valid crop box is recorded crop provenance, not automatically a defect.
                # Only a malformed/empty crop is a hard failure; tight-face flags are checked above.
                valid_crop = (isinstance(crop, list) and len(crop) == 4 and
                              all(isinstance(v, (int, float)) for v in crop) and
                              crop[0] >= 0 and crop[1] >= 0 and crop[2] > crop[0] and crop[3] > crop[1])
                if not valid_crop:
                    failures.append({"code": "invalid_crop_record", "identity": ident, "age": age,
                                     "crop": crop})
                else:
                    crop_records += 1
            path = st.get("path")
            if not path or not Path(path).exists():
                failures.append({"code": "missing_stage_file", "identity": ident, "age": age,
                                 "path": path})
                continue
            try:
                with Image.open(path) as img:
                    fmt, size, mode = img.format, img.size, img.mode
                    img.verify()
                with Image.open(path) as img:
                    img.load()
                decoded += 1
                w, h = size
                aspect = w / h if h else 0
                if fmt != "WEBP":
                    failures.append({"code": "format", "identity": ident, "age": age, "format": fmt})
                if w < min_dim or h < min_dim:
                    failures.append({"code": "dimensions_min", "identity": ident, "age": age,
                                     "width": w, "height": h, "min": min_dim})
                if abs(aspect - 0.8) > 0.02:
                    failures.append({"code": "aspect_ratio", "identity": ident, "age": age,
                                     "width": w, "height": h, "aspect_ratio": round(aspect, 4),
                                     "expected": 0.8})
                digest = sha256_file(path)
                st["_sha256"] = digest
                if digest in hashes:
                    failures.append({"code": "duplicate_payload", "identity": ident, "age": age,
                                     "first_identity": hashes[digest]["identity"],
                                     "first_age": hashes[digest]["age"], "sha256": digest})
                else:
                    hashes[digest] = {"identity": ident, "age": age}
                vecs.append((age, thumb_vector(path)))
                details.append({"identity": ident, "age": age, "path": path,
                                "sha256": digest, "width": w, "height": h,
                                "aspect_ratio": round(aspect, 4), "bytes": Path(path).stat().st_size})
            except Exception as exc:  # noqa: BLE001 - keep decoding failures as evidence
                failures.append({"code": "decode_failed", "identity": ident, "age": age,
                                 "error": repr(exc), "path": path})
        if len(vecs) == 5:
            sims = []
            for i in range(len(vecs)):
                for j in range(i + 1, len(vecs)):
                    sims.append(cosine(vecs[i][1], vecs[j][1]))
            mn, mean = min(sims), sum(sims) / len(sims)
            if mn < min_pair or mean < min_mean:
                review_flags.append({
                    "code": "continuity_low_similarity", "identity": ident,
                    "min_pair_cosine": round(mn, 4), "mean_cosine": round(mean, 4),
                    "calibrated_thresholds": {"min_pair": min_pair, "mean": min_mean},
                    "note": "Advisory heuristic, not identity verification or approval; human review required.",
                })

    return {
        "ok": not failures and not review_flags,
        "identity_count": len(entries),
        "stage_count_expected": expected_identities * 5,
        "decoded_images": decoded,
        "valid_crop_records": crop_records,
        "failures": failures,
        "review_flags": review_flags,
        "details": details,
        "checks": {
            "decode_format_dimensions_aspect": True,
            "duplicate_payloads": True,
            "flags_and_crop": True,
            "metadata_and_stage_set": True,
            "continuity": "advisory_heuristic_only",
        },
    }


def build_entries(inventory, ids):
    by_id = {x["id"]: x for x in inventory["inventory"]}
    entries = []
    for ident in ids:
        item = by_id[ident]
        entries.append({
            "id": ident,
            "metadata": copy.deepcopy(item["metadata"]),
            "stages": [copy.deepcopy(s) for s in item["stages"]],
        })
    return entries


def copy_set(entries, temp_root):
    out = []
    for e in entries:
        stages = []
        for s in e["stages"]:
            if not s.get("path"):
                continue
            dst = temp_root / ("%s-%d.webp" % (e["id"], s["age"]))
            shutil.copyfile(s["path"], dst)
            ns = copy.deepcopy(s)
            ns["path"] = str(dst)
            stages.append(ns)
        ne = copy.deepcopy(e)
        ne["stages"] = stages
        out.append(ne)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--inventory", type=Path, default=Path("docs/tech-art/inventory.json"))
    ap.add_argument("--out", type=Path, default=Path("docs/tech-art/validation-harness.json"))
    ap.add_argument("--ids", default=",".join(DEFAULT_IDS))
    ap.add_argument("--include-negative-controls", action="store_true", default=True)
    args = ap.parse_args()
    inv = json.loads(args.inventory.read_text(encoding="utf-8"))
    ids = [x.strip() for x in args.ids.split(",") if x.strip()]
    entries = build_entries(inv, ids)

    positive = validate(entries)
    positive.pop("details", None)
    controls = []
    tempdir = Path(tempfile.mkdtemp(prefix="tech-art-validation-"))
    try:
        # 1. Missing stage: delete a copied file but keep the stage record.
        d1 = tempdir / "missing"
        d1.mkdir()
        c = copy_set(entries, d1)
        victim = d1 / ("%s-%d.webp" % (c[0]["id"], 72))
        victim.unlink()
        r = validate(c)
        controls.append({
            "name": "missing_stage",
            "mutation": "removed one copied stage file (identity %s age 72)" % c[0]["id"],
            "expected_codes": ["missing_stage_file"],
            "detected": any(f["code"] == "missing_stage_file" for f in r["failures"]),
            "failures": r["failures"], "review_flags": r["review_flags"],
        })

        # 2. Duplicate payload: overwrite one copied stage with another stage's bytes.
        d2 = tempdir / "duplicate"
        d2.mkdir()
        c = copy_set(entries, d2)
        a = d2 / ("%s-%d.webp" % (c[0]["id"], 28))
        b = d2 / ("%s-%d.webp" % (c[0]["id"], 57))
        shutil.copyfile(b, a)
        r = validate(c)
        controls.append({
            "name": "duplicate_payload",
            "mutation": "copied stage age 57 bytes over age 28 for identity %s" % c[0]["id"],
            "expected_codes": ["duplicate_payload"],
            "detected": any(f["code"] == "duplicate_payload" for f in r["failures"]),
            "failures": r["failures"], "review_flags": r["review_flags"],
        })

        # 3. Wrong aspect/dimension: resize one copied stage to square.
        d3 = tempdir / "aspect"
        d3.mkdir()
        c = copy_set(entries, d3)
        victim = d3 / ("%s-%d.webp" % (c[0]["id"], 42))
        with Image.open(victim) as img:
            img.resize((512, 512)).save(victim, format="WEBP")
        r = validate(c)
        controls.append({
            "name": "wrong_aspect_dimension",
            "mutation": "resized stage age 42 for identity %s to 512x512 square" % c[0]["id"],
            "expected_codes": ["aspect_ratio"],
            "detected": any(f["code"] == "aspect_ratio" for f in r["failures"]),
            "failures": r["failures"], "review_flags": r["review_flags"],
        })

        # 4. Flagged/cropped metadata injection (in-memory copy; files unchanged).
        c4 = copy.deepcopy(entries)
        c4[0]["stages"][0]["flags"] = ["tight face or insufficient headroom; review"]
        c4[0]["stages"][1]["crop"] = [-5, 10, 600, 750]
        r = validate(c4)
        controls.append({
            "name": "flagged_or_invalid_crop_asset",
            "mutation": "injected manifest flag on age 28 and malformed crop record on age 42 for identity %s" % c4[0]["id"],
            "expected_codes": ["flagged_asset", "invalid_crop_record"],
            "detected": any(f["code"] == "flagged_asset" for f in r["failures"]) and
                        any(f["code"] == "invalid_crop_record" for f in r["failures"]),
            "failures": r["failures"], "review_flags": r["review_flags"],
        })

        # 5. Identity swap: replace one identity's stage with another identity's stage bytes.
        d5 = tempdir / "swap"
        d5.mkdir()
        c = copy_set(entries, d5)
        src = d5 / ("%s-%d.webp" % (c[1]["id"], 85))
        dst = d5 / ("%s-%d.webp" % (c[0]["id"], 85))
        shutil.copyfile(src, dst)
        r = validate(c)
        controls.append({
            "name": "identity_swap",
            "mutation": "replaced identity %s age 85 with identity %s age 85 bytes" % (c[0]["id"], c[1]["id"]),
            "expected_codes": ["duplicate_payload", "continuity_low_similarity"],
            "detected": any(f["code"] == "continuity_low_similarity" for f in r["review_flags"]),
            "failures": r["failures"], "review_flags": r["review_flags"],
        })
    finally:
        shutil.rmtree(tempdir, ignore_errors=True)

    report = {
        "schema": "republic-tech-art-validation-harness/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "tool": "tools/portraits_ai/tech-art/validate_panel.py",
        "offline": True,
        "input_inventory": str(args.inventory).replace("\\", "/"),
        "input_inventory_sha256": canonical_sha256(args.inventory),
        "positive_existing_sample": {
            "note": "First 12 automated-preview-eligible source identities; existing source samples, not human-approved.",
            "ids": ids,
            "result": positive,
        },
        "negative_controls": controls,
        "all_negative_controls_detected": all(c["detected"] for c in controls),
        "human_approval": False,
        "not_art_acceptance": "Passing this harness only checks mechanical/offline validation and an advisory continuity flag; it is not identity verification, style approval or owner acceptance.",
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({
        "ok": positive["ok"] and all(c["detected"] for c in controls),
        "positive": {k: positive[k] for k in ("ok", "identity_count", "stage_count_expected",
                                              "decoded_images", "failures", "review_flags")},
        "controls": [{"name": c["name"], "detected": c["detected"],
                      "codes": [f["code"] for f in c["failures"]] +
                               [f["code"] for f in c["review_flags"]]} for c in controls],
        "sha256": canonical_sha256(args.out),
    }, indent=2))
    return 0 if positive["ok"] and all(c["detected"] for c in controls) else 1


if __name__ == "__main__":
    sys.exit(main())
