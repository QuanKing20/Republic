"""Apply the staged lane to a disposable candidate copy (never run on production).

  python apply.py <candidate_root> <lane_dir> [--apply]

Without --apply it prints the plan only. With --apply:
  * new studio0003-1999 files are copied only when the target does not exist
  * c102_07-36 replacements are copied only when the target still matches the
    recorded original SHA-256 (or already matches the new SHA-256)
  * every other staged file is ignored
It never edits catalogs, inventory.json, launch.cjs or runtime source. After it
runs, the integrator must append catalog-append.json to PLIB in
desktop-preview/assets/portraits/index.js, recompute the runtime inventory and
launcher pins, and run the studio qualification gates.
"""
import argparse, hashlib, json, shutil, sys
from pathlib import Path


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("candidate", type=Path)
    ap.add_argument("lane", type=Path)
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    cand, lane = args.candidate.resolve(), args.lane.resolve()
    man = json.loads((lane / "manifest.json").read_text())
    dest = cand / "desktop-preview/assets/portraits"
    if not dest.is_dir():
        sys.exit(f"not a candidate profile: {dest}")
    plan, errors = [], []
    for row in man["new_identities"]:
        for s in row["stages"]:
            src, dst = lane / s["lane_path"], dest / s["file"]
            if dst.exists():
                ok = sha(dst) == s["sha256"]
                plan.append(("skip-existing" if ok else "COLLISION", s["file"]))
                if not ok:
                    errors.append(f"new-file collision: {dst}")
            else:
                plan.append(("copy-new", s["file"]))
    for row in man["c102_repairs"]:
        src, dst = lane / row["lane_path"], dest / row["file"]
        if not dst.exists():
            plan.append(("missing-original", row["file"]))
            errors.append(f"missing original: {dst}")
            continue
        cur = sha(dst)
        if cur == row["sha256"]:
            plan.append(("already-upgraded", row["file"]))
        elif cur == row["original_sha256"]:
            plan.append(("replace", row["file"]))
        else:
            plan.append(("HASH-MISMATCH", row["file"]))
            errors.append(f"original hash mismatch: {dst}")
    counts = {}
    for k, _ in plan:
        counts[k] = counts.get(k, 0) + 1
    print(json.dumps(dict(apply=args.apply, counts=counts, errors=errors), indent=2))
    if errors:
        sys.exit(1)
    if not args.apply:
        return
    for kind, name in plan:
        if kind == "copy-new":
            row = next(s for x in man["new_identities"] for s in x["stages"] if s["file"] == name)
            src, dst = lane / row["lane_path"], dest / name
            tmp = dst.with_suffix(".webp.tmp")
            shutil.copyfile(src, tmp)
            tmp.replace(dst)
        elif kind == "replace":
            row = next(x for x in man["c102_repairs"] if x["file"] == name)
            src, dst = lane / row["lane_path"], dest / name
            tmp = dst.with_suffix(".webp.tmp")
            shutil.copyfile(src, tmp)
            tmp.replace(dst)
    print(f"applied to {cand}; catalogs/inventory untouched")


if __name__ == "__main__":
    main()
