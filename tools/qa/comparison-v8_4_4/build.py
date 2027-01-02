"""CH63 (V8.4.4): layer the CH52 institutional overlay and a small compatibility layer over the CH59-R2 build (dist/ChamberV843).

Run the V8.4 .. V8.4.3 builds first. This copies dist/ChamberV843 to dist/ChamberV844, then adds:
  chamber-ch52.css                    read verbatim from the pinned CH52 commit (blob and sha256 verified, fail closed)
  chamber-ch52.js                     the pinned CH52 script with ONE documented patch (ch52-status-patch.py: provenance-based
                                      law status, CH63-R1); input and output sha256 are both verified, fail closed
  chamber-ch63.js / chamber-ch63.css  the compatibility layer in this folder (precedence, conflict check, shared switch)
Production src/, every earlier overlay and all saves are untouched. Everything stays OFF unless a switch is on:
  ?ch52=on (Alt+Shift+L)  ?ch59=on (Alt+Shift+G)  ?ch63=on turns both on.
"""
from pathlib import Path
import shutil, hashlib, json, subprocess as sp
here = Path(__file__).parent
CH52 = 'ba6473c41dc57a84904906a55f5de712b47a2c97'
PINS = {  # file in tools/qa/ch52 at CH52 -> (git blob id, sha256)
 'ch52.js':  ('a05cfd70f1a7ec9b7d2b84edea52cbe69dd62ba0', 'af223bf72d0e67cbf4416815af244bb9febb49f6829e06637f8d0a6be2bf59f2'),
 'ch52.css': ('731b7e7b6947eaa7882ccbe34b7d6f0136c8a613', '9ab151cfb171d44e8e495fb8eb8fae2a89f69c7c826fcaf4ec45f78f028cad3b'),
}
base, root = Path('dist/ChamberV843'), Path('dist/ChamberV844')
if not base.exists(): raise SystemExit('Build V8.4.3 first: python3 tools/qa/comparison-v8_4_3/build.py')
if root.exists(): raise SystemExit('Move the previous dist/ChamberV844 aside first')
sha = lambda b: hashlib.sha256(b).hexdigest()
blobs = {}
for n, (blob, h) in PINS.items():
    got = sp.run(['git', 'show', f'{CH52}:tools/qa/ch52/{n}'], capture_output=True)
    if got.returncode: raise SystemExit(f'CH52 commit {CH52} is not available: git fetch origin it first')
    if sp.run(['git', 'rev-parse', f'{CH52}:tools/qa/ch52/{n}'], capture_output=True, text=True).stdout.strip() != blob or sha(got.stdout) != h:
        raise SystemExit(f'CH52 {n} does not match its pin: refusing to build')
    blobs[n] = got.stdout
# CH63-R1: derive the patched CH52 script from the verified blob (anchors asserted inside)
import importlib.util
spec = importlib.util.spec_from_file_location('ch52patch', here / 'ch52-status-patch.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
patched = mod.patch(blobs['ch52.js'].decode('utf-8')).encode('utf-8')
PATCHED_SHA = sha(patched)
shutil.copytree(base, root)
src = root / 'Game' / 'src'
(src / 'chamber-ch52.js').write_bytes(patched); (src / 'chamber-ch52.css').write_bytes(blobs['ch52.css'])
for n in ['chamber-ch63.css', 'chamber-ch63.js']: shutil.copyfile(here / n, src / n)
idx = root / 'Game' / 'index.html'
h = idx.read_text(encoding='utf-8')
a, b = '<link rel="stylesheet" href="src/chamber-ch59.css">', '<script src="src/chamber-ch59.js"></script>'
if h.count(a) != 1 or h.count(b) != 1: raise ValueError('index.html anchors changed')
# CH52 wraps the render functions, so (as in its own build) it loads before main.js; the CH63 layer comes last of all.
h = h.replace(a, a + '\n<link rel="stylesheet" href="src/chamber-ch52.css">\n<link rel="stylesheet" href="src/chamber-ch63.css">')
h = h.replace(b, b + '\n<script src="src/chamber-ch52.js"></script>\n<script src="src/chamber-ch63.js"></script>')
idx.write_text(h, encoding='utf-8')
(root / 'CH63.json').write_text(json.dumps({'schema': 'federalis-ch63-overlay/1', 'base': 'dist/ChamberV843', 'ch52Commit': CH52,
  'pins': {n: {'blob': PINS[n][0], 'sha256': PINS[n][1]} for n in PINS},
  'ch52PatchedSha256': PATCHED_SHA, 'ch52PatchScript': sha((here / 'ch52-status-patch.py').read_bytes()),
  'own': {n: sha((here / n).read_bytes()) for n in ['chamber-ch63.css', 'chamber-ch63.js']},
  'switches': '?ch52=on|off, ?ch59=on|off, ?ch63=on|off (both)', 'default': 'off'}, indent=1))
print('built', root)
