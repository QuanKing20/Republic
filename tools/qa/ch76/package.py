"""Package the CH76 qualified combined candidate into one independent extraction ZIP.

Usage: python tools/qa/ch76/package.py
Output: dist/Republic-CH76-Qualified-Combined-1219.zip and docs/ch76/package.json (+ docs/ch76/manifest.json copy).
Clearly labeled INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE. No production source is modified.
"""
from pathlib import Path
import zipfile, hashlib, json, tempfile
TEXT_EXT = {'.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.txt', '.md', '.csv'}
FIXED_TIME = (2026, 12, 19, 0, 0, 0)
def norm_bytes(p, b):
    return b.replace(bytes([13, 10]), bytes([10])) if p.suffix.lower() in TEXT_EXT else b
def put(z, name, data):
    zi = zipfile.ZipInfo(name, date_time=FIXED_TIME)
    zi.compress_type = zipfile.ZIP_STORED
    zi.create_system = 3
    zi.external_attr = (0o100644 & 0xFFFF) << 16
    zi.flag_bits |= 0x800 if any(ord(c) > 127 for c in name) else 0
    z.writestr(zi, data)

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'dist' / 'ChamberV850'
ZIP = ROOT / 'dist' / 'Republic-CH76-Qualified-Combined-1219.zip'
TOP = 'Republic-CH76-Qualified-Combined-1219'
DOCDIR = ROOT / 'docs' / 'ch76'
DOC = DOCDIR / 'package.json'
BASE = '0083e09ecdfc7b814cdbf8e7ca2107d84df38b62'
sha = lambda b: hashlib.sha256(b).hexdigest()
if not (SRC / 'Game' / 'index.html').exists():
    raise SystemExit('Build first: node tools/qa/ch76/build.js --force')
if not (SRC / 'CH76-MANIFEST.json').exists():
    raise SystemExit('CH76 manifest missing in dist/ChamberV850; build first')
dist_manifest = json.loads((SRC / 'CH76-MANIFEST.json').read_text(encoding='utf8'))
runtime = dist_manifest.get('correctedRuntime', {}).get('files', {})
if len(runtime) != 16:
    raise SystemExit('CH76 manifest must record all 16 changed runtime blobs, got ' + str(len(runtime)))
for rel, exp in runtime.items():
    p = SRC / 'Game' / rel
    if not p.exists():
        raise SystemExit('Build stale: missing corrected runtime in output: ' + rel)
    got = norm_bytes(p, p.read_bytes())
    if sha(got) != exp['sha256'] or len(got) != exp['bytes']:
        raise SystemExit('Build stale: output runtime blob does not match corrected runtime: ' + rel + ' sha ' + sha(got))
if ZIP.exists():
    ZIP.unlink()
files = []
sums = []
for p in sorted(SRC.rglob('*'), key=lambda q: q.relative_to(SRC).as_posix()):
    if p.is_file():
        rel = p.relative_to(SRC).as_posix()
        if rel.lower().endswith('.zip'):
            raise SystemExit('Nested ZIP is not allowed in package: ' + rel)
        data = norm_bytes(p, p.read_bytes())
        h = sha(data)
        files.append((rel, p, h, data))
        sums.append(f'{h}  {rel}')
readme = (ROOT / 'tools' / 'qa' / 'ch76' / 'PACKAGE-README.txt').read_text(encoding='utf8')
sums_txt = '\n'.join(sums) + '\n'
runtime_files = {rel: sha((SRC / 'Game' / rel).read_bytes().replace(bytes([13, 10]), bytes([10]))) for rel in sorted(runtime)}
manifest = {
    'schema': 'republic-ch76-package/1',
    'label': 'INTERNAL COMPARISON — NOT AN APPROVED RELEASE',
    'branch': 'freebuff/ch76-qualified-combined-1219',
    'base': BASE,
    'pinnedCh73': BASE,
    'pinnedCh70': '19a50c7c9c4f1849e65e666b36108f87f7e4c0a3',
    'runtimeDelta': dist_manifest.get('correctedRuntime', {}).get('delta', {}),
    'files': len(files),
    'indexSha256': sha(norm_bytes(SRC / 'Game' / 'index.html', (SRC / 'Game' / 'index.html').read_bytes())),
    'launcherSha256': sha(norm_bytes(SRC / 'LAUNCH.html', (SRC / 'LAUNCH.html').read_bytes())),
    'modes': len(dist_manifest.get('modes', [])),
    'runtimeFiles': runtime_files,
}
with zipfile.ZipFile(ZIP, 'w', compression=zipfile.ZIP_STORED) as z:
    put(z, TOP + '/PACKAGE-README.txt', readme.encode('utf8'))
    put(z, TOP + '/PACKAGE-SHA256SUMS.txt', sums_txt.encode('utf8'))
    put(z, TOP + '/CH76-PACKAGE.json', (json.dumps(manifest, indent=1) + chr(10)).encode('utf8'))
    for rel, p, h, data in files:
        put(z, TOP + '/' + rel, data)
zip_bytes = ZIP.read_bytes()
zip_sha = sha(zip_bytes)
with tempfile.TemporaryDirectory(prefix='ch76-verify-') as td:
    with zipfile.ZipFile(ZIP) as z:
        z.extractall(td)
        names = z.namelist()
        nested = [n for n in names if n.lower().endswith('.zip')]
    bad = []
    for rel, _, h, _ in files:
        q = Path(td) / TOP / rel
        if not q.exists() or sha(q.read_bytes()) != h:
            bad.append(rel)
    if bad:
        raise SystemExit('Extracted package verification failed: ' + ', '.join(bad[:5]))
    if not (Path(td) / TOP / 'Game' / 'index.html').exists():
        raise SystemExit('Extracted package missing Game/index.html')
    if not (Path(td) / TOP / 'LAUNCH.html').exists():
        raise SystemExit('Extracted package missing LAUNCH.html')
    for rel, exp_sha in runtime_files.items():
        q = Path(td) / TOP / 'Game' / rel
        if not q.exists() or sha(q.read_bytes()) != exp_sha or exp_sha != runtime[rel]['sha256']:
            raise SystemExit('Extracted package runtime blob mismatch: ' + rel)
    if nested:
        raise SystemExit('Nested ZIP files in package: ' + ', '.join(nested[:5]))
result = {**manifest, 'zip': ZIP.relative_to(ROOT).as_posix(), 'bytes': len(zip_bytes), 'sha256': zip_sha,
          'entries': len(names), 'verifiedExtractionFiles': len(files), 'badFiles': 0, 'nestedZips': 0,
          'contains': ['Game/ (CH73 candidate + CH73 keyboard overlay + full CH69/CH74 corrected runtime + CH70 Chamber/History + CH66/67/68 layers)',
                       'LAUNCH.html (26 modes, default all-off)', 'CH76-MANIFEST.json', 'CH76-INHERITED.json',
                       'CH73-MANIFEST.json', 'CH73-INHERITED.json', 'CH71-INHERITED.json', 'CH68-INHERITED.json',
                       'CH65-INHERITED.json', 'CH67-INHERITED.json', 'CH70-INHERITED.json', 'START HERE.html',
                       'INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt', 'PACKAGE-README.txt', 'PACKAGE-SHA256SUMS.txt', 'CH76-PACKAGE.json']}
DOCDIR.mkdir(parents=True, exist_ok=True)
DOC.write_text(json.dumps(result, indent=2) + '\n', encoding='utf8')
(DOCDIR / 'manifest.json').write_text(json.dumps(dist_manifest, indent=2) + '\n', encoding='utf8')
print(json.dumps(result, indent=1))
