"""Assemble manifest.json + catalog-append.json for the staged lane.

  python manifest.py <lane_dir> <queue.json> <work_dir/receipts.json> <review.json>

review.json maps a relative file (studio/studio0003a.webp or c102/c102_07a.webp)
to {"verdict":"pass"|"reject","reviewer":..., "scope":..., "notes":...}.
Files without a pass verdict stay "pending"; rejected files must be replaced.
Writes <lane_dir>/manifest.json and <lane_dir>/catalog-append.json.
"""
import hashlib, json, sys, time
from pathlib import Path
from PIL import Image


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    lane, queue_path, receipts_path, review_path = (Path(x).resolve() for x in sys.argv[1:5])
    q = json.loads(queue_path.read_text())
    receipts = json.loads(receipts_path.read_text())
    reviews = json.loads(review_path.read_text())
    manifest = dict(
        schema=1, lane="tools/combined/portrait-bulk", base_commit=q["base"],
        generated_utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        policy="Add-only staging lane: no shared catalog, inventory, launcher or runtime source edits.",
        apply_targets={"unique_new_identities": "desktop-preview/assets/portraits/<file>",
                       "replacements_only_after_original_hash_check": "desktop-preview/assets/portraits/<file>"},
        new_identities=[], c102_repairs=[])
    total = 0
    unique = set()
    for ent in q["new"]:
        eid = ent["entry"]["i"]
        row = dict(entry=ent["entry"], description=ent["description"], chronology="abcdefg",
                   target_ages={"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}, stages=[])
        for st in "abcdefg":
            rel = f"studio/{eid}{st}.webp"
            p = lane / "art" / rel
            rec = receipts.get(f"{eid}{st}.webp", {})
            rv = reviews.get(f"art/{rel}", {})
            im = Image.open(p)
            h = sha(p)
            unique.add(h)
            total += p.stat().st_size
            row["stages"].append(dict(stage=st, file=f"{eid}{st}.webp", lane_path=f"art/{rel}",
                                      apply_target=f"desktop-preview/assets/portraits/{eid}{st}.webp",
                                      width=im.size[0], height=im.size[1], bytes=p.stat().st_size, sha256=h,
                                      source=("text-to-image base (age 48)" if st == "d" else f"anchored image-to-image edit of {eid}d"),
                                      target_age={"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}[st],
                                      inputs=rec.get("inputs"), seconds=rec.get("seconds"),
                                      review=rv.get("verdict", "pending"), reviewer=rv.get("reviewer"),
                                      review_scope=rv.get("scope"), review_notes=rv.get("notes", "")))
        manifest["new_identities"].append(row)
    for j in q["repairs"]:
        rel = f"c102/{j['file']}"
        p = lane / "art" / rel
        rec = receipts.get(j["file"], {})
        rv = reviews.get(f"art/{rel}", {})
        im = Image.open(p)
        h = sha(p)
        unique.add(h)
        total += p.stat().st_size
        manifest["c102_repairs"].append(dict(id=j["id"], stage=j["stage"], file=j["file"], lane_path=f"art/{rel}",
                                             apply_target=f"desktop-preview/assets/portraits/{j['file']}",
                                             original_sha256=j["original_sha256"], original_size=j["original_size"],
                                             width=im.size[0], height=im.size[1], bytes=p.stat().st_size, sha256=h,
                                             source="native 640x864 repaint, center-cropped to 640x853; anchored image-to-image edit of the original painting",
                                             inputs=rec.get("inputs"), seconds=rec.get("seconds"),
                                             review=rv.get("verdict", "pending"), reviewer=rv.get("reviewer"),
                                             review_scope=rv.get("scope"), review_notes=rv.get("notes", "")))
    files = sum(len(x["stages"]) for x in manifest["new_identities"]) + len(manifest["c102_repairs"])
    manifest["totals"] = dict(new_identities=len(manifest["new_identities"]),
                              new_files=sum(len(x["stages"]) for x in manifest["new_identities"]),
                              c102_identities=len({x["id"] for x in manifest["c102_repairs"]}),
                              c102_files=len(manifest["c102_repairs"]), total_files=files,
                              unique_sha256=len(unique), duplicate_sha256=files - len(unique),
                              total_bytes=total,
                              reviewed_pass=sum(1 for x in manifest["new_identities"] for s in x["stages"] if s["review"] == "pass") +
                                             sum(1 for x in manifest["c102_repairs"] if x["review"] == "pass"),
                              reviewed_pending=sum(1 for x in manifest["new_identities"] for s in x["stages"] if s["review"] != "pass") +
                                                sum(1 for x in manifest["c102_repairs"] if x["review"] != "pass"))
    append = [x["entry"] for x in manifest["new_identities"]]
    (lane / "catalog-append.json").write_text(json.dumps(append, indent=2) + "\n", encoding="utf-8")
    (lane / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest["totals"]))


if __name__ == "__main__":
    main()
