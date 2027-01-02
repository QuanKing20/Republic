"""Promote only the renderer in the disposable qualification launcher, never arithmetic/production."""
import hashlib,json,pathlib,shutil,sys,zipfile
src,root,atlas,perf,migration,out=map(pathlib.Path,sys.argv[1:7])
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_text())
a,p,m=map(read,[atlas,perf,migration])
assert not a.get("errors") and not a.get("failure") and len(a["rows"])==96 and len(a["keyboard"])==6
assert all(r["pixelExact"] and r["domExact"] and r["stateExact"] and not any(r["overflow"]) and not any(r["broken"]) for r in a["rows"])
assert len({r["id"] for r in a["rows"]})==96
assert {(r["w"],r["h"],r["home"]) for r in a["rows"]}=={(w,h,home) for w,h in [(1280,720),(1440,900),(1920,1080)] for home in ["OH","CA"]}
assert all(r["hashes"]["standard"]==r["hashes"]["optimized"] for r in a["rows"])
def stats(v):
 v=sorted(v);n=len(v)
 return {"n":n,"median":(v[(n-1)//2]+v[n//2])/2,"p95":v[(95*n+99)//100-1]}
for mode in ["standard","optimized"]:
 for metric in ["sync","twoFrames"]:
  assert a["summary"]["timing"][mode][metric]==stats([r["times"][mode][metric] for r in a["rows"]])
assert a["summary"]["timing"]["optimized"]["twoFrames"]["median"]<=a["summary"]["timing"]["standard"]["twoFrames"]["median"]*.95
assert a["summary"]["timing"]["optimized"]["twoFrames"]["p95"]<=a["summary"]["timing"]["standard"]["twoFrames"]["p95"]*1.05
assert p["defaultDecision"]["modes"]=={"partition":False,"scalar":False,"hybrid":False} and not p.get("errors") and not p.get("failure")
assert {c["st"] for c in p["cases"]}=={"OH","TX","NY","CA"} and len(p["cases"])==4
assert all(len(c["samples"])==24 and len({r["q"] for r in c["samples"]})==24 for c in p["cases"])
for c in p["cases"]:
 for mode in ["off","partition","scalar","hybrid"]:
  measured=stats([r["times"][mode] for r in c["samples"]])
  assert all(c["timing"][mode][k]==v for k,v in measured.items())
for mode in ["partition","scalar","hybrid"]:
 assert not all(c["timing"][mode]["median"]<=c["timing"]["off"]["median"]*.97 and c["timing"][mode]["p95"]<=c["timing"]["off"]["p95"]*1.05 and c["heap"][mode]<=c["heap"]["off"]*1.1 for c in p["cases"])
assert p["vectors"]["n"]>=90000 and p["vectors"]["stats"]["entries"]<=8192
assert len(m["cases"])==5 and all(r["pass"] for r in m["cases"]) and not m.get("errors") and not m.get("failure")
assert not root.exists() and not out.exists()
build=read(src/"TECH-DEFAULT-BUILD.json")
assert build["input"]=="c8332613c3495dcacb325e7a888f830f3d540ec46aa8c0fc8d00a7f3ee79b46e"
previous=read(src/"TECH-INTEGRATED-MANIFEST.json")
for k,h in previous["files"].items():
 assert sha((src/k).read_bytes())==build["changed"].get(k,{}).get("after",h)
shutil.copytree(src,root)
def rep(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
f=root/"START-TECH.cjs";s=f.read_text()
s=rep(s,'worker=true,ui=false,power="off"','worker=true,ui=true,power="off"')
s=rep(s,'"--sync","--ui","--power=partition"','"--sync","--ui","--no-ui","--power=partition"')
s=rep(s,'a.filter(x=>x.startsWith("--power=")).length<=1','a.filter(x=>x.startsWith("--power=")).length<=1&&!(a.includes("--ui")&&a.includes("--no-ui"))')
s=rep(s,'ui:a.includes("--ui")','ui:!a.includes("--no-ui")')
s=rep(s,'options: --sync --ui --power=partition OR --power=scalar','options: --sync --no-ui --power=partition OR --power=scalar OR --power=hybrid')
f.write_text(s)
(root/"START-TECH-EXPERIMENTAL.cmd").write_bytes(b'@echo off\r\ncd /d "%~dp0"\r\nnode START-TECH.cjs --power=hybrid\r\npause\r\n')
(root/"START-TECH.txt").write_text("""FEDERALIS DEFAULT-QUALIFICATION CANDIDATE — NOT PRODUCTION
Extract the entire ZIP once. Double-click START-TECH.cmd to run.
Default: retained interface renderer and background IndexedDB saves; original arithmetic.
Open printed http://127.0.0.1:47722 URL in a dedicated test browser profile.
Rollback comparison: node START-TECH.cjs --no-ui --sync
Optional calculations: --power=partition, --power=scalar, --power=hybrid
START-TECH-EXPERIMENTAL.cmd enables the experimental hybrid. No arithmetic default.
Manual save transfer: export your career JSON from the old game, then Load career → Import save file.
An empty isolated archive saves the explicitly imported career to Autosave, after confirmed storage completion.
Do not use irreplaceable saves for test qualification. Export and keep the old archive; no automatic migration.
Wait for pending writes; if save fails, export or save to another slot.
All existing comparison launchers/assets retained. Historical manifests describe their original stages.
No new services, network API, or fees. No production merge.
""")
(root/"TECH-DEFAULT-MANIFEST.json").write_text(json.dumps({"schema":"federalis.tech-default/1","input":build["input"],"default":{"ui":True,"worker":True,"power":"off"},"receipts":{k:sha(v.read_bytes()) for k,v in {"atlas":atlas,"perf":perf,"migration":migration}.items()},"files":{str(f.relative_to(root)):sha(f.read_bytes()) for f in sorted(root.rglob("*")) if f.is_file()}},indent=2)+"\n")
with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for f in sorted(root.rglob("*")):
  assert not f.is_symlink()
  if f.is_file():
   key="Federalis-Default-Qualification/"+f.relative_to(root).as_posix();assert not key.endswith(".zip")
   info=zipfile.ZipInfo(key,date_time=(2026,12,19,22,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16
   z.writestr(info,f.read_bytes())
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None
 for f in root.rglob("*"):
  if f.is_file():assert z.read("Federalis-Default-Qualification/"+f.relative_to(root).as_posix())==f.read_bytes()
 print(len(z.namelist()),out.stat().st_size,sha(out.read_bytes()))
