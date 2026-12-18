"""CH57 perceptual duplicate research check for the painted catalog (existing 100 + accepted CH57 additions).
Same method as CH53 near.py: RGB, central 60% width / top 75% height face-focused crop, 32x40, MAE and
normalized correlation. Research aid only, not a face recognizer. Writes near-pairs.json (top 60 of all
112 identities) and near-report.json with exact file hashes and nearest-original figures for new IDs.
Run: python tools/qa/ch57/near.py
"""
from PIL import Image
import numpy as np, json, os, re, hashlib, itertools
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
base_dir = ROOT / "assets" / "portraits"
new_dir = HERE / "portraits"
txt = (ROOT / "assets" / "portraits" / "index.js").read_text(encoding="utf8")
base_ids = re.findall(r'"i":"([^"]+)"', txt)
cat = json.loads((HERE / "catalog-v2.json").read_text(encoding="utf8"))
new_ids = [e["i"] for e in cat["added"]]
ids = base_ids + new_ids

def asset_path(i):
    p = new_dir / (i + "a.webp")
    if not p.exists():
        p = base_dir / (i + "a.webp")
    if not p.exists():
        p = base_dir / (i + "b.webp")
    return p

imgs, hashes = {}, {}
for i in ids:
    p = asset_path(i)
    hashes[i] = hashlib.sha256(p.read_bytes()).hexdigest()
    im = Image.open(p).convert("RGB")
    w, h = im.size
    im = im.crop((int(w * .15), int(h * .05), int(w * .85), int(h * .8))).resize((32, 40), Image.LANCZOS)
    imgs[i] = np.asarray(im, dtype=np.float32)

res = []
for a, b in itertools.combinations(ids, 2):
    A, B = imgs[a], imgs[b]
    mae = float(np.abs(A - B).mean())
    x = A.ravel() - A.mean(); y = B.ravel() - B.mean()
    corr = float((x * y).sum() / (np.sqrt((x * x).sum() * (y * y).sum()) + 1e-6))
    res.append({"mae": round(mae, 2), "corr": round(corr, 3), "a": a, "b": b})
res.sort(key=lambda r: r["mae"])
top60 = res[:60]
(HERE / "near-pairs.json").write_text(json.dumps(top60, indent=1), encoding="utf8")

# exact duplicate files
by_hash = {}
for i, h in hashes.items():
    by_hash.setdefault(h, []).append(i)
exact = [v for v in by_hash.values() if len(v) > 1]

def nearest(i, pool):
    cand = [r for r in res if i in (r["a"], r["b"]) and (r["b"] if r["a"] == i else r["a"]) in pool]
    cand.sort(key=lambda r: r["mae"])
    return cand[:3]

new_report = {}
for i in new_ids:
    no = nearest(i, set(base_ids))
    na = nearest(i, set(ids) - {i})
    new_report[i] = {
        "nearestOriginal": [{"id": r["b"] if r["a"] == i else r["a"], "mae": r["mae"], "corr": r["corr"]} for r in no],
        "nearestAny": [{"id": r["b"] if r["a"] == i else r["a"], "mae": r["mae"], "corr": r["corr"]} for r in na],
        "minOriginalMae": no[0]["mae"] if no else None,
        "minAnyMae": na[0]["mae"] if na else None,
    }
new_pairs = [r for r in res if r["a"] in new_ids or r["b"] in new_ids]
new_cross = [r for r in new_pairs if r["a"] in new_ids and r["b"] in new_ids]
maes = np.array([r["mae"] for r in res])
report = {
    "schema": "republic-ch57-near-report/1",
    "method": "RGB, face-focused central 60% width / top 75% height crop, 32x40 bilinear (PIL LANCZOS), MAE + normalized correlation; same as CH53 near.py. Research aid, not identity verification.",
    "catalog": {"total": len(ids), "original": len(base_ids), "added": len(new_ids)},
    "exactDuplicateFileHashes": exact,
    "top60": {"minMae": top60[0]["mae"], "maxMae": top60[-1]["mae"], "newInvolved": sum(1 for r in top60 if r["a"] in new_ids or r["b"] in new_ids)},
    "thresholds": {str(t): int((maes <= t).sum()) for t in (8, 10, 12, 14, 16, 18, 20, 25)},
    "newIdentities": new_report,
    "newPairs": new_pairs[:40],
    "newNewPairs": new_cross[:20],
    "nearestOriginalOverall": min(new_report.values(), key=lambda x: x["minOriginalMae"]) if new_report else None,
}
(HERE / "near-report.json").write_text(json.dumps(report, indent=2), encoding="utf8")
print(json.dumps({"pairs": len(res), "top60": report["top60"], "exact": exact, "newMinOriginal": {k: v["minOriginalMae"] for k, v in new_report.items()}, "newPairsTop": new_pairs[:3]}, indent=2))
