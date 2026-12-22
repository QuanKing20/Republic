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

CH = {"deabfcg": ["d", "e", "a", "b", "f", "c", "g"], "deafbcg": ["d", "e", "a", "f", "b", "c", "g"]}
BANDS = ["under 25", "25-34", "35-44", "45-54", "55-64", "65-74", "75+"]


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def c102_orders(root):
    orders = {}
    for line in (root / "desktop-preview/src/pface.js").read_text(encoding="utf-8").splitlines():
        if '"deabfcg"' in line:
            names, order = line.split('"')[3].split(), "deabfcg"
        elif '"deafbcg"' in line:
            names, order = line.split('"')[3].split(), "deafbcg"
        else:
            continue
        for token in names:
            if token.startswith("c102_"):
                orders[token] = order
    return orders


def main():
    lane, queue_path, receipts_path, review_path = (Path(x).resolve() for x in sys.argv[1:5])
    q = json.loads(queue_path.read_text())
    receipts = json.loads(receipts_path.read_text())
    reviews = json.loads(review_path.read_text())
    root = lane.parents[2]
    orders = c102_orders(root)
    manifest = dict(
        schema=2, lane="tools/combined/portrait-bulk", base_commit=q["base"],
        generated_utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        policy="Add-only staging lane: no shared catalog, inventory, launcher or runtime source edits.",
        method="New identities: stage d is a text-to-image middle-age base; where youth_base is used, stage a is a "
               "text-to-image young reference base and stages b/c anchor to a; otherwise a/b/c/e/f/g use the IP-Adapter "
               "anchored to the same identity's d painting (lower adapter weight at older ages). "
               "c102: native 640x864 repaints of the original 354x472 painting, center-cropped to 640x853; "
               "flagged identities use a gentle restore (denoise 0.30, adapter 0.90), others denoise 0.42, adapter 0.82.",
        apply_targets={"unique_new_identities": "desktop-preview/assets/portraits/<file>",
                       "replacements_only_after_original_hash_check": "desktop-preview/assets/portraits/<file>"},
        c102_production_chronology={rid: "".join(CH[orders[rid]]) for rid in sorted(orders)},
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
            age = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}[st]
            job = next((j for j in ent["stages"] if j["stage"] == st), {})
            if job.get("kind") == "new-base":
                source_txt = ("text-to-image base (age 48 band)" if st == "d" else
                              "text-to-image young reference base (target age 22)")
            else:
                ast = (job.get("anchor") or "")[-5]
                alabel = "young reference" if ast == "a" else "middle-age base"
                source_txt = f"IP-Adapter text-to-image edit anchored to {eid}{ast} ({alabel}, target age {age})"
            row["stages"].append(dict(stage=st, file=f"{eid}{st}.webp", lane_path=f"art/{rel}",
                                      apply_target=f"desktop-preview/assets/portraits/{eid}{st}.webp",
                                      width=im.size[0], height=im.size[1], bytes=p.stat().st_size, sha256=h,
                                      source=source_txt,
                                      target_age=age, inputs=rec.get("inputs"), seconds=rec.get("seconds"),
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
        order = orders.get(j["id"], "deabfcg")
        rank = CH[order].index(j["stage"])
        gentle = j.get("kind") == "c102-restore-gentle"
        manifest["c102_repairs"].append(dict(
            id=j["id"], stage=j["stage"], file=j["file"], lane_path=f"art/{rel}",
            apply_target=f"desktop-preview/assets/portraits/{j['file']}",
            original_sha256=j["original_sha256"], original_size=j["original_size"],
            production_chronology="".join(CH[order]), production_rank=rank, production_band=BANDS[rank],
            width=im.size[0], height=im.size[1], bytes=p.stat().st_size, sha256=h,
            source=("native 640x864 gentle repaint, center-cropped to 640x853; anchored restore of the original painting "
                    "(denoise 0.30, IP-Adapter 0.90, preserves soft facial planes and apparent age)" if gentle else
                    "native 640x864 repaint, center-cropped to 640x853; anchored restore of the original painting "
                    "(denoise 0.42, IP-Adapter 0.82)"),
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
