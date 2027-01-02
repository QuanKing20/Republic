"""Federalis portrait renderer. Usage: blender-python portrait.py specs.json outdir
Everything is generated from CC0 MakeHuman data (base mesh, targets, eye/lash helpers, UV masks) plus procedural materials,
hair, clothing and lighting written for this project. Output: transparent-background PNGs, one per spec."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, bmesh
from mathutils import Vector
import scene as S, mh, hair as H
from mathutils.bvhtree import BVHTree

MPFB = os.environ.get("MPFB_DATA", "/home/user/makehumancommunity/mpfb2/src/mpfb/data")
VG = None
def vgroup(name):
    global VG
    if VG is None: VG = json.load(open(os.path.join(MPFB, "mesh_metadata", "basemesh_vertex_groups.json")))
    out = []
    for a in VG[name]:
        if isinstance(a, list): out += list(range(a[0], a[1] + 1))
        else: out.append(a)
    return out
def joint(v, name): return v[vgroup(name)].mean(0)

# ---- expressions: MakeHuman FACS-like units, scaled (the units come in per-ethnicity folders; the caucasian set is used as is)
EXPR = {
  "neutral": {},
  "smile": {"mouth-corner-puller": .75, "mouth-upward-retraction": .25, "eye-left-slit": .25, "eye-right-slit": .25, "mouth-elevation": .1},
  "warm": {"mouth-corner-puller": .35, "eye-left-slit": .12, "eye-right-slit": .12},
  "stern": {"eyebrows-left-down": .55, "eyebrows-right-down": .55, "mouth-compression": .5, "mouth-depression-retraction": .12},
  "concern": {"eyebrows-left-inner-up": .6, "eyebrows-right-inner-up": .6, "mouth-depression": .25},
  "alert": {"eyebrows-left-up": .4, "eyebrows-right-up": .4, "eye-left-opened-up": .3, "eye-right-opened-up": .3},
}
def expr_weights(name, scale=1.0):
    w = {}
    for k, val in EXPR.get(name, {}).items():
        for eth in ("caucasian",):
            w["expression/units/%s/%s.target" % (eth, k)] = val * scale
    return w

def build(spec):
    race = tuple(spec.get("race", (0, 0, 1)))
    w = mh.macro_weights(spec.get("g", .5), spec.get("age", .5), spec.get("mus", .5), spec.get("wt", .5), race)
    for grp, nm, val in spec.get("mods", []):
        w.update(mh.modifier(grp, nm, val))
        if nm.startswith("l-"): w.update(mh.modifier(grp, "r-" + nm[2:], val))      # faces stay symmetric
    w.update(expr_weights(spec.get("expr", "neutral"), spec.get("exs", 1.0)))
    base, f, vt, ft = mh.load_base()
    return mh.build(w, base), f, vt, ft

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.hair_curves, bpy.data.lights, bpy.data.cameras, bpy.data.images, bpy.data.worlds):
        for x in list(coll):
            if x.users == 0: coll.remove(x)

def img(path, nt, cs="Non-Color"):
    n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(path, check_existing=True); n.image.colorspace_settings.name = cs; n.extension = "EXTEND"; return n

def skin_mat(spec):
    t = spec.get("tone", .2); age = spec.get("age", .5); a_n = max(0, (age - .5) / .5)
    m = bpy.data.materials.new("skin"); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    rgb = S.skin_rgb(t, spec.get("red", .5)); tc = nt.nodes.new("ShaderNodeTexCoord"); uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UV"
    mp = nt.nodes.new("ShaderNodeMapping")
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    def tex(name): n = img(os.path.join(MPFB, "textures", name), nt); nt.links.new(uv.outputs[0], n.inputs[0]); return n
    lips, ears, lids, face = tex("mpfb_lips.jpg"), tex("mpfb_ears.jpg"), tex("mpfb_eyelids.jpg"), tex("mpfb_face.jpg")
    n1 = nt.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 2.4; n1.inputs["Detail"].default_value = 7; n1.inputs["Roughness"].default_value = .62
    nt.links.new(mp.outputs[0], n1.inputs["Vector"])
    c0 = nt.nodes.new("ShaderNodeMix"); c0.data_type = "RGBA"; c0.inputs[6].default_value = list(rgb) + [1]
    c0.inputs[7].default_value = [min(1, rgb[0] * 1.15), rgb[1] * .86, rgb[2] * .8, 1]; nt.links.new(n1.outputs["Fac"], c0.inputs[0])
    def over(prev, mask, col, k):
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[7].default_value = col + [1]
        mm = nt.nodes.new("ShaderNodeMath"); mm.operation = "MULTIPLY"; mm.inputs[1].default_value = k; nt.links.new(mask.outputs["Color"], mm.inputs[0])
        nt.links.new(mm.outputs[0], mx.inputs[0]); nt.links.new(prev.outputs[2], mx.inputs[6]); return mx
    lipc = [min(1, rgb[0] * .96), rgb[1] * (.62 - .12 * t), rgb[2] * (.62 - .1 * t)]
    c1 = over(c0, lips, lipc, spec.get("lipk", .85)); c2 = over(c1, ears, [min(1, rgb[0] * 1.15), rgb[1] * .72, rgb[2] * .66], .55)
    c3 = over(c2, lids, [rgb[0] * .9, rgb[1] * .72, rgb[2] * .72], .5)
    c4 = over(c3, face, [min(1, rgb[0] * 1.12), rgb[1] * .8, rgb[2] * .76], .35 * (spec.get("flush", .4)))
    nt.links.new(c4.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .55 - .2 * spec.get("oily", .35)
    b.inputs["Subsurface Weight"].default_value = .75 if t < .5 else .5; b.inputs["Subsurface Radius"].default_value = (1.0, .35, .18); b.inputs["Subsurface Scale"].default_value = .05
    b.inputs["Specular IOR Level"].default_value = .45
    # pores / fine skin: voronoi + noise bump, stronger with age
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 520; n2.inputs["Detail"].default_value = 2; n2.inputs["Roughness"].default_value = .75
    vor = nt.nodes.new("ShaderNodeTexVoronoi"); vor.inputs["Scale"].default_value = 330; vor.feature = "DISTANCE_TO_EDGE"
    nt.links.new(mp.outputs[0], n2.inputs["Vector"]); nt.links.new(mp.outputs[0], vor.inputs["Vector"])
    mb = nt.nodes.new("ShaderNodeMix"); mb.data_type = "FLOAT"; mb.inputs[0].default_value = .5; nt.links.new(n2.outputs["Fac"], mb.inputs[2]); nt.links.new(vor.outputs["Distance"], mb.inputs[3])
    # age lines: low-frequency stretched wave bump (forehead, crow's feet area) grows with age
    wv = nt.nodes.new("ShaderNodeTexWave"); wv.wave_type = "BANDS"; wv.bands_direction = "Y"; wv.inputs["Scale"].default_value = 11; wv.inputs["Distortion"].default_value = 5; wv.inputs["Detail"].default_value = 2
    nt.links.new(mp.outputs[0], wv.inputs["Vector"])
    ag = nt.nodes.new("ShaderNodeMix"); ag.data_type = "FLOAT"; ag.inputs[0].default_value = min(.55, .1 + .5 * a_n * spec.get("wrinkle", 1)); nt.links.new(mb.outputs[0], ag.inputs[2]); nt.links.new(wv.outputs["Fac"], ag.inputs[3])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .28 + .3 * a_n; bump.inputs["Distance"].default_value = .0025
    nt.links.new(ag.outputs[0], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"]); return m

def fabric_mat(color, rough=.7, weave=1.0, sheen=.4):
    m = bpy.data.materials.new("fabric"); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = list(color) + [1]
    b.inputs["Roughness"].default_value = rough; b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Sheen Roughness"].default_value = .5
    tc = nt.nodes.new("ShaderNodeTexCoord"); br = nt.nodes.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 160 * weave; br.inputs["Mortar Size"].default_value = .12; br.inputs["Brick Width"].default_value = .5; br.inputs["Row Height"].default_value = .25
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"]); bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .15; bp.inputs["Distance"].default_value = .004
    nt.links.new(br.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0]); return m

def srgb(c): return tuple(((x / 255) / 12.92 if x / 255 <= .04045 else ((x / 255 + .055) / 1.055) ** 2.4) for x in c)

def vnormals(v, f):
    n = np.zeros_like(v)
    for fc in f:
        a, b, c = v[fc[0]], v[fc[1]], v[fc[2]]; nn = np.cross(b - a, c - a)
        for i in fc: n[i] += nn
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)

def submesh(name, v, f, sel, offset=None, nrm=None, uvs=None):
    """new mesh from faces in sel, optionally pushed along vertex normals by offset (scalar or per-vertex)"""
    faces = [f[i] for i in sel]; used = sorted(set(i for fc in faces for i in fc)); mp = {o: n for n, o in enumerate(used)}
    P = v[used].copy()
    if offset is not None: P = P + nrm[used] * (offset[used][:, None] if isinstance(offset, np.ndarray) else offset)
    return S.mesh_from(name, P, [[mp[i] for i in fc] for fc in faces])

def bool_diff(ob, cutter):
    m = ob.modifiers.new("b", "BOOLEAN"); m.object = cutter; m.operation = "DIFFERENCE"; m.solver = "EXACT"
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier=m.name)

def prism(name, pts, z0, z1):
    n = len(pts); v = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    ob = S.mesh_from(name, np.array(v), f); ob.hide_render = True; fix_normals(ob); return ob

def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()

def ellipse_cyl(name, cx, cz, rx, rz, y0, y1, n=40):
    v = []; 
    for yy in (y0, y1):
        for i in range(n): a = 2 * math.pi * i / n; v.append((cx * 0 + rx * math.cos(a), yy, cz + rz * math.sin(a)))
    f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    ob = S.mesh_from(name, np.array(v), f); ob.hide_render = True; fix_normals(ob); return ob

def ribbon(h, edge_pts, widths, off, name, mat, trees=None):
    """a surface strip laid on the chest: edge_pts (x,y) polyline with per-point (x offsets lo, hi); z by ray cast onto the body"""
    rows = len(edge_pts); cols = 6; verts = []; faces = []
    for r, (x, y) in enumerate(edge_pts):
        lo, hi = widths[r]
        for c in range(cols):
            xx = x + lo + (hi - lo) * c / (cols - 1)
            zs = [t.ray_cast(Vector((xx, y, 9.0)), Vector((0, 0, -1)))[0] for t in (trees or [h.tree])]; zs = [q.z for q in zs if q is not None]; z = max(zs) if zs else .8
            verts.append((xx, y, z + off))
    for r in range(rows - 1):
        for c in range(cols - 1): faces.append([r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c])
    ob = S.mesh_from(name, np.array(verts), faces); ob.data.materials.append(mat); return ob

def make_clothes(v, f, spec, body, h):
    """jacket (offset shell, boolean-cut neckline and V), shirt chest and collar, lapels and tie, laid on the body surface"""
    nrm = vnormals(v, f); fc = np.array([v[x].mean(0) for x in f]); out = []
    fem = spec.get("g", .5) < .45; yn = float(h.yn); ease = spec.get("ease", .11) + (.025 if fem else 0)
    shoulder = np.clip(np.abs(fc[:, 0]) / 2.0, 0, 1); top = yn + .10 + .35 * shoulder
    base = (fc[:, 1] < top) & (fc[:, 1] > yn - 4.4) & (np.abs(fc[:, 0]) < 4.6)
    jsel = np.where(base)[0].tolist()
    jc = srgb(spec.get("jacket", (34, 38, 52))); shirt_c = srgb(spec.get("shirt", (238, 240, 244)))
    jacket = submesh("jacket", v, f, jsel, offset=ease, nrm=nrm)
    sm0 = jacket.modifiers.new("sm0", "SMOOTH"); sm0.factor = .9; sm0.iterations = 14 if spec.get("g", .5) >= .45 else 40
    bpy.context.view_layer.objects.active = jacket; bpy.ops.object.modifier_apply(modifier=sm0.name)
    for vt_ in jacket.data.vertices:                      # smoothing can sink the cloth into the body: lift it back out
        loc, sd, nn = h.snap(np.array(vt_.co))
        if sd < ease * .55: vt_.co = Vector(loc + nn * ease * .6)
    sol = jacket.modifiers.new("s", "SOLIDIFY"); sol.thickness = .05; sol.offset = -1
    bpy.context.view_layer.objects.active = jacket; bpy.ops.object.modifier_apply(modifier=sol.name)
    ya = yn - (1.55 if not fem else 1.25); wt = 1.0 if not fem else 1.1
    vcut = prism("vcut", [(0, ya), (-wt * 1.15, yn + .85), (wt * 1.15, yn + .85)], .2, 4.0)
    ncut = ellipse_cyl("ncut", 0, .15, .78, .62, yn - .6, yn + 1.6)
    bool_diff(jacket, vcut); bool_diff(jacket, ncut)
    if len(jacket.data.polygons) < 200:                      # an exact boolean can fail on a self-touching shell: retry with the fast solver
        bpy.data.objects.remove(jacket, do_unlink=True); jacket = submesh("jacket", v, f, jsel, offset=ease + .02, nrm=nrm)
        sol = jacket.modifiers.new("s", "SOLIDIFY"); sol.thickness = .05; sol.offset = -1; bpy.context.view_layer.objects.active = jacket; bpy.ops.object.modifier_apply(modifier=sol.name)
        for cut in (vcut, ncut):
            m = jacket.modifiers.new("b", "BOOLEAN"); m.object = cut; m.operation = "DIFFERENCE"; m.solver = "MANIFOLD"; bpy.ops.object.modifier_apply(modifier=m.name)
    jacket.data.materials.clear(); jm = fabric_mat(jc, .72, 1.0); jacket.data.materials.append(jm)
    for p in jacket.data.polygons: p.use_smooth = True; p.material_index = 0
    sm = jacket.modifiers.new("sub", "SUBSURF"); sm.levels = 1; sm.render_levels = 1
    out.append(jacket)
    # shirt under the opening (slightly oversized so the jacket edge covers its rim)
    vw = np.clip((fc[:, 1] - ya) / (yn + .85 - ya), 0, 1) * wt * 1.15 + .25
    ssel = np.where(base & (fc[:, 2] > -.2) & (np.abs(fc[:, 0]) < vw) & (fc[:, 1] > ya - .25))[0].tolist()
    sh = submesh("shirt", v, f, ssel, offset=.04, nrm=nrm); sh.data.materials.append(fabric_mat(shirt_c, .55, 1.4, .2)); out.append(sh)
    # collar: a ring grown around the neck by ray casting inwards
    rows = 5; cols = 56; verts = []; faces = []
    for r in range(rows):
        yy = yn - .12 + .30 * r / (rows - 1)
        for c in range(cols):
            a = 2 * math.pi * c / cols; d = Vector((math.cos(a), 0, math.sin(a)))
            o = Vector((0, yy, .15)) + d * 3.0; hit = h.tree.ray_cast(o, -d)
            q = hit[0] if hit[0] is not None else Vector((0, yy, .15)) + d * .5
            verts.append(tuple(q + d * (.075 + .03 * (r / (rows - 1)))))
    for r in range(rows - 1):
        for c in range(cols): faces.append([r * cols + c, r * cols + (c + 1) % cols, (r + 1) * cols + (c + 1) % cols, (r + 1) * cols + c])
    cl = S.mesh_from("collar", np.array(verts), faces); cl.data.materials.append(fabric_mat(shirt_c, .55, 1.4, .2)); out.append(cl)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    trees = [h.tree, BVHTree.FromObject(sh, dg)] + ([BVHTree.FromObject(jacket, dg)] if len(jacket.data.polygons) else [])
    # lapels: strips along the V edge
    lapm = fabric_mat(tuple(min(1, c * 1.2) for c in jc), .6, .8)
    n = 14
    for sgn in (-1, 1):
        pts = []; wd = []
        for i in range(n):
            u = i / (n - 1); y = yn - .12 - u * (yn - .12 - ya - .45); x = sgn * (y - ya) / (yn + .85 - ya) * wt * 1.15
            wid = .10 + .40 * math.sin(min(1, u * 1.1) * math.pi * .75) ** .9
            pts.append((x, y)); wd.append((0, wid) if sgn > 0 else (-wid, 0))
        out.append(ribbon(h, pts, wd, .035, "lapel%d" % sgn, lapm, trees))
    if spec.get("tie") is not None:
        tcm = fabric_mat(srgb(spec["tie"]), .45, 2.0, .5); rows = 22
        pts = [(0, yn + .05 - (yn + .05 - (ya - .7)) * r / (rows - 1)) for r in range(rows)]
        wds = []
        for r in range(rows):
            u = r / (rows - 1); w = .13 if u < .09 else (.10 if u < .14 else .12 + .17 * min(1, (u - .14) * 3)); wds.append((-w, w))
        out.append(ribbon(h, pts, wds, .03, "tie", tcm, trees))
    return out

def tube(name, path, r, mat, sides=8):
    path = np.asarray(path, float); n = len(path); verts = []; faces = []
    for i in range(n):
        t = path[min(i + 1, n - 1)] - path[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-9
        a = np.cross(t, [0, 0, 1.0]); a = a / (np.linalg.norm(a) + 1e-9) if np.linalg.norm(a) > 1e-6 else np.array([1.0, 0, 0]); b = np.cross(t, a)
        for k in range(sides): ang = 2 * math.pi * k / sides; verts.append(path[i] + (a * math.cos(ang) + b * math.sin(ang)) * r)
    for i in range(n - 1):
        for k in range(sides): faces.append([i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k])
    ob = S.mesh_from(name, np.array(verts), faces); ob.data.materials.append(mat)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def glasses(h, v, kind, ear_x, spec):
    """frames in front of the eyes: kind round, rect or half"""
    mat = bpy.data.materials.new("frame"); mat.use_nodes = True; b = mat.node_tree.nodes["Principled BSDF"]
    col = srgb(spec.get("frame", (30, 28, 30))); b.inputs["Base Color"].default_value = list(col) + [1]; b.inputs["Metallic"].default_value = .6 if spec.get("metal") else 0; b.inputs["Roughness"].default_value = .3
    E = h.E; ex = .265; ez = float(v[:, 2][np.abs(v[:, 1] - E) < .1].max()) if False else 1.62
    # frame radius and shape
    rx, ry, pw = {"round": (.235, .235, 2.0), "rect": (.255, .185, 5.0), "half": (.26, .18, 4.0)}[kind]
    out = []
    pts = []
    for i in range(49):
        a = 2 * math.pi * i / 48; c, sn = math.cos(a), math.sin(a)
        x = rx * np.sign(c) * abs(c) ** (2 / pw); y = ry * np.sign(sn) * abs(sn) ** (2 / pw); pts.append((x, y))
    for sgn in (-1, 1):
        path = [(sgn * ex + x, E + .02 + y, ez + .09) for x, y in pts]
        # a ray cast puts the frame just in front of the face
        P = []
        for x, y, z in path:
            hit = h.tree.ray_cast(Vector((x, y, 8.0)), Vector((0, 0, -1))); P.append((x, y, (hit[0].z + .07) if hit[0] is not None else z))
        out.append(tube("rim", P, .016, mat))
        # temple arm toward the ear
        x0 = sgn * (ex + rx); z0 = P[0 if sgn > 0 else 24][2] if False else ez
        hit = h.tree.ray_cast(Vector((x0, E + .02, 8.0)), Vector((0, 0, -1))); z0 = (hit[0].z + .07) if hit[0] is not None else z0
        arm = [(x0, E + .06, z0), (sgn * (ear_x + .08), E + .08, z0 - .55), (sgn * (ear_x + .08), E + .02, .30)]
        out.append(tube("arm", [tuple(np.array(arm[0]) * (1 - t) ** 2 + 2 * (1 - t) * t * np.array(arm[1]) + t * t * np.array(arm[2])) for t in np.linspace(0, 1, 12)], .012, mat))
    hit = h.tree.ray_cast(Vector((0, E + .07, 8.0)), Vector((0, 0, -1))); zb = (hit[0].z + .06) if hit[0] is not None else 1.6
    out.append(tube("bridge", [(-ex + rx - .02, E + .06, zb), (0, E + .1, zb + .04), (ex - rx + .02, E + .06, zb)], .014, mat)); return out

def lip_mask_y(v):
    ys = [np.median(v[mh.target("mouth/mouth-%slip-volume-incr.target" % w)[0]][:, 1]) for w in ("upper", "lower")]; return float(np.mean(ys))

def lashes(v, rng, color_mat, strength=1.0):
    objs = []
    for side in ("l", "r"):
        A = joint(v, "joint-%s-upperlid" % side); 
        g1 = v[vgroup("helper-%s-eyelashes-1" % side)]; g2 = v[vgroup("helper-%s-eyelashes-2" % side)]
        up = g1 if g1[:, 1].mean() > g2[:, 1].mean() else g2
        up = up[np.argsort(up[:, 0])]; sgn = 1 if side == "l" else -1
        S_ = []
        for i in range(int(46 * strength)):
            u = i / (46 * strength - 1); k = u * (len(up) - 1); a = int(min(len(up) - 2, k)); p = up[a] * (1 - (k - a)) + up[a + 1] * (k - a)
            tilt = (u - .5) * sgn * .9
            d = np.array([tilt * .35, .55, .7]); d /= np.linalg.norm(d)
            L = (.075 + .035 * math.sin(u * 3.14)) * (.8 + .4 * rng.random())
            pts = [p + np.array([0, .004, .012])]
            for j in range(1, 4):
                dd = d + np.array([0, .25 * j / 3, .1 * j / 3]); pts.append(pts[-1] + dd / np.linalg.norm(dd) * L / 3)
            S_.append(np.array(pts))
        objs.append(np.array(S_))
    return np.concatenate(objs)

def setup_camera(sc, h, spec):
    top = h.T; chin = h.chin; Hh = top - chin
    fh = Hh * spec.get("frame", 1.75)                      # visible height in dm
    yc = top + Hh * .09 - fh / 2
    cam = bpy.data.cameras.new("c"); cam.lens = 120; cam.sensor_width = 36; cam.sensor_fit = "HORIZONTAL"
    # view height = fh at distance d: for horizontal sensor fit, width W = 36*d/lens, height = W * ry/rx
    rx, ry = sc.render.resolution_x, sc.render.resolution_y; W = fh * rx / ry; d = W * cam.lens / 36
    co = bpy.data.objects.new("cam", cam); bpy.context.collection.objects.link(co); sc.camera = co
    yaw = spec.get("yaw", 0.0) * math.pi / 180
    tgt = Vector((0, yc, .5)); co.location = (d * math.sin(yaw), yc, .5 + d * math.cos(yaw)); co.rotation_euler = (tgt - co.location).to_track_quat("-Z", "Y").to_euler()
    return tgt, d

def light(tgt, loc, e, size, col=(1, 1, 1)):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = size; l.color = col
    o = bpy.data.objects.new("l", l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (tgt - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

HAIRC = {"black": (.012, .008, .006), "darkbrown": (.04, .02, .012), "brown": (.09, .045, .022), "auburn": (.12, .04, .02), "red": (.28, .08, .03),
         "blond": (.42, .27, .12), "gray": (.34, .33, .32), "white": (.62, .62, .6), "silver": (.46, .46, .47)}

def render_spec(spec, path, sc):
    clear(); rng = np.random.default_rng(spec.get("seed", 1))
    v, f, vt, ft = build(spec)
    body = S.mesh_from("body", v, f, vt, ft); body.data.materials.append(skin_mat(spec))
    iris = spec.get("iris", (.18, .10, .05)); eyes = S.add_eyes(v, iris)
    bpy.context.view_layer.update()
    E = float(np.mean([o.location[1] for o in eyes])); eye = np.array([0, E, 0])
    h = H.Head(v, f, E, body); hh = h.T - E; h.chin = E - .95 * hh - .22; h.yn = E - 1.1 * hh
    hc = HAIRC.get(spec.get("hair_color", "brown"), spec.get("hair_color"))
    if isinstance(hc, str): hc = HAIRC["brown"]
    gray = spec.get("gray", 0.0); hc = tuple(c * (1 - gray) + HAIRC["gray"][i] * gray for i, c in enumerate(hc))
    hm = H.hair_material(hc)
    st = spec.get("hair", "short")
    if st != "bald":
        S_ = H.make_hair(h, st, rng, hc, part=spec.get("part", 1.0), scale=spec.get("hair_scale", 1.0)); H.add_curves("hair", S_, .0042, hm)
    lipm = lip_mask_y(v)
    fh = spec.get("facial")
    if fh:
        FS = H.facial_hair(h, v, lipm, fh, rng, spec.get("fdens", 1.0))
        if FS is not None: H.add_curves("beard", FS, .0042 if fh != "stubble" else .003, H.hair_material(tuple(c * (.5 if fh == "stubble" else .85) for c in hc)))
    if spec.get("glasses"): glasses(h, v, spec["glasses"], float(np.abs(v[(v[:, 1] > E - .2) & (v[:, 1] < E + .6)][:, 0]).max()), spec)
    H.add_curves("brow", H.make_brows(h, rng, density=int(1500 * spec.get("brow", 1.0)), thick=spec.get("brow", 1.0)), .0034, hm)
    H.add_curves("lash", lashes(v, rng, hm), .0016, H.hair_material((.012, .008, .006)))
    make_clothes(v, f, spec, body, h)
    sc.render.resolution_x = spec.get("w", 400); sc.render.resolution_y = spec.get("h", 500)
    tgt, d = setup_camera(sc, h, spec); E = eye[1]
    k = spec.get("key", 1.0)
    light(tgt, (9, E + 5, 16), 5200 * k, 9, (1, .95, .9)); light(tgt, (-10, E, 12), 1500, 12, (.88, .93, 1)); light(tgt, (-5, E + 6, -8), 2600, 7, (1, 1, 1)); light(tgt, (3, E - 6, 14), 450, 10, (1, .92, .85))
    wd = bpy.data.worlds.new("w"); wd.use_nodes = True; bg = wd.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.5, .52, .55, 1); bg.inputs[1].default_value = .45; sc.world = wd
    sc.render.filepath = path; sc.render.film_transparent = True; sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)

if __name__ == "__main__":
    specs = json.load(open(sys.argv[1])); outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
    only = sys.argv[3:] 
    sc = S.reset(); sc.cycles.samples = int(os.environ.get("SAMPLES", 48))
    for sp in specs:
        nm = sp.get("id", "x")
        if only and nm not in only: continue
        p = os.path.join(outdir, nm + ".png")
        if os.path.exists(p) and not os.environ.get("FORCE"): continue
        render_spec(sp, p, sc); print("done", nm, flush=True)
