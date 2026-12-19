"""Exact hash/decode checks plus exploratory low-frequency similarity review; not face recognition."""
import hashlib,json,pathlib,sys
import numpy as np
from PIL import Image
from scipy.fft import dctn
P=pathlib.Path
a=P(sys.argv[1]);base=P(sys.argv[2]);out=P(sys.argv[3])
manifest=json.loads((a/'art-manifest.json').read_text());rows=[];existing=[]
def features(path):
 with Image.open(path) as im:
  im.load();v=np.asarray(im.convert('L').resize((32,32)),dtype=float)
  f=dctn(v,norm='ortho')[:8,:8].ravel()[1:];return f>np.median(f)
for p in sorted(base.glob('*.webp')):existing.append((p.name,hashlib.sha256(p.read_bytes()).hexdigest(),features(p)))
for n,m in manifest['files'].items():
 p=a/n;h=hashlib.sha256(p.read_bytes()).hexdigest();assert h==m['sha256']
 with Image.open(p) as im:assert im.size==(m['width'],m['height']) and im.format=='WEBP';im.load()
 rows.append((n,h,features(p)))
assert len(set(h for _,h,_ in rows))==len(rows);assert not set(h for _,h,_ in rows)&set(h for _,h,_ in existing)
# Same-ID age variants not considered duplicates; lowest pHash distance is a review signal, not an accuracy claim.
pairs=[]
for i,(n,h,f) in enumerate(rows):
 for m,_,g in existing+rows[i+1:]:
  if n[:-6]==m[:-6]:continue
  pairs.append((int(np.count_nonzero(f!=g)),n,m))
pairs.sort()
out.write_text(json.dumps({'new_files':len(rows),'historical_files':len(existing),'exact_duplicate_bytes':0,'distinct_nearest_pairs':pairs[:20],'limitations':'pHash is exploratory appearance similarity, not biometric identity verification or independent art acceptance.'},indent=2)+'\n')
print(len(rows),'new files; exact duplicates=0; nearest pairs',pairs[:5])
