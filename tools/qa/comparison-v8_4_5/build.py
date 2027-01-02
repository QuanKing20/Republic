"""CH67 (V8.4.5): add the Stories and Lawbook desktop workspaces (A/B) over the CH63-R1 build (dist/ChamberV844).

Run the V8.4 .. V8.4.4 builds first. Copies dist/ChamberV844 to dist/ChamberV846 (CH68 isolated output: dist/ChamberV845 is the CH65
consolidated package, so the colliding name is not overwritten) and adds chamber-ch67.css/js after the CH63 files.
Production src/ and every earlier file are untouched. OFF unless ?ch67s=A|B (Stories) or ?ch67l=A|B (Lawbook).
"""
from pathlib import Path
import shutil, hashlib, json
here = Path(__file__).parent
base, root = Path('dist/ChamberV844'), Path('dist/ChamberV846')
if not base.exists(): raise SystemExit('Build V8.4.4 first: python3 tools/qa/comparison-v8_4_4/build.py')
if root.exists(): raise SystemExit('Move the previous dist/ChamberV846 aside first')
shutil.copytree(base, root)
src = root / 'Game' / 'src'
sha = lambda b: hashlib.sha256(b).hexdigest()
for n in ['chamber-ch67.css', 'chamber-ch67.js']: shutil.copyfile(here / n, src / n)
idx = root / 'Game' / 'index.html'
h = idx.read_text(encoding='utf-8')
a, b = '<link rel="stylesheet" href="src/chamber-ch63.css">', '<script src="src/chamber-ch63.js"></script>'
if h.count(a) != 1 or h.count(b) != 1: raise ValueError('index.html anchors changed')
h = h.replace(a, a + '\n<link rel="stylesheet" href="src/chamber-ch67.css">').replace(b, b + '\n<script src="src/chamber-ch67.js"></script>')
idx.write_text(h, encoding='utf-8')
(root / 'CH67.json').write_text(json.dumps({'schema': 'federalis-ch67-overlay/1', 'base': 'dist/ChamberV844',
  'isolatedOutput': 'dist/ChamberV846 (CH68; avoids CH65 dist/ChamberV845 collision)',
  'overlay': {n: sha((here / n).read_bytes()) for n in ['chamber-ch67.css', 'chamber-ch67.js']},
  'switches': '?ch67s=A|B (Stories, Alt+Shift+J), ?ch67l=A|B (Lawbook, Alt+Shift+M)', 'default': 'off'}, indent=1))
print('built', root)
