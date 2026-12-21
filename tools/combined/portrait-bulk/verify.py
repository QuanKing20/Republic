"""Verify the staged bulk-portrait lane against base #513 without editing it.

  python verify.py <repo_root> <lane_dir> <queue.json> [--report out.json]

Checks:
  * every staged file decodes, is WebP (VP8) and has the exact target dimensions
    (new identities 640x800; c102_07-36 repairs 640x853)
  * every new identity has all seven stages a..g, ids are reserved studio0003-1999
    and absent from the existing catalog
  * metadata entries are valid for P75ENT (n=7, b=0..6, tags)
  * chronology: new ids use the default abcdefg order; c102 a<b<c order in base
    pface.js is preserved because file letters are unchanged
  * unique SHA-256 payloads inside the lane and against every existing runtime
    portrait WebP in the base tree; c102 original hashes still match base
  * base runtime/catalog files are byte-identical to base commit b10b5f6b0
  * supporting colorfulness proxy (detects accidental grayscale/desaturated art)
"""
import argparse, hashlib, json, subprocess, sys
from pathlib import Path
from PIL import Image

BASE = "b10b5f6b01b01d5504f5e06a122c41b367ca49c4"
PROTECTED = [
    "desktop-preview/assets/portraits/index.js",
    "desktop-preview/src/ch102-art-catalog.js",
    "desktop-preview/src/pface.js",
    "desktop-preview/tools/runtime-profile/inventory.json",
    "desktop-preview/tools/runtime-profile/launch.cjs",
]


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def sha_bytes(b):
    return hashlib.sha256(b).hexdigest()


def git_show(root, rev, path):
    return subprocess.run(["git", "-C", str(root), "show", f"{rev}:{path}"], check=True,
                          capture_output=True).stdout


def colorfulness(im):
    im = im.convert("RGB").resize((64, 80))
    px = list(im.getdata())
    d = sum(max(r, g, b) - min(r, g, b) for r, g, b in px) / len(px)
    return round(d, 2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", type=Path)
    ap.add_argument("lane", type=Path)
    ap.add_argument("queue", type=Path)
    ap.add_argument("--report", type=Path, default=None)
    args = ap.parse_args()
    root, lane, q = args.root.resolve(), args.lane.resolve(), json.loads(args.queue.read_text())
    errors, checks = [], {}

    def need(cond, msg):
        if not cond:
            errors.append(msg)
        return bool(cond)

    # 1. Protected base files unchanged.
    protected = {}
    for p in PROTECTED:
        cur = (root / p).read_bytes()
        base = git_show(root, BASE, p)
        same = cur == base
        protected[p] = dict(base_sha256=sha_bytes(base), current_sha256=sha_bytes(cur), unchanged=same)
        need(same, f"protected base file changed: {p}")
    checks["protected_base_files"] = protected

    # 2. Existing base asset hashes (all runtime portrait WebPs) for payload uniqueness.
    base_asset_dir = root / "desktop-preview/assets/portraits"
    base_hashes = {}
    for p in sorted(base_asset_dir.glob("*.webp")):
        base_hashes.setdefault(sha(p), []).append(p.name)
    checks["base_portrait_webp_count"] = len(list(base_asset_dir.glob("*.webp")))

    existing_ids = set()
    idx_txt = (base_asset_dir / "index.js").read_text(encoding="utf-8")
    for e in json.loads(idx_txt[idx_txt.index("["):idx_txt.rindex("]") + 1]):
        existing_ids.add(e["i"])
    cat_txt = (root / "desktop-preview/src/ch102-art-catalog.js").read_text(encoding="utf-8")
    for e in json.loads(cat_txt[cat_txt.index("["):cat_txt.rindex("]") + 1]):
        existing_ids.add(e["i"])
    pface_txt = (root / "desktop-preview/src/pface.js").read_text(encoding="utf-8")

    # 3. New identities.
    lane_hashes = {}
    new_report, colors = [], []
    expected_new = set()
    for ent in q["new"]:
        e = ent["entry"]
        eid = e["i"]
        need(not eid.startswith("studio000") or 3 <= int(eid[6:]) <= 1999, f"id outside reserved range: {eid}")
        need(3 <= int(eid[6:]) <= 1999 and eid.startswith("studio"), f"bad reserved id: {eid}")
        need(eid not in existing_ids, f"id already in base catalog: {eid}")
        need(e["n"] == 7 and e["b"] == [0, 1, 2, 3, 4, 5, 6], f"bad entry bands: {eid}")
        need(e["g"] in (0, 2) and isinstance(e["sk"], list) and e["sk"] and all(isinstance(x, int) and 0 <= x <= 7 for x in e["sk"])
             and isinstance(e["hc"], int) and 0 <= e["hc"] <= 4 and e["fh"] in (0, 1) and e["gl"] in (0, 1),
             f"bad entry tags: {eid}")
        need(f'"{eid}"' not in pface_txt and f" {eid} " not in pface_txt, f"unexpected chronology override for {eid}")
        stages = {}
        for st in "abcdefg":
            f = lane / "art/studio" / f"{eid}{st}.webp"
            expected_new.add(f.name)
            need(f.exists(), f"missing {f.name}")
            if not f.exists():
                continue
            data = f.read_bytes()
            need(data[8:12] == b"WEBP" and data[12:16] in (b"VP8 ", b"VP8L"), f"not WebP: {f.name}")
            im = Image.open(f).convert("RGB")
            need(im.size == (640, 800), f"dimensions {im.size} != (640, 800): {f.name}")
            h = sha_bytes(data)
            lane_hashes.setdefault(h, []).append(f"art/studio/{f.name}")
            need(h not in base_hashes, f"payload duplicates existing base asset: {f.name} -> {base_hashes.get(h)}")
            c = colorfulness(im)
            if c < 8:
                errors.append(f"desaturated/grayscale proxy {c}: {f.name}")
            colors.append((f.name, c))
            stages[st] = dict(file=f"art/studio/{f.name}", width=im.size[0], height=im.size[1], bytes=len(data),
                              sha256=h, colorfulness=c)
        need(set(stages) == set("abcdefg"), f"incomplete seven stages: {eid}")
        new_report.append(dict(id=eid, entry=e, stages=stages, chronology="abcdefg", target_ages={
            "a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}))
    need(len(new_report) == len(q["new"]), "new identity count mismatch")
    checks["new_identities"] = len(new_report)
    checks["new_files"] = len(expected_new)
    checks["colorfulness_range"] = [min(c for _, c in colors), max(c for _, c in colors)] if colors else None

    # 4. c102 repairs.
    rep_report = []
    expected_rep = set()
    for j in q["repairs"]:
        f = lane / "art/c102" / j["file"]
        expected_rep.add(j["file"])
        need(f.exists(), f"missing {j['file']}")
        if not f.exists():
            continue
        data = f.read_bytes()
        need(data[8:12] == b"WEBP" and data[12:16] in (b"VP8 ", b"VP8L"), f"not WebP: {j['file']}")
        im = Image.open(f).convert("RGB")
        need(im.size == (640, 853), f"dimensions {im.size} != (640, 853): {j['file']}")
        h = sha_bytes(data)
        lane_hashes.setdefault(h, []).append(f"art/c102/{j['file']}")
        need(h not in base_hashes, f"payload duplicates existing base asset: {j['file']} -> {base_hashes.get(h)}")
        orig = base_asset_dir / j["file"]
        need(orig.exists(), f"base original missing: {j['file']}")
        if orig.exists():
            need(sha(orig) == j["original_sha256"], f"base original changed: {j['file']}")
        with Image.open(orig) as oim:
            need(oim.size == (354, 472), f"base original size changed: {j['file']} {oim.size}")
        c = colorfulness(im)
        if c < 8:
            errors.append(f"desaturated/grayscale proxy {c}: {j['file']}")
        colors.append((j["file"], c))
        rep_report.append(dict(id=j["id"], stage=j["stage"], file=f"art/c102/{j['file']}", sha256=h,
                               original_sha256=j["original_sha256"], original_size=[354, 472],
                               width=im.size[0], height=im.size[1], bytes=len(data), colorfulness=c))
    need(len(rep_report) == len(q["repairs"]), "repair count mismatch")
    # chronology for c102: letter order a<b<c in base pface.js mapping.
    chrono = {}
    for line in pface_txt.splitlines():
        if '"deabfcg"' in line or '"deafbcg"' in line:
            order = "deabfcg" if '"deabfcg"' in line else "deafbcg"
            names = line.split('"')[3] if len(line.split('"')) > 3 else ""
            for token in names.split():
                if token.startswith("c102_"):
                    chrono[token] = order
    c102_ids = sorted({r["id"] for r in rep_report})
    need(len(c102_ids) == 30, f"c102 identity count {len(c102_ids)} != 30")
    need(set(c102_ids) == {f"c102_{n:02d}" for n in range(7, 37)}, "c102 id set mismatch")
    chrono_ok = True
    for rid in c102_ids:
        order = chrono.get(rid)
        if not order or not (order.index("a") < order.index("b") < order.index("c")):
            chrono_ok = False
            errors.append(f"c102 chronology order invalid: {rid} {order}")
    checks["c102_identities"] = len(c102_ids)
    checks["c102_files"] = len(rep_report)
    checks["c102_letter_chronology_preserved"] = chrono_ok

    # 5. Unique payloads inside the lane.
    dups = {h: fs for h, fs in lane_hashes.items() if len(fs) > 1}
    need(not dups, f"duplicate payloads inside lane: {dups}")
    checks["lane_files"] = len(rep_report) + len(expected_new)
    checks["lane_unique_sha256"] = len(lane_hashes)
    checks["duplicate_payloads_in_lane"] = len(dups)
    checks["payload_collisions_with_base"] = sum(1 for h in lane_hashes if h in base_hashes)

    # 6. unexpected files in lane art dirs
    lane_dir = lane / "art" if (lane / "art").is_dir() else None
    report = dict(
        base=BASE, lane=str(lane.name), ok=not errors, errors=errors, checks=checks,
        new_identities=new_report, c102_repairs=rep_report,
        notes=["Colorfulness and dimensions are automated proxies only. Identity, apparent age, chronology, "
               "style and absence of real-person resemblance need visual review (see review/ sheets and README)."])
    out = args.report or (Path(args.queue).parent / "verify-report.json")
    Path(out).write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(ok=not errors, errors=len(errors), checks=checks), indent=2))
    if errors:
        for e in errors[:40]:
            print("ERROR:", e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
