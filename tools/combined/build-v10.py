"""CH110 v9 plus civic graphics adapted from #463 (0525374)."""
import hashlib, importlib.util, json, pathlib, re, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v9",HERE/"build-v9.py")
v9=importlib.util.module_from_spec(spec);spec.loader.exec_module(v9)
sha=lambda b:hashlib.sha256(b).hexdigest()
def build(archive,out):
 out=P(out).resolve();v9.build(archive,out)
 profile=out/"tools/runtime-profile";inv=profile/"inventory.json"
 raw=inv.read_bytes()
 assert sha(raw)=="d1686cbf7c921f3233aa02ab1a26186143df5c4e17023f3161f75a8a7846ee23"
 inventory=json.loads(raw)
 subprocess.run(["git","apply",str(HERE/"v10-civic.patch")],cwd=out,check=True)
 assert "src/vw-civic.css" not in inventory
 inventory["src/vw-civic.css"]=sha((out/"src/vw-civic.css").read_bytes())
 changed=[]
 for k,h in inventory.items():
  new=sha((out/k).read_bytes())
  if new!=h:changed.append(k);inventory[k]=new
 assert set(changed)=={"src/scenes.js","src/raceview.js"},changed
 raw=(json.dumps(inventory,indent=2)+"\n").encode();inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1;launcher.write_text(text)
 print("CH110 v10 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
