"""Layer the CH59 differentiated-analytics overlay over the verified V8.4.2 build (dist/ChamberV842).

Run the V8.4.1 and V8.4.2 builds first. This copies that tree to dist/ChamberV843, adds chamber-ch59.css/js after the
CH58 files and writes CH59.json with hashes. Production src/ and every earlier file are untouched; OFF unless ?ch59=on.
"""
from pathlib import Path
import shutil, hashlib, json
here = Path(__file__).parent
base, root = Path('dist/ChamberV842'), Path('dist/ChamberV843')
if not base.exists(): raise SystemExit('Build V8.4.2 first: python3 tools/qa/comparison-v8_4_2/build.py')
if root.exists(): raise SystemExit('Move the previous dist/ChamberV843 aside first')
shutil.copytree(base, root)
src = root / 'Game' / 'src'
sha = lambda b: hashlib.sha256(b).hexdigest()
for n in ['chamber-ch59.css', 'chamber-ch59.js']: shutil.copyfile(here / n, src / n)
idx = root / 'Game' / 'index.html'
h = idx.read_text(encoding='utf-8')
a, b = '<link rel="stylesheet" href="src/chamber-ch58.css">', '<script src="src/chamber-ch58.js"></script>'
if h.count(a) != 1 or h.count(b) != 1: raise ValueError('index.html anchors changed')
h = h.replace(a, a + '\n<link rel="stylesheet" href="src/chamber-ch59.css">').replace(b, b + '\n<script src="src/chamber-ch59.js"></script>')
idx.write_text(h, encoding='utf-8')
(root / 'CH59.json').write_text(json.dumps({'schema': 'federalis-ch59-overlay/1', 'base': 'dist/ChamberV842',
  'overlay': {n: sha((here / n).read_bytes()) for n in ['chamber-ch59.css', 'chamber-ch59.js']},
  'switch': '?ch59=on|off, Alt+Shift+G', 'default': 'off'}, indent=1))
print('built', root)
