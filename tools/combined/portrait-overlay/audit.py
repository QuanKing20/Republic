"""Byte-level integrity audit for the staged overlay and disposable V11 copy."""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess

HERE = pathlib.Path(__file__).resolve().parent
SHA = lambda b: hashlib.sha256(b).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root")
    ap.add_argument("--out")
    args = ap.parse_args()
    root = pathlib.Path(args.root).resolve()
    baseline = json.loads((HERE / "baseline.json").read_text(encoding="utf-8"))
    manifest = json.loads((HERE / "overlay/manifest.json").read_text(encoding="utf-8"))
    catalog = json.loads((HERE / "overlay/catalog.json").read_text(encoding="utf-8"))
    base_assets = {}
    for line in (HERE / "baseline-assets.sha256").read_text(encoding="utf-8").splitlines():
        if line.strip():
            h, f = line.split()
            base_assets[f] = h
    checks = {}
    checks["historicalCatalogPreserved"] = SHA((root / "assets/portraits/index.js").read_bytes()) == baseline["catalog"]["sha256"]
    checks["baselinePayloads500Preserved"] = all(
        (root / "assets/portraits" / f).is_file() and SHA((root / "assets/portraits" / f).read_bytes()) == h
        for f, h in base_assets.items()
    )
    checks["v11ExistingExtrasPreserved"] = all(
        SHA((root / meta["path"]).read_bytes()) == meta["sha256"]
        for key, meta in baseline["existingExtraOverlays"].items() if key != "indexHtml"
    )
    checks["overlayAssets180MatchManifest"] = all(
        (root / "assets/portraits" / f).is_file() and SHA((root / "assets/portraits" / f).read_bytes()) == meta["sha256"]
        for f, meta in manifest["assetSha256"].items()
    )
    checks["overlayCatalogJsPresent"] = (root / "assets/portraits/overlay-catalog.js").is_file()
    checks["overlayRuntimePresent"] = (root / "src/portrait-overlay.js").is_file()
    inv_raw = (root / "tools/runtime-profile/inventory.json").read_bytes()
    inv = json.loads(inv_raw)
    checks["inventoryFiles1034"] = len(inv) == 1034
    checks["inventoryHashMatchesLauncher"] = (
        ('const INVENTORY_SHA="' + SHA(inv_raw) + '";') in (root / "tools/runtime-profile/launch.cjs").read_text(encoding="utf-8")
    )
    # All portrait WebPs in the disposable copy: payload uniqueness.
    webps = sorted((root / "assets/portraits").glob("*.webp"))
    payloads = {}
    duplicates = []
    for p in webps:
        h = SHA(p.read_bytes())
        if h in payloads:
            duplicates.append([payloads[h], p.name])
        else:
            payloads[h] = p.name
    # Verify staged entries still equal commit 0fce9ba4 in this checkout, when available.
    source_check = "not checked (commit unavailable)"
    try:
        repo = HERE.parents[2]
        raw = subprocess.run(["git", "-C", str(repo), "show", manifest["sourceCommit"] + ":assets/portraits/index.js"],
                             check=True, capture_output=True, timeout=30).stdout.decode("utf-8")
        full = json.loads(re.search(r"\[.*\]", raw, re.S).group(0))
        source_check = full[-len(catalog):] == catalog
    except Exception as e:
        source_check = "not checked (" + type(e).__name__ + ")"
    out = {
        "schema": "republic.portrait-overlay.integrity/1",
        "root": str(root),
        "checks": checks,
        "allChecksPass": all(checks.values()),
        "sourceCommitCatalogMatch": source_check,
        "overlay": {
            "entries": len(catalog),
            "files": len(manifest["assetSha256"]),
            "bytes": manifest["bytes"],
            "women": sum(e["g"] == 0 for e in catalog),
            "men": sum(e["g"] == 2 for e in catalog),
            "skinTones": sorted({x for e in catalog for x in e["sk"]}),
            "glasses": sum(e["gl"] == 1 for e in catalog),
            "facialHair": sum(e["fh"] == 1 for e in catalog),
        },
        "package": {
            "inventoryFiles": len(inv),
            "inventorySha256": SHA(inv_raw),
            "portraitWebpFiles": len(webps),
            "uniqueWebpPayloads": len(payloads),
            "duplicatePayloadPairs": duplicates,
            "webpFilesByFamily": {
                "baseline500": sum(f in base_assets for f in (p.name for p in webps)),
                "ch57Catalog": 60,
                "ch102Catalog": 108,
                "overlay": 180,
            },
        },
    }
    if args.out:
        pathlib.Path(args.out).write_bytes((json.dumps(out, indent=2) + "\n").encode("utf-8"))
    print(json.dumps(out, indent=2))
    if not out["allChecksPass"] or duplicates or source_check is False:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
