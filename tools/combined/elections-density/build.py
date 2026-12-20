"""V12 Elections density: V11 package plus a scoped presentation patch (scenes.js facts strip, vw-civic.css).
    python tools/combined/elections-density/build.py <extracted V11 dir> <new output dir>
Pins: V11 ZIP SHA256 42ed61df5948400361fcb4e48db66b1029560a50252429fac9d9de999b525f7c (inventory below). Only src/scenes.js and
src/vw-civic.css change; the inventory entries and the launcher INVENTORY_SHA are rehashed. No mechanics, saves or portraits."""
import hashlib, json, pathlib, re, shutil, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
V11_INVENTORY="e5d676fbe57f67e441eb3174ce30c0a6ca5735ea2586697ff621ce22b7e57a0e"
def build(src,out):
 src=P(src).resolve();out=P(out).resolve()
 assert not out.exists(),"output must be new"
 inv=src/"tools/runtime-profile/inventory.json"
 assert sha(inv.read_bytes())==V11_INVENTORY,"input is not the V11 package"
 shutil.copytree(src,out)
 subprocess.run(["git","apply","--whitespace=nowarn",str(HERE/"elections-density.patch")],cwd=out,check=True)
 profile=out/"tools/runtime-profile";inventory=json.loads((profile/"inventory.json").read_bytes());changed=[]
 for k,h in inventory.items():
  new=sha((out/k).read_bytes())
  if new!=h:changed.append(k);inventory[k]=new
 assert set(changed)=={"src/scenes.js","src/vw-civic.css"},changed
 raw=(json.dumps(inventory,indent=2)+"\n").encode();(profile/"inventory.json").write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text(encoding="utf-8"))
 assert n==1;launcher.write_text(text,encoding="utf-8")
 print("V12 elections-density inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
