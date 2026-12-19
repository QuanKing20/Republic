"""CH88 portable, exact-CH85/CH86 comparison overlay: no implicit overwrite on career replacement."""
import hashlib,json,pathlib,sys,tempfile,zipfile,stat,os
P=pathlib.Path
PINS={
 "b524f0a9f5f922bbf9997746d44c332b8644f845b527c139e93e450a5ee34365":("0ce3a29edbfb34efae2e5b9f92701c0dca24b00f","CH85-MANIFEST.json"),
 "e26ecb2373ceefd9940b8f57d7e4810b00eed889060427359b3d190b972f5b94":("090cb018b7a4084f80fe4170440940b2b2b7bfa5","CH86-MANIFEST.json"),
}
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,msg):
 if not ok:raise ValueError(msg)
def replace(data,a,b):
 require(data.count(a)==1,"anchor mismatch");return data.replace(a,b)
old_handler='''function askSave(){const k=(["1","2","3"].find(x=>!slotMeta(x))||"3");if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserThenProceed(k);if(sv(k,1))proceed();else{MN.saveError=msg="Save failed. Your current career has been kept. Cancel and export a file before continuing.";render()}}'''
new_handler='''// CH88: the prompt may remain open while another tab saves. Re-check the exact displayed
// slot; never choose a replacement destination silently. An orphan metadata record is occupied.
function askSlotEmpty(k){if(!["1","2","3"].includes(k)||(MN.ask==="load"&&String(MN.arg)===k))return false;
 try{if(typeof SB!=="undefined"&&SB.enabled)return SB.ready&&SB.metas[k]===null;
 return comparisonStorage.getItem("rps"+k)===null&&comparisonStorage.getItem("rpm"+k)===null}catch(e){return false}}
function askSave(k){if(!G||MN.v!=="ask"||!askSlotEmpty(k)){MN.saveError=msg="That slot is no longer available. Nothing was overwritten. Review the updated choices, export your career, or cancel.";render();return}
 if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserThenProceed(k);
 if(sv(k,1))proceed();else{MN.saveError=msg="Save failed. Your current career has been kept. Cancel and export a file before continuing.";render()}}'''
old_head='''const m=G.me,k=(["1","2","3"].find(x=>!slotMeta(x))||"3"),over=slotMeta(k),what='''
new_head='''const m=G.me,k=["1","2","3"].find(askSlotEmpty),what='''
old_button='''<button onclick="askSave()">Save this career to Slot ${k}${over?" (replaces "+esc(over.nm||"an older save")+")":""}, then continue</button>'''
new_button='''${k?`<button onclick="askSave('${k}')">Save this career to Slot ${k}, then continue</button>`:`<p role="status">No empty manual save slot is available. Existing archives will not be overwritten from this prompt. Export a file copy, cancel to manage the archive, or continue without saving.</p>`}<button class="s" onclick="exportSave()">Export this career to file</button>'''
def patch(data):
 s=data.decode('utf8')
 for a,b in [(old_handler,new_handler),(old_head,new_head),(old_button,new_button)]:s=replace(s,a,b)
 return s.encode('utf8')
def build(src,out):
 src,out=map(P,(src,out));pin=sha(src.read_bytes());require(pin in PINS,"wrong exact input");base,mp=PINS[pin];require(not out.exists(),"output exists")
 with zipfile.ZipFile(src) as z:
  infos=z.infolist();names=z.namelist();require(len(names)==len({n.casefold() for n in names}),"path collision")
  require(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith("/") and not any(x in i.filename for x in ("\\",":")) and ".." not in P(i.filename).parts for i in infos),"unsafe member")
  roots={P(n).parts[0] for n in names};require(len(roots)==1,"single root");root=roots.pop();old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith("/")}
 m=json.loads(old[mp]);require(set(m["files"])|{mp}==set(old),"inventory mismatch");require(all(sha(old[k])==v for k,v in m["files"].items()),"checksum mismatch")
 new=dict(old);k="Game/src/menu.js";require(sha(old[k])=="2c5de1a243980705dcc4e90187f642823994b79d6197705c7262b82390dcd7d0","unqualified menu blob");new[k]=patch(old[k]);require(new[k]!=old[k],"no change")
 manifest={"base_archive_sha256":pin,"base_commit":base,"changed":[k],"preserved":len(old)-1,"files":{k:sha(v) for k,v in sorted(new.items())},"historical_manifests":"Preserved unchanged. CH88 supersedes menu.js checksum only. No production source/pin changes."}
 new["CH88-MANIFEST.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/"candidate.zip"
  with zipfile.ZipFile(stage,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:require(z.testzip() is None,"bad zip")
  require(not out.exists(),"output appeared");os.rename(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!="files"}|{"sha256":sha(out.read_bytes()),"size":out.stat().st_size}))
if __name__=="__main__":build(*sys.argv[1:3])
