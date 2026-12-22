#!/usr/bin/env python3
"""Copy only independently ACCEPTED portraits (verdicts.json) into desktop-preview/assets/portraits.
Refuses to overwrite a file unless its current bytes match the hash recorded by the proposal; refuses new filenames.
usage: integrate.py --pr529 <dir of portrait-bulk> --pr539 <dir of cast220 package> [--dry]"""
import argparse, json, os, shutil, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *

ap = argparse.ArgumentParser(); ap.add_argument("--pr529"); ap.add_argument("--pr539"); ap.add_argument("--dry", action="store_true")
a = ap.parse_args()
V = json.load(open(os.path.join(os.path.dirname(__file__), "verdicts.json")))
m529 = json.load(open(os.path.join(a.pr529, "manifest.json"))) if a.pr529 else None
m539 = json.load(open(os.path.join(a.pr539, "manifest.json"))) if a.pr539 else None
jobs = []
for d in V["decisions"]:
    if d["verdict"] != "accept": continue
    if d["source"] == "PR529":
        rows = [r for r in m529["c102_repairs"] if r["id"] == d["id"]]
        assert len(rows) == 3, d["id"]
        for r in rows: jobs.append((os.path.join(a.pr529, r["lane_path"]), r["file"], r["original_sha256"], r["sha256"]))
    elif d["source"] == "PR539":
        for r in m539["rows"]: jobs.append((os.path.join(a.pr539, r["file"]), r["file"], r["original"]["sha256"], r["candidate"]["sha256"]))
done = []
for src, name, orig, new in jobs:
    dst = os.path.join(RUNTIME, name)
    assert os.path.exists(dst), "refusing to create new filename " + name
    assert sha256(dst) == orig, "runtime original changed: " + name
    assert sha256(src) == new, "candidate bytes differ from proposal: " + name
    if not a.dry: shutil.copyfile(src, dst)
    done.append({"file": name, "original_sha256": orig, "sha256": new})
json.dump(done, open(os.path.join(os.path.dirname(__file__), "applied.json"), "w"), indent=1) if not a.dry else None
print(len(done), "files", "(dry run)" if a.dry else "applied")
