"""Reproducible CH79 editorial candidate on exact verified CH76-ECO ZIP; no production changes."""
import hashlib,json,pathlib,sys,zipfile,shutil,tempfile,stat,os
P=pathlib.Path
BASE="83bc32b1c83e1456d02743eb6b0dc500e88e52e03df6294e8d79f9aa0696e607"
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def require(c,msg):
    if not c:raise ValueError(msg)
def safe(n):return bool(n) and "\\" not in n and ":" not in n and not P(n).is_absolute() and ".." not in P(n).parts
def build(src,out):
    src,out=map(P,(src,out));zout=out.with_suffix(".zip")
    require(sha(src)==BASE,"Incorrect CH76-ECO archive")
    require(not out.exists() and not zout.exists(),"Output exists")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".ch79-stage-",dir=out.parent) as td:
        stage=P(td)/"tree";stage.mkdir()
        with zipfile.ZipFile(src) as z:
            names=z.namelist();require(all(safe(n) for n in names),"Unsafe member")
            require(len(names)==len({n.casefold() for n in names}),"Duplicate/case collision")
            require(all(not stat.S_ISLNK(i.external_attr>>16) for i in z.infolist()),"Symlink member")
            z.extractall(stage)
        roots=list(stage.iterdir());require(len(roots)==1 and roots[0].is_dir(),"Single root required")
        root=roots[0];game=root/"Game";m=json.loads((root/"CH76-MANIFEST.json").read_text())
        before={str(p.relative_to(root)):sha(p) for p in root.rglob("*") if p.is_file()}
        require(set(before)==set(m["files"])|{"CH76-MANIFEST.json"},"Unexpected original entries")
        require(all(before[n]==h for n,h in m["files"].items()),"Original checksum failure")
        dest=game/"assets/ch79-fonts";dest.mkdir()
        for f in sorted((P(__file__).parent/"fonts").iterdir()):
            require(f.is_file() and f.suffix in (".ttf",".txt"),"Unexpected font input")
            shutil.copyfile(f,dest/f.name)
        for n in ["editorial.css","editorial.js"]:shutil.copyfile(P(__file__).parent/n,game/"src"/("ch79-"+n))
        def insert(f,anchor,s):
            t=f.read_text();require(t.count(anchor)==1,"Incorrect insertion anchor");f.write_text(t.replace(anchor,s+anchor))
        insert(game/"index.html","</head>",'<link rel="stylesheet" href="src/ch79-editorial.css">\n')
        insert(game/"index.html",'<script src="src/main.js">','<script src="src/ch79-editorial.js"></script>\n')
        insert(root/"LAUNCH.html",'<a class="mode" data-mode="ch76"','<a class="mode" data-mode="ch79" href="Game/index.html?ch79=on&amp;ch76=on&amp;ch70c=B&amp;ch70h=A&amp;ch67l=A&amp;ch67s=B&amp;ch59=on&amp;ch59v=A&amp;ch57=B&amp;elx=1&amp;ofx=1"><b>CH79 · Editorial desktop comparison</b><span>Offline fonts, readable labels and analytical workspaces. Internal comparison, not a release.</span></a>\n      ')
        after={str(p.relative_to(root)):sha(p) for p in root.rglob("*") if p.is_file()}
        changed=sorted(n for n in before if before[n]!=after.get(n))
        added=sorted(set(after)-set(before));require(changed==["Game/index.html","LAUNCH.html"],"Unexpected inherited changes")
        require(all(n.startswith("Game/assets/ch79-fonts/") or n in ["Game/src/ch79-editorial.css","Game/src/ch79-editorial.js"] for n in added),"Unexpected additions")
        rec={"base_zip_sha256":BASE,"base_commit":"59a7fe7309914552cd8f372397ddf5ef06b9a70a","changed":changed,"preserved":len(before)-len(changed),"added":added,"files":after,"default":"off","historical_manifests":"unchanged CH73 and CH76 manifests; CH79 overrides only entry and launcher"}
        (root/"CH79-MANIFEST.json").write_text(json.dumps(rec,indent=2)+"\n")
        archive=P(td)/"candidate.zip"
        with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
            for f in sorted(root.rglob("*")):
                if f.is_file():
                    i=zipfile.ZipInfo(str(f.relative_to(stage)),(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,f.read_bytes())
        require(not out.exists() and not zout.exists(),"Output appeared")
        os.rename(stage,out);os.rename(archive,zout)
    print(json.dumps({"package":str(zout),"sha256":sha(zout),"preserved":rec["preserved"],"changed":changed,"added":added}))
if __name__=="__main__":build(*sys.argv[1:3])
