"""Build an opt-in desktop candidate from the exact hosted CH73 ZIP; never edit input."""
import hashlib,json,pathlib,sys,zipfile,shutil
P=pathlib.Path
sha=lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
src,out=map(P,sys.argv[1:3])
assert sha(src)=="02f51942d46f196ccc5335596faf6e5bffaf28e4b28fe770bd1c1e183cd0d382", "Wrong CH73 package"
out.mkdir(parents=True,exist_ok=False)
with zipfile.ZipFile(src) as z:
    assert all(not P(n).is_absolute() and ".." not in P(n).parts for n in z.namelist())
    assert len(z.namelist())==len(set(z.namelist()))
    z.extractall(out)
root=next(out.iterdir()); game=root/"Game"; m=json.loads((root/"CH73-MANIFEST.json").read_text())
for n,v in m["files"].items():
    f=root/n if (root/n).is_file() else game/n
    assert sha(f)==(v if isinstance(v,str) else v["sha256"]),n
before={str(p.relative_to(root)):sha(p) for p in root.rglob("*") if p.is_file()}
for n in ("workspace.js","workspace.css"):shutil.copyfile(P(__file__).parent/n,game/"src"/("ch76-"+n))
def insert(f,anchor,value):
    s=f.read_text();assert s.count(anchor)==1,anchor;f.write_text(s.replace(anchor,value+anchor))
insert(game/"index.html","</head>",'<link rel="stylesheet" href="src/ch76-workspace.css">\n')
insert(game/"index.html",'<script src="src/main.js">','<script src="src/ch76-workspace.js"></script>\n')
insert(root/"LAUNCH.html",'<a class="mode" data-mode="ch59-a"','<a class="mode" data-mode="ch76" href="Game/index.html?ch76=on"><b>CH76 · Economic workspaces</b><span>Internal desktop Economy and Energy comparison, not a release.</span></a>\n      ')
after={str(p.relative_to(root)):sha(p) for p in root.rglob("*") if p.is_file()}
changed=[n for n in before if before[n]!=after[n]]
assert set(changed)=={"Game/index.html","LAUNCH.html"}
receipt={"base_commit":"0083e09ecdfc7b814cdbf8e7ca2107d84df38b62","base_zip_sha256":sha(src),"historical_manifest":"unchanged historical CH73 manifest; CH76 overrides exactly the paths below","changed":changed,"preserved":len(before)-len(changed),"added":sorted(set(after)-set(before)),"files":after,"default":"off"}
(root/"CH76-MANIFEST.json").write_text(json.dumps(receipt,indent=2)+"\n")
zip_out=out.with_suffix(".zip")
with zipfile.ZipFile(zip_out,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for f in sorted(root.rglob("*")):
        if f.is_file():
            i=zipfile.ZipInfo(str(f.relative_to(out)),(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,f.read_bytes())
print(json.dumps({"package":str(zip_out),"sha256":sha(zip_out),"preserved":receipt["preserved"],"changed":changed,"added":receipt["added"]}))
