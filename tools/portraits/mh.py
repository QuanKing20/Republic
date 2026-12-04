"""MakeHuman data loader (CC0 base mesh and targets; no MakeHuman code is used).
Reads data/3dobjs/base.obj, data/targets/**/*.target and data/eyes/**/*.mhclo directly."""
import os, re, json
import numpy as np
MH = os.environ.get("MH_DATA", "/home/user/makehumancommunity/makehuman/makehuman/data")
_tc = {}
def target(rel):
    if rel in _tc: return _tc[rel]
    p = os.path.join(MH, "targets", rel)
    if not os.path.exists(p): _tc[rel] = None; return None
    idx, d = [], []
    for ln in open(p):
        if ln.startswith("#") or not ln.strip(): continue
        a = ln.split()
        idx.append(int(a[0])); d.append([float(a[1]), float(a[2]), float(a[3])])
    _tc[rel] = (np.array(idx, dtype=np.int64), np.array(d, dtype=np.float64).reshape(-1, 3)); return _tc[rel]
def load_base():
    v, f, vt, ft = [], [], [], []
    grp = None
    for ln in open(os.path.join(MH, "3dobjs", "base.obj")):
        if ln.startswith("v "): v.append([float(x) for x in ln.split()[1:4]])
        elif ln.startswith("vt "): vt.append([float(x) for x in ln.split()[1:3]])
        elif ln.startswith("g "): grp = ln.split()[1]
        elif ln.startswith("f ") and grp == "body":
            a = [t.split("/") for t in ln.split()[1:]]
            f.append([int(t[0]) - 1 for t in a]); ft.append([int(t[1]) - 1 if len(t) > 1 and t[1] else 0 for t in a])
    return np.array(v), f, np.array(vt), ft
def macro_weights(g, a, m, w, race):
    """g gender 0 female..1 male; a age 0..1 (0=1yr .1875=11yr .5=25yr 1=90yr); m muscle, w weight 0..1; race = (african, asian, caucasian)"""
    gw = {"female": 1 - g, "male": g}
    if a < .1875: aw = {"baby": 1 - a / .1875, "child": a / .1875, "young": 0, "old": 0}
    elif a < .5: aw = {"baby": 0, "child": 1 - (a - .1875) / .3125, "young": (a - .1875) / .3125, "old": 0}
    else: aw = {"baby": 0, "child": 0, "young": 1 - (a - .5) / .5, "old": (a - .5) / .5}
    def tri(x, lo, mid, hi): return {lo: max(0, (.5 - x) * 2), mid: 1 - max(0, (.5 - x) * 2) - max(0, (x - .5) * 2), hi: max(0, (x - .5) * 2)}
    mw = tri(m, "minmuscle", "averagemuscle", "maxmuscle"); ww = tri(w, "minweight", "averageweight", "maxweight")
    s = sum(race) or 1; rw = dict(zip(("african", "asian", "caucasian"), [r / s for r in race]))
    out = {}
    for G, gv in gw.items():
        for A, av in aw.items():
            for M, mv in mw.items():
                for W, wv in ww.items():
                    k = gv * av * mv * wv
                    if k > 1e-6: out["macrodetails/universal-%s-%s-%s-%s.target" % (G, A, M, W)] = k
            for R, rv in rw.items():
                k = gv * av * rv
                if k > 1e-6: out["macrodetails/%s-%s-%s.target" % (R, G, A)] = k
    return out
_mods = None
def modifiers():
    global _mods
    if _mods is None:
        _mods = {}
        for g in json.load(open(os.path.join(MH, "modifiers", "modeling_modifiers.json"))):
            if g["group"].startswith("macro"): continue
            for m in g["modifiers"]:
                if "target" in m:
                    _mods.setdefault(g["group"], []).append(m)
    return _mods
def modifier(group, target_name, value, mn=None, mx=None):
    """apply a bipolar modifier: value -1..1 -> mn target (neg) / mx target (pos). Returns {rel: weight}."""
    out = {}
    uni = "%s/%s.target" % (group, target_name)
    if os.path.exists(os.path.join(MH, "targets", uni)):          # one-sided modifier (head-oval, head-round, ...)
        if value > 0: out[uni] = value
        return out
    ms = [m for m in modifiers().get(group, []) if m["target"] == target_name and (mn is None or m["min"] == mn)]
    for m in ms:
        if "min" in m and m["min"] != m.get("max"):
            nm = m["min"] if value < 0 else m["max"]; 
            rel = "%s/%s-%s.target" % (group, m["target"], nm)
            out[rel] = abs(value)
    return out
def build(weights, base):
    v = base.copy()
    for rel, w in weights.items():
        t = target(rel)
        if t is None: continue
        v[t[0]] += w * t[1]
    return v
def mhclo(path):
    verts, scale, ref = [], {}, None
    inv = False
    for ln in open(path):
        if ln.startswith("verts"): inv = True; continue
        a = ln.split()
        if not a or ln.startswith("#"): continue
        if a[0] in ("x_scale", "y_scale", "z_scale"): scale[a[0][0]] = (int(a[1]), int(a[2]), float(a[3]))
        elif inv and len(a) >= 9: verts.append(([int(a[0]), int(a[1]), int(a[2])], [float(x) for x in a[3:6]], [float(x) for x in a[6:9]]))
        elif a[0] == "obj_file": ref = a[1]
    return verts, scale, ref
def fit_proxy(path, bv):
    verts, scale, ref = mhclo(path)
    sc = {}
    for ax, i in (("x", 0), ("y", 1), ("z", 2)):
        a, b, r = scale[ax]; sc[i] = abs(bv[a][i] - bv[b][i]) / r
    out = np.zeros((len(verts), 3))
    for n, (ix, w, off) in enumerate(verts):
        p = w[0] * bv[ix[0]] + w[1] * bv[ix[1]] + w[2] * bv[ix[2]]
        p = p + np.array([off[0] * sc[0], off[1] * sc[1], off[2] * sc[2]]); out[n] = p
    return out, os.path.join(os.path.dirname(path), ref)
def load_obj(path):
    v, f, vt, ft = [], [], [], []
    for ln in open(path):
        if ln.startswith("v "): v.append([float(x) for x in ln.split()[1:4]])
        elif ln.startswith("vt "): vt.append([float(x) for x in ln.split()[1:3]])
        elif ln.startswith("f "):
            a = [t.split("/") for t in ln.split()[1:]]
            f.append([int(t[0]) - 1 for t in a]); ft.append([int(t[1]) - 1 if len(t) > 1 and t[1] else 0 for t in a])
    return np.array(v), f, np.array(vt), ft
