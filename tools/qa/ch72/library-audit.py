#!/usr/bin/env python3
"""CH72 library audit: exact duplicates (SHA-256) and perceptual near-duplicates (64-bit dHash + 8x8 average-hash, Hamming distance) across assets/portraits/*.webp.
Usage: python3 tools/qa/ch72/library-audit.py [out.json]   (needs Pillow). Compares same-stage images of different identities and every image of an identity with itself (aging)."""
import hashlib, json, os, re, sys, itertools, warnings
warnings.filterwarnings("ignore")
from PIL import Image
D = "assets/portraits"; out = sys.argv[1] if len(sys.argv) > 1 else "docs/ch72/library-audit.json"
cat = open(os.path.join(D, "index.js")).read(); lib = json.loads(cat[cat.index("[") : cat.rindex("]") + 1]) if "[" in cat else []
files = sorted(f for f in os.listdir(D) if f.endswith(".webp"))
def dh(im, n=8):
    g = im.convert("L").resize((n + 1, n)); p = list(g.getdata()); return sum(1 << (i * n + j) for i in range(n) for j in range(n) if p[i * (n + 1) + j] > p[i * (n + 1) + j + 1])
def ah(im, n=8):
    g = im.convert("L").resize((n, n)); p = list(g.getdata()); m = sum(p) / len(p); return sum(1 << i for i, v in enumerate(p) if v > m)
H = {}; sha = {}
for f in files:
    b = open(os.path.join(D, f), "rb").read(); sha.setdefault(hashlib.sha256(b).hexdigest(), []).append(f)
    im = Image.open(os.path.join(D, f)); H[f] = (dh(im), ah(im), im.size)
exact = [v for v in sha.values() if len(v) > 1]
ham = lambda a, b: bin(a ^ b).count("1")
ident = lambda f: re.sub(r"[a-e]\.webp$", "", f); stage = lambda f: f[-6]
near = []; THR = 6; closest = []
for st in "abcde":
    fs = [f for f in files if stage(f) == st]
    for a, b in itertools.combinations(fs, 2):
        if ident(a) == ident(b): continue
        d1, d2 = ham(H[a][0], H[b][0]), ham(H[a][1], H[b][1])
        closest.append((d1 + d2, d1, d2, a, b))
        if d1 <= THR and d2 <= THR: near.append({"a": a, "b": b, "dhash": d1, "ahash": d2})
ids = sorted({ident(f) for f in files}); inlib = {e["i"] for e in lib}
closest.sort(); res = {"closestPairs": [{"a": c[3], "b": c[4], "dhash": c[1], "ahash": c[2]} for c in closest[:5]], "files": len(files), "identities": len(ids), "libraryEntries": len(lib), "inFilesNotLibrary": sorted(set(ids) - inlib), "inLibraryNotFiles": sorted(inlib - set(ids)),
       "sizes": sorted({str(H[f][2]) for f in files}), "exactDuplicateGroups": exact, "nearDuplicateThreshold": f"dHash<={THR} and aHash<={THR} of 64 bits, same stage, different identity", "nearDuplicatePairs": near,
       "nearDuplicateIdentities": sorted({ident(p[k]) for p in near for k in ("a", "b")}),
       "stagesPerIdentity": {str(n): sum(1 for i in ids if len([f for f in files if ident(f) == i]) == n) for n in range(1, 6)}}
json.dump(res, open(out, "w"), indent=1); print({k: (v if not isinstance(v, list) else len(v)) for k, v in res.items()})
