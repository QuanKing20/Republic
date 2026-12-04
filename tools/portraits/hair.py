"""Procedural hair, brows, lashes and facial hair as Cycles curves (strands are grown on the MakeHuman head surface)."""
import numpy as np, math
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def unit(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)

def f_flat(f): return np.array([i for fc in f for i in fc])

class Head:
    """landmarks and a collision tree for one built body"""
    def __init__(self, v, f, eye_y, bodyobj):
        self.v = v; self.top = float(v[np.unique(f_flat(f))][:, 1].max()); self.E = float(eye_y)
        self.T = self.top; self.tree = BVHTree.FromObject(bodyobj, bpy.context.evaluated_depsgraph_get())
        tris = []
        for fc in f:
            tris.append([fc[0], fc[1], fc[2]]);
            if len(fc) == 4: tris.append([fc[0], fc[2], fc[3]])
        self.tris = np.array(tris)
        s = (abs(v[:, 0]) < .3) & (v[:, 2] > 1.0) & (v[:, 1] > 5.2) & (v[:, 1] < self.E - .5)
        self.chin = float(v[s][:, 1].min()) if s.any() else eye_y - 1.0; self.center = np.array([0, (self.E + self.T) / 2 - .15, .30])
    def snap(self, p, push=.0):
        hit = self.tree.find_nearest(Vector(p))
        if hit[0] is None: return p, 1e9, np.array([0, 1, 0.])
        loc = np.array(hit[0]); n = np.array(hit[1]); d = np.linalg.norm(p - loc)
        inside = np.dot(p - loc, n) < 0
        return loc, (-d if inside else d), n
    def normals(self):
        v = self.v; t = self.tris; n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); return unit(n)

def hairline(h, x, y, z, hl_front=.56, side_drop=.30, nape=1.5, ears=.0):
    """True where (x,y,z) lies on the scalp region; hl_front: fraction of eye-to-top height where the front hairline sits"""
    fr = np.clip((z - .35) / 1.0, 0, 1); s = np.clip((np.abs(x) - .35) / .6, 0, 1)
    front = h.E + (h.T - h.E) * (hl_front - side_drop * s)
    back = h.E - nape + (h.T - h.E) * .0
    w = (1 - fr) ** 1.4
    hl = front * (1 - w) + back * w
    ear = (np.abs(x) > .72) & (z > -.35) & (z < 1.05) & (y < h.E + .45) & (y > h.E - 1.2)   # leave the ears bare
    return (y > hl) & (np.abs(x) < .93 - ears) & ~(ear & (ears >= 0))

def sample_scalp(h, rng, n, region):
    v = h.v; t = h.tris; a = v[t[:, 0]]; b = v[t[:, 1]]; c = v[t[:, 2]]
    cen = (a + b + c) / 3; ok = region(cen[:, 0], cen[:, 1], cen[:, 2]) & (h.normals()[:, 2] > -2)
    ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2 * ok; idx = rng.choice(len(t), size=n, p=ar / ar.sum())
    r1 = rng.random(n); r2 = rng.random(n); sq = np.sqrt(r1); u = 1 - sq; w = sq * (1 - r2); q = sq * r2
    P = a[idx] * u[:, None] + b[idx] * w[:, None] + c[idx] * q[:, None]
    N = h.normals()[idx]; keep = region(P[:, 0], P[:, 1], P[:, 2])
    return P[keep], N[keep]

def grow(h, P, N, F, L, rng, steps=9, grav=.0, wave=.0, lay=.5, lift=.0, hug=.85, out=.10, maxd=.5, curl=.0):
    """march strands from roots P (normals N): they lie along the scalp flow F, then fall under gravity after the fraction `lay` of their length
    (per strand when lay is an array); strands are kept inside a shell of thickness maxd around the head and body so volume stays believable"""
    n = len(P); res = np.zeros((n, steps + 1, 3)); res[:, 0] = P
    lay = np.broadcast_to(np.asarray(lay, dtype=float), (n,))
    key = np.floor(P / .22).astype(int); cid = (key[:, 0] * 73856093 ^ key[:, 1] * 19349663 ^ key[:, 2] * 83492791) % 1000003
    clump = np.stack([np.sin(cid * 12.9898), np.sin(cid * 78.233), np.sin(cid * 37.719)], 1) * .03
    F = unit(F + rng.normal(size=F.shape) * (.16 if grav < .5 else .06))
    d = unit(F * .85 + N * .15 + np.array([0, lift, 0]))
    ph = rng.random(n) * 6.28; fr = .6 + rng.random(n) * .8; down = np.array([0, -1.0, -.22 * (grav > .5)])
    for k in range(1, steps + 1):
        t = k / steps; w = np.clip((t - lay) / (1 - lay + 1e-6), 0, 1); w = (w * w * (3 - 2 * w))[:, None]
        ds = (L / steps)[:, None]
        tgt = F * (1 - w * grav) + down * (w * grav)
        tgt = tgt + wave * np.stack([np.sin(ph + k * fr), np.cos(ph * 1.7 + k * fr) * .4, np.sin(ph * .6 + k * fr * .8)], 1) * (.4 + w)
        d = unit(d * (.55 - .3 * w) + unit(tgt) * (.45 + .3 * w))
        p = res[:, k - 1] + d * ds
        for i in range(n):
            loc, sd, nn = h.snap(p[i])
            if sd < .02:
                p[i] = loc + nn * (.02 + 1e-3); d[i] = unit(d[i] - nn * min(0, np.dot(d[i], nn)) * 1.2 + nn * out)
            elif sd > maxd:
                p[i] = loc + (p[i] - loc) / sd * maxd; d[i] = unit(d[i] * .5 + down * .5 * (grav > .5))
            if sd < .06 and t < lay[i] + .2: d[i] = unit(d[i] - nn * np.dot(d[i], nn) * hug)
        if curl:
            u = unit(np.cross(d, np.array([0, 0, 1.0]) + rng.normal(size=3) * 0)); v2 = unit(np.cross(d, u)); a_ = ph + k * 2.4
            p = p + (u * np.cos(a_)[:, None] + v2 * np.sin(a_)[:, None]) * curl * (.5 + t)
        res[:, k] = p + clump * t * (1 - w[:, 0] * .3)[:, None]
    return res

def add_curves(name, strands, radius, mat, jitter_color=None):
    n, m, _ = strands.shape
    cu = bpy.data.hair_curves.new(name); cu.add_curves([m] * n)
    cu.position_data.foreach_set("vector", strands.reshape(-1).astype(np.float32).tolist())
    rad = np.tile(np.linspace(1.0, .35, m), n) * radius
    cu.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", rad.astype(np.float32).tolist())
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); cu.materials.append(mat)
    return ob

def hair_material(color=(.12, .07, .04), gray=0.0, shine=.45):
    m = bpy.data.materials.new("hair"); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfHairPrincipled")
    b.parametrization = "COLOR"; b.inputs["Color"].default_value = list(color) + [1]; b.inputs["Radial Roughness"].default_value = .5; b.inputs["Roughness"].default_value = .38; b.inputs["Coat"].default_value = 0.0
    # strand-to-strand variation
    ri = nt.nodes.new("ShaderNodeHairInfo"); rr = nt.nodes.new("ShaderNodeMapRange"); rr.inputs[3].default_value = .6; rr.inputs[4].default_value = 1.5
    nt.links.new(ri.outputs["Random"], rr.inputs[0])
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1.0
    mx.inputs[6].default_value = list(color) + [1]; nt.links.new(rr.outputs[0], mx.inputs[7]) if False else None
    sc = nt.nodes.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; sc.inputs[0].default_value = tuple(color)
    nt.links.new(rr.outputs[0], sc.inputs["Scale"]); nt.links.new(sc.outputs[0], b.inputs["Color"])
    nt.links.new(b.outputs[0], out.inputs[0]); return m

# ---------------- styles (strand roots, flow and length by place) ----------------
def style_params(name):
    P = {
     "curly": dict(maxd=.46, hl=.60, L=(.62, .40), steps=7, density=3.4, flow="radial", dropside=.2, grav=.0, lay=1.0, curl=.035, lift=.3, hug=.2),
     "pixie": dict(maxd=.3, hl=.60, L=(.62, .16), steps=6, density=2.4, flow="side", dropside=.3, lift=.2, grav=.2, lay=.75),
     "wavy": dict(maxd=.34, hl=.54, L=(2.5, 2.5), steps=16, density=4.2, flow="fall", dropside=.15, grav=1.0, lay=.16, wave=.35),
     "crop": dict(maxd=.12, hl=.62, L=(.12, .09), steps=3, density=1.9, flow="radial", dropside=.2, grav=.05, lay=.9),
     "short": dict(maxd=.28, hl=.62, L=(.45, .22), steps=5, density=2.2, flow="radial", dropside=.25, grav=.12, lay=.8),
     "side": dict(maxd=.36, hl=.63, L=(.70, .22), steps=7, density=2.4, flow="side", dropside=.25, lift=.12, grav=.25, lay=.7),
     "comb": dict(maxd=.34, hl=.62, L=(.80, .24), steps=8, density=2.4, flow="back", dropside=.25, lift=.15, grav=.2, lay=.75),
     "bob": dict(maxd=.30, hl=.55, L=(1.5, 1.35), steps=11, density=4.0, flow="fall", dropside=.15, grav=1.0, lay=.14, wave=.05),
     "long": dict(maxd=.30, hl=.54, L=(3.1, 3.1), steps=16, density=4.2, flow="fall", dropside=.15, grav=1.0, lay=.16, wave=.1),
    }
    return P[name]

def flow_field(h, P, N, kind, part=1.0):
    """unit growth direction at roots"""
    c = h.center; crown = np.array([0.0, h.T - .15, -.15]); n = len(P)
    rad = unit(P - c)                                    # radiating from the head centre
    if kind == "radial":                                 # from the crown outwards, forward on the forehead
        d = unit(P - crown); d[:, 1] -= .15; return unit(d)
    if kind == "side":                                   # side part: sweep over to the other side, slightly back
        sw = np.stack([np.full(n, -part), np.zeros(n), np.full(n, -.25)], 1) * 0 + np.stack([part * np.clip((P[:, 0] + .45 * part) , -.2, 1) * 0 + part * .7, -np.ones(n) * .15, np.full(n, -.35)], 1)
        base = unit(P - crown); base[:, 1] -= .1
        front = np.clip((P[:, 2] - .5) / .9, 0, 1)[:, None]
        sw2 = np.stack([-np.sign(P[:, 0] + .0001 - part * .22) * 0 + part * .8, np.zeros(n) - .05, np.full(n, -.1)], 1)
        return unit(base * (1 - front * .65) + sw2 * front * 1.2)
    if kind == "back":                                   # combed back from the forehead
        base = unit(P - crown); base[:, 1] -= .05
        back = np.stack([np.zeros(n), np.full(n, .25), np.full(n, -1.0)], 1)
        front = np.clip((P[:, 2] - .2) / 1.0, 0, 1)[:, None]
        return unit(base * (1 - front * .8) + back * front * 1.3)
    if kind == "fall":                                   # long hair: parted, combed back over the head, falling beside the face and behind the ears
        sx = np.sign(P[:, 0] + part * .12); ws = np.clip((np.abs(P[:, 0]) - .45) / .4, 0, 1)[:, None]
        topf = np.stack([sx * .35, np.full(n, .12), np.full(n, -.9)], 1); sidef = np.stack([sx * .25, np.full(n, -.9), np.full(n, -.2)], 1)
        return unit(topf * (1 - ws) + sidef * ws)
    return unit(rad)

def make_hair(h, kind, rng, color, part=1.0, gray=0.0, scale=1.0):
    st = style_params(kind)
    region = lambda x, y, z: hairline(h, x, y, z, hl_front=st["hl"], side_drop=st["dropside"], nape=1.25 if kind in ("bob", "long", "wavy") else 1.05 if kind in ("short", "side", "comb") else .75)
    area_n = int(st["density"] * 11000 * scale)
    P, N = sample_scalp(h, rng, area_n, region)
    F = flow_field(h, P, N, st["flow"], part)
    top = (P[:, 1] - h.E) / (h.T - h.E)
    L0 = st["L"][0]; L1 = st["L"][1]
    # length: longest on top/front, shorter at the sides and nape
    k = np.clip((P[:, 1] - (h.E + .2)) / ((h.T - h.E) * .9), 0, 1)
    L = (L1 + (L0 - L1) * k) * (.78 + .44 * rng.random(len(P)))
    if kind in ("bob", "long"): L = np.full(len(P), L0) * (.93 + .12 * rng.random(len(P)))
    frn = np.clip((P[:, 2] - .3) / .9, 0, 1); lay = st.get("lay", .5) + (.36 * frn if st.get("flow") == "fall" else 0)
    S = grow(h, P, N, F, L, rng, steps=st["steps"], grav=st.get("grav", 0), wave=st.get("wave", 0), lay=lay, lift=st.get("lift", 0), hug=st.get("hug", .85), maxd=st.get("maxd", .5), curl=st.get("curl", 0))
    front = (S[:, :, 2] > .38) & (np.abs(S[:, :, 0]) < .8) & (S[:, :, 1] < h.yn + .55)
    return S[~front.any(axis=1)]

def make_brows(h, rng, density=900, thick=1.0, shape=0.0, color=(.1, .06, .03)):
    """eyebrow strands: short hairs lying along the brow arch; positions read from the eye landmarks"""
    out = []
    for side in (-1, 1):
        for i in range(density // 2):
            u = rng.random()                              # 0 inner .. 1 outer
            x = side * (.20 + .55 * u); y = h.E + .20 + .12 * math.sin(u * 3.1) * .8 - .06 * u * 0 + shape * .05 * u + .0
            p = np.array([x, y + (rng.random() - .5) * .10 * thick, 1.25])
            loc, sd, nn = h.snap(p + np.array([0, 0, .5]))
            d = unit(np.array([side * (1 - .25 * u), .22 * (1 - u) * 1 - .12 * u, .2])); L = .16 * (1 - .3 * u) * (.7 + .5 * rng.random())
            pts = [loc + nn * .005]
            for k in range(3): pts.append(pts[-1] + (d * (.5 + .5 * rng.random() * .0) + nn * .08) * L / 3)
            out.append(np.array(pts))
    return np.array(out)

def facial_hair(h, v, mouth_y, kind, rng, density=1.0):
    """strands on the lower face: kind in stubble, moustache, goatee, short, full"""
    chin = h.chin + .02; my = mouth_y
    def region(x, y, z):
        ax = np.abs(x)
        if kind == "moustache": return (z > .9) & (y > my + .04) & (y < my + .28) & (ax < .46)
        if kind == "goatee": return (z > .9) & (y < my - .06) & (y > chin - .05) & (ax < .28 + .05 * (y - chin)) | ((z > .9) & (y > my + .04) & (y < my + .26) & (ax < .45))
        if kind == "stubble": return (z > .0) & (y < my + .26) & (y > chin - .1) & (ax < 1.0 - np.clip((y - my) * 1.0, 0, .3)) & ~((y > my - .1) & (y < my + .06) & (ax < .32)) & (ax > .0)
        base = (z > -.1) & (y < my + .30) & (y > chin - .12) & (ax < .98) & ~((y > my - .12) & (y < my + .04) & (ax < .34) & (z > .9))
        return base if kind in ("short", "full") else base
    nroot = int({"stubble": 22000, "moustache": 5000, "goatee": 8000, "short": 24000, "full": 30000}[kind] * density)
    P, N = sample_scalp(h, rng, nroot, region)
    if len(P) == 0: return None
    L = {"stubble": .022, "moustache": .13, "goatee": .22, "short": .12, "full": .34}[kind] * (.7 + .6 * rng.random(len(P)))
    F = np.stack([np.sign(P[:, 0]) * .12 * (P[:, 1] > my), np.full(len(P), -1.0), np.full(len(P), .10)], 1) + N * .35
    if kind == "moustache": F = np.stack([np.sign(P[:, 0]) * .55, np.full(len(P), -.6), np.full(len(P), .25)], 1)
    return grow(h, P, N, unit(F), L, rng, steps=3 if kind in ("stubble", "short", "moustache") else 6, grav=.35 if kind == "full" else .15, lay=.2, hug=.5, maxd=.35 if kind == "full" else .18)
