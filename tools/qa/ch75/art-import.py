#!/usr/bin/env python3
"""CH75 portrait art gate (fail closed). Needs Pillow.
  python3 tools/qa/ch75/art-import.py audit [out.json]            measure the shipped library: files, identities, exact and perceptual duplicates
  python3 tools/qa/ch75/art-import.py validate <dir> [--queue q.json] [--emit entries.json]
      <dir> holds cx75NNN[a-e].webp files produced from docs/ch75/portrait-queue.json. Every rule below must pass or the exit code is 2 and nothing is written:
      only queued names; each identity has all five stages; real WebP; 575-1024 px wide, 4:5 portrait; no exact duplicate (SHA-256) inside the batch or the library;
      no near-duplicate (dHash and aHash both <= 6 of 64 bits, same stage) of another identity in the batch or the library; no stage of one identity identical to another stage.
  On success --emit writes catalog entries to append to assets/portraits/index.js (never edits it) and the game calls pid75Import(entries)."""
import hashlib, itertools, json, os, re, sys, warnings
warnings.filterwarnings("ignore")
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
LIBDIR = os.path.join(ROOT, "assets", "portraits"); THR = 6; IDQA = 20
def dh(im, n=8):
    g = im.convert("L").resize((n + 1, n)); p = list(g.getdata()); return sum(1 << (i * n + j) for i in range(n) for j in range(n) if p[i * (n + 1) + j] > p[i * (n + 1) + j + 1])
def ah(im, n=8):
    g = im.convert("L").resize((n, n)); p = list(g.getdata()); m = sum(p) / len(p); return sum(1 << i for i, v in enumerate(p) if v > m)
ham = lambda a, b: bin(a ^ b).count("1")
ident = lambda f: re.sub(r"[a-e]\.webp$", "", f); stage = lambda f: f[-6]
def scan(d):
    out = {}
    for f in sorted(os.listdir(d)):
        if not f.endswith(".webp"): continue
        b = open(os.path.join(d, f), "rb").read()
        try: im = Image.open(os.path.join(d, f)); im.load()
        except Exception: out[f] = {"sha": hashlib.sha256(b).hexdigest(), "dh": 0, "ah": 0, "size": (1, 1), "magic": False, "fmt": None, "unreadable": True}; continue
        out[f] = {"sha": hashlib.sha256(b).hexdigest(), "dh": dh(im), "ah": ah(im), "size": im.size, "magic": b[:4] == b"RIFF" and b[8:12] == b"WEBP", "fmt": im.format}
    return out
def pairs(A, B, same=False):
    near, exact = [], []
    for a in A:
        for b in B:
            if same and a >= b: continue
            if ident(a) == ident(b): continue
            if A[a]["sha"] == B[b]["sha"]: exact.append([a, b])
            elif stage(a) == stage(b) and ham(A[a]["dh"], B[b]["dh"]) <= THR and ham(A[a]["ah"], B[b]["ah"]) <= THR: near.append([a, b])
    return near, exact
def audit(out):
    L = scan(LIBDIR); near, exact = pairs(L, L, True); ids = sorted({ident(f) for f in L})
    r = {"files": len(L), "identities": len(ids), "exactDuplicatePairs": exact, "nearDuplicatePairs": near, "threshold": f"dHash<={THR} and aHash<={THR} of 64 bits, same stage, different identity", "sizes": sorted({str(v["size"]) for v in L.values()}),
         "stagesPerIdentity": {str(n): sum(1 for i in ids if sum(1 for f in L if ident(f) == i) == n) for n in range(1, 6)}}
    json.dump(r, open(out, "w"), indent=1); print({k: (len(v) if isinstance(v, list) else v) for k, v in r.items()}); return 0
def validate(d, qpath, emit, identity_qa=False, report=None):
    q = json.load(open(qpath)); want = {i["id"]: i for i in q["identities"]}; errs = []
    if not os.path.isdir(d): print("REJECT: not a directory"); return 2
    B = scan(d); names = set(B)
    allowed = {f for i in want.values() for f in i["stageFiles"]}
    for f in sorted(names - allowed): errs.append(f"unqueued file {f}")
    for f in sorted(x for x in os.listdir(d) if not x.endswith(".webp")): errs.append(f"non-WebP file {f}")
    got = sorted({ident(f) for f in names if f in allowed})
    for i in got:
        miss = [f for f in want[i]["stageFiles"] if f not in names]
        if miss: errs.append(f"{i}: missing stages {miss}")
    for f, v in B.items():
        if not v["magic"] or v["fmt"] != "WEBP": errs.append(f"{f}: not a real WebP")
        w, h = v["size"]
        if not (575 <= w <= 1024) or abs(w / h - .8) > .03: errs.append(f"{f}: size {w}x{h} outside 575-1024 wide, 4:5")
    seen = {}
    for f, v in B.items():
        if v["sha"] in seen: errs.append(f"{f}: identical bytes to {seen[v['sha']]}")
        seen[v["sha"]] = f
    for i in got:
        sh = [B[f]["sha"] for f in want[i]["stageFiles"] if f in B]
        if len(set(sh)) != len(sh): errs.append(f"{i}: two stages are byte-identical")
    G = {f: v for f, v in B.items() if not v.get("unreadable")}; L = scan(LIBDIR); n1, e1 = pairs(G, L); n2, e2 = pairs(G, G, True)
    for a, b in e1 + e2: errs.append(f"exact duplicate: {a} = {b}")
    for a, b in n1 + n2: errs.append(f"near duplicate: {a} ~ {b}")
    if identity_qa:   # coarse heuristic only: one face aged across five stages should stay recognisably the same picture layout; it cannot replace looking at the contact sheet
        for i in got:
            b = B.get(i + "b.webp")
            for l in "acde":
                v = B.get(i + l + ".webp")
                if b and v and not v.get("unreadable") and ham(b["ah"], v["ah"]) > IDQA: errs.append(f"{i}: stage {l} differs from base b by {ham(b['ah'], v['ah'])} of 64 aHash bits (> {IDQA}); likely a different face or composition")
    if not got and not errs: errs.append("no queued identities found")
    if errs:
        print("REJECT (nothing written):"); [print(" -", e) for e in errs[:60]]; print(f" {len(errs)} problem(s)"); return 2
    entries = [{k: want[i][k] for k in ("g", "sk", "hc", "fh", "gl", "b", "n")} | {"i": i} for i in got]
    entries = [{"i": e["i"], "g": e["g"], "sk": e["sk"], "hc": e["hc"], "fh": e["fh"], "gl": e["gl"], "b": e["b"], "n": e["n"]} for e in entries]
    lib_ids = len({ident(f) for f in scan(LIBDIR)})
    print(f"ACCEPT: {len(entries)} identities, {len(entries) * 5} images"); print(f"library identities before {lib_ids}, after {lib_ids + len(entries)} (painted coverage is measured in the game by pid75Stats() after pid75Import; this count alone does not change it)")
    if report: json.dump({"accepted": len(entries), "images": len(entries) * 5, "libraryBefore": lib_ids, "libraryAfter": lib_ids + len(entries), "identityQa": identity_qa, "ids": [e["i"] for e in entries]}, open(report, "w"), indent=1)
    if emit: json.dump(entries, open(emit, "w"), indent=1); print("entries ->", emit)
    return 0
if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["audit"]: sys.exit(audit(a[1] if len(a) > 1 else "docs/ch75/library-audit.json"))
    if a[:1] == ["validate"] and len(a) > 1:
        q = a[a.index("--queue") + 1] if "--queue" in a else os.path.join(ROOT, "docs/ch75/portrait-queue.json"); e = a[a.index("--emit") + 1] if "--emit" in a else None
        r = a[a.index("--report") + 1] if "--report" in a else None
        sys.exit(validate(a[1], q, e, "--identity-qa" in a, r))
    print(__doc__); sys.exit(1)
