"""Combine exact CH108 and CH413 alternatives into one selectable isolated desktop package."""
import hashlib,json,pathlib,sys,zipfile,stat,tempfile,importlib.util
P=pathlib.Path
CH108="133a4073e587193b0e0c8afd416ab1400671ce70792f4be029e8b04de3e115a5"
CH106="ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3"
sha=lambda b:hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def once(s,a,b):
 req(s.count(a)==1,"anchor "+a[:80]);return s.replace(a,b,1)
def load_archive(p,pin,manifest):
 req(sha(P(p).read_bytes())==pin,"archive pin")
 with zipfile.ZipFile(p) as z:
  ns=z.namelist();req(len(ns)==len(set(n.casefold() for n in ns)),"duplicate")
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith("/") and ".." not in P(i.filename).parts and "\\" not in i.filename for i in z.infolist()),"unsafe archive")
  root=ns[0].split("/",1)[0]+"/";req(all(n.startswith(root) for n in ns),"archive root")
  data={n[len(root):]:z.read(n) for n in ns}
 m=json.loads(data[manifest]);req(set(data)==set(m["files"])|{manifest},"manifest inventory")
 for k,h in m["files"].items():req(sha(data[k])==h,k)
 return data
def run_builder(file,archive,out):
 spec=importlib.util.spec_from_file_location("exact_overlay",file);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);mod.main(archive,out)
def main(ch108,ch106,out):
 out=P(out);req(not out.exists(),"output exists");d=load_archive(ch108,CH108,"CH108-MANIFEST.json");req(len(d)==898,"CH108 count")
 req(sha(P(ch106).read_bytes())==CH106,"CH106 pin")
 here=P(__file__).resolve().parent;lab=here.parent/"tech-next"
 ui="Game/src/ui.js";util="Game/src/util.js"
 req(sha(d[ui])=="81e28f9382dbdc899c01c1cb596473117078a059e1d82999cb28e90171eeb48f","ui base")
 req(sha(d[util])=="c200f5bdc9ba74fccfe165401807f8d883ae9562abc8f379ab5b15692d59f576","util base")
 with tempfile.TemporaryDirectory() as tmp:
  a=P(tmp)/"partition";b=P(tmp)/"scalar";run_builder(lab/"build.py",ch106,a);run_builder(lab/"build-scalar.py",ch106,b)
  u=(a/ui).read_bytes();pv=(a/util).read_bytes();sv=(b/util).read_bytes()
  req(sha(u)=="acb0aa53413d73aa81c5ababdb3a46a38503a7bc636ba8d62c524388a5144a0a","ui descendant")
  req(sha(pv)=="4d8b165acffd36c2afc972d824ae89fe55672c610b7e0d51487e29eb12ab343e","partition descendant")
  req(sha(sv)=="49968aa5cbcf1758bed8328f24885faf905c0d74f5250227af211af9b8c8e93d","scalar descendant")
  scalar=sv.decode();scalar=scalar[scalar.index("const TN_SCALAR_POWER = "):scalar.index("// Experimental scalar double-double path only")]
  p=pv.decode();p=once(p,"// TECH-NEXT: profile-guided exact memoization",scalar+"// TECH-NEXT: profile-guided exact memoization")
  p=once(p,'const TF_POWER_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfpower")==="1";','''const TN_POWER_MODE=typeof location!=="undefined"?new URLSearchParams(location.search).get("tfpower"):"off";
const TF_POWER_ON=TN_POWER_MODE==="1"||TN_POWER_MODE==="partition";''')
  p=once(p,"function rPower(x,y){\n if(!TF_POWER_ON","function rPower(x,y){\n if(TN_POWER_MODE===\"scalar\")return TN_SCALAR_POWER(x,y);\n if(!TF_POWER_ON")
  d[ui]=u;d[util]=p.encode()
 # All game paths verified by a new manifest, old CH108 intact in original archive.
 gm=json.loads(d["CH108-RUNTIME-GAME.json"]);req(set(gm["files"])=={k for k in d if k.startswith("Game/")},"game inventory")
 gm["schema"]="federalis.tech-integrated.game/1";gm["files"]={k:sha(d[k]) for k in gm["files"]}
 manifest=(json.dumps(gm,indent=2)+"\n").encode();d["TECH-INTEGRATED-GAME.json"]=manifest
 launch=d["START-CH108.cjs"].decode().replace("47720","47721").replace("ea0f2b34f7691d62ff526fbca8eb928ef9d727b9f1da4cda68ffbb16fe071916",sha(manifest)).replace("CH108-RUNTIME-GAME.json","TECH-INTEGRATED-GAME.json").replace("federalis.ch108.game/1","federalis.tech-integrated.game/1")
 launch=once(launch,"{testPort=port,worker=true}={}","{testPort=port,worker=true,ui=false,power=\"off\"}={}")
 launch=once(launch,"assert.ok(Number.isInteger(testPort)","assert.ok([\"off\",\"partition\",\"scalar\"].includes(power)&&typeof ui===\"boolean\"&&typeof worker===\"boolean\");\n assert.ok(Number.isInteger(testPort)")
 launch=once(launch,'+(worker?"&saveworker=1":"");','+(worker?"&saveworker=1":"")+(ui?"&tfui=1":"")+(power!=="off"?"&tfpower="+power:"");')
 begin=launch.index("if(require.main===module)")
 launch=launch[:begin]+'''if(require.main===module){try{const a=process.argv.slice(2);assert.ok(a.length===new Set(a).size&&a.every(x=>["--sync","--ui","--power=partition","--power=scalar"].includes(x))&&a.filter(x=>x.startsWith("--power=")).length<=1,"options: --sync --ui --power=partition OR --power=scalar");const power=a.find(x=>x.startsWith("--power="))?.split("=")[1]||"off";const lab=start(__dirname,{worker:!a.includes("--sync"),ui:a.includes("--ui"),power});lab.listen().then(url=>console.log("Federalis isolated technology lab. Use a dedicated test browser profile, no automatic migration. Wait for saves before closing.\\n"+url)).catch(e=>{console.error(e.message);process.exitCode=1})}catch(e){console.error(e.message);process.exitCode=1}}
module.exports={start,port};
'''
 d["START-TECH.cjs"]=launch.encode()
 # Retire old launcher in this new package because its old pin intentionally rejects the new source files.
 d["START-CH108.cjs"]=b'"use strict";console.error("This is the newer integrated package. Run node START-TECH.cjs instead. Original CH108 archive is unchanged.");process.exitCode=1;\n'
 d["START-CH108.txt"]=b"Use START-TECH.txt for the integrated package. The original CH108 archive was preserved separately.\n"
 d["START-TECH.txt"]=b'''FEDERALIS INTEGRATED TECHNOLOGY LAB (not production release)
Extract the whole ZIP once. Open PowerShell here.
node START-TECH.cjs                    CH108 background save, standard renderer/power (recommended comparison)
node START-TECH.cjs --ui --power=partition    experimental integrated renderer and partition cache
node START-TECH.cjs --ui --power=scalar       experimental integrated renderer and scalar arithmetic
node START-TECH.cjs --sync              synchronous IndexedDB option
Open the printed 127.0.0.1:47721 URL in a separate test browser profile.
Do not use an important career. No automatic migration. Wait for pending saves and verify export before closing.
You can switch options by stopping and restarting the server on the SAME port in the SAME test profile.
Only one server per port. Existing CH108 package/origin remains separate. No Internet API or additional spending.
Double-click START-TECH.cmd (standard) or START-TECH-EXPERIMENTAL.cmd (opt-in renderer+partition).
'''
 d["START-TECH.cmd"]=b'@echo off\r\ncd /d "%~dp0"\r\nnode START-TECH.cjs\r\npause\r\n'
 d["START-TECH-EXPERIMENTAL.cmd"]=b'@echo off\r\ncd /d "%~dp0"\r\nnode START-TECH.cjs --ui --power=partition\r\npause\r\n'
 orig=load_archive(ch108,CH108,"CH108-MANIFEST.json");changed={k:{"before":sha(orig[k]),"after":sha(v)} for k,v in d.items() if k in orig and orig[k]!=v};added=sorted(set(d)-set(orig))
 req(set(changed)=={ui,util,"START-CH108.cjs","START-CH108.txt"},"unexpected source change")
 receipt={"schema":"federalis.tech-integrated/1","archive":CH108,"sourceArchive":CH106,"changed":changed,"added":added,"unchanged":len(orig)-len(changed),"files":{k:sha(v) for k,v in sorted(d.items())}}
 d["TECH-INTEGRATED-MANIFEST.json"]=(json.dumps(receipt,indent=2)+"\n").encode()
 out.mkdir(parents=True)
 for k,v in d.items():f=out/k;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(v)
 print(json.dumps({k:v for k,v in receipt.items() if k!="files"},indent=2))
if __name__=="__main__":main(*sys.argv[1:])
