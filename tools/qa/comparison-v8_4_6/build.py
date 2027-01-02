"""CH70 (V8.4.6): add the Chamber and History desktop designs (A/B) over the CH67 build (dist/ChamberV845).

Run the V8.4 .. V8.4.5 builds first. Copies dist/ChamberV845 to the isolated dist/ChamberV846-CH70 (CH71 correction: PR #358 wrote dist/ChamberV846,
which collides with the isolated CH67 standalone build; CH71 combined output is dist/ChamberV848) and adds
chamber-ch70.css/js after the CH67 files, LF-normalized on every platform.
Production src/ and every earlier file are untouched. OFF unless ?ch70c=A|B (Chamber) or ?ch70h=A|B (History).
"""
from pathlib import Path
import shutil, hashlib, json
here = Path(__file__).parent
base, root = Path('dist/ChamberV845'), Path('dist/ChamberV846-CH70')
if not base.exists(): raise SystemExit('Build V8.4.5 first: python3 tools/qa/comparison-v8_4_5/build.py')
if root.exists(): raise SystemExit('Move the previous dist/ChamberV846-CH70 aside first')
shutil.copytree(base, root)
src = root / 'Game' / 'src'
sha = lambda b: hashlib.sha256(b).hexdigest()
lf = lambda b: b.replace(b'\r\n', b'\n')
for n in ['chamber-ch70.css', 'chamber-ch70.js']: (src / n).write_bytes(lf((here / n).read_bytes()))
idx = root / 'Game' / 'index.html'
h = idx.read_text(encoding='utf-8')
a, b = '<link rel="stylesheet" href="src/chamber-ch67.css">', '<script src="src/chamber-ch67.js"></script>'
if h.count(a) != 1 or h.count(b) != 1: raise ValueError('index.html anchors changed')
h = h.replace(a, a + '\n<link rel="stylesheet" href="src/chamber-ch70.css">').replace(b, b + '\n<script src="src/chamber-ch70.js"></script>')
idx.write_text(h, encoding='utf-8')
(root / 'CH70.json').write_text(json.dumps({'schema': 'federalis-ch70-overlay/1', 'base': 'dist/ChamberV845',
  'overlay': {n: sha(lf((here / n).read_bytes())) for n in ['chamber-ch70.css', 'chamber-ch70.js']},
  'switches': '?ch70c=A|B (Chamber, Alt+Shift+Y), ?ch70h=A|B (History, Alt+Shift+U)', 'default': 'off',
  'isolatedOutput': 'dist/ChamberV846-CH70 (CH71 correction; PR #358 used dist/ChamberV846, colliding with isolated CH67 standalone)'}, indent=1))
print('built', root)
