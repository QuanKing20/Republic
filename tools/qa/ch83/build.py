"""Converge independently pinned CH76-F and CH79 overlay ZIPs without touching either source."""
import hashlib,json,pathlib,re,stat,sys,tempfile,zipfile,os
P=pathlib.Path
BASE="5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408"
DONOR="2c27d2c16dab4c5b90600e5520879419730b445edf1c321bb5e8a0f5186c8f66"
HEAD="8ab5ce3eaed8ce81fb5a3a187956b23f7c9f1d7c"
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,why):
 if not ok:raise ValueError(why)
def load(path,pin):
 require(sha(path.read_bytes())==pin,"incorrect source archive: "+str(path))
 with zipfile.ZipFile(path) as z:
  entries=z.infolist();names=[x.filename for x in entries]
  require(len(names)==len({x.casefold() for x in names}),"duplicate path")
  require(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith("/") and not any(x in i.filename for x in ("\\",":")) and ".." not in P(i.filename).parts for i in entries),"unsafe entry")
  roots={P(x).parts[0] for x in names};require(len(roots)==1,"single package root")
  root=roots.pop();return root,{n[len(root)+1:]:z.read(n) for n in names if not n.endswith("/")}
def insert(blob,anchor,addition):
 require(blob.count(anchor)==1,"ambiguous insert anchor")
 return blob.replace(anchor,addition+anchor)
def build(base,donor,out):
 base,donor,out=map(P,(base,donor,out));require(not out.exists(),"output exists")
 root,old=load(base,BASE);_,d=load(donor,DONOR)
 dm=json.loads(d["CH79-MANIFEST.json"]);require(set(dm["files"])|{"CH79-MANIFEST.json"}==set(d),"donor inventory mismatch")
 require(all(sha(d[k])==v for k,v in dm["files"].items()),"donor manifest mismatch")
 overlay=["Game/src/ch76-workspace.css","Game/src/ch76-workspace.js"]+sorted(dm["added"])
 require(len(overlay)==12 and all(k not in old for k in overlay),"overlay collision")
 new=old.copy();new.update({k:d[k] for k in overlay})
 index="Game/index.html";launcher="LAUNCH.html"
 for k in ["ch76-workspace","ch79-editorial"]:
  new[index]=insert(new[index],b"</head>",f'<link rel="stylesheet" href="src/{k}.css">\n'.encode())
  new[index]=insert(new[index],b'<script src="src/main.js">',f'<script src="src/{k}.js"></script>\n'.encode())
 q="ch76=on&amp;ch70c=B&amp;ch70h=A&amp;ch67l=A&amp;ch67s=B&amp;ch59=on&amp;ch59v=A&amp;ch57=B&amp;elx=1&amp;ofx=1"
 a=f'<a class="mode" data-mode="ch83-economic" href="Game/index.html?{q}"><b>CH83 · Qualified economy comparison</b><span>Qualified runtime, economic workspace.</span></a>\n      <a class="mode" data-mode="ch83-editorial" href="Game/index.html?ch79=on&amp;{q}"><b>CH83 · Qualified editorial comparison</b><span>Qualified runtime, economic workspace and offline typography. Internal comparison, not a release.</span></a>\n      '
 new[launcher]=insert(new[launcher],b'<a class="mode" data-mode="default"',a.encode())
 new[launcher]=insert(new[launcher],b'<a class="mode" data-mode="ch83-economic"',b'<p>CH83 comparison additions. Original CH76 manifest and checksum list are historical; see CH83-MANIFEST.json for current checksums.</p>\n      ')
 # The corrected runtime donor uses production localStorage, while the comparison
 # UI reads comparisonStorage. Restore the comparison-only namespace, never
 # auto-import raw production slots, delete or overwrite historical namespaces.
 sim="Game/src/sim.js"
 for before,after in [(b'localStorage.getItem("rps"+k)',b'comparisonStorage.getItem("rps"+k)'),(b'localStorage.setItem("rps"+k,saveStored())',b'comparisonStorage.setItem("rps"+k,saveStored())'),(b'localStorage.setItem("rpm"+k,JSON.stringify(metaOf()))',b'comparisonStorage.setItem("rpm"+k,JSON.stringify(metaOf()))'),(b'localStorage.removeItem("rpm"+k)',b'comparisonStorage.removeItem("rpm"+k)')]:
  require(new[sim].count(before)==1,"storage adapter anchor mismatch");new[sim]=new[sim].replace(before,after)
 changed=sorted(k for k in old if new[k]!=old[k]);require(changed==sorted([index,launcher,sim]),"unexpected mutations")
 modes=lambda b:re.findall(rb'data-mode="([^"]+)"',b)
 require(len(modes(old[launcher]))==26 and len(modes(new[launcher]))==28 and set(modes(old[launcher]))<=set(modes(new[launcher])),"launcher inventory mismatch")
 rec={"base_sha256":BASE,"base_commit":HEAD,"donor_sha256":DONOR,"changed":changed,"preserved":len(old)-len(changed),"added":overlay,"historical_manifests":"preserved byte for byte; current inventory below supersedes prior entry/launcher/sim adapter checksums","files":{k:sha(v) for k,v in sorted(new.items())},"modes":28,"default":"off"}
 new["CH83-MANIFEST.json"]=(json.dumps(rec,indent=2)+"\n").encode()
 out.parent.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  p=P(td)/"stage.zip"
  with zipfile.ZipFile(p,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(p) as z:require(z.testzip() is None,"invalid output")
  require(not out.exists(),"output appeared");os.rename(p,out)
 print(json.dumps({k:v for k,v in rec.items() if k!="files"}|{"zip_sha256":sha(out.read_bytes())}))
if __name__=="__main__":build(*sys.argv[1:4])
