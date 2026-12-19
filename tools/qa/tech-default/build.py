"""Build only from the exact #415 playable package; preserve every unrelated file."""
import hashlib,json,pathlib,sys,zipfile
archive, root = map(pathlib.Path,sys.argv[1:3])
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(archive.read_bytes())=="c8332613c3495dcacb325e7a888f830f3d540ec46aa8c0fc8d00a7f3ee79b46e"
assert not root.exists()
with zipfile.ZipFile(archive) as z:
    names=z.namelist()
    assert len(names)==len(set(names))
    top=names[0].split("/")[0]
    assert all(n.startswith(top+"/") and ".." not in pathlib.PurePosixPath(n).parts and "\\" not in n for n in names)
    for n in names:
        if not n.endswith("/"):
            p=root/n.split("/",1)[1];p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(n))
m=json.loads((root/"TECH-INTEGRATED-MANIFEST.json").read_text())
actual={str(p.relative_to(root)):sha(p.read_bytes()) for p in root.rglob("*") if p.is_file()}
assert set(actual)==set(m["files"])|{"TECH-INTEGRATED-MANIFEST.json"}
assert all(actual[k]==v for k,v in m["files"].items())
p=root/"Game/src/util.js";s=p.read_text()
assert actual["Game/src/util.js"]=="747d39cd3726874ee639270effa049c917d075be6c008cc8acfc2e72d86768d5"
def replace(s,a,b):
    assert s.count(a)==1,a
    return s.replace(a,b)
s=replace(s,'TN_POWER_MODE==="partition";','TN_POWER_MODE==="partition"||TN_POWER_MODE==="hybrid";')
s=replace(s,'function rPower(x,y){','const TN_POWER_MISS=TN_POWER_MODE==="hybrid"?TN_SCALAR_POWER:RULE_RAW_POWER;\nfunction rPower(x,y){')
s=replace(s,'y===0||y===1)return RULE_RAW_POWER(x,y);','y===0||y===1)return TN_POWER_MISS(x,y);')
s=replace(s,'if(!cap)return RULE_RAW_POWER(x,y);','if(!cap)return TN_POWER_MISS(x,y);')
s=replace(s,'const val=RULE_RAW_POWER(x,y);TF_POWER_STATS.miss++;','const val=TN_POWER_MISS(x,y);TF_POWER_STATS.miss++;')
p.write_text(s)
menu=root/"Game/src/menu.js";s=menu.read_text()
s=replace(s,'function impDo(){MN.importError="";if(loadText(MN.txt))','function impDo(){const fresh=typeof SB!=="undefined"&&SB.enabled&&SB.ready&&!SB.busy&&!SB.pending&&!G&&["A","1","2","3"].every(k=>SB.metas[k]===null);MN.importError="";const imported=loadText(MN.txt);if(imported)')
s=replace(s,'MN.txt=null;MN.ask=null;MN.fname=null;render()}','MN.txt=null;MN.ask=null;MN.fname=null;render();if(imported&&fresh)saveBrowserImportedCareer()}')
menu.write_text(s)
sb=root/"Game/src/save-browser.js";s=sb.read_text()
s=replace(s,'async function saveBrowserExit(){',"""// A user-selected import into an empty isolated archive gets an acknowledged
// first autosave. Never migrate automatically; never overwrite an observed or
// concurrently created slot. The existing revision check remains authoritative.
async function saveBrowserImportedCareer(){
 if(SB.busy||SB.pending||!G||!SB.ready||!["A","1","2","3"].every(k=>SB.metas[k]===null))return false;
 SB.busy="Keeping imported career";render();
 try{
  const ok=await saveBrowserWrite("A",1);
  msg=ok?"Imported career saved to autosave.":"Imported career is open but not saved. Export it or save to another slot before closing.";
  return ok;
 }finally{SB.busy="";render()}
}
async function saveBrowserExit(){""")
sb.write_text(s)
gp=root/"TECH-INTEGRATED-GAME.json";g=json.loads(gp.read_text())
for k in ["Game/src/util.js","Game/src/menu.js","Game/src/save-browser.js"]:g["files"][k]=sha((root/k).read_bytes())
gp.write_text(json.dumps(g,indent=2)+"\n")
p=root/"START-TECH.cjs";s=p.read_text();s=replace(s,'port=47721,manifestPin="cea1fb32ad4484d97a4c25cd340985bc068192826d5a2a8a6ae8b21e89422de2"','port=47722,manifestPin="'+sha(gp.read_bytes())+'"')
s=replace(s,'["off","partition","scalar"]','["off","partition","scalar","hybrid"]')
s=replace(s,'"--power=scalar"','"--power=scalar","--power=hybrid"')
p.write_text(s)
changed={k:{"before":h,"after":sha((root/k).read_bytes())} for k,h in actual.items() if sha((root/k).read_bytes())!=h}
assert set(changed)=={"Game/src/util.js","Game/src/menu.js","Game/src/save-browser.js","TECH-INTEGRATED-GAME.json","START-TECH.cjs"}
(root/"TECH-DEFAULT-BUILD.json").write_text(json.dumps({"input":sha(archive.read_bytes()),"changed":changed,"unchanged":len(actual)-len(changed)},indent=2)+"\n")
print(json.dumps(changed,indent=2))
