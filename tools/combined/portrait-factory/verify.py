"""Verify the staged CH120 portrait factory lane against base 2a552c0d without editing it.

  python verify.py <repo_root> <lane_dir> <queue.json> [--receipts file] [--report out.json]

Checks:
  * every staged file decodes, is WebP (VP8/VP8L) at exactly 640x800
  * every new identity has all seven stages a..g, ids in studio0015-0064,
    absent from the existing base catalog, index and chronology map
  * metadata entries are valid for PLIB (n=7, b=0..6, tags)
  * chronology: new ids use the default abcdefg order (no override)
  * receipt inputs and output hashes match the queue and the staged bytes
  * unique SHA-256 payloads inside the lane and against every existing runtime
    portrait WebP in the base tree
  * base runtime/catalog files are byte-identical to base commit 2a552c0d
  * expected file set only (no stale/unexpected art in the lane)
  * supporting colorfulness proxy (detects accidental grayscale/desaturated art)
"""
import argparse, hashlib, json, subprocess, sys
from pathlib import Path
from PIL import Image

BASE = "2a552c0d7db40a8d88d9d57363578dfefe54ceeb"
PROTECTED = [
    "desktop-preview/assets/portraits/index.js",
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

    protected = {}
    for p in PROTECTED:
        cur = (root / p).read_bytes()
        base = git_show(root, BASE, p)
        same = cur == base
        protected[p] = dict(base_sha256=sha_bytes(base), current_sha256=sha_bytes(cur), unchanged=same)
        need(same, f"protected base file changed: {p}")
    checks["protected_base_files"] = protected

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

    lane_hashes, colors = {}, []
    new_report, expected_new = [], set()
    for ent in q["new"]:
        e = ent["entry"]
        eid = e["i"]
        need(eid.startswith("studio") and 15 <= int(eid[6:]) <= 64, f"id outside studio0015-0064: {eid}")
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
                kind = job.get("kind")
                if kind == "new-base":
                    need(st in ("a", "d"), f"unexpected base stage for {eid}{st}")
                    need(job.get("anchor") is None, f"base stage has anchor: {eid}{st}")
                elif kind == "age-t2i-ip":
                    need(st != "d", f"stage d must be a base: {eid}{st}")
                    need(job.get("anchor") in (f"{eid}d.png", f"{eid}a.png"), f"age stage anchor wrong: {eid}{st}")
                    need(job.get("anchor") != f"{eid}{st}.png", f"age stage anchors itself: {eid}{st}")
                else:
                    need(False, f"unexpected method for {eid}{st}")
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

    dups = {h: fs for h, fs in lane_hashes.items() if len(fs) > 1}
    need(not dups, f"duplicate payloads inside lane: {dups}")
    checks["lane_files"] = len(expected_new)
    checks["lane_unique_sha256"] = len(lane_hashes)
    checks["duplicate_payloads_in_lane"] = len(dups)
    checks["payload_collisions_with_base"] = sum(1 for h in lane_hashes if h in base_hashes)
    actual_studio = {p.name for p in (lane / "art/studio").glob("*.webp")}
    need(actual_studio == expected_new, f"unexpected/missing studio art: extra={sorted(actual_studio - expected_new)} missing={sorted(expected_new - actual_studio)}")
    need(not receipts_path.exists() or all(f in receipts for f in expected_new), "missing receipts for expected files")

    report = dict(
        base=BASE, lane=str(lane.name), ok=not errors, errors=errors, checks=checks,
        new_identities=new_report,
        notes=["Colorfulness and dimensions are automated proxies only. Identity, apparent age, chronology, "
               "style and absence of real-person resemblance need visual review (see review/ sheets and README)."])
    out = args.report or (Path(args.queue).parent / "verify-report.json")
    Path(out).write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(ok=not errors, errors=len(errors),
                          checks={k: v for k, v in checks.items() if k != "protected_base_files"}), indent=2))
    if errors:
        for e in errors[:40]:
            print("ERROR:", e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
