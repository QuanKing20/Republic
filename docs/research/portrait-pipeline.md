# Portrait pipeline (offline 3D renders)

Status: research and first renders done; **not yet accepted as the default art** (see "Verification").

## Why
Three successive SVG/vector renderers (`look.js`, `paint.js`) were rejected by the owner as cartoonish. A procedural 2D drawing cannot give natural anatomy, skin and hair. The alternative that stays free and offline for players is to **pre-render** a library of portraits once, on the developer's machine, from a real 3D human model, and ship only small images.

## Sources and licences (all free, all CC0 or equivalent)
- MakeHuman 1.x system assets (base mesh, targets, eyes/eyebrow/eyelash proxies): CC0 (http://www.makehumancommunity.org/, https://github.com/makehumancommunity/makehuman). Macro targets (gender, age, muscle, weight, ethnic group) and face modifiers drive anatomy.
- MPFB2 (MakeHuman plugin for Blender): CC0 UV masks and vertex groups used for lips, lids, ears (https://github.com/makehumancommunity/mpfb2).
- Blender (GPL; used only as a tool, its output renders are ours) with the Cycles renderer, installed as the `bpy` wheel on the developer's computer. Players need nothing: they receive images.
- No paid service, no proprietary asset, nothing downloaded at run time.

## Method (`tools/portraits/`)
`gen_specs.py` writes 210 deterministic characters (2 genders x 5 skin groups x 3 age bands x 7 variants). `portrait.py` builds each in Blender: MakeHuman macro targets and modifiers, subsurface skin with pores, UV-masked lips and lids, procedural eyes, hair, brows, lashes and facial hair as curves with Principled Hair BSDF, a jacket, shirt and tie fitted to the body, a 120 mm camera and three-point lighting, rendered with transparent background. `sheet.py` makes contact sheets for review.

## Simplifications (deliberate)
- A library of 210 faces is shared by all people: a person is matched to the nearest library face by gender, skin group, age band and hair/beard/glasses; repeats are possible among strangers.
- Clothes are generic business wear; the player's clothing choice is approximated.
- Expressions are fixed per library entry.

## Verification
Contact sheet of 66 characters reviewed 2026-12-04 (`portrait-contact-sheet-66.jpg`, tight crop). **Result: rejected as the game's portrait art. The SVG painter stays the shipped renderer.**

What works: believable proportions and head shape at the tight crop; real depth in the eyes and lips; glasses, beards and hair read as physical objects; skin tone and age range vary.

Defects that fail the standard ("natural, professional, no uncanny results"):
1. **Same face.** Every character shares one face structure, the same wide pale eyes and the same neutral stare. The modifiers change too little; a population of these reads as one person with different wigs.
2. **Hair.** Long styles are helmet-like and identical; many people in the youngest age band show grey hair because the grey mix is applied too strongly; curly styles read as fur.
3. **Beards** float as pads: the lower lip and chin disappear under them.
4. **Broken geometry** on some women (for example p0125, p0213): a blue or grey "mask" shape covers the lower face (collar or neck-cut geometry rising over the mouth).
5. **Clothing** is one garment in different colors, with a plain white band for a collar.
6. **Skin** is smooth and plastic; dark skin tones turn flat and grey.

Conclusion: the free procedural route (MakeHuman targets, procedural skin and curve hair) reaches "credible 3D mannequin", not "professional portrait". Not integrated. Possible next steps, none done: author per-feature face morph sets with real variation, replace hair curves with proper hair-card assets (CC0), add photographic CC0 skin and eye texture maps, add a second clothing set. The tooling in `tools/portraits/` is kept so the work can resume, and `assets/portraits_wip/` keeps the renders already made.
