"""Disposable, exact CH106 transaction UI lab. Never modifies input or published game."""
import hashlib, json, pathlib, sys, zipfile
PIN="ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3"
def sha(b):return hashlib.sha256(b).hexdigest()
def require(x,m):
    if not x:raise RuntimeError(m)
def replace1(s,a,b):
    require(s.count(a)==1,"anchor count: "+a[:100])
    return s.replace(a,b,1)
def main():
    archive,out=map(pathlib.Path,sys.argv[1:])
    require(sha(archive.read_bytes())==PIN,"wrong archive")
    require(not out.exists(),"output exists")
    with zipfile.ZipFile(archive) as z:
        names=z.namelist()
        require(len(names)==len(set(names))==892 and z.testzip() is None,"archive members")
        prefix="Republic-CH76-Qualified-Combined-1219/"
        require(all(n.startswith(prefix) and not pathlib.PurePosixPath(n).is_absolute() and '..' not in pathlib.PurePosixPath(n).parts for n in names),"paths")
        data={n[len(prefix):]:z.read(n) for n in names}
    manifest=json.loads(data["CH106-MANIFEST.json"])
    require(set(manifest["files"])==set(data)-{"CH106-MANIFEST.json"},"manifest inventory")
    for name,digest in manifest["files"].items():require(sha(data[name])==digest,"hash mismatch: "+name)
    before={k:sha(v) for k,v in data.items()}
    p="Game/src/preview.js";s=data[p].decode()
    s=replace1(s,'const COMPARE_PREFIX = "republic.compare12.";','''// TECH-SAVE: separate lab namespace even if requested on an unsupported origin.
const TECH_SAVE_REQUESTED = new URLSearchParams(location.search).get("techsave")==="1";
const TECH_SAVE_ALLOWED = TECH_SAVE_REQUESTED && location.protocol==="http:" && location.hostname==="127.0.0.1";
const TECH_SAVE_DB = "republic-techruntime-ch106-v1";
const COMPARE_PREFIX = TECH_SAVE_REQUESTED ? "republic.techruntime.ch106." : "republic.compare12.";''')
    s=replace1(s,'  function previousSlots() {','  function previousSlots() {\n    if(TECH_SAVE_REQUESTED)return []; // Explicit export/import only.')
    s=replace1(s,'  function importPrevious(ns, k) {','  function importPrevious(ns, k) {\n    if(TECH_SAVE_REQUESTED)return {ok:false,reason:"invalid"};')
    data[p]=s.encode()
    p="Game/src/save-browser.js";s=data[p].decode()
    s=replace1(s,'const SB={enabled:false,','const SB={enabled:TECH_SAVE_REQUESTED,')
    s=replace1(s,'Large-career storage preview · IndexedDB','Isolated transaction lab · IndexedDB · Export/import files only')
    s=replace1(s,'function saveBrowserRemember(k,record){SB.metas[k]=record?saveMetaFrom(record.text,record.meta):null}', '''function saveBrowserRemember(k,record){
 if(!record){SB.metas[k]=null;return}
 // Lab records are modern snapshots produced by this exact runtime. Metadata cannot authorize overwriting an invalid record.
 try{
  const x=parseSave(record.text);
  if(x.app!=="republic"||x.v!==SAVE_VER||!Number.isFinite(x.R)||!saveOk(x.G))throw Error("Invalid lab save");
  const m=saveMetaFrom(record.text,null);
  if(m.bad)throw Error("Invalid lab metadata");
  if(Number.isFinite(record.meta?.ts))m.ts=record.meta.ts;
  if(Number.isFinite(record.meta?.ap))m.ap=record.meta.ap;
  SB.metas[k]=m;
 }catch(e){SB.store?.forget(k);SB.metas[k]={bad:1};SB.errors[k]="This lab record could not be validated. It will not be overwritten."}
}''')
    s=replace1(s,'  let legacy=null;try{legacy=globalThis.localStorage}catch(e){}\n  SB.store=RepublicSaveStore.create({idb:globalThis.indexedDB,legacy,decodeLegacy:unpackText,requireObserved:true});','''  if(!TECH_SAVE_ALLOWED)throw Error("Run this isolated lab over its dedicated 127.0.0.1 HTTP origin.");
  // No automatic migration or legacy lookup; never access ordinary game databases.
  SB.store=RepublicSaveStore.create({idb:globalThis.indexedDB,legacy:null,name:TECH_SAVE_DB,requireObserved:true});''')
    s=replace1(s,'if(saveWorkerEnabled())await saveBrowserCommit(k,meta);\n  else await SB.store.write(k,saveText(),meta);','await saveBrowserCommit(k,meta);')
    s=replace1(s,'  if(SB.latest[k]===request){const reason=e?.name==="SaveConflictError"?','''  // Refresh only the display. A non-authorizing read must not silently allow retry.
  if(e?.name==="SaveConflictError"&&SB.latest[k]===request){
   try{const record=await SB.store.read(k,{observe:false});if(SB.latest[k]===request)saveBrowserRemember(k,record)}
   catch(_){if(SB.latest[k]===request)SB.metas[k]={bad:1}}
  }
  if(SB.latest[k]===request){const reason=e?.name==="SaveConflictError"?''')
    s=replace1(s,' if(ok)proceed();\n return ok;',' if(ok)proceed();\n else{MN.saveError="Save failed or the slot changed. Your current career is still open. Review the updated choices, export, or cancel.";render()}\n return ok;')
    # Restrict worker use to lab HTTP and exact query (base already hosted-only).
    data[p]=s.encode()
    require(set(before)==set(data),"unexpected inventory change")
    after={k:sha(v) for k,v in data.items()}
    changed=[k for k in before if before[k]!=after[k]]
    require(changed==["Game/src/preview.js","Game/src/save-browser.js"],"unexpected change set "+str(changed))
    out.mkdir(parents=True)
    for k,b in data.items():
        path=out/k;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b)
    receipt={"schema":"republic.tech-save-build/1","archiveSha256":PIN,"manifestMembers":len(manifest["files"]),"changed":{k:{"before":before[k],"after":after[k]} for k in changed},"unchanged":len(data)-len(changed),"entrySha256":after["Game/index.html"],"source":"disposable lab, original CH106 manifest retained as historical evidence; not a qualified package"}
    (out/"TECH-RUNTIME-BUILD.json").write_text(json.dumps(receipt,indent=2)+"\n")
    print(json.dumps(receipt))
if __name__=="__main__":main()
