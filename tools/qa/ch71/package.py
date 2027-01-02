"""Package the CH71 combined CH70 successor candidate into one extraction ZIP.

Usage: python tools/qa/ch71/package.py
Output: dist/Federalis-CH71-Combined-CH70-1218.zip and docs/ch71/package.json (+ docs/ch71/manifest.json copy).
Clearly labeled INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE. No production source is modified.
"""
from pathlib import Path
import zipfile, hashlib, json, tempfile
TEXT_EXT = {'.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.txt', '.md', '.csv'}
FIXED_TIME = (2026, 12, 18, 0, 0, 0)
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
SRC = ROOT / 'dist' / 'ChamberV848'
ZIP = ROOT / 'dist' / 'Federalis-CH71-Combined-CH70-1218.zip'
TOP = 'Federalis-CH71-Combined-CH70-1218'
DOCDIR = ROOT / 'docs' / 'ch71'
DOC = DOCDIR / 'package.json'
sha = lambda b: hashlib.sha256(b).hexdigest()
if not (SRC / 'Game' / 'index.html').exists():
    raise SystemExit('Build first: node tools/qa/ch71/build.js --force')
if ZIP.exists():
    ZIP.unlink()
files = []
sums = []
for p in sorted(SRC.rglob('*')):
    if p.is_file():
        rel = p.relative_to(SRC).as_posix()
        if rel.lower().endswith('.zip'):
            raise SystemExit('Nested ZIP is not allowed in package: ' + rel)
        data = norm_bytes(p, p.read_bytes())
        h = sha(data)
        files.append((rel, p, h, data))
        sums.append(f'{h}  {rel}')
readme = (ROOT / 'tools' / 'qa' / 'ch71' / 'PACKAGE-README.txt').read_text(encoding='utf8')
sums_txt = '\n'.join(sums) + '\n'
dist_manifest = json.loads((SRC / 'CH71-MANIFEST.json').read_text(encoding='utf8'))
manifest = {
    'schema': 'federalis-ch71-package/1',
    'label': 'INTERNAL COMPARISON — NOT AN APPROVED RELEASE',
    'branch': 'freebuff/ch71-combined-ch70-1218',
    'base': '37e070bf14bc53ca61661eef3a16fde43b0700d5',
    'pinnedCh70': '19a50c7c9c4f1849e65e666b36108f87f7e4c0a3',
    'files': len(files),
    'indexSha256': sha(norm_bytes(SRC / 'Game' / 'index.html', (SRC / 'Game' / 'index.html').read_bytes())),
    'launcherSha256': sha(norm_bytes(SRC / 'LAUNCH.html', (SRC / 'LAUNCH.html').read_bytes())),
    'modes': len(dist_manifest.get('modes', [])),
}
with zipfile.ZipFile(ZIP, 'w', compression=zipfile.ZIP_STORED) as z:
    put(z, TOP + '/PACKAGE-README.txt', readme.encode('utf8'))
    put(z, TOP + '/PACKAGE-SHA256SUMS.txt', sums_txt.encode('utf8'))
    put(z, TOP + '/CH71-PACKAGE.json', (json.dumps(manifest, indent=1) + chr(10)).encode('utf8'))
    for rel, p, h, data in files:
        put(z, TOP + '/' + rel, data)
zip_bytes = ZIP.read_bytes()
zip_sha = sha(zip_bytes)
with tempfile.TemporaryDirectory(prefix='ch71-verify-') as td:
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
    if nested:
        raise SystemExit('Nested ZIP files in package: ' + ', '.join(nested[:5]))
result = {**manifest, 'zip': ZIP.relative_to(ROOT).as_posix(), 'bytes': len(zip_bytes), 'sha256': zip_sha,
          'entries': len(names), 'verifiedExtractionFiles': len(files), 'badFiles': 0, 'nestedZips': 0,
          'contains': ['Game/ (CH68 candidate + CH70 Chamber/History designs + CH66 mechanics + CH67 Stories/Laws workspaces + CH68 phase-label fixes)',
                       'LAUNCH.html (26 modes, default all-off)', 'CH71-MANIFEST.json', 'CH68-INHERITED.json', 'CH65-INHERITED.json',
                       'CH67-INHERITED.json', 'CH70-INHERITED.json', 'START HERE.html', 'INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt',
                       'PACKAGE-README.txt', 'PACKAGE-SHA256SUMS.txt']}
DOCDIR.mkdir(parents=True, exist_ok=True)
DOC.write_text(json.dumps(result, indent=2) + '\n', encoding='utf8')
(DOCDIR / 'manifest.json').write_text(json.dumps(dist_manifest, indent=2) + '\n', encoding='utf8')
print(json.dumps(result, indent=1))
