"""CH110 v7 plus width-aware Energy and History reports."""
import hashlib, importlib.util, json, pathlib, re, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v7",HERE/"build-v7.py")
v7=importlib.util.module_from_spec(spec);spec.loader.exec_module(v7)
sha=lambda b:hashlib.sha256(b).hexdigest()
def build(archive,out):
 out=P(out).resolve();v7.build(archive,out)
 profile=out/"tools/runtime-profile";inv=profile/"inventory.json"
 raw=inv.read_bytes()
 assert sha(raw)=="85f08e6e0bc67906d361ecd204852cc984e9a46ee5f8934ef8bd0f13dfbc4daa"
 inventory=json.loads(raw)
 subprocess.run(["git","apply",str(HERE/"v8-reports.patch")],cwd=out,check=True)
 changed=[]
 for k,h in inventory.items():
  new=sha((out/k).read_bytes())
  if new!=h:changed.append(k);inventory[k]=new
 assert set(changed)=={"src/ch107-energy.css","src/ch104-archive.css"},changed
 raw=(json.dumps(inventory,indent=2)+"\n").encode();inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1;launcher.write_text(text)
 print("CH110 v8 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
