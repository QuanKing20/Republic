"""CH91: converge verified CH88 save-confirmation safety onto exact CH89 Office archive."""
import hashlib,json,pathlib,stat,zipfile,tempfile,os,sys
P=pathlib.Path
BASE="e8abc8e6f61711e19da2938c403cc4c2631bac169ec922d29e05f6a3b636e6a9"
DONOR="309c39e65b02321f5383ff42fe96ac4414dd80380baa66b28335d57b50234587"
OLD_MENU="2c5de1a243980705dcc4e90187f642823994b79d6197705c7262b82390dcd7d0"
NEW_MENU="4b753611b86d62c2723bacfdb0068afd8dde503cf3d40b3acf7b178f84703d49"
MENU="Game/src/menu.js"
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,msg):
 if not ok:raise ValueError(msg)
def read_input(file,pin,manifest):
 require(sha(file.read_bytes())==pin,"wrong exact archive "+manifest)
 with zipfile.ZipFile(file) as z:
  infos=z.infolist();names=z.namelist()
  require(len(names)==len({n.casefold() for n in names}),"path collision")
  for i in infos:
   n=i.filename
   require(n and not stat.S_ISLNK(i.external_attr>>16) and not n.startswith("/") and not any(x in n for x in ("\\",":")) and ".." not in P(n).parts and not n.lower().endswith(".zip"),"unsafe or nested member")
  roots={P(n).parts[0] for n in names};require(len(roots)==1,"single root expected");root=roots.pop()
  fs={n[len(root)+1:]:z.read(n) for n in names if not n.endswith("/")}
 m=json.loads(fs[manifest]);require(set(m["files"])|{manifest}==set(fs),"inventory mismatch "+manifest)
 require(all(sha(fs[k])==v for k,v in m["files"].items()),"checksum mismatch "+manifest)
 return root,fs,m
def build(base,donor,out):
 base,donor,out=map(P,(base,donor,out));require(not out.exists(),"output exists")
 root,original,bm=read_input(base,BASE,"CH89-MANIFEST.json")
 donor_root,df,dm=read_input(donor,DONOR,"CH88-MANIFEST.json")
 require(root==donor_root,"root mismatch")
 require(bm.get("base_archive_sha256")==dm.get("base_archive_sha256") or bm.get("base_archive_sha256")=="e26ecb2373ceefd9940b8f57d7e4810b00eed889060427359b3d190b972f5b94","unexpected Office base")
 require(dm["base_archive_sha256"]=="e26ecb2373ceefd9940b8f57d7e4810b00eed889060427359b3d190b972f5b94","unexpected confirmation base")
 require(sha(original[MENU])==OLD_MENU and sha(df[MENU])==NEW_MENU and dm["changed"]==[MENU],"qualified donor mismatch")
 # Preserve CH88 manifest as historical donor receipt; its full-package file
 # inventory describes CH86+CH88, not this package; CH91 is the current authority.
 require("CH88-MANIFEST.json" not in original,"donor manifest collision")
 result=dict(original);result[MENU]=df[MENU];result["CH88-MANIFEST.json"]=df["CH88-MANIFEST.json"]
 require([k for k in original if original[k]!=result[k]]==[MENU],"unexpected changed files")
 manifest={"base_commit":"2b458d242aae03b572148ec79ce83747cbd306f7","base_archive_sha256":BASE,"donor_commit":"2b618baecada84faf41a41f75eb88be1fae2bc28","donor_archive_sha256":DONOR,"changed":[MENU],"added":["CH88-MANIFEST.json"],"preserved":len(original)-1,"historical_manifests":"CH88 donor manifest preserved as historical receipt, not full-package authority. All CH89 and earlier manifests unchanged. CH91 authoritative complete checksums.","files":{k:sha(v) for k,v in sorted(result.items())}}
 result["CH91-MANIFEST.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/"candidate.zip"
  with zipfile.ZipFile(stage,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(result.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:require(z.testzip() is None,"bad zip")
  require(not out.exists(),"output appeared");os.rename(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!="files"}|{"sha256":sha(out.read_bytes()),"size":out.stat().st_size}))
if __name__=="__main__":build(*sys.argv[1:4])
