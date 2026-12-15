"""After running the preview build and browser matrix, supply screenshot directory and output ZIP."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
import sys, json, hashlib, subprocess
shots, dest = map(Path,sys.argv[1:])
head = subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
if subprocess.check_output(['git','status','--porcelain']).strip():
    raise RuntimeError('Build only from clean sources')
assets = {}
def add(key,data):
    if key in assets or key.lower().endswith('.zip') or data.startswith(b'PK\x03\x04'):
        raise ValueError(key)
    assets[key]=data
game=Path('dist/Press')
for p in sorted(game.rglob('*')):
    if p.is_file():
        add('Game/'+p.relative_to(game).as_posix(),p.read_bytes())
for w in (1280,1440,1920,2560):
    for m in ('original','A','B'):
        for step in 'ledger herald dispatch poll detail early-poll estimate-poll single-poll late late-poll'.split():
            rel=f'{w}/{m}-{step}.jpg'
            add('Screens/'+rel,(shots/rel).read_bytes())
for file in ['checks.json','timing.json','README.md','ledger.webp','poll.webp']:
    add('Evidence/'+file,(Path('docs/press-preview-1215')/file).read_bytes())
add('START HERE.html',Path('tools/qa/press-preview/gallery.html').read_text(encoding='utf8').replace('REVISION_ID',head[:12]).encode())
add('READ ME.txt',f'''Republic | Internal desktop playtest | {head}
Extract this folder completely. Open START HERE.html in Edge or Chrome.
Sample starts on Press in Ohio in Q1 2030. Main menu starts the game normally.
Use Print and Broadcast on Press to switch. Original restores the old renderer for this session.
Use a separate browser profile for sample games. Advancing may replace your local autosave.
Export important saves before testing. No network required.
'''.encode())
manifest=dict(revision=head,base='145e968aa46f916a3ae4a51c2b2bff29cf031a03',entry='START HERE.html',screenshots=120,
              sha256={k:hashlib.sha256(v).hexdigest() for k,v in assets.items()})
add('MANIFEST.json',json.dumps(manifest,indent=2).encode())
with ZipFile(dest,'x') as z:
    for k,v in sorted(assets.items()): z.writestr(ZipInfo(k),v,compress_type=ZIP_DEFLATED,compresslevel=6)
with ZipFile(dest) as z:
    assert not z.testzip() and all(hashlib.sha256(z.read(k)).hexdigest()==digest for k,digest in manifest['sha256'].items())
print(len(assets),hashlib.sha256(dest.read_bytes()).hexdigest(),dest)

import base64
images={Path(k).stem:'data:image/jpeg;base64,'+base64.b64encode(v).decode() for k,v in assets.items() if k.startswith('Screens/1440/')}
dest.with_suffix('.html').write_text(assets['START HERE.html'].decode().replace('const data=null;', 'const data='+json.dumps(images)+';'),encoding='utf8')
