"""CH93 route-evidence gate: reject missing/duplicate/mismatched screenshot or fixture data.
Exit 0 only if the entire registered machine panel is clear; human review still required."""
import hashlib,json,sys,zipfile,math
from pathlib import Path
from PIL import Image
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def unique_pairs(items):
 d={}
 for k,v in items:
  req(k not in d,"duplicate JSON key: "+k);d[k]=v
 return d
def read_json(path):
 def bad(x):raise ValueError("nonfinite JSON constant: "+x)
 return json.loads(Path(path).read_text(),object_pairs_hook=unique_pairs,parse_constant=bad)
def canonical_digest(p):return sha(json.dumps(p,sort_keys=True,separators=(',',':'),allow_nan=False).encode())
# New evidence panels require a reviewed code change/register before any results are collected.
APPROVED_PANELS={"fb73dfa576ecd41befd40259b1350b0bad1c7aff388b3235a65b38813bf42d93","c69f21cd245721a67ca742e9551a4536cc82a02ef38db77b1b9bdf2b44cf48d7","7153d82686ecd7a97fa3cbb6f1bb22673517e385afd15d55a39a666c6893d1c8","5aa0d2857de367949d4db7a4edee89c4544575517e58058e3cf47f89dcd9cc58","c7a26beb26895fa032c8447f03780b45f38b67a371648106d5fd6aab6eae3cfb","7e8639cbcc2d7e8eb826f3a0545eed44a6049316ca8b0d996a6531ceae3c75b1","1e2abe9e00a111e3f08f51d924841e8c97347f06774f25966d99b48e048e2cf5"}
def verify(r,p,shots,archive=None):
 errors=[];findings=[]
 try:
  req(type(r) is dict and type(p) is dict,"receipt/panel must be objects")
  req(canonical_digest(p) in APPROVED_PANELS,"panel digest not approved")
  req(r.get('panel')==p,"panel mismatch")
  req(archive is not None,"exact archive is required")
  if archive is not None:
   req(sha(Path(archive).read_bytes())==p['base']['archiveSha256'],"wrong archive")
   with zipfile.ZipFile(archive) as z:
    entry=[x for x in z.namelist() if x.endswith('/Game/index.html')]
    req(len(entry)==1 and sha(z.read(entry[0]))==r.get('entrySha256'),"entry hash mismatch")
  req(type(r.get('errors')) is list and not r['errors'],"missing/nonempty runtime error list")
  expect={(w,h,q,route) for w,h in p['viewports'] for q in p['quarters'] for route,_ in p['routes']}
  req(type(r.get('results')) is list and len(r['results'])==len(expect),"incomplete route panel")
  req(type(r.get('actions')) is list and len(r['actions'])==len(p['viewports']),"missing quarter action proof")
  req({(a['w'],a['actual'],a['action']) for a in r['actions']}=={(w,1,'advance quarter') for w,h in p['viewports']},"wrong quarter action proof")
  req(len(expect)==120,"frozen panel must contain 120 cases")
  seen=set();shot_hashes=set()
  for a in r['results']:
   k=tuple(a[j] for j in ('w','h','q','route'));req(type(a['w']) is int and type(a['h']) is int and type(a['q']) is int and type(a['route']) is str and k in expect and k not in seen,"duplicate/unknown route");seen.add(k)
   req(a.get('passRoute') is True and a.get('actualRoute')==a['route'] and a.get('actualQ')==a['q'],"wrong rendered route/quarter")
   fn=f"{a['w']}-q{a['q']}-{a['route']}.png";req(a.get('shot')==fn,"wrong screenshot path")
   f=Path(shots)/fn;req(sha(f.read_bytes())==a.get('shotSha256'),"screenshot hash mismatch")
   req(a['shotSha256'] not in shot_hashes,'repeated screenshot bytes');shot_hashes.add(a['shotSha256'])
   with Image.open(f) as im:req(im.size==(a['w'],a['h']),"screenshot dimensions mismatch");im.verify()
   for field in ('tiny','clipped','unnamed','invalidNumeric','visibleButtons','roster','painted'):
    req(type(a.get(field)) is int and a[field]>=0,"invalid metric "+field)
   for field in ('mainOverflow','docOverflow'):req(type(a.get(field)) in (int,float) and math.isfinite(a[field]) and a[field]>=0,"invalid metric "+field)
   ex=a.get('examples');req(type(ex) is dict and all(type(ex.get(k)) is list for k in ('tiny','clipped','unnamed','invalidNumeric','broken','fallback','duplicateIds')),"missing findings inventory")
   req(a['painted']<=a['roster'],"painted count exceeds roster")
   req(a['roster']==(98 if a['route']=='People' else 0),"wrong fixture roster count")
   for field,cap in [('tiny',12),('clipped',12),('unnamed',10),('invalidNumeric',8)]:
    req(len(ex[field])==min(a[field],cap),"example count inconsistent with metric "+field)
   flags={}
   for field in ('tiny','unnamed','invalidNumeric','mainOverflow','docOverflow'):
    if a[field]>0:flags[field]=a[field]
   # Screen-reader-only .sr text is intentionally clipped. Do not suppress other evidence or incomplete examples.
   sr=sum(x.get('cls')=='sr' for x in ex['clipped'])
   if a['clipped']>sr:flags['clipping_candidates']=a['clipped']-sr
   for field in ('broken','fallback','duplicateIds'):
    if ex[field]:flags[field]=len(ex[field])
   if a['route']=='People' and a['painted']<a['roster']:flags['roster_gaps']=a['roster']-a['painted']
   if flags:findings.append({'w':a['w'],'q':a['q'],'route':a['route'],'flags':flags})
  req(seen==expect,"incomplete route inventory")
 except Exception as e:errors.append(str(e))
 return {'complete_machine_evidence':not errors,'machine_visual_clear':not errors and not findings,'human_review_required':True,'release_accepted':False,'errors':errors,'findings':findings}
if __name__=='__main__':
 try:a=verify(read_json(sys.argv[1]),read_json(sys.argv[2]),sys.argv[3],sys.argv[4])
 except Exception as e:a={'complete_machine_evidence':False,'machine_visual_clear':False,'errors':[str(e)]}
 print(json.dumps(a,indent=2));sys.exit(0 if a['machine_visual_clear'] else 1)
