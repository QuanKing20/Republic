"""CH110 v5 plus width-aware Justice comparison layout."""
import hashlib, importlib.util, json, pathlib, re, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v5",HERE/"build-v5.py")
v5=importlib.util.module_from_spec(spec);spec.loader.exec_module(v5)
sha=lambda b:hashlib.sha256(b).hexdigest()
def build(archive,out):
 out=P(out).resolve();v5.build(archive,out)
 profile=out/"tools/runtime-profile";inv=profile/"inventory.json"
 raw=inv.read_bytes()
 assert sha(raw)=="e74beffc8eefa28675428be8227945ef3b5a78002e628df90fb6c57cf26e5cc2"
 inventory=json.loads(raw)
 subprocess.run(["git","apply",str(HERE/"v6-justice.patch")],cwd=out,check=True)
 changed=[]
 for k,h in inventory.items():
  new=sha((out/k).read_bytes())
  if new!=h:changed.append(k);inventory[k]=new
 assert set(changed)=={"src/ch109-justice.css"},changed
 raw=(json.dumps(inventory,indent=2)+"\n").encode();inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1;launcher.write_text(text)
 print("CH110 v6 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
