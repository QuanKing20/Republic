"""Verify the staged bulk-portrait lane against base #513 without editing it.

  python verify.py <repo_root> <lane_dir> <queue.json> [--receipts file] [--report out.json]

Checks:
  * every staged file decodes, is WebP (VP8/VP8L) and has the exact target dimensions
    (new identities 640x800; c102_07-36 repairs 640x853)
  * every new identity has all seven stages a..g, ids are reserved studio0003-1999
    and absent from the existing catalog and chronology map
  * metadata entries are valid for PLIB (n=7, b=0..6, tags)
  * chronology: new ids use the default abcdefg order; every c102_07-36 identity has a
    complete seven-age production sequence from pface.js (deabfcg/deafbcg), with the
    restored a/b/c stages at their production ranks (a=2, b=3 or 4, c=5) and all seven
    stage files present (a/b/c staged; d/e/f/g in the base tree)
  * receipt inputs and output hashes match the queue and the staged bytes
  * unique SHA-256 payloads inside the lane and against every existing runtime
    portrait WebP in the base tree; c102 original hashes still match base
  * base runtime/catalog files are byte-identical to base commit b10b5f6b0
  * expected file set only (no stale/unexpected art in the lane)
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
CH = {"deabfcg": ["d", "e", "a", "b", "f", "c", "g"], "deafbcg": ["d", "e", "a", "f", "b", "c", "g"]}
BANDS = ["under 25", "25-34", "35-44", "45-54", "55-64", "65-74", "75+"]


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


def parse_c102_orders(pface_txt):
    orders = {}
    for line in pface_txt.splitlines():
        if '"deabfcg"' in line:
            order = "deabfcg"
        elif '"deafbcg"' in line:
            order = "deafbcg"
        else:
            continue
        names = line.split('"')[3] if len(line.split('"')) > 3 else ""
        for token in names.split():
            if token.startswith("c102_"):
                orders[token] = order
    return orders


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", type=Path)
    ap.add_argument("lane", type=Path)
    ap.add_argument("queue", type=Path)
    ap.add_argument("--receipts", type=Path, default=None)
    ap.add_argument("--report", type=Path, default=None)
    args = ap.parse_args()
    root, lane, q = args.root.resolve(), args.lane.resolve(), json.loads(args.queue.read_text())
    receipts_path = args.receipts.resolve() if args.receipts else lane / "receipts.json"
    receipts = json.loads(receipts_path.read_text()) if receipts_path.exists() else {}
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
    orders = parse_c102_orders(pface_txt)

    def check_receipt(file, job, h):
        rec = receipts.get(file)
        if not need(isinstance(rec, dict), f"missing receipt: {file}"):
            return
        need(rec.get("sha256") == h, f"receipt hash mismatch: {file}")
        inp = rec.get("inputs") or {}
        for k in ("prompt", "negative", "seed", "width", "height", "denoise", "steps", "cfg"):
            need(inp.get(k) == job.get(k), f"receipt input {k} mismatch: {file}")
        need(abs(float(inp.get("ip_weight", -1)) - float(job.get("ip_weight", -1))) < 1e-9,
             f"receipt input ip_weight mismatch: {file}")
        if job.get("kind") in ("new-base", "c102-restore", "c102-restore-gentle"):
            need(inp.get("ip_weight") == job.get("ip_weight"), f"receipt ip_weight mismatch: {file}")

    # 3. New identities.
    lane_hashes, colors = {}, []
    new_report, expected_new = [], set()
    for ent in q["new"]:
        e = ent["entry"]
        eid = e["i"]
        need(eid.startswith("studio") and 3 <= int(eid[6:]) <= 1999, f"id outside reserved range: {eid}")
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
            job = next((j for j in ent["stages"] if j["stage"] == st), None)
            need(job is not None, f"missing queue job for {eid}{st}")
            if job:
                need(job.get("kind") == ("new-base" if st == "d" else "age-t2i-ip"), f"unexpected method for {eid}{st}")
                if st == "d":
                    need(job.get("anchor") is None, f"base stage has anchor: {eid}{st}")
                else:
                    need(job.get("anchor") == f"{eid}d.png", f"age stage anchor wrong: {eid}{st}")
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
            if job:
                check_receipt(f.name, job, h)
            stages[st] = dict(file=f"art/studio/{f.name}", width=im.size[0], height=im.size[1], bytes=len(data),
                              sha256=h, colorfulness=c)
        need(set(stages) == set("abcdefg"), f"incomplete seven stages: {eid}")
        new_report.append(dict(id=eid, entry=e, stages=stages, chronology="abcdefg", target_ages={
            "a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}))
    need(len(new_report) == len(q["new"]), "new identity count mismatch")
    checks["new_identities"] = len(new_report)
    checks["new_files"] = len(expected_new)
    checks["colorfulness_range"] = [min(c for _, c in colors), max(c for _, c in colors)] if colors else None

    # 4. c102 repairs with complete seven-age production sequences.
    rep_report, expected_rep = [], set()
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
        need(j.get("kind") in ("c102-restore", "c102-restore-gentle"), f"unexpected c102 method: {j['file']}")
        check_receipt(j["file"], j, h)
        rep_report.append(dict(id=j["id"], stage=j["stage"], file=f"art/c102/{j['file']}", sha256=h,
                               original_sha256=j["original_sha256"], original_size=[354, 472],
                               width=im.size[0], height=im.size[1], bytes=len(data), colorfulness=c,
                               method=j.get("kind")))
    need(len(rep_report) == len(q["repairs"]), "repair count mismatch")
    sequ = {}
    for rid in sorted({r["id"] for r in rep_report}):
        order = orders.get(rid)
        if not need(order in CH, f"c102 chronology order missing: {rid} {order}"):
            continue
        seq = CH[order]
        need(len(seq) == 7 and set(seq) == set("abcdefg"), f"c102 sequence incomplete: {rid}")
        for st in seq:
            fp = (lane / "art/c102" / f"{rid}{st}.webp") if st in "abc" else (base_asset_dir / f"{rid}{st}.webp")
            need(fp.exists(), f"c102 sequence stage file missing: {rid}{st}")
        ranks = {st: seq.index(st) for st in "abc"}
        need(ranks["a"] == 2 and ranks["b"] in (3, 4) and ranks["c"] == 5, f"c102 restored stage ranks wrong: {rid} {ranks}")
        sequ[rid] = dict(order=order, sequence="".join(seq), ranks=ranks,
                         bands={st: BANDS[seq.index(st)] for st in "abc"})
    c102_ids = sorted({r["id"] for r in rep_report})
    need(len(c102_ids) == 30, f"c102 identity count {len(c102_ids)} != 30")
    need(set(c102_ids) == {f"c102_{n:02d}" for n in range(7, 37)}, "c102 id set mismatch")
    need(len(sequ) == 30, f"c102 sequence count {len(sequ)} != 30")
    checks["c102_identities"] = len(c102_ids)
    checks["c102_files"] = len(rep_report)
    checks["c102_complete_seven_stage_sequences"] = len(sequ)
    checks["c102_gentle_repairs"] = sorted({r["id"] for r in rep_report if r["method"] == "c102-restore-gentle"})
    checks["c102_sequences"] = sequ

    # 5. Unique payloads inside the lane and expected file set.
    dups = {h: fs for h, fs in lane_hashes.items() if len(fs) > 1}
    need(not dups, f"duplicate payloads inside lane: {dups}")
    checks["lane_files"] = len(rep_report) + len(expected_new)
    checks["lane_unique_sha256"] = len(lane_hashes)
    checks["duplicate_payloads_in_lane"] = len(dups)
    checks["payload_collisions_with_base"] = sum(1 for h in lane_hashes if h in base_hashes)
    actual_studio = {p.name for p in (lane / "art/studio").glob("*.webp")}
    actual_c102 = {p.name for p in (lane / "art/c102").glob("*.webp")}
    need(actual_studio == expected_new, f"unexpected/missing studio art: extra={sorted(actual_studio - expected_new)} missing={sorted(expected_new - actual_studio)}")
    need(actual_c102 == expected_rep, f"unexpected/missing c102 art: extra={sorted(actual_c102 - expected_rep)} missing={sorted(expected_rep - actual_c102)}")
    need(not receipts_path.exists() or len(receipts) >= len(expected_new) + len(expected_rep),
         f"receipts count {len(receipts)} below expected {len(expected_new) + len(expected_rep)}")

    report = dict(
        base=BASE, lane=str(lane.name), ok=not errors, errors=errors, checks=checks,
        new_identities=new_report, c102_repairs=rep_report,
        notes=["Colorfulness and dimensions are automated proxies only. Identity, apparent age, chronology, "
               "style and absence of real-person resemblance need visual review (see review/ sheets and README)."])
    out = args.report or (Path(args.queue).parent / "verify-report.json")
    Path(out).write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(ok=not errors, errors=len(errors),
                          checks={k: v for k, v in checks.items() if k not in ("protected_base_files", "c102_sequences")}), indent=2))
    if errors:
        for e in errors[:40]:
            print("ERROR:", e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
