#!/usr/bin/env python3
"""Hash the TECH-ART evidence and tool files into docs/tech-art/receipts.json.

No source catalog, game asset, save or runtime file is hashed as a changed
artifact: this receipt covers only scoped tools/portraits_ai/tech-art/** and
docs/tech-art/** plus the digest summaries from the evidence JSON files.
"""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path


def sha256_file(p):
    """Hash text artifacts as canonical LF (match Git blobs); images as raw bytes."""
    with open(p, "rb") as f:
        data = f.read()
    if p.suffix.lower() in (".js", ".json", ".md", ".py", ".txt", ".css", ".html"):
        data = data.replace(b"\r\n", b"\n")
    return hashlib.sha256(data).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo-root", type=Path, default=Path("."))
    ap.add_argument("--out", type=Path, default=Path("docs/tech-art/receipts.json"))
    args = ap.parse_args()
    repo = args.repo_root.resolve()
    artifacts = []
    for base_rel in ("tools/portraits_ai/tech-art", "docs/tech-art"):
        base = repo / base_rel
        for p in sorted(base.rglob("*")):
            if not p.is_file() or "__pycache__" in p.parts or p.suffix in (".pyc", ".pyo"):
                continue
            rel = p.relative_to(repo).as_posix()
            if rel == args.out.as_posix():
                continue
            artifacts.append({"path": rel, "bytes": p.stat().st_size,
                              "sha256": sha256_file(p)})
    inv = json.loads((repo / "docs/tech-art/inventory.json").read_text(encoding="utf-8"))
    val = json.loads((repo / "docs/tech-art/validation-harness.json").read_text(encoding="utf-8"))
    pre = json.loads((repo / "docs/tech-art/environment-preflight.json").read_text(encoding="utf-8"))
    queue = json.loads((repo / "docs/tech-art/queue-plan.json").read_text(encoding="utf-8"))
    style = json.loads((repo / "docs/tech-art/style-reference-review.json").read_text(encoding="utf-8"))
    summary = {
        "inventory": {
            "identities": inv["catalog"]["identities"],
            "stage_files": inv["catalog"]["stage_files"],
            "decoded_ok": inv["decode"]["decoded_ok"],
            "decode_failures": len(inv["decode"]["failed"]),
            "duplicate_payload_groups": len(inv["hashes"]["duplicate_payload_groups"]),
            "flagged_stages": inv["flags_and_crops"]["flagged_stages"],
            "crop_records": inv["flags_and_crops"]["crop_records"],
            "provisional_library_entries": inv["provisional_library"]["entry_count"],
            "provisional_library_images": inv["provisional_library"]["image_count"],
            "approved_identities": inv["human_acceptance"]["approved_identities"],
            "approved_images": inv["human_acceptance"]["approved_images"],
            "extra_local_batches": len(inv["extra_local_batches"]),
        },
        "preflight": {
            "endpoint_reachable": pre["comfy_endpoint"]["reachable"],
            "inference_possible_now": pre["inference_possible_now"],
            "gpu": pre["gpu"]["nvidia_smi"]["stdout"],
            "memory_gib": [pre["system_memory"].get("total_gib"), pre["system_memory"].get("available_gib")],
            "blocker_codes": [b["code"] for b in pre["blockers"]],
        },
        "queue": {
            "identities": queue["panel"]["identity_count"],
            "stages_per_identity": queue["panel"]["stages_per_identity"],
            "jobs_per_arm": queue["panel"]["jobs_per_arm"],
            "arms": [{k: a[k] for k in ("name", "availability")} for a in queue["arms"]],
            "coverage_forecast": queue["demand_source"]["coverage_forecast"],
        },
        "validation_harness": {
            "positive_ok": val["positive_existing_sample"]["result"]["ok"],
            "positive_identities": val["positive_existing_sample"]["result"]["identity_count"],
            "positive_decoded_images": val["positive_existing_sample"]["result"]["decoded_images"],
            "negative_controls_detected": val["all_negative_controls_detected"],
            "negative_control_names": [c["name"] for c in val["negative_controls"]],
        },
        "style_review": {
            "owner_approved_style_reference_present": style["owner_approved_style_reference_present"],
            "review_status": style["review_status"],
        },
        "human_approval": False,
        "hash_mode": "sha256; text artifacts canonical LF (matches Git blobs), images raw bytes",
        "not_runtime_assets": True,
        "no_production_merge": True,
        "no_spending": True,
    }
    report = {
        "schema": "republic-tech-art-receipts/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "assignment": {
            "issue": 65,
            "comment": 7871695659,
            "branch": "freebuff/tech-art-factory-1219",
            "base_head": "2f91efb16024f9f498b66dee074de2499410af63",
            "base_pr": 380,
            "recovery_note": "No prior freebuff/tech-art-factory-1219 branch, docs/tech-art/** or tools/portraits_ai/tech-art/** work was found locally or on GitHub when recovered. CH84 #379 was already green at d27f69a67a3326e8f6946fa597ed15c4b2eb8db1; assignment was started from the exact #380 head.",
        },
        "summary": summary,
        "artifacts": artifacts,
        "self_excluded": "docs/tech-art/receipts.json",
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({
        "ok": True, "out": str(args.out).replace("\\", "/"),
        "artifacts": len(artifacts),
        "sha256": sha256_file(args.out),
        "summary": summary,
    }, indent=2))


if __name__ == "__main__":
    main()
