"""CH70 (V8.4.6): add the Chamber and History desktop designs (A/B) over the CH67 build (dist/ChamberV845).

Run the V8.4 .. V8.4.5 builds first. Copies dist/ChamberV845 to dist/ChamberV846 and adds chamber-ch70.css/js after the CH67 files.
Production src/ and every earlier file are untouched. OFF unless ?ch70c=A|B (Chamber) or ?ch70h=A|B (History).
"""
from pathlib import Path
import shutil, hashlib, json
here = Path(__file__).parent
base, root = Path('dist/ChamberV845'), Path('dist/ChamberV846')
if not base.exists(): raise SystemExit('Build V8.4.5 first: python3 tools/qa/comparison-v8_4_5/build.py')
if root.exists(): raise SystemExit('Move the previous dist/ChamberV846 aside first')
shutil.copytree(base, root)
src = root / 'Game' / 'src'
sha = lambda b: hashlib.sha256(b).hexdigest()
for n in ['chamber-ch70.css', 'chamber-ch70.js']: shutil.copyfile(here / n, src / n)
idx = root / 'Game' / 'index.html'
h = idx.read_text(encoding='utf-8')
a, b = '<link rel="stylesheet" href="src/chamber-ch67.css">', '<script src="src/chamber-ch67.js"></script>'
if h.count(a) != 1 or h.count(b) != 1: raise ValueError('index.html anchors changed')
h = h.replace(a, a + '\n<link rel="stylesheet" href="src/chamber-ch70.css">').replace(b, b + '\n<script src="src/chamber-ch70.js"></script>')
idx.write_text(h, encoding='utf-8')
(root / 'CH70.json').write_text(json.dumps({'schema': 'republic-ch70-overlay/1', 'base': 'dist/ChamberV845',
  'overlay': {n: sha((here / n).read_bytes()) for n in ['chamber-ch70.css', 'chamber-ch70.js']},
  'switches': '?ch70c=A|B (Chamber, Alt+Shift+Y), ?ch70h=A|B (History, Alt+Shift+U)', 'default': 'off'}, indent=1))
print('built', root)
