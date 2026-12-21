"""CH110 v8 plus readable Dispatch status."""
import hashlib, importlib.util, json, pathlib, re, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v8",HERE/"build-v8.py")
v8=importlib.util.module_from_spec(spec);spec.loader.exec_module(v8)
sha=lambda b:hashlib.sha256(b).hexdigest()
def build(archive,out):
 out=P(out).resolve();v8.build(archive,out)
 profile=out/"tools/runtime-profile";inv=profile/"inventory.json"
 raw=inv.read_bytes()
 assert sha(raw)=="7a92d6fbed04445d0a8a89831b1e919b363780de3c55a716b148b32e141cdfb9"
 inventory=json.loads(raw)
 subprocess.run(["git","apply",str(HERE/"v9-dispatch.patch")],cwd=out,check=True)
 changed=[]
 for k,h in inventory.items():
  new=sha((out/k).read_bytes())
  if new!=h:changed.append(k);inventory[k]=new
 assert set(changed)=={"src/lg-paper.css"},changed
 raw=(json.dumps(inventory,indent=2)+"\n").encode();inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1;launcher.write_text(text)
 print("CH110 v9 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
