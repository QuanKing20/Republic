#!/usr/bin/env python3
"""Learn from the owner's Keep / Not sure / No, and keep taste apart from defects.

    python tools/gpu/art_prefs.py [--file=owner-preference.json] [--simulate]

The gallery exports a file like

    {"schema": "republic.owner.prefs/1", "at": "...", "revision": "...",
     "choices": {"hires-citizen-office-wide": "keep", "guide-citizen-office-adv-060": "no"}}

This tool joins those choices to the measurements the judgment lane already made and answers three questions:

1. **Did the owner reject something the instruments also call defective?** A "no" on a frame with a failed axis or a
   fired fault detector is an *objective* rejection: two independent witnesses agree.
2. **Did the owner reject something the instruments pass?** That is *preference*: a valid reason to reject, and not a
   defect. It is reported as taste, never as a measurement failure to be "fixed" by moving a threshold.
3. **What does the owner like, in the language of the axes?** The mean of each axis for the kept frames against the
   rejected ones, and a small logistic fit whose only job is to order new candidates. It never overrides a defect.

With no owner file, the tool says so and does nothing. `--simulate` runs the same machinery on synthetic votes derived
from the axes, to prove the code works and to show what a result would look like; a simulation is labelled as one in
every output and is never written as the owner's data.
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
JUDGE = ROOT / "QA" / "screenshots" / "art-judgment" / "judgment.json"
NEXT = ROOT / "QA" / "screenshots" / "art-next" / "next.json"
OUT = ROOT / "QA" / "screenshots" / "art-next" / "prefs.json"
AXES = ("technical", "house", "semantics", "merit")


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def frames():
    """Every frame the judgment lane scored, with its axes and its faults. One frame, one row."""
    out = {}
    if JUDGE.is_file():
        rec = read(JUDGE)
        axes = (rec.get("ensemble") or {}).get("axesByFrame") or {}
        for fid, a in axes.items():
            out[fid] = {"id": fid, "axes": {k: a.get(k) for k in AXES}, "faults": [], "source": "art-judgment"}
    if NEXT.is_file():
        rec = read(NEXT)
        for r in (rec.get("holdout") or {}).get("rows") or []:
            out.setdefault(r["id"], {"id": r["id"], "axes": r.get("axes") or {}, "faults": sorted(r.get("breaches") or {}),
                                     "source": "art-next"})
    return out


def objective(row):
    """A frame has an objective defect when an axis fails or a fault detector fired."""
    fails = [k for k in AXES if (row["axes"].get(k) is not None and row["axes"][k] < 25)]
    return {"fails": fails, "faults": row.get("faults") or [], "defective": bool(fails or (row.get("faults") or []))}


def classify(choices, table):
    """Split every choice into objective rejection, preference, or agreement to keep."""
    rows = []
    for fid, vote in sorted(choices.items()):
        row = table.get(fid)
        if row is None:
            rows.append({"id": fid, "vote": vote, "missing": True})
            continue
        ev = objective(row)
        kind = ("agree-keep" if vote == "keep" and not ev["defective"] else
                "preference-keep" if vote == "keep" and ev["defective"] else
                "objective-no" if vote == "no" and ev["defective"] else
                "preference-no" if vote == "no" else
                "unsure")
        rows.append({"id": fid, "vote": vote, "kind": kind, "axes": row["axes"], **ev})
    return rows


def profile(rows):
    """Mean axis values per vote, and how far apart keep and no sit on each axis."""
    out = {}
    for axis in AXES:
        g = {}
        for vote in ("keep", "unsure", "no"):
            v = [r["axes"].get(axis) for r in rows if r["vote"] == vote and r.get("axes") and r["axes"].get(axis) is not None]
            g[vote] = round(float(np.mean(v)), 1) if v else None
        if g["keep"] is not None and g["no"] is not None:
            g["separation"] = round(g["keep"] - g["no"], 1)
        out[axis] = g
    return out


def fit(rows):
    """Logistic regression on the four axes and the fault count, with leave-one-out accuracy.

    This is a description of the owner's taste in the language of the axes, and it is reported with the honest sample
    size. It orders candidates in the gallery; it never approves one, because an approval needs every axis to pass and
    that rule is not for sale to a fitted weight.
    """
    data = [r for r in rows if r["vote"] in ("keep", "no") and r.get("axes") and all(r["axes"].get(k) is not None for k in AXES)]
    if len(data) < 6:
        return {"trained": False, "why": "fewer than six usable keep/no choices", "n": len(data)}
    X = np.array([[r["axes"][k] / 100.0 for k in AXES] + [len(r.get("faults") or []) / 3.0] for r in data], dtype=np.float64)
    y = np.array([1.0 if r["vote"] == "keep" else 0.0 for r in data])
    names = list(AXES) + ["faults"]

    def train(Xtr, ytr, iters=4000, lr=1.2, l2=0.02):
        w = np.zeros(Xtr.shape[1] + 1)
        A = np.hstack([Xtr, np.ones((len(Xtr), 1))])
        for _ in range(iters):
            p = 1.0 / (1.0 + np.exp(-np.clip(A @ w, -30, 30)))
            grad = A.T @ (p - ytr) / len(Xtr) + l2 * np.r_[w[:-1], 0.0]
            w -= lr * grad
        return w

    correct = 0
    for i in range(len(data)):
        m = np.ones(len(data), dtype=bool)
        m[i] = False
        w = train(X[m], y[m])
        p = 1.0 / (1.0 + np.exp(-np.clip(np.r_[X[i], 1.0] @ w, -30, 30)))
        correct += 1 if (p >= 0.5) == (y[i] == 1.0) else 0
    w = train(X, y)
    return {"trained": True, "n": len(data), "loocv": {"correct": correct, "of": len(data)},
            "weights": {n: round(float(v), 3) for n, v in zip(names, w[:-1])}, "bias": round(float(w[-1]), 3),
            "note": ("weights are per axis on a 0-1 scale; a positive weight means the owner tends to keep frames that "
                     "score higher on that axis. Leave-one-out accuracy is the honest test on this many votes.")}


def simulate(table, seed=7):
    """Synthetic votes from the axes, so the learner can be exercised without inventing an owner.

    The rule is deliberately simple: keep when the technical and merit axes are high, reject when either is low, and
    flip a tenth of the votes to imitate inconsistency. It proves the pipeline runs; it says nothing about the owner.
    """
    rng = np.random.default_rng(seed)
    choices = {}
    for fid, row in sorted(table.items()):
        a = row["axes"]
        if a.get("technical") is None or a.get("merit") is None:
            continue
        score = 0.6 * a["technical"] + 0.4 * a["merit"]
        vote = "keep" if score >= 55 else "no"
        if rng.random() < 0.1:
            vote = "unsure"
        choices[fid] = vote
    return choices


def run(choices, source):
    table = frames()
    rows = classify(choices, table)
    out = {"schema": "republic.art.prefs/1", "source": source, "votes": len(choices),
           "counts": {k: sum(1 for r in rows if r["kind"] == k) for k in
                      ("agree-keep", "preference-keep", "objective-no", "preference-no", "unsure", "missing")},
           "rows": rows, "profile": profile(rows), "fit": fit(rows),
           "note": ("an objective rejection is a vote the measurements also explain. A preference rejection is a vote "
                    "they do not, and it is not a defect: it is the owner's taste and the gallery keeps it as such.")}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=1), encoding="utf-8")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", default="")
    ap.add_argument("--simulate", action="store_true")
    a = ap.parse_args()
    if a.file:
        rec = read(a.file)
        out = run(rec.get("choices") or {}, "owner")
    elif a.simulate:
        out = run(simulate(frames()), "simulation")
    else:
        found = sorted(ROOT.glob("QA/screenshots/**/owner-preference.json"))
        if found:
            out = run(read(found[0]).get("choices") or {}, "owner")
        else:
            how = ("open the gallery with `npm run art:review`, choose Keep / Not sure / No under any frame, press "
                   "Export choices, and run this tool with --file=<the exported owner-preference.json>")
            print(json.dumps({"prefs": "no owner file", "how": how}, indent=1))
            return 0
    print(json.dumps({"source": out["source"], "votes": out["votes"], "counts": out["counts"],
                      "profile": out["profile"], "fit": {k: out["fit"].get(k) for k in ("trained", "loocv", "weights")}}, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
