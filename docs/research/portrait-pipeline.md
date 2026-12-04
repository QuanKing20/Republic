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
- Contact sheets reviewed on 2026-12 (54 characters). Findings: natural proportions and skin once the framing is tight; hair still reads as a wig on some styles; collar is a plain band; eyebrows were placed too high (fixed). Not accepted until a full sheet passes review.
