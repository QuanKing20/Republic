"""Blender scene builder: MakeHuman head and shoulders -> Cycles portrait (run with the bpy wheel)."""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh, numpy as np
import mh
from mathutils import Vector, Matrix

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Filmic" if "Filmic" in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items.keys() else "AgX"
    return sc

def mesh_from(name, v, f, uv=None, ft=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], f); me.update()
    if uv is not None:
        u = me.uv_layers.new(name="UV"); k = 0
        for fi, face in enumerate(f):
            for j in range(len(face)): u.data[k].uv = tuple(uv[ft[fi][j]]); k += 1
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def skin_rgb(t, red=.5):
    """melanin t 0 (pale) .. 1 (deep); returns linear albedo"""
    pale = np.array([.80, .56, .44]); mid = np.array([.58, .37, .24]); deep = np.array([.24, .13, .085])
    c = pale + (mid - pale) * min(1, t * 2) if t < .5 else mid + (deep - mid) * (t - .5) * 2
    c = c * np.array([1 + .06 * red, 1 - .03 * red, 1 - .05 * red])
    return tuple(float(x) for x in c)

def node(nt, kind, **kw):
    n = nt.nodes.new(kind)
    for k, v in kw.items(): setattr(n, k, v)
    return n

def skin_material(rgb, oily=.35, age=.3, lipmask=None, flush=.3):
    m = bpy.data.materials.new("skin"); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = node(nt, "ShaderNodeOutputMaterial"); b = node(nt, "ShaderNodeBsdfPrincipled")
    tc = node(nt, "ShaderNodeTexCoord"); mp = node(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    # colour variation: low frequency blotches (freckles, redness), pores as bump
    n1 = node(nt, "ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 3.0; n1.inputs["Detail"].default_value = 6; n1.inputs["Roughness"].default_value = .6
    nt.links.new(mp.outputs[0], n1.inputs["Vector"])
    mix = node(nt, "ShaderNodeMix", data_type="RGBA"); mix.inputs[0].default_value = .22 + .12 * flush
    base = list(rgb) + [1]; warm = [min(1, rgb[0] * 1.18), rgb[1] * .85, rgb[2] * .8, 1]
    mix.inputs[6].default_value = base; mix.inputs[7].default_value = warm
    nt.links.new(n1.outputs["Fac"], mix.inputs[0])
    # lips: colour mask from vertex colour attribute "lip"
    lipc = node(nt, "ShaderNodeAttribute", attribute_name="lip"); 
    mix2 = node(nt, "ShaderNodeMix", data_type="RGBA"); mix2.inputs[7].default_value = [rgb[0] * .95, rgb[1] * .52, rgb[2] * .55, 1]
    nt.links.new(mix.outputs[2], mix2.inputs[6]); nt.links.new(lipc.outputs["Fac"], mix2.inputs[0])
    # eyebrow/stubble tint
    nt.links.new(mix2.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .62 - .25 * oily
    b.inputs["Subsurface Weight"].default_value = .55
    b.inputs["Subsurface Radius"].default_value = (1.0 * .3, .45 * .3, .22 * .3)
    b.inputs["Subsurface Scale"].default_value = .09
    for nm in ("Specular IOR Level",):
        if nm in b.inputs: b.inputs[nm].default_value = .5
    # pores + fine wrinkles bump
    n2 = node(nt, "ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 420; n2.inputs["Detail"].default_value = 3; n2.inputs["Roughness"].default_value = .7
    vor = node(nt, "ShaderNodeTexVoronoi"); vor.inputs["Scale"].default_value = 260; vor.feature = "DISTANCE_TO_EDGE"
    nt.links.new(mp.outputs[0], n2.inputs["Vector"]); nt.links.new(mp.outputs[0], vor.inputs["Vector"])
    mb = node(nt, "ShaderNodeMix", data_type="FLOAT"); mb.inputs[0].default_value = .45
    nt.links.new(n2.outputs["Fac"], mb.inputs[2]); nt.links.new(vor.outputs["Distance"], mb.inputs[3])
    bump = node(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = .22 + .25 * age; bump.inputs["Distance"].default_value = .002
    nt.links.new(mb.outputs[0], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"]); return m

def vgroup_indices(rels):
    s = set()
    for r in rels:
        t = mh.target(r)
        if t is not None: s.update(t[0].tolist())
    return s

def build_body(spec):
    base, f, vt, ft = mh.load_base()
    w = mh.macro_weights(spec.get("g", .5), spec.get("age", .5), spec.get("mus", .5), spec.get("wt", .5), tuple(spec.get("race", (.33, .33, .34))))
    for grp, nm, val in spec.get("mods", []):
        w.update(mh.modifier(grp, nm, val))
    v = mh.build(w, base)
    return base, v, f, vt, ft

def lip_mask(nv, v):
    """vertex mask for the lips: the lip-only MakeHuman target vertices inside a soft ellipse on the mouth line"""
    idx = set()
    import glob
    for pat in ("mouth-upperlip-*", "mouth-lowerlip-*", "mouth-cupidsbow-*"):
        for p in glob.glob(os.path.join(mh.MH, "targets", "mouth", pat)):
            t = mh.target("mouth/" + os.path.basename(p))
            if t is not None: idx.update(t[0].tolist())
    a = np.zeros(nv); ii = sorted(idx); P = v[ii]
    ys = [np.median(v[mh.target("mouth/mouth-%slip-volume-incr.target" % w)[0]][:, 1]) for w in ("upper", "lower")]; cy = float(np.mean(ys))
    d = np.sqrt((P[:, 0] / .62) ** 2 + ((P[:, 1] - cy) / .2) ** 2)
    a[ii] = np.clip((1.0 - d) / .35, 0, 1) * (P[:, 2] > v[ii][:, 2].min() + .0); return a

def eye_material(iris=(.25, .13, .05)):
    m = bpy.data.materials.new("eye"); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = node(nt, "ShaderNodeOutputMaterial"); b = node(nt, "ShaderNodeBsdfPrincipled")
    tc = node(nt, "ShaderNodeTexCoord"); sep = node(nt, "ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs[0])
    # angular distance from the forward (+Z) axis, in units of the eyeball radius
    def math(op, a=None, b=None, c=None):
        n = node(nt, "ShaderNodeMath"); n.operation = op
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: nt.links.new(x, n.inputs[i])
        return n.outputs[0]
    x2 = math("MULTIPLY", sep.outputs[0], sep.outputs[0]); y2 = math("MULTIPLY", sep.outputs[1], sep.outputs[1])
    rr = math("SQRT", math("ADD", x2, y2)); front = math("GREATER_THAN", sep.outputs[2], 0)
    r = math("DIVIDE", rr, 1.0, None)
    nz = node(nt, "ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 28; nz.inputs["Detail"].default_value = 4
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    # radius is scaled in by the caller (object scale), so Object coords are in eyeball radii
    irisw = math("MULTIPLY", math("SUBTRACT", 1, math("SMOOTH_MIN" if False else "MINIMUM", 1, math("MAXIMUM", 0, math("DIVIDE", math("SUBTRACT", r, .36), .04)))), front)
    pupil = math("SUBTRACT", 1, math("MINIMUM", 1, math("MAXIMUM", 0, math("DIVIDE", math("SUBTRACT", r, .14), .03))))
    ramp = node(nt, "ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color = (iris[0] * 1.8, iris[1] * 1.8, iris[2] * 1.8, 1); ramp.color_ramp.elements[1].color = (iris[0] * .45, iris[1] * .45, iris[2] * .45, 1)
    el = ramp.color_ramp.elements.new(.5); el.color = (iris[0] * 1.1, iris[1] * 1.1, iris[2] * 1.1, 1)
    rad = math("DIVIDE", math("MAXIMUM", 0, math("SUBTRACT", r, .14)), .3)
    streak = math("MULTIPLY", nz.outputs["Fac"], .55); nt.links.new(math("ADD", rad, streak), ramp.inputs[0])
    sclera = node(nt, "ShaderNodeMix", data_type="RGBA"); sclera.inputs[6].default_value = (.82, .78, .74, 1); sclera.inputs[7].default_value = (.9, .6, .55, 1); sclera.inputs[0].default_value = .0
    c1 = node(nt, "ShaderNodeMix", data_type="RGBA"); nt.links.new(irisw, c1.inputs[0]); nt.links.new(sclera.outputs[2], c1.inputs[6]); nt.links.new(ramp.outputs[0], c1.inputs[7])
    c2 = node(nt, "ShaderNodeMix", data_type="RGBA"); nt.links.new(pupil, c2.inputs[0]); nt.links.new(c1.outputs[2], c2.inputs[6]); c2.inputs[7].default_value = (.005, .005, .005, 1)
    nt.links.new(c2.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .1; b.inputs["Coat Weight"].default_value = .5; b.inputs["Coat Roughness"].default_value = .03
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"]); return m

def add_eyes(v, iris):
    ev, ref = mh.fit_proxy(os.path.join(mh.MH, "eyes", "high-poly", "high-poly.mhclo"), v)
    _, ef, evt, eft = mh.load_obj(ref)
    ids = set(i for fc in ef for i in fc); obs = []
    left = [fc for fc in ef if ev[fc].mean(0)[0] > 0]; right = [fc for fc in ef if ev[fc].mean(0)[0] <= 0]
    for nm, faces in (("eyeL", left), ("eyeR", right)):
        vi = sorted(set(i for fc in faces for i in fc)); mp = {o: n for n, o in enumerate(vi)}
        P = ev[vi]; c = P.mean(0); rad = float(np.linalg.norm(P - c, axis=1).mean())
        ob = mesh_from(nm, (P - c) / rad, [[mp[i] for i in fc] for fc in faces]); ob.location = tuple(c); ob.scale = (rad, rad, rad)
        ob.data.materials.append(eye_material(iris)); obs.append(ob)
    return obs
