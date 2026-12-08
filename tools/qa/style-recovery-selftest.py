#!/usr/bin/env python3
"""Synthetic check of style-recovery.stage (issue #65): the scene manifest may list more scenes than the neural reference set.
Pillow only; no model, no network, no repository art. Exit status 1 on any failed expectation."""
import copy, hashlib, io, json, sys, tempfile
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[2]
spec = spec_from_file_location('scene_recovery', root / 'tools/qa/style-recovery.py'); rec = module_from_spec(spec); spec.loader.exec_module(rec)
sha = lambda b: hashlib.sha256(b).hexdigest()
def webp(color):
    out = io.BytesIO(); Image.new('RGB', (64, 36), color).save(out, format='WEBP', quality=80); return out.getvalue()
REFS = ['alpha', 'bravo']; EXTRA = ['charlie', 'delta']
def build(td, extras, bad=None):
    src = Path(td) / 'scenes'; src.mkdir(); cat = {}; ref = {}
    (Path(td) / 'positive').mkdir(exist_ok=True)
    for i, k in enumerate(REFS + extras):
        raw = webp((i * 40, 90, 30)); (src / (k + '.webp')).write_bytes(raw); cat[k] = rec.image_meta(raw, k)
        if k in REFS: ref[k] = sha(raw); (Path(td) / 'positive' / (k + '.webp')).write_bytes(raw)
    if bad: (src / 'alpha.webp').write_bytes(webp((250, 0, 0))); cat['alpha'] = rec.image_meta((src / 'alpha.webp').read_bytes(), 'alpha')
    (src / 'index.js').write_bytes(rec.manifest_bytes(cat)); return src, cat, ref
def report(src, ref, reject):
    val = [{'label': 'painted', 'group': k, 'variant': 'original', 'sourceHash': ref[k], 'pass': True, 'correct': True} for k in REFS] + [{'label': 'painted', 'group': 'x' + str(i), 'variant': 'v', 'sourceHash': str(i), 'pass': True, 'correct': True} for i in range(12 - len(REFS))]
    val += [{'label': 'legacy', 'group': 'o' + str(i), 'variant': 'v', 'sourceHash': 'l' + str(i), 'pass': False, 'correct': True} for i in range(120)]
    cands = [{'group': k, 'sourceHash': sha((src / (k + '.webp')).read_bytes()), 'pass': k != reject} for k in REFS]
    return {'mode': 'neural-reference-screening', 'commit': 'c0ffee', 'weightsSha256': 'w', 'referenceHashes': ref, 'validation': val, 'candidates': cands, 'manifestSha256': sha((src / 'index.js').read_bytes())}
def stage_with(td, extras, reject='alpha'):
    src, cat, ref = build(td, extras, bad=True)
    # the pinned baseline the recovery restores is the original, un-corrupted reference image
    import os; os.makedirs(Path(td) / 'tools/qa/style-reference', exist_ok=True)
    base = Path(td) / 'root'; (base / 'tools/qa/style-reference/positive').mkdir(parents=True)
    for k in REFS: (base / 'tools/qa/style-reference/positive' / (k + '.webp')).write_bytes((Path(td) / 'positive' / (k + '.webp')).read_bytes())
    return base, src, report(src, ref, reject), ref, cat
def check(cond, msg):
    if not cond: print('FAIL: ' + msg); sys.exit(1)
with tempfile.TemporaryDirectory() as td:
    base, src, rep, ref, cat = stage_with(td, EXTRA)
    plan = rec.stage(base, src, rep, Path(td) / 'out', ref, 'c0ffee', 'w')
    out = Path(td) / 'out'; new = rec.read_manifest((out / 'assets/scenes/index.js').read_bytes())
    check(list(new) == list(cat), 'manifest keeps every scene in order: %s' % list(new))
    check(all(new[k] == cat[k] for k in EXTRA), 'unscreened scenes keep their metadata')
    check(all((out / 'assets/scenes' / (k + '.webp')).read_bytes() == (src / (k + '.webp')).read_bytes() for k in EXTRA), 'unscreened scene files carried byte for byte')
    check([x['path'] for x in plan['notScreened']] == ['assets/scenes/charlie.webp', 'assets/scenes/delta.webp'], 'unscreened scenes are named in the plan')
    check(len(plan['replacements']) == 1 and plan['replacements'][0]['path'].endswith('alpha.webp'), 'the rejected reference scene is replaced')
with tempfile.TemporaryDirectory() as td:  # an unscreened scene that fails its own integrity record still stops recovery
    base, src, rep, ref, cat = stage_with(td, EXTRA); (src / 'charlie.webp').write_bytes(webp((1, 2, 3))); rep['manifestSha256'] = sha((src / 'index.js').read_bytes())
    try: rec.stage(base, src, rep, Path(td) / 'out', ref, 'c0ffee', 'w'); check(False, 'tampered unscreened scene must stop recovery')
    except RuntimeError as e: check('integrity' in str(e).lower(), 'integrity error expected, got ' + str(e))
with tempfile.TemporaryDirectory() as td:  # a reference scene missing from the catalog is still an error
    base, src, rep, ref, cat = stage_with(td, []); cat2 = {k: v for k, v in cat.items() if k != 'bravo'}; (src / 'index.js').write_bytes(rec.manifest_bytes(cat2)); rep['manifestSha256'] = sha((src / 'index.js').read_bytes())
    try: rec.stage(base, src, rep, Path(td) / 'out', ref, 'c0ffee', 'w'); check(False, 'missing reference scene must stop recovery')
    except RuntimeError as e: check('missing from catalog' in str(e), 'missing reference error expected, got ' + str(e))
print('style-recovery self-test passed')
