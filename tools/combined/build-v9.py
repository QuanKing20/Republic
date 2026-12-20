"""CH111 v8 plus civic overlay: Elections, Office and Press graphics.
Adds two overlay files (src/vw-civic.css, src/vw-civic.js) and hooks them into the packaged index.html.
No existing src/ file changes, so the CH68/CH70 base-delta pins stay valid. Run against the CH110 archive like build-v8.py."""
import hashlib, importlib.util, json, pathlib, re, shutil, sys
P=pathlib.Path
HERE=P(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("v8",HERE/"build-v8.py")
v8=importlib.util.module_from_spec(spec);spec.loader.exec_module(v8)
sha=lambda b:hashlib.sha256(b).hexdigest()
SRC=HERE/"v9-civic"
def build(archive,out):
 out=P(out).resolve();v8.build(archive,out)
 profile=out/"tools/runtime-profile";inv=profile/"inventory.json"
 inventory=json.loads(inv.read_bytes())
 for n in ("vw-civic.css","vw-civic.js"):
  assert not (out/"src"/n).exists(),n
  shutil.copyfile(SRC/n,out/"src"/n)
 index=out/"index.html";html=index.read_text(encoding="utf-8")
 assert "vw-civic" not in html
 html,a=re.subn(r'</head>','<link rel="stylesheet" href="src/vw-civic.css">\n</head>',html,count=1)
 html,b=re.subn(r'(<script src="src/main\.js"[^>]*></script>)',r'<script src="src/vw-civic.js"></script>\n\1',html,count=1)
 assert a==1 and b==1,(a,b)
 index.write_text(html,encoding="utf-8")
 for k in ("index.html","src/vw-civic.css","src/vw-civic.js"):
  assert k=="index.html" or k not in inventory,k
  inventory[k]=sha((out/k).read_bytes())
 raw=(json.dumps(inventory,indent=2)+"\n").encode();inv.write_bytes(raw)
 launcher=profile/"launch.cjs"
 text,n=re.subn(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher.read_text())
 assert n==1;launcher.write_text(text)
 print("CH111 v9 inventory",sha(raw),"files",len(inventory))
if __name__=="__main__":build(sys.argv[1],sys.argv[2])
