#!/usr/bin/env python3
"""Portrait acceptance checker. Automated numbers are SUPPORTING EVIDENCE; artistic approval is a separate human/visual verdict
recorded in a verdicts file (see verdicts.json). Usage:
  qc.py --spec spec.json --out report.json
spec = {"sets":[{"id":"c102_20","dir":"<candidate dir>","files":{"d":"c102_20d.webp",...}, "source":"PR534"}], "extra_dirs":[...]}
A set may supply only some stages; missing stages are taken from the runtime originals (a 'merged' evaluation).
"""
import argparse, json, os, sys, glob, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from common import *
import cv2
from PIL import Image

MIN_W, MIN_H = 640, 800
ASPECT = (0.74, 0.81)


def decode(path):
    r = {"decodes": False}
    try:
        with Image.open(path) as im:
            r["format"] = im.format; r["animated"] = getattr(im, "is_animated", False)
            im.verify()
        im = Image.open(path); im.load(); r["w"], r["h"] = im.size; r["mode"] = im.mode
        r["decodes"] = im.format == "WEBP" and not r["animated"]
    except Exception as e:
        r["error"] = str(e)
    return r


_face = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
_prof = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_profileface.xml")


def face_box(g):
    h, w = g.shape
    s = 400 / h
    gs = cv2.resize(g, (int(w * s), 400))
    for c, flip in ((_face, 0), (_prof, 0), (_prof, 1)):
        x = cv2.flip(gs, 1) if flip else gs
        f = c.detectMultiScale(x, 1.08, 4, minSize=(60, 60))
        if len(f):
            fx, fy, fw, fh = max(f, key=lambda b: b[2] * b[3])
            if flip: fx = gs.shape[1] - fx - fw
            return [fx / s / w, fy / s / h, fw / s / w, fh / s / h]
    return None


def metrics(path):
    im = load(path); a = np.asarray(im).astype(np.float32)
    n = np.asarray(im.resize((640, int(640 * im.height / im.width)), Image.LANCZOS))
    g = cv2.cvtColor(n, cv2.COLOR_RGB2GRAY)
    H, W = g.shape
    fb = face_box(g)
    # face region: detected box, else central head area
    if fb: x, y, w, h = fb; fr = (x, y, w, h)
    else: fr = (.25, .12, .5, .42)
    x0, y0, x1, y1 = int(fr[0] * W), int(fr[1] * H), int((fr[0] + fr[2]) * W), int((fr[1] + fr[3]) * H)
    face = g[y0:y1, x0:x1]
    lap = cv2.Laplacian(g, cv2.CV_64F).var()
    face_lap = cv2.Laplacian(face, cv2.CV_64F).var() if face.size else 0
    rg, gg, bg = [n[..., i].astype(float) for i in range(3)]
    rgyb = np.abs(rg - gg); yb = np.abs(.5 * (rg + gg) - bg)
    colorful = float(np.sqrt(rgyb.std() ** 2 + yb.std() ** 2) + .3 * np.sqrt(rgyb.mean() ** 2 + yb.mean() ** 2))
    # hair zone: band above the face box
    hz = g[max(0, int((fr[1] - .12) * H)):max(1, int((fr[1] + .03) * H)), int(max(0, fr[0] - .03) * W):int(min(1, fr[0] + fr[2] + .03) * W)]
    gray_hair = float(((hz > 150)).mean()) if hz.size else 0
    clip_hi = float((g > 250).mean()); clip_lo = float((g < 5).mean())
    # border / letterbox artefacts: rows or columns that are near-constant at the edge
    edge_flat = float(max(g[:3].std(), g[-3:].std(), g[:, :3].std(), g[:, -3:].std()))
    bg_patch = n[4:40, 4:40].reshape(-1, 3).mean(0).tolist()
    bg_patch2 = n[4:40, -40:-4].reshape(-1, 3).mean(0).tolist()
    # blockiness (8x8 JPEG-like grid) vs neighbours
    d = np.abs(np.diff(g.astype(np.float32), axis=1)).mean(0)
    block = float(d[7::8].mean() / (d.mean() + 1e-6))
    # descriptor for same-person evidence: HOG of normalised face crop
    crop = cv2.resize(face, (96, 96)) if face.size else np.zeros((96, 96), np.uint8)
    crop = cv2.equalizeHist(crop)
    hog = cv2.HOGDescriptor((96, 96), (32, 32), (16, 16), (16, 16), 9)
    desc = hog.compute(crop).ravel()
    desc = desc / (np.linalg.norm(desc) + 1e-9)
    return {"face_box": fb, "sharp": float(lap), "face_sharp": float(face_lap), "colorful": colorful, "luma": float(g.mean()),
            "gray_hair": gray_hair, "clip_hi": clip_hi, "clip_lo": clip_lo, "edge_flat": edge_flat, "bg": bg_patch, "bg2": bg_patch2,
            "block": block, "_desc": desc}


def stage_paths(ident, spec_set, chron):
    order = stage_order(ident, chron)
    out = {}
    for i, l in enumerate(order):
        cand = spec_set["files"].get(l)
        out[l] = {"band": BANDS[i], "idx": i, "cand": os.path.join(spec_set["dir"], cand) if cand else None,
                  "orig": os.path.join(RUNTIME, f"{ident}{l}.webp") if os.path.exists(os.path.join(RUNTIME, f"{ident}{l}.webp")) else None}
    return out


def cos(a, b): return float(np.dot(a, b))


def run(spec):
    chron = chronology_map()
    runtime_hashes = {}
    for p in glob.glob(os.path.join(RUNTIME, "*.webp")): runtime_hashes.setdefault(sha256(p), []).append(os.path.basename(p))
    seen = {}
    # identity impostor pool: one mid-age original per 40 other identities (deterministic)
    ids = sorted({os.path.basename(p)[:-6] for p in glob.glob(os.path.join(RUNTIME, "*.webp"))})
    report = {"sets": [], "totals": {}}
    for s in spec["sets"]:
        ident = s["id"]; sp = stage_paths(ident, s, chron); res = {"id": ident, "source": s.get("source"), "stages": {}, "findings": [], "order": stage_order(ident, chron)}
        # ---- file-level checks
        for l, d in sp.items():
            st = {"band": d["band"]}
            use = d["cand"] or d["orig"]
            st["from"] = "candidate" if d["cand"] else "runtime-original"
            if not use or not os.path.exists(use): res["findings"].append(f"FAIL missing stage {l}"); res["stages"][l] = st; continue
            dc = decode(use); st.update(dc); st["sha256"] = sha256(use)
            if d["cand"]:
                if not dc["decodes"]: res["findings"].append(f"FAIL {l}: does not decode as static WebP ({dc.get('error')})")
                else:
                    if dc["w"] < MIN_W or dc["h"] < MIN_H: res["findings"].append(f"FAIL {l}: native {dc['w']}x{dc['h']} below {MIN_W}x{MIN_H}")
                    asp = dc["w"] / dc["h"]
                    if not ASPECT[0] <= asp <= ASPECT[1]: res["findings"].append(f"FAIL {l}: aspect {asp:.3f} outside {ASPECT}")
                    if d["orig"]:
                        o = decode(d["orig"]); 
                        if dc["w"] < o.get("w", 0) or dc["h"] < o.get("h", 0): res["findings"].append(f"FAIL {l}: smaller than original")
                        if sha256(d["orig"]) == st["sha256"]: res["findings"].append(f"FAIL {l}: byte-identical to original")
                h = st["sha256"]
                if h in seen: res["findings"].append(f"FAIL {l}: duplicate of {seen[h]}")
                seen[h] = f"{ident}{l}"
                if h in runtime_hashes and not (len(runtime_hashes[h]) == 1 and runtime_hashes[h][0] == f"{ident}{l}.webp"): res["findings"].append(f"FAIL {l}: hash collides with runtime {runtime_hashes[h]}")
                if os.path.exists(use): st["m"] = metrics(use)
            else:
                st["m"] = metrics(use)
            res["stages"][l] = st
        # ---- chronology / aging evidence (soft)
        ordered = [res["stages"][l] for l in res["order"] if "m" in res["stages"].get(l, {})]
        if len(ordered) == 7:
            gh = [x["m"]["gray_hair"] for x in ordered]
            fs = [x["m"]["face_sharp"] for x in ordered]
            res["age_evidence"] = {"gray_hair_by_age": [round(v, 3) for v in gh]}
            if gh[6] + .02 < gh[0]: res["findings"].append("WARN oldest stage has less light hair than youngest (check graying)")
            res["monotone_gray_violations"] = [i for i in range(6) if gh[i] > gh[i + 1] + .12]
        # ---- same-person evidence (HOG face descriptors)
        have = [(l, res["stages"][l]["m"]["_desc"]) for l in res["order"] if "m" in res["stages"].get(l, {})]
        within = [cos(a[1], b[1]) for i, a in enumerate(have) for b in have[i + 1:]]
        rng = np.random.RandomState(zlib.crc32(ident.encode()))
        base_ids = sorted({os.path.basename(p)[:-6] for p in glob.glob(os.path.join(RUNTIME, "*.webp"))} - {ident})
        sel = [base_ids[i] for i in rng.choice(len(base_ids), 30, replace=False)]
        imp = []
        for oi in sel:
            for l in "cd":
                p = os.path.join(RUNTIME, f"{oi}{l}.webp")
                if os.path.exists(p):
                    imp.append(metrics(p)["_desc"]); break
        cross = [cos(a[1], o) for a in have for o in imp]
        if within:
            res["identity_evidence"] = {"within_mean": round(float(np.mean(within)), 3), "within_min": round(float(min(within)), 3),
                                        "impostor_mean": round(float(np.mean(cross)), 3), "impostor_p95": round(float(np.percentile(cross, 95)), 3)}
        # ---- palette / lighting drift between consecutive stages (background patches)
        bgs = [np.array(x["m"]["bg"]) for x in ordered]
        if bgs:
            drift = [float(np.linalg.norm(bgs[i] - bgs[i + 1])) for i in range(len(bgs) - 1)]
            res["bg_drift"] = [round(v, 1) for v in drift]
            if max(drift) > 45: res["findings"].append(f"WARN background colour jumps by {max(drift):.0f} RGB units between adjacent stages")
        for l, st in res["stages"].items():
            m = st.get("m")
            if not m or st["from"] != "candidate": continue
            if m["face_box"] is None: st.setdefault("notes", []).append("face detector found no frontal/profile face (supporting check only)")
            else:
                fb = m["face_box"]
                if fb[1] < .02: res["findings"].append(f"WARN {l}: head touches top edge")
                if not .12 < fb[2] < .75: res["findings"].append(f"WARN {l}: face width {fb[2]:.2f} of frame outside .12-.75")
            if m["colorful"] < 12: res["findings"].append(f"FAIL {l}: near-grayscale (colorfulness {m['colorful']:.1f})")
            if m["clip_hi"] > .06 or m["clip_lo"] > .06: res["findings"].append(f"FAIL {l}: clipped exposure hi {m['clip_hi']:.2f} lo {m['clip_lo']:.2f}")
            if m["edge_flat"] < 1.0: res["findings"].append(f"WARN {l}: flat/letterbox edge (std {m['edge_flat']:.2f})")
            if m["block"] > 1.35: res["findings"].append(f"WARN {l}: block artefact ratio {m['block']:.2f}")
            if m["sharp"] < 8: res["findings"].append(f"WARN {l}: very low sharpness (Laplacian var {m['sharp']:.1f})")
        for st in res["stages"].values():
            if "m" in st: st["m"].pop("_desc", None)
        res["automated_pass"] = not any(f.startswith("FAIL") for f in res["findings"])
        report["sets"].append(res)
    report["totals"] = {"sets": len(report["sets"]), "automated_pass": sum(r["automated_pass"] for r in report["sets"]),
                        "files": len(seen)}
    return report


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--spec", required=True); ap.add_argument("--out", required=True)
    x = ap.parse_args()
    rep = run(json.load(open(x.spec)))
    json.dump(rep, open(x.out, "w"), indent=1)
    for r in rep["sets"]:
        print(("PASS " if r["automated_pass"] else "FAIL ") + r["id"], r.get("identity_evidence", ""), *[f"\n   {f}" for f in r["findings"]])
    print(rep["totals"])
