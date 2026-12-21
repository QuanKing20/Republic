"""Apply the staged 36-identity portrait overlay to a disposable extracted V11 copy.

The historical catalog (assets/portraits/index.js) and all 500 baseline payloads
must remain byte-identical. Only new files, an added script tag, the package
inventory and the launcher inventory pin are written.
"""
import argparse
import hashlib
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
SHA = lambda b: hashlib.sha256(b).hexdigest()


def fail(message):
    print("ERROR: " + message, file=sys.stderr)
    sys.exit(1)


def read_json(path):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", help="extracted disposable V11 package directory")
    ap.add_argument("--receipt", help="optional JSON receipt output path")
    args = ap.parse_args()
    root = pathlib.Path(args.root).resolve()
    if not (root / "index.html").is_file() or not (root / "tools/runtime-profile/inventory.json").is_file():
        fail("root is not an extracted V11 package: " + str(root))

    baseline = read_json(HERE / "baseline.json")
    manifest = read_json(HERE / "overlay/manifest.json")
    catalog = read_json(HERE / "overlay/catalog.json")
    if len(catalog) != 36 or manifest["count"] != 36 or len(manifest["assetSha256"]) != 180:
        fail("staged overlay metadata is incomplete")

    # 1. Refuse anything but exact V11 baseline bytes.
    inv_path = root / "tools/runtime-profile/inventory.json"
    inv_raw = inv_path.read_bytes()
    if SHA(inv_raw) != baseline["inventorySha256"]:
        fail("V11 inventory hash mismatch (package is not the exact baseline or was already changed)")
    idx_path = root / "assets/portraits/index.js"
    if not idx_path.is_file() or SHA(idx_path.read_bytes()) != baseline["catalog"]["sha256"]:
        fail("historical portrait catalog hash mismatch")
    for key, meta in baseline["existingExtraOverlays"].items():
        p = root / meta["path"]
        if not p.is_file() or SHA(p.read_bytes()) != meta["sha256"]:
            fail("baseline file mismatch: " + meta["path"])
    base_assets = {}
    for line in (HERE / "baseline-assets.sha256").read_text(encoding="utf-8").splitlines():
        if line.strip():
            h, f = line.split()
            base_assets[f] = h
    if len(base_assets) != 500:
        fail("baseline asset manifest must contain 500 files")
    for f, h in base_assets.items():
        p = root / "assets/portraits" / f
        if not p.is_file():
            fail("baseline portrait missing: " + f)
        if SHA(p.read_bytes()) != h:
            fail("baseline portrait payload changed: " + f)

    # 2. Staged overlay files must match their manifest and not collide with the package.
    src_assets = HERE / "overlay/assets/portraits"
    for f, meta in manifest["assetSha256"].items():
        p = src_assets / f
        if not p.is_file() or SHA(p.read_bytes()) != meta["sha256"] or p.stat().st_size != meta["bytes"]:
            fail("staged overlay asset mismatch: " + f)
        if (root / "assets/portraits" / f).exists():
            fail("overlay file already exists in package: " + f)
    if (root / "assets/portraits/overlay-catalog.js").exists() or (root / "src/portrait-overlay.js").exists():
        fail("overlay runtime files already exist in package")
    index_path = root / "index.html"
    index_text = index_path.read_text(encoding="utf-8")
    if "overlay-catalog.js" in index_text or "portrait-overlay.js" in index_text:
        fail("overlay script tags already present in index.html")
    anchor = '<script src="src/ch80.js"></script>\n'
    if index_text.count(anchor) != 1:
        fail("expected ch80 final script anchor in index.html")
    # Refuse id collisions against all catalogs currently present in V11.
    existing_ids = set(e["i"] for e in json.loads(re.search(r"\[.*\]", idx_path.read_text(encoding="utf-8"), re.S).group(0)))
    for cat_file in ("src/chamber-ch57-catalog.js", "src/ch102-art-catalog.js"):
        text = (root / cat_file).read_text(encoding="utf-8")
        existing_ids.update(re.findall(r'"i"\s*:\s*"([^"]+)"', text))
    overlay_ids = set(e["i"] for e in catalog)
    if len(overlay_ids) != 36 or overlay_ids & existing_ids:
        fail("overlay ids collide with existing V11 catalog ids")

    # 3. Copy new assets and runtime catalog/script; preserve original files byte-for-byte.
    new_inventory = {}
    for f in sorted(manifest["assetSha256"]):
        data = (src_assets / f).read_bytes()
        pg = root / "assets/portraits" / f
        with pg.open("xb") as fh:
            fh.write(data)
        new_inventory["assets/portraits/" + f] = SHA(data)
    catalog_js = '"use strict";\nconst PF_OVERLAY_CATALOG=' + json.dumps(catalog, separators=(",", ":")) + ";\n"
    catalog_bytes = catalog_js.encode("utf-8")
    (root / "assets/portraits/overlay-catalog.js").write_bytes(catalog_bytes)
    new_inventory["assets/portraits/overlay-catalog.js"] = SHA(catalog_bytes)
    runtime_bytes = (HERE / "overlay/portrait-overlay.js").read_bytes()
    (root / "src/portrait-overlay.js").write_bytes(runtime_bytes)
    new_inventory["src/portrait-overlay.js"] = SHA(runtime_bytes)
    inserted = anchor + '<script src="assets/portraits/overlay-catalog.js"></script>\n<script src="src/portrait-overlay.js"></script>\n'
    new_index = index_text.replace(anchor, inserted, 1)
    index_path.write_bytes(new_index.encode("utf-8"))
    new_inventory["index.html"] = SHA(index_path.read_bytes())

    # 4. Update package inventory and launcher pin. Existing entries keep their order and hashes.
    inv = json.loads(inv_raw.decode("utf-8"))
    for key, digest in new_inventory.items():
        if key == "index.html":
            if key not in inv:
                fail("index.html missing from inventory")
            inv[key] = digest
        else:
            if key in inv:
                fail("inventory key already present: " + key)
            inv[key] = digest
    out_inv = (json.dumps(inv, indent=2) + "\n").encode("utf-8")
    inv_path.write_bytes(out_inv)
    inv_sha = SHA(out_inv)
    launcher_path = root / "tools/runtime-profile/launch.cjs"
    launcher_bytes = launcher_path.read_bytes()
    launcher_text = launcher_bytes.decode("utf-8")
    new_launcher = re.sub(r'const INVENTORY_SHA="[a-f0-9]{64}";', 'const INVENTORY_SHA="' + inv_sha + '";', launcher_text)
    count = len(re.findall(r'const INVENTORY_SHA="[a-f0-9]{64}";', launcher_text))
    if count != 1 or new_launcher == launcher_text:
        fail("launcher inventory pin update failed")
    launcher_path.write_bytes(new_launcher.encode("utf-8"))

    # 5. Post-apply integrity: original catalog and all 500 baseline payloads still exact.
    if SHA((root / "assets/portraits/index.js").read_bytes()) != baseline["catalog"]["sha256"]:
        fail("historical catalog changed unexpectedly")
    for f, h in base_assets.items():
        if SHA((root / "assets/portraits" / f).read_bytes()) != h:
            fail("baseline payload changed unexpectedly: " + f)
    for key, meta in baseline["existingExtraOverlays"].items():
        if key == "indexHtml":
            continue
        if SHA((root / meta["path"]).read_bytes()) != meta["sha256"]:
            fail("existing V11 overlay modified unexpectedly: " + meta["path"])

    receipt = {
        "schema": "republic.portrait-overlay.apply-receipt/1",
        "root": str(root),
        "applied": True,
        "overlay": {
            "entries": 36,
            "newAssetFiles": 180,
            "newRuntimeFiles": ["assets/portraits/overlay-catalog.js", "src/portrait-overlay.js"],
            "sourceCommit": manifest["sourceCommit"],
            "catalogSha256": manifest["overlayCatalogSha256"],
        },
        "preserved": {
            "historicalCatalog": True,
            "historicalCatalogSha256": baseline["catalog"]["sha256"],
            "baselineAssets500": True,
            "v11ExistingOverlays": ["ch57Catalog", "ch102Catalog", "pid75"],
        },
        "package": {
            "inventoryFiles": len(inv),
            "inventorySha256": inv_sha,
            "indexHtmlSha256": new_inventory["index.html"],
            "launcherPin": inv_sha,
        },
    }
    if args.receipt:
        out = pathlib.Path(args.receipt)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
