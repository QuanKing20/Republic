"""Subprocess negative gates for both ordinary and optimized Python."""
import hashlib,json,pathlib,subprocess,sys,tempfile,zipfile,warnings
P=pathlib.Path;builder=P(__file__).with_name("build.py").resolve()
def require(c,m):
    if not c: raise RuntimeError(m)
def package(p,case):
    index=b'<head></head><script src="src/main.js"></script>';launch=b'<a class="mode" data-mode="ch59-a"'
    if case=="missing-anchor":index=b'<head><script src="src/main.js"></script>'
    if case=="duplicate-anchor":index+=b'</head>'
    names={"Root/Game/index.html":index,"Root/LAUNCH.html":launch}
    hashes={"index.html":hashlib.sha256(index).hexdigest(),"LAUNCH.html":hashlib.sha256(launch).hexdigest()}
    if case=="manifest-digest": hashes["index.html"]="0"*64
    names["Root/CH73-MANIFEST.json"]=json.dumps({"files":hashes}).encode()
    # empty directory allows valid fixture to create native overlay source files
    names["Root/Game/src/"]=b""
    if case=="overlay-collision":names["Root/Game/src/ch76-workspace.js"]=b"inherited"
    if case=="unsafe":names["Root/../escape"]=b"bad"
    if case=="case-collision":names["root/game/INDEX.html"]=b"bad"
    with warnings.catch_warnings(),zipfile.ZipFile(p,"w") as z:
        warnings.simplefilter("ignore")
        for n,v in names.items():z.writestr(n,v)
        if case=="duplicate-member":z.writestr("Root/LAUNCH.html",launch)
def main():
    results=[]
    with tempfile.TemporaryDirectory() as t:
        t=P(t)
        for optimize in [False,True]:
            for case in ["wrong-base","manifest-digest","duplicate-member","missing-anchor","duplicate-anchor","overlay-collision","unsafe","case-collision","valid"]:
                src=t/(case+".zip");out=t/(case+("-O" if optimize else "-ordinary"))
                package(src,case)
                code="import importlib.util,sys; s=importlib.util.spec_from_file_location('build',sys.argv[1]); m=importlib.util.module_from_spec(s);s.loader.exec_module(m);"
                if case!="wrong-base":code+="m.BASE_SHA=m.sha(m.P(sys.argv[2]));"
                code+="m.build(sys.argv[2],sys.argv[3])"
                cmd=[sys.executable]+(["-O"] if optimize else [])+["-c",code,str(builder),str(src),str(out)]
                r=subprocess.run(cmd,capture_output=True,text=True)
                expected=case=="valid"
                ok=(r.returncode==0)==expected and out.exists()==expected and out.with_suffix(".zip").exists()==expected
                results.append({"mode":"optimized" if optimize else "ordinary","case":case,"pass":ok,"exit":r.returncode,"detail":r.stderr.splitlines()[-1] if r.stderr else r.stdout.strip()})
                require(ok,f"{case} optimize={optimize}: {r.stderr}")
    print(json.dumps({"pass":all(x["pass"] for x in results),"results":results},indent=2))
if __name__=="__main__":main()
