#!/usr/bin/env python3
"""Read-only inventory of the local pinned portrait source catalog.

This tool never writes to the source catalog, the game assets or user saves.
It needs Pillow only for decode and dimension checks.

Example (using the existing ComfyUI embedded Python which has Pillow):
  python tools/portraits_ai/tech-art/inventory_sources.py \
    --root D:/Documents/Republic/Portrait-Lab-Factory \
    --root D:/Documents/Republic/Portrait-Lab-Factory-V6 \
    --extra-root D:/Documents/Republic/Portrait-Lab-Neutral-V1 \
    --out docs/tech-art/inventory.json
"""
import argparse
import collections
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image

AGES = (28, 42, 57, 72, 85)
LETTERS = "abcde"
HAIR = {"black": 0, "dark brown": 1, "brown": 1, "auburn": 2, "red": 2,
        "blond": 3, "dark blond": 3, "gray": 4, "grey": 4, "white": 4}
SKIN = {
    "fair freckled skin": [0, 1], "pale freckled skin": [0, 1],
    "fair skin": [0, 1], "pale skin": [0, 1], "light skin": [1, 2],
    "warm tan skin": [2, 3], "olive skin": [2, 3, 4],
    "medium skin": [2, 3, 4], "medium brown skin": [4, 5],
    "warm brown skin": [4, 5], "deep brown skin": [6, 7],
    "dark brown skin": [6, 7], "dark skin": [6, 7], "brown skin": [4, 5],
}
HOLD = {"cast289"}  # existing audit_factory_catalog.py known visual hold; preserved, not approval


def sha256_bytes(blob):
    return hashlib.sha256(blob).hexdigest()


def sha256_file(path):
    """Canonical LF hash for repository text, raw bytes for images/binaries."""
    data = Path(path).read_bytes()
    if Path(path).suffix.lower() in (".js", ".json", ".md", ".py", ".txt", ".css", ".html"):
        data = data.replace(b"\r\n", b"\n")
    return hashlib.sha256(data).hexdigest()


def metadata(row):
    """Same descriptor-to-tag mapping as tools/portraits_ai/audit_factory_catalog.py.
    It reads prompt descriptors only; it is not visual verification."""
    face = str(row.get("face", "")).lower()
    g = 0 if face.startswith("woman,") else 2 if face.startswith("man,") else None
    tones = [(k, v) for k, v in SKIN.items() if re.search(r"\b" + re.escape(k) + r"\b", face)]
    sk = max(tones, key=lambda x: len(x[0]))[1] if tones else None
    hc = HAIR.get(str(row.get("color", "")).lower())
    if g is None or sk is None or hc is None:
        return None
    fh = bool(re.search(r"\b(beard|mustache|moustache|stubble|goatee)\b", face)) \
        and "clean shaven" not in face and "clean-shaven" not in face
    return dict(i=row["id"], g=g, sk=sk, hc=hc, fh=int(fh),
                gl=int(bool(row.get("glasses", False) or "glasses" in face)),
                b=list(range(5)), n=5)


def find_stage(root, ident, age):
    for sub in ("portraits", "framed"):
        p = root / sub / ("%s-%d.webp" % (ident, age))
        if p.exists():
            return p
    return None


def inspect_manifest(manifest_path, root_label):
    m = json.loads(manifest_path.read_text(encoding="utf-8-sig"))
    rows = m.get("identities", [])
    images = m.get("images", [])
    return m, rows, images


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", action="append", required=True,
                    help="Primary source root containing batch-NN directories (repeatable)")
    ap.add_argument("--extra-root", action="append", default=[],
                    help="Optional local root with batches outside the pinned 300 catalog")
    ap.add_argument("--repo-root", type=Path, default=Path("."))
    ap.add_argument("--out", type=Path, default=Path("docs/tech-art/inventory.json"))
    ap.add_argument("--expect-identities", type=int, default=300)
    ap.add_argument("--expect-batches", default="1-25")
    args = ap.parse_args()

    repo = args.repo_root.resolve()
    roots = [(Path(r).resolve(), str(r).replace("\\", "/")) for r in args.root]
    expected_lo, expected_hi = [int(x) for x in args.expect_batches.split("-")]

    manifests = []
    root_errors = []
    for root, display in roots:
        if not root.is_dir():
            root_errors.append({"root": display, "error": "missing directory"})
            continue
        for mf in sorted(root.glob("batch-*/manifest.json")):
            try:
                m, rows, images = inspect_manifest(mf, display)
            except Exception as exc:  # noqa: BLE001 - report malformed source
                root_errors.append({"manifest": str(mf), "error": repr(exc)})
                continue
            manifests.append((int(m.get("batch", -1)), mf, m, rows, images, display))
    manifests.sort(key=lambda x: (x[0], str(x[1])))
    if root_errors:
        print(json.dumps({"ok": False, "errors": root_errors}, indent=2), file=sys.stderr)
        return 2

    batches = [b for b, *_ in manifests]
    expected_batches = list(range(expected_lo, expected_hi + 1))
    if batches != expected_batches:
        print(json.dumps({"ok": False, "error": "batch sequence mismatch",
                          "found": batches, "expected": expected_batches}, indent=2), file=sys.stderr)
        return 2

    seen_ids = set()
    seen_files = set()
    hash_groups = collections.defaultdict(list)
    flag_counts = collections.Counter()
    image_statuses = collections.Counter()
    model_names = collections.Counter()
    adapter_names = collections.Counter()
    manifest_statuses = collections.Counter()
    dims = collections.Counter()
    formats = collections.Counter()
    modes = collections.Counter()
    aspect_bad = []
    decode_failures = []
    total_bytes = 0
    crops = 0
    anchors = 0
    inventory = []
    duplicate_stage_hashes = []

    for batch, mf, m, rows, images, display in manifests:
        if len(rows) != 12 or len(images) != 60:
            print(json.dumps({"ok": False, "error": "unexpected batch shape",
                              "manifest": str(mf), "identities": len(rows), "images": len(images)},
                             indent=2), file=sys.stderr)
            return 2
        ids_in_batch = [r["id"] for r in rows]
        if len(set(ids_in_batch)) != 12:
            print(json.dumps({"ok": False, "error": "duplicate identity id in batch",
                              "manifest": str(mf)}, indent=2), file=sys.stderr)
            return 2
        for ident in ids_in_batch:
            if ident in seen_ids:
                print(json.dumps({"ok": False, "error": "identity id reused across batches",
                                  "id": ident, "manifest": str(mf)}, indent=2), file=sys.stderr)
                return 2
            seen_ids.add(ident)
        row_by_id = {r["id"]: r for r in rows}
        img_by = collections.defaultdict(dict)
        for im in images:
            ident = im.get("id")
            age = im.get("target_age")
            if ident not in row_by_id or age not in AGES or age in img_by[ident]:
                print(json.dumps({"ok": False, "error": "bad image row",
                                  "manifest": str(mf), "row": im}, indent=2), file=sys.stderr)
                return 2
            img_by[ident][age] = im
            for f in im.get("flags", []) or []:
                flag_counts[f] += 1
            image_statuses[str(im.get("status"))] += 1
            if im.get("crop"):
                crops += 1
            if im.get("anchor"):
                anchors += 1
        model_names[str(m.get("model"))] += 1
        adapter_names[str(m.get("adapter"))] += 1
        manifest_statuses[str(m.get("status"))] += 1

        for ident in ids_in_batch:
            row = row_by_id[ident]
            stages = []
            identity_flags = []
            for age in AGES:
                im = img_by[ident].get(age)
                path = find_stage(mf.parent, ident, age)
                stage = {"age": age, "letter": LETTERS[AGES.index(age)]}
                if im is None:
                    stage["error"] = "missing manifest image row"
                    decode_failures.append({"id": ident, "age": age, "error": "missing manifest row"})
                else:
                    stage.update({
                        "flags": list(im.get("flags", []) or []),
                        "status": im.get("status"),
                        "crop": im.get("crop"),
                        "anchor": bool(im.get("anchor", False)),
                        "strength": im.get("strength"),
                        "original_age": im.get("original_age"),
                    })
                    if im.get("geometry"):
                        stage["geometry"] = im.get("geometry")
                    identity_flags.extend(stage["flags"])
                if path is None:
                    stage["error"] = "missing image file"
                    decode_failures.append({"id": ident, "age": age, "error": "missing file"})
                else:
                    if path in seen_files:
                        decode_failures.append({"id": ident, "age": age, "error": "file reused", "path": str(path)})
                    seen_files.add(path)
                    blob = path.read_bytes()
                    digest = sha256_bytes(blob)
                    total_bytes += len(blob)
                    hash_groups[digest].append({"id": ident, "age": age, "path": str(path)})
                    stage.update({
                        "path": str(path).replace("\\", "/"),
                        "relative_path": "%s/%s" % (mf.parent.name, path.relative_to(mf.parent).as_posix()),
                        "sha256": digest, "bytes": len(blob), "decode_ok": False,
                    })
                    try:
                        with Image.open(path) as img:
                            fmt = img.format
                            size = img.size
                            mode = img.mode
                            img.verify()
                        with Image.open(path) as img:
                            img.load()
                        aspect = round(size[0] / size[1], 6) if size[1] else None
                        stage.update({
                            "decode_ok": True, "format": fmt, "width": size[0],
                            "height": size[1], "mode": mode, "aspect_ratio": aspect,
                        })
                        formats[str(fmt)] += 1
                        modes[str(mode)] += 1
                        dims["%dx%d" % (size[0], size[1])] += 1
                        if aspect is None or abs(aspect - 0.8) > 0.02:
                            aspect_bad.append({"id": ident, "age": age, "aspect_ratio": aspect,
                                               "width": size[0], "height": size[1]})
                    except Exception as exc:  # noqa: BLE001 - report decode failures
                        stage["error"] = "decode failed: %r" % (exc,)
                        decode_failures.append({"id": ident, "age": age, "error": repr(exc),
                                                "path": str(path)})
                stages.append(stage)

            md = metadata(row)
            inventory.append({
                "id": ident,
                "batch": batch,
                "source_root": display,
                "manifest": str(mf).replace("\\", "/"),
                "metadata": md,
                "manifest_row": row,
                "flags": sorted(set(identity_flags)),
                "stage_count": len([s for s in stages if s.get("sha256")]),
                "stages": stages,
            })

    if len(inventory) != args.expect_identities:
        print(json.dumps({"ok": False, "error": "identity total mismatch",
                          "found": len(inventory), "expected": args.expect_identities}, indent=2),
              file=sys.stderr)
        return 2
    if len(seen_files) != args.expect_identities * 5:
        print(json.dumps({"ok": False, "error": "file total mismatch",
                          "found": len(seen_files)}, indent=2), file=sys.stderr)
        return 2

    duplicate_groups = [
        {"sha256": h, "count": len(refs), "refs": refs}
        for h, refs in sorted(hash_groups.items()) if len(refs) > 1
    ]
    duplicate_ids = sorted({r["id"] for g in duplicate_groups for r in g["refs"]})

    # Automated provisional preview eligibility exactly as existing audit_factory_catalog.py:
    # it is not human approval and metadata is descriptor-only.
    excluded = collections.Counter()
    eligible = []
    for item in inventory:
        ident = item["id"]
        flags = item["flags"]
        if ident in HOLD:
            reason = "known-visual-hold"
        elif flags:
            reason = "automated-flags"
        elif item["metadata"] is None:
            reason = "uncertain-metadata"
        elif ident in duplicate_ids:
            reason = "duplicate-payload"
        else:
            reason = None
        item["automated_preview_eligible"] = reason is None
        item["hold_reason"] = reason
        if reason:
            excluded[reason] += 1
        else:
            eligible.append(item)
    coverage = collections.Counter()
    for item in eligible:
        md = item["metadata"]
        for sk in md["sk"]:
            coverage["%d:%d" % (md["g"], sk)] += 1
    metadata_missing = sum(1 for item in inventory if item["metadata"] is None)
    profile_counts = collections.Counter(
        "%d:%d" % (item["metadata"]["g"], sk)
        for item in eligible if item["metadata"] for sk in item["metadata"]["sk"]
    )

    # Read the currently shipped provisional library; never modify it.
    assets_dir = repo / "assets" / "portraits"
    index_path = assets_dir / "index.js"
    provisional = {"present": False}
    if index_path.exists():
        text = index_path.read_text(encoding="utf-8")
        m = re.search(r"const\s+PLIB\s*=\s*(\[.*?\]);", text, re.S)
        entries = json.loads(m.group(1)) if m else []
        source_by_id = {item["id"]: item for item in inventory}
        ids = [str(e.get("i")) for e in entries]
        images = []
        byte_matches = 0
        mismatches = []
        missing_assets = []
        for entry in entries:
            ident = str(entry.get("i"))
            src = source_by_id.get(ident)
            for letter, age in zip(LETTERS, AGES):
                p = assets_dir / ("%s%s.webp" % (ident, letter))
                if not p.exists():
                    missing_assets.append({"id": ident, "letter": letter})
                    continue
                blob = p.read_bytes()
                digest = sha256_bytes(blob)
                images.append({"id": ident, "letter": letter, "path": str(p).replace("\\", "/"),
                               "sha256": digest, "bytes": len(blob)})
                src_stage = next((s for s in (src or {}).get("stages", [])
                                  if s.get("age") == age), None)
                if src_stage and src_stage.get("sha256") == digest:
                    byte_matches += 1
                else:
                    mismatches.append({"id": ident, "letter": letter, "sha256": digest,
                                       "source_sha256": src_stage.get("sha256") if src_stage else None})
        provisional = {
            "present": True,
            "index_path": "assets/portraits/index.js",
            "index_sha256": sha256_file(index_path),
            "header": text.splitlines()[0] if text.splitlines() else "",
            "entry_count": len(entries),
            "image_count": len(images),
            "all_ids_in_source_catalog": all(i in source_by_id for i in ids),
            "missing_from_source": [i for i in ids if i not in source_by_id],
            "source_ids_not_in_provisional": sorted(set(source_by_id) - set(ids)),
            "byte_identical_stage_files": byte_matches,
            "mismatched_stage_files": mismatches,
            "missing_asset_files": missing_assets,
            "matches_automated_preview_eligible_ids": set(ids) == {x["id"] for x in eligible},
            "stage_count_mismatch": [e.get("i") for e in entries if e.get("n") != 5 or e.get("b") != [0, 1, 2, 3, 4]],
            "images": images,
        }

    # Extra local batches outside the pinned 25-batch catalog (preserved, not qualified).
    extra = []
    for raw in args.extra_root:
        eroot = Path(raw).resolve()
        if not eroot.is_dir():
            extra.append({"root": str(raw), "present": False})
            continue
        for mf in sorted(eroot.glob("batch-*/manifest.json")):
            try:
                m, rows, images = inspect_manifest(mf, str(raw))
            except Exception as exc:  # noqa: BLE001
                extra.append({"root": str(raw).replace("\\", "/"), "manifest": str(mf).replace("\\", "/"),
                              "error": repr(exc)})
                continue
            files = list((mf.parent / "framed").glob("*.webp")) + list((mf.parent / "portraits").glob("*.webp"))
            extra.append({
                "root": str(raw).replace("\\", "/"),
                "present": True,
                "manifest": str(mf).replace("\\", "/"),
                "batch": m.get("batch"),
                "status": m.get("status"),
                "identity_count": len(rows),
                "image_row_count": len(images),
                "webp_files_found": len(files),
                "ids": [r.get("id") for r in rows],
                "in_pinned_catalog": False,
                "note": "Extra local batch outside batches 1-25; preserved, not counted in the 300-identity pinned inventory and not qualified.",
            })

    # Human acceptance evidence from repo documents; no acceptance register exists.
    evidence = []
    for rel, quote in [
        ("docs/research/portrait-identity.md",
         "review material and unapproved as shipping assets"),
        ("docs/ch61/README.md",
         "Independent art review and owner catalog acceptance remain open"),
    ]:
        p = repo / rel
        if p.exists():
            txt = " ".join(p.read_text(encoding="utf-8", errors="replace").split())
            norm_quote = " ".join(quote.split())
            evidence.append({"path": rel, "sha256": sha256_file(p),
                             "quote_present": norm_quote in txt, "quote": quote})
    man_status = sorted(manifest_statuses)
    human_acceptance = {
        "approved_identities": 0,
        "approved_images": 0,
        "acceptance_register_found": False,
        "manifest_statuses": man_status,
        "image_statuses": sorted(image_statuses),
        "all_source_status_unreviewed": set(image_statuses) == {"unreviewed"} and len(man_status) == 1,
        "manifest_explicit_do_not_merge": any("Do not merge" in s for s in man_status),
        "provisional_library_is_not_approval": True,
        "evidence": evidence,
        "conclusion": "Available source coverage is 300 identities / 1500 decoded images; "
                      "provisional game library coverage is %d identities / %d images; "
                      "documented human-approved coverage is 0 identities / 0 images." % (
                          provisional.get("entry_count", 0), provisional.get("image_count", 0)),
    }

    report = {
        "schema": "republic-tech-art-inventory/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "tool": "tools/portraits_ai/tech-art/inventory_sources.py",
        "read_only": True,
        "source_roots": [d for _, d in roots],
        "expect_batches": args.expect_batches,
        "catalog": {
            "manifests": len(manifests),
            "batches": batches,
            "identities": len(inventory),
            "stage_files": len(seen_files),
            "expected_stages_per_identity": 5,
            "ages": list(AGES),
            "total_source_bytes": total_bytes,
            "models": sorted(model_names),
            "adapters": sorted(adapter_names),
            "factory_versions": sorted({str(m.get("factory_version")) for _, _, m, _, _, _ in manifests
                                        if m.get("factory_version") is not None}) or ["unspecified"],
            "review_revisions": sorted({str(m.get("review_revision")) for _, _, m, _, _, _ in manifests
                                        if m.get("review_revision") is not None}) or ["unspecified"],
        },
        "decode": {
            "decoded_ok": sum(1 for item in inventory for s in item["stages"] if s.get("decode_ok")),
            "failed": decode_failures,
            "formats": dict(formats),
            "modes": dict(modes),
            "dimension_counts": dict(dims),
            "aspect_not_4_5": aspect_bad,
        },
        "hashes": {
            "unique_payloads": len(hash_groups),
            "duplicate_payload_groups": duplicate_groups,
            "duplicate_identity_ids": duplicate_ids,
        },
        "flags_and_crops": {
            "stage_flag_counts": dict(flag_counts),
            "flagged_stages": sum(flag_counts.values()),
            "crop_records": crops,
            "anchor_records": anchors,
            "manifest_statuses": dict(manifest_statuses),
            "image_statuses": dict(image_statuses),
        },
        "metadata": {
            "mapping_note": "Descriptor-only tags from existing audit_factory_catalog.py metadata(); not visual verification.",
            "missing_metadata": metadata_missing,
            "profile_compatibility_counts": dict(sorted(profile_counts.items())),
            "automated_preview_excluded": dict(excluded),
            "automated_preview_eligible_identities": len(eligible),
            "automated_preview_eligible_images": len(eligible) * 5,
            "automated_preview_eligible_coverage": dict(sorted(coverage.items())),
            "not_human_approval": True,
        },
        "human_acceptance": human_acceptance,
        "provisional_library": provisional,
        "license_and_provenance": {
            "manifest_model": sorted(model_names),
            "manifest_adapter": sorted(adapter_names),
            "status": "unverified",
            "notes": [
                "Source manifests state: unreviewed artwork; face detector does not verify age, identity or style; do not merge.",
                "No model or adapter licence file is present in the source catalog manifests.",
                "docs/research/portrait-identity.md states the licence of SDXL base weights and the IP-Adapter must be read from model cards before any asset ships (to verify).",
                "Generated images are synthetic; real-person resemblance and final curation are not verified.",
                "No source asset is marked human-accepted; the provisional game library header says metadata reflects prompt descriptors, not visual verification.",
            ],
        },
        "extra_local_batches": extra,
        "inventory": inventory,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    summary = {k: report[k] for k in ("catalog", "decode", "hashes", "flags_and_crops", "metadata",
                                      "human_acceptance")}
    summary["provisional_library"] = {k: v for k, v in provisional.items() if k != "images"}
    summary["extra_local_batches"] = extra
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
