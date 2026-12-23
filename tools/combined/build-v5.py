"""CH110 v4 plus integrated Chamber layout choice fix."""
import hashlib, importlib.util, json, pathlib, re, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v4",HERE/"build-v4.py")
v4=importlib.util.module_from_spec(spec);spec.loader.exec_module(v4)
sha=lambda b:hashlib.sha256(b).hexdigest()
def build(archive,out):
 out=P(out).resolve();v4.build(archive,out)
 profile=out/"tools/runtime-profile";inv=profile/"inventory.json"
 raw=inv.read_bytes()
 assert sha(raw)=="325284f81c136f4b56293a42c93eb8458d517c9a4ef38d5341f19b2f1cd4a23b"
 inventory=json.loads(raw)
 subprocess.run(["git","apply",str(HERE/"v5-layout.patch")],cwd=out,check=True)
 changed=[]
 for k,h in inventory.items():
  new=sha((out/k).read_bytes())
  if new!=h:changed.append(k);inventory[k]=new
 assert set(changed)=={"src/menu.js","src/legislature.js"},changed
 raw=(json.dumps(inventory,indent=2)+"\n").encode();inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1;launcher.write_text(text)
 print("CH110 v5 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
