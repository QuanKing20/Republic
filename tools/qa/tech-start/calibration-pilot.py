"""Development-only CH91 historical-reference initialization pilot. Never modify originals."""
import hashlib,json,pathlib,zipfile,stat,sys,tempfile,os
P=pathlib.Path
PIN="f00cde7906c24d0929bd3f50ddd6188b319dd38fd6274fabab4e94842f57a4be"
DATA="32a21c9fd5ef0ba2a7129d502c23b520aabafcf6a66f60d1f9bdb444e3d48b38"
ECON="08c98ee7d649fca9cb5032fd5ba025e85a3a8509e6167135f805ad43e369a457"
def sha(b):return hashlib.sha256(b).hexdigest()
def require(p,msg):
 if not p:raise ValueError(msg)
def main(archive,data,dest):
 archive,data,dest=map(P,(archive,data,dest));require(not dest.exists(),"output exists");require(sha(archive.read_bytes())==PIN,"wrong exact CH91 archive");require(sha(data.read_bytes())==DATA,"wrong exact BLS reference")
 rows=json.loads(data.read_bytes())["rows"];names={r["state"]:r["rateDec2025"] for r in rows};require(len(rows)==len(names)==50,"dataset coverage")
 with zipfile.ZipFile(archive) as z:
  infos=z.infolist();require(len(infos)==len({i.filename.casefold() for i in infos}),"colliding files")
  roots={P(i.filename).parts[0] for i in infos};require(len(roots)==1,"multiple roots");root=roots.pop()
  for i in infos:
   n=i.filename;require(n and not stat.S_ISLNK(i.external_attr>>16) and not n.startswith("/") and "\\" not in n and ":" not in n and ".." not in P(n).parts and not n.lower().endswith(".zip"),"unsafe archive member")
  files={i.filename[len(root)+1:]:z.read(i) for i in infos if not i.is_dir()}
 m=json.loads(files["CH91-MANIFEST.json"]);require(set(m["files"])|{"CH91-MANIFEST.json"}==set(files),"inventory");require(all(sha(files[k])==v for k,v in m["files"].items()),"checksum")
 # Get the exact game's two-letter state mapping from its pinned UI source, no freehand IDs.
 import re
 stn=re.search(r'const STN=(\{[^\n]+\});',files["Game/src/ui.js"].decode())
 require(stn is not None,"state mapping missing")
 state_names=dict(re.findall(r'([A-Z]{2}):"([^"]+)"',stn.group(1)));require(state_names.pop("DC",None)=="District of Columbia","DC alias mismatch");require(set(state_names.values())==set(names),"state mapping mismatch");raw=re.search(r'const RAW="([^"]+)"',files["Game/src/data.js"].decode());require(raw is not None and {a.split(":")[0] for a in raw.group(1).split(",")}==set(state_names),"game state inventory differs")
 rates={k:names[v] for k,v in state_names.items()}
 f="Game/src/economy.js";require(sha(files[f])==ECON,"economy pin mismatch")
 source=files[f].decode();needle="u:4,inv:1";require(source.count(needle)==1,"ambiguous mk baseline")
 # The initial unemployment scalar is set before existing fiscal and household-cohort initialization.
 # Query defaults off, no RNG use, no existing save load edits; not 2027 forecast.
 pre="// TECH-CAL lab only: December 2025 preliminary BLS reference, not 2027 forecast.\nconst TECH_CAL_RATES=Object.freeze("+json.dumps(rates,separators=(",",":"))+");\nconst techCalRate=id=>typeof location!==\"undefined\"&&new URLSearchParams(location.search).get(\"techcal\")===\"1\"?TECH_CAL_RATES[id]??4:4;\n"
 require(source.count('"use strict";')==1,"strict anchor")
 source=source.replace('"use strict";','"use strict";\n'+pre,1).replace(needle,"u:techCalRate(id),inv:1",1);files[f]=source.encode()
 receipt={"base_archive_sha256":PIN,"dataset_sha256":DATA,"reference":"BLS preliminary 2025-12 SA Table 1 historical reference only; scenario starts 2027, not a forecast","changed":[f],"before_economy_sha256":ECON,"after_economy_sha256":sha(files[f]),"preserved":len(files)-1,"files":{k:sha(v) for k,v in sorted(files.items())}}
 # Disposable directory, not an approved player ZIP. Fail on an existing destination; never modify original archive.
 dest.mkdir(parents=True,exist_ok=False)
 for k,b in files.items():
  p=dest/k;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
 (dest/"TECH-CAL-MANIFEST.json").write_text(json.dumps(receipt,indent=2)+"\n")
 print(json.dumps({k:v for k,v in receipt.items() if k!="files"}))
if __name__=="__main__":main(*sys.argv[1:4])
