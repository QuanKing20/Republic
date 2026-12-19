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
APPROVED_PANELS={"cb28631fc81e5d0a01971efb561d34a06262452cda85f1fc5b365df72543ced3","daeacf1b95a1beb3047a29298e5bec8dbff3172d627b1f02438151705b988e52","40053ef75408645b363f8f6e39bba1e133173629ee51ed6f66f496030e405ad9","e1d9ab2c15366934544cc3970830349420ad5c48c3bfd45c23c50df4ab0c2eaf","d970a0da451ad7bd58e6508684fe883b214a1024eff7407fbc78758c180f27f8","a6406a56f8ef0f75596e1ae818b5f2b484005d24f043cb4f6b29f8d3302e9662","d92e8cedb8c85f31ed9aaa81d96d4c50cdd88504009f4c22867e16dea1baf503","f7d5f48113e30d91badc1f4b0c2dba2ab6f3f2e412b7fcb2af03128b075e824c","9140bddbdb432d1241dbc0b6dbcfa50508fd12c09be003f8e98a5ed2f3d08643","8b1f6ece97387ef94e5e52bde83c121763154ff16fe4756b56ae65469a9ffb27","ed377781818f831086331c2dc50c065da31b0808683165ddf83d541da43e4956","502a202787134dc77544048caf7c3b596c0eb4c7a3eda947a0ba31018d634dac","3b6112ab890e74d6fc02c25012d7ee8d63d758378643db5d09c8b11f75bdecb6","b7cb3732903e7948859e3f02cc2f77613cdd53d41a6e96d82c8438175818fa8a","ce558eab8f8aa5f69f2ede99aba8cd8a18496cb98cb93c2695d3acaa64f8860f","041226ea0acda83f44dd32d440941ed1ab942ceab1a1b722f7644c21ea2d3fd8","92a14b6d32d45a8d49d6aeab9773cf6edf19bb1cc60a30ba253a8f43873aedfa","02c8b60f579d24f42530a0919b1a1feaa143ace82f939877c58e085ed96056f7","74c99e82c32fe5490a85fbca09d43ac2a8b060b2960dbbaefe5c92c43e727394","fb73dfa576ecd41befd40259b1350b0bad1c7aff388b3235a65b38813bf42d93","c69f21cd245721a67ca742e9551a4536cc82a02ef38db77b1b9bdf2b44cf48d7","7153d82686ecd7a97fa3cbb6f1bb22673517e385afd15d55a39a666c6893d1c8","5aa0d2857de367949d4db7a4edee89c4544575517e58058e3cf47f89dcd9cc58","c7a26beb26895fa032c8447f03780b45f38b67a371648106d5fd6aab6eae3cfb","7e8639cbcc2d7e8eb826f3a0545eed44a6049316ca8b0d996a6531ceae3c75b1","1e2abe9e00a111e3f08f51d924841e8c97347f06774f25966d99b48e048e2cf5"}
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
  ax_required=p.get('accessibilityMethod') in ('chromium-full-ax-tree-v1','chromium-ax-tree-v2','chromium-ax-tree-v3'); ax_v2=p.get('accessibilityMethod') in ('chromium-ax-tree-v2','chromium-ax-tree-v3'); ax_v3=p.get('accessibilityMethod')=='chromium-ax-tree-v3'
  if ax_required:req(r.get('browser')==p.get('browser'),"wrong Chromium AX version")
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
   if ax_required:
    ax=a.get('ax');req(type(ax) is dict and ax.get('method')==p['accessibilityMethod'],"missing computed AX evidence")
    for field in ('candidateCount','visible','named','unnamed','ignored','missing','legacyUnnamed','legacyFalsePositive','legacyFalseNegative'):
     req(type(ax.get(field)) is int and ax[field]>=0,"invalid AX metric "+field)
    req(type(ax.get('elapsedMs')) in (float,int) and math.isfinite(ax['elapsedMs']) and ax['elapsedMs']>=0,"invalid AX elapsed")
    if ax_v3:
     for field in ('geometricVisible','excludedClosedDetails','geometricLegacyUnnamed'):req(type(ax.get(field)) is int and ax[field]>=0,'invalid AX geometry count')
     req(ax['candidateCount']>=ax['geometricVisible']>=a['visibleButtons'] and ax['geometricVisible']==ax['visible']+ax['excludedClosedDetails'],'inconsistent AX geometry counts')
     req(ax['geometricLegacyUnnamed']==a.get('geometricLegacyUnnamed') and ax['legacyUnnamed']<=ax['geometricLegacyUnnamed']<=ax['legacyUnnamed']+ax['excludedClosedDetails'],'inconsistent legacy geometry count')
    else:req(ax['candidateCount']>=ax['visible']>=a['visibleButtons'],"inconsistent AX candidate counts")
    records=ax.get('records');req(type(records) is list and len(records)==ax['visible'],"incomplete AX records")
    if ax_v2:req(type(ax.get('partialQueries')) is int and 0<=ax['partialQueries']<=ax['visible'],'invalid AX partial query count')
    indexes=set();counts={k:0 for k in ('named','unnamed','ignored','missing')};fp=fn=old=0
    for row in records:
     req(type(row) is dict and type(row.get('index')) is int and 0<=row['index']<ax['candidateCount'] and row['index'] not in indexes,"duplicate/invalid AX candidate index");indexes.add(row['index'])
     status=row.get('status');req(status in counts and type(row.get('name')) is str and type(row.get('legacyNamed')) is bool and type(row.get('role')) is str,"invalid AX record")
     if ax_v2:req(row.get('source') in ('full','partial'),'missing AX query provenance')
     req(bool(row['name'].strip())==(status=='named'),"AX name contradicts status")
     counts[status]+=1;old+=not row['legacyNamed'];fp+=status=='named' and not row['legacyNamed'];fn+=status=='unnamed' and row['legacyNamed']
    if ax_v2:req(sum(row['source']=='partial' for row in records)==ax['partialQueries'],'AX partial query inventory mismatch')
    req(all(ax[k]==v for k,v in counts.items()),"AX record counts mismatch")
    req(ax['legacyUnnamed']==a.get('legacyUnnamed')==old and ax['legacyFalsePositive']==fp and ax['legacyFalseNegative']==fn,"legacy AX comparison mismatch")
    req(a['unnamed']==ax['unnamed'],"unnamed metric mismatch")
    req(ax.get('findings')==[r for r in records if r['status']!='named'],"AX findings mismatch")
    req(ex['unnamed']==[r for r in records if r['status']=='unnamed'][:10],"AX example mismatch")
    for field in ('ignored','missing'):
     if ax[field]:flags['ax_'+field]=ax[field]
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

