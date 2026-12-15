"""Create exactly one directly playable comparison ZIP with source pins and file hashes."""
from pathlib import Path
import subprocess as sp,sys,json,hashlib,zipfile
root=Path('dist/Comparison')
head=sp.check_output(['git','rev-parse','HEAD'],text=True).strip()
if sp.check_output(['git','status','--porcelain']).strip(): raise ValueError('Uncommitted changes')
assets={}
for p in sorted(root.rglob('*')):
 if p.is_symlink(): raise ValueError(p)
 if p.is_file():
  k=p.relative_to(root).as_posix()
  if not (k.startswith(('Game/','Screens/')) or k in ['SOURCES.json','START HERE.html']): raise ValueError(k)
  data=p.read_bytes()
  if k=='START HERE.html': data=data.replace(b'REVISION_ID',head[:12].encode())
  if k.lower().endswith('.zip') or data.startswith(b'PK\x03\x04'): raise ValueError(k)
  assets[k]=data
for w in [1280,1440]:
 for m in ['original','ink','studio','dusk']:
  for page in ['title','office','elections','press','poll']:
   assert assets[f'Screens/{w}-{m}-{page}.jpg']
assets['READ ME.txt']=f"""Republic | Graphics comparison | {head}
Extract the entire ZIP once. Open START HERE.html in desktop Chrome or Edge.
Click a screenshot to enlarge it. Choose Play suggested dark or a preset.
Use Designs or Alt+G to compare during play. No reload is needed.
All four presets share separate preview slots in this browser. Browser quota is shared.
Back up your usual careers. Import copies from Load career. Export before moving folders.
Original restores presentation only. Campaign corrections apply across presets.
Internal visual review. Legislature reconstruction pending. See the draft PR for gate status.
""".encode()
manifest=dict(revision=head,inputs=json.loads(assets['SOURCES.json']),entry='START HERE.html',
              sha256={k:hashlib.sha256(v).hexdigest() for k,v in assets.items()})
assets['MANIFEST.json']=json.dumps(manifest,indent=2).encode()
dest=Path(sys.argv[1])
with zipfile.ZipFile(dest,'x') as z:
 for k,v in sorted(assets.items()):z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None and len(z.namelist())==len(assets)
 assert all(hashlib.sha256(z.read(k)).hexdigest()==v for k,v in manifest['sha256'].items())
print(head,len(assets),hashlib.sha256(dest.read_bytes()).hexdigest())
