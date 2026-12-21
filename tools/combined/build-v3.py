"""Compose four narrowly scoped, reviewed gameplay patches on exact CH110 v2."""
import hashlib, importlib.util, json, pathlib, re, subprocess, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v2",HERE/"build-v2.py")
v2=importlib.util.module_from_spec(spec)
spec.loader.exec_module(v2)
sha=lambda b:hashlib.sha256(b).hexdigest()
def build(archive,out):
 out=P(out).resolve()
 v2.build(archive,out)
 profile=out/"tools/runtime-profile"
 inv=profile/"inventory.json"
 inventory=json.loads(inv.read_text())
 for f in json.loads((HERE/"v3-patches.json").read_text()):
  k=f["filename"];target=out/k
  assert sha(target.read_bytes())==f["before"]==inventory[k],k
  subprocess.run(["git","apply","-"],cwd=out,input=("--- a/"+k+"\n+++ b/"+k+"\n"+f["patch"]+"\n").encode(),check=True)
  assert sha(target.read_bytes())==f["after"],k
  inventory[k]=f["after"]
 raw=(json.dumps(inventory,indent=2)+"\n").encode()
 inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1
 launcher.write_text(text)
 print("CH110 v3 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
