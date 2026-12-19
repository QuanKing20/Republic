"""Build opt-in CH76-ECO from the exact hosted CH73 ZIP, fail closed even under python -O."""
import hashlib,json,pathlib,sys,zipfile,shutil,tempfile,stat,os
P=pathlib.Path
BASE_SHA="02f51942d46f196ccc5335596faf6e5bffaf28e4b28fe770bd1c1e183cd0d382"
sha=lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
def require(condition, message):
    if not condition:
        raise ValueError(message)
def safe_relative(n):
    return bool(n) and "\\" not in n and ":" not in n and not P(n).is_absolute() and ".." not in P(n).parts
def build(src,out):
    src,out=map(P,(src,out)); zip_out=out.with_suffix(".zip")
    require(sha(src)==BASE_SHA,"Wrong CH73 package")
    require(not out.exists() and not zip_out.exists(),"Output already exists")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".ch76-stage-",dir=out.parent) as tmp:
        stage=P(tmp)/"tree";stage.mkdir()
        with zipfile.ZipFile(src) as z:
            names=z.namelist()
            require(all(safe_relative(n) for n in names),"Unsafe archive member")
            require(len(names)==len(set(names)),"Duplicate archive member")
            require(len({n.casefold() for n in names})==len(names),"Case-insensitive archive collision")
            require(all(not stat.S_ISLNK(i.external_attr>>16) for i in z.infolist()),"Symlink archive member")
            z.extractall(stage)
        roots=list(stage.iterdir());require(len(roots)==1 and roots[0].is_dir(),"Expected single package root")
        root=roots[0];game=root/"Game";m=json.loads((root/"CH73-MANIFEST.json").read_text())
        for n,v in m["files"].items():
            require(safe_relative(n),"Unsafe manifest path")
            f=root/n if (root/n).is_file() else game/n
            require(sha(f)==(v if isinstance(v,str) else v["sha256"]),f"Bad manifest hash: {n}")
        before={str(p.relative_to(root)):sha(p) for p in root.rglob("*") if p.is_file()}
        added_names={"Game/src/ch76-workspace.js","Game/src/ch76-workspace.css"}
        require(not added_names.intersection(before),"Overlay already exists")
        for n in ("workspace.js","workspace.css"):shutil.copyfile(P(__file__).parent/n,game/"src"/("ch76-"+n))
        def insert(f,anchor,value):
            s=f.read_text();require(s.count(anchor)==1,f"Missing or duplicate anchor: {anchor}");f.write_text(s.replace(anchor,value+anchor))
        insert(game/"index.html","</head>",'<link rel="stylesheet" href="src/ch76-workspace.css">\n')
        insert(game/"index.html",'<script src="src/main.js">','<script src="src/ch76-workspace.js"></script>\n')
        insert(root/"LAUNCH.html",'<a class="mode" data-mode="ch59-a"','<a class="mode" data-mode="ch76" href="Game/index.html?ch76=on"><b>CH76 · Economic workspaces</b><span>Internal desktop Economy and Energy comparison, not a release.</span></a>\n      ')
        after={str(p.relative_to(root)):sha(p) for p in root.rglob("*") if p.is_file()}
        changed=[n for n in before if before[n]!=after.get(n)]
        require(set(changed)=={"Game/index.html","LAUNCH.html"},"Unexpected changed files")
        require(set(after)-set(before)==added_names,"Unexpected added files")
        receipt={"base_commit":"0083e09ecdfc7b814cdbf8e7ca2107d84df38b62","base_zip_sha256":sha(src),"historical_manifest":"unchanged historical CH73 manifest; CH76 overrides exactly the paths below","changed":changed,"preserved":len(before)-len(changed),"added":sorted(set(after)-set(before)),"files":after,"default":"off"}
        (root/"CH76-MANIFEST.json").write_text(json.dumps(receipt,indent=2)+"\n")
        archive=P(tmp)/"candidate.zip"
        with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
            for f in sorted(root.rglob("*")):
                if f.is_file():
                    i=zipfile.ZipInfo(str(f.relative_to(stage)),(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,f.read_bytes())
        require(not out.exists() and not zip_out.exists(),"Output appeared during build")
        os.rename(stage,out)
        os.rename(archive,zip_out)
    print(json.dumps({"package":str(zip_out),"sha256":sha(zip_out),"preserved":receipt["preserved"],"changed":changed,"added":receipt["added"]}))
if __name__=="__main__":
    build(*sys.argv[1:3])
