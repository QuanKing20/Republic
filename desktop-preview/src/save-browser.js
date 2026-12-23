"use strict";
// Opt-in browser integration candidate. The ordinary game remains on its existing
// synchronous storage backend until the exact offline/hosted UI tests and migration
// gates pass. Start with index.html?storage=idb; never deletes old localStorage slots.
const SB={enabled:typeof location!=="undefined"&&new URLSearchParams(location.search).get("storage")==="idb",store:null,metas:Object.create(null),errors:Object.create(null),busy:"",pending:0,ready:false,latest:Object.create(null),seq:0};
// Track the imported object only in this tab. A pending save from an older
// career must never dismiss the warning for a newly opened file.
const SBUnsavedImports=new WeakSet();
// A rejected autosave ends the pending write, but the quarter still needs
// protection. Only an equally recent or newer commit for this career counts.
const SBUnsavedAutosaves=new WeakMap();
function saveBrowserBusyH(){return '<div class="mn"><div class="pane" role="status" aria-live="polite"><h2>'+esc(SB.busy)+'</h2><p>Waiting for browser storage. Do not close this tab.</p></div></div>'}
function saveBrowserPendingText(pending){return "Large-career storage preview · IndexedDB"+(pending?" · "+pending+" save"+(pending===1?"":"s")+" pending":" · No pending writes")}
function saveBrowserStatusH(){const problems=Object.entries(SB.errors),pending=SB.pending;
 const unsaved=SBUnsavedImports.has(G);
 const refreshed=SB.continueNotice?'<p role="status">'+esc(SB.continueNotice)+'</p>':"";
 const blocked=!pending&&!unsaved&&!SB.errors.A&&SBUnsavedAutosaves.has(G);
 const notice=blocked?'<div class="c" role="alert">Your latest progress is not saved. <button class="s" onclick="mnGo(\'load\')">Choose a save slot</button></div>':unsaved?'<div class="c" role="status" style="margin:8px 12px"><b>Imported career is not saved in this browser.</b> Save it to a slot before closing. '+
  (MN.on?"":'<button class="s" onclick="mnGo(\'load\')">Choose a save slot</button>')+"</div>":"";
 // Only expose storage status in the archive/menu or while a write/error needs attention.
 if(G&&!MN.on&&!pending&&!problems.length)return notice;
 return notice+refreshed+'<div class="c" id="sb-status" role="'+(problems.length?"alert":"status")+'" style="margin:8px 12px"><small>'+saveBrowserPendingText(pending)+'</small>'+problems.map(([k,m])=>'<p><b>'+esc(k==="A"?"Autosave":"Slot "+k)+':</b> '+esc(m)+'</p>').join("")+(problems.length&&G?'<button class="s" onclick="exportSave()">Export current career</button>':'')+'</div>'}
// Bind menu choices to the displayed storage revision. Keep large snapshots out
// of the menu cache. A failed semantic load only excludes that exact revision.
const SBDisplayed=Object.create(null),SBUnreadable=Object.create(null);
function saveBrowserVersion(record){
 return !record?null:record.source==="legacy"?"legacy":(record.revision??0);
}
function saveBrowserRemember(k,record){
 const version=saveBrowserVersion(record);
 SBDisplayed[k]=version;
 if(SBUnreadable[k]!==undefined&&SBUnreadable[k]===version){
  SB.metas[k]={bad:1};return;
 }
 delete SBUnreadable[k];
 SB.metas[k]=record?saveMetaFrom(record.text,record.meta):null;
}
function saveBrowserRejectLoad(k,reason){
 SB.errors[k]=reason;
 if(G&&MN.v==="ask"&&MN.ask==="load"){
  MN.v="load";MN.ask=null;MN.saveError="";
 }
 return false;
}
async function saveBrowserInit(){
 if(!SB.enabled)return;
 // main.js marks the first paint as busy before this runs; standalone callers still get the busy screen.
 if(SB.busy!=="Reading saved careers"){SB.busy="Reading saved careers";render();}
 try{
  let legacy=null;try{legacy=globalThis.localStorage}catch(e){}
  SB.store=RepublicSaveStore.create({idb:globalThis.indexedDB,legacy,decodeLegacy:unpackText,requireObserved:true});
  const slots=["A","1","2","3"];
  if(typeof SB.store.readBatch==="function"){
   try{
    // A slow first IndexedDB open can hide every valid save on the title screen.
    // Retry only this startup read and only once. Never replay a write, approve
    // an unseen slot or fall back to stale local storage on an IDB failure.
    let batch;
    try{batch=await SB.store.readBatch(slots)}
    catch(e){
     if(e?.name!=="SaveOpenTimeout")throw e;
     SB.busy="Storage is taking longer than usual. Retrying saved careers…";render();
     batch=await SB.store.readBatch(slots);
    }
    for(const k of slots){
     if(batch.errors[k]){SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Your previous data has not been overwritten."}
     else saveBrowserRemember(k,batch.results[k]);
    }
   }catch(e){for(const k of slots){SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Your previous data has not been overwritten."}}
  }else await Promise.all(slots.map(async k=>{try{saveBrowserRemember(k,await SB.store.read(k))}catch(e){SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Your previous data has not been overwritten."}}));
 }catch(e){for(const k of ["A","1","2","3"]){SB.metas[k]={bad:1};SB.errors[k]="Storage is unavailable."}}
 finally{SB.ready=true;SB.busy="";render();saveBrowserSetupSync();saveBrowserRequestPersistence()}
 window.addEventListener("beforeunload",e=>{if(SB.pending||SBUnsavedImports.has(G)||SBUnsavedAutosaves.has(G)){e.preventDefault();e.returnValue=""}});
}
// Long careers keep the archive usable in other tabs: announce committed slots
// and re-read labels when the tab is shown again. This never grants overwrite
// permission; IDB's observed-revision conflict check remains authoritative.
const SBTabId=typeof crypto!=="undefined"&&typeof crypto.randomUUID==="function"?crypto.randomUUID():"tab-"+Date.now()+"-"+Math.random();
let SBChannel=null,SBArchiveSyncing=false,SBLastSnapshotChars=0;
function saveBrowserSetupSync(){
 try{
  if(!SBChannel&&typeof BroadcastChannel==="function"){
   SBChannel=new BroadcastChannel("republic-save-v1");
   SBChannel.onmessage=e=>{const d=e&&e.data;if(!d||d.type!=="committed"||d.from===SBTabId)return;saveBrowserSyncArchive()};
  }
 }catch(e){SBChannel=null}
 if(typeof document!=="undefined"&&!saveBrowserSetupSync.bound){saveBrowserSetupSync.bound=1;document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")saveBrowserSyncArchive()})}
}
function saveBrowserAnnounce(k){if(!SBChannel)return;try{SBChannel.postMessage({type:"committed",slot:String(k),from:SBTabId})}catch(e){}}
function saveBrowserRequestPersistence(){
 try{
  const st=typeof navigator!=="undefined"&&navigator.storage;
  if(!st||typeof st.persist!=="function")return;
  Promise.resolve(typeof st.persisted==="function"?st.persisted():false).then(already=>{
   if(already){SB.persisted=true;return}
   return Promise.resolve(st.persist()).then(ok=>{SB.persisted=!!ok});
  }).catch(()=>{});
 }catch(e){}
}
// Refresh menu labels from IDB without showing the busy screen or touching a
// career in progress. Skip while the player types, is in a wizard/dialog, or
// another write/load is active.
async function saveBrowserSyncArchive(){
 if(!SB.enabled||!SB.ready||!SB.store||SB.busy||SB.pending||SBArchiveSyncing||G||!MN.on)return false;
 if(MN.v!=="main"&&MN.v!=="load")return false;
 const slots=["A","1","2","3"];let batch;
 SBArchiveSyncing=true;
 try{
  if(typeof SB.store.peekBatch==="function")batch=await SB.store.peekBatch(slots);
  else{
   batch={results:Object.create(null),errors:Object.create(null)};
   for(const k of slots){try{batch.results[k]=await SB.store.peek(k)}catch(e){batch.errors[k]=e}}
  }
 }catch(e){return false}
 finally{SBArchiveSyncing=false}
 if(!SB.enabled||!SB.ready||!SB.store||SB.busy||SB.pending||G||!MN.on||(MN.v!=="main"&&MN.v!=="load"))return false;
 if(Object.keys(batch.errors).length)return false;
 if(typeof document!=="undefined"){
  if(document.querySelector&&document.querySelector('.dw[role="dialog"],[role="dialog"]'))return false;
  const a=document.activeElement;
  if(a&&a.matches&&a.matches("input:not([type=hidden]):not([type=file]),textarea,select"))return false;
 }
 let changed=false;
 for(const k of slots){
  const before=JSON.stringify(SB.metas[k]),version=SBDisplayed[k],record=batch.results[k]||null;
  saveBrowserRemember(k,record);
  if(JSON.stringify(SB.metas[k])!==before||SBDisplayed[k]!==version)changed=true;
 }
 if(!changed)return false;
 render();
 return true;
}
// Default worker only inside the existing hosted IndexedDB preview; saveworker=0 rolls back.
// Ordinary and offline/file storage remain unchanged.
// A worker failure is a failed save, never a delayed snapshot of newer game state.
let SBWorker=null,SBWorkerId=0,SBWorkerPending=new Map(),SBWriteTail=Promise.resolve();
function saveWorkerEnabled(){return SB.enabled&&!SB.workerUnavailable&&typeof location!=="undefined"&&/^https?:$/.test(location.protocol)&&new URLSearchParams(location.search).get("saveworker")!=="0"&&typeof Worker==="function"}
function saveWorkerReset(w,err){if(SBWorker===w)SBWorker=null;try{w.terminate()}catch(e){}for(const [id,p] of SBWorkerPending){if(p.worker===w){clearTimeout(p.timer);SBWorkerPending.delete(id);p.reject(err)}}}
// A failed worker script can remain unavailable until the launcher restarts.
// Reject every outstanding request. Only new requests may use synchronous
// serialization in this tab. Reloading the page tries the configured worker again.
function saveWorkerUnavailable(w,message){
 if(w!==SBWorker)return;
 SB.workerUnavailable=true;
 const error=Error(message);
 error.name="SaveWorkerError";
 saveWorkerReset(w,error);
}
// Structured-cloning a large career into the worker and copying its JSON string
// back costs more than serializing it directly (both block the main thread for
// a similar time). Keep the worker for small snapshots; switch to direct
// serialization once the last snapshot reached this size. The produced text,
// schema, RNG and durability are identical.
const TECH_DIRECT_SNAPSHOT_CHARS=1500000;
function saveBrowserDirectText(){const text=saveText();SBLastSnapshotChars=text.length;return text}
function saveWorkerSnapshot(){
 if(!saveWorkerEnabled())return Promise.resolve(saveBrowserDirectText());
 if(SBLastSnapshotChars>=TECH_DIRECT_SNAPSHOT_CHARS)return Promise.resolve(saveBrowserDirectText());
 let w=SBWorker;
 if(!w){
  try{w=new Worker("src/save-worker.js")}catch(e){return Promise.resolve(saveBrowserDirectText())}
  SBWorker=w;
  w.onmessage=e=>{const p=SBWorkerPending.get(e.data?.id);if(!p||p.worker!==w)return;clearTimeout(p.timer);SBWorkerPending.delete(e.data.id);if(typeof e.data.text==="string"&&e.data.text.length){SBLastSnapshotChars=e.data.text.length;p.resolve(e.data.text)}else p.reject(Error("Snapshot serialization failed"))};
  w.onerror=()=>saveWorkerUnavailable(w,"Snapshot worker failed");
  w.onmessageerror=()=>saveWorkerUnavailable(w,"Snapshot response could not be decoded");
 }
 const id=++SBWorkerId;
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>saveWorkerUnavailable(w,"Snapshot worker timed out"),30000);
  SBWorkerPending.set(id,{worker:w,resolve,reject,timer});
  try{w.postMessage({id,snapshot:{app:"republic",v:SAVE_VER,G,R}})}
  catch(e){clearTimeout(timer);SBWorkerPending.delete(id);try{resolve(saveBrowserDirectText())}catch(err){reject(err)}}
 });
}
function saveBrowserCommit(k,meta){
 // Capture the snapshot now, but serialize/commit in request order. Never let a
 // fallback or a failed write allow a newer slot to be replaced by an old snapshot.
 const raw=saveWorkerSnapshot();raw.catch(()=>{});
 const p=SBWriteTail.then(async()=>SB.store.write(k,await raw,meta));
 SBWriteTail=p.catch(()=>{});
 return p;
}
// Reject input before advancing a career that cannot be queued for durable save.
const TECH_RUNTIME_PENDING_LIMIT=3;
function saveBrowserQueueFull(){return SB.enabled&&SB.pending>=TECH_RUNTIME_PENDING_LIMIT}
function saveBrowserQueueNotice(){msg="Three saves are still pending. Wait for storage to finish, then try again.";render()}
// Update the pending indicator in place after a successful autosave on the live
// game screen. A full render would rebuild every panel only to remove this
// status node, so skip it when no warning, error or notice needs attention.
function saveBrowserLiveStatus(){
 if(typeof document==="undefined"||!SB.enabled||!G||MN.on||SB.busy||SB.continueNotice)return false;
 if(SBUnsavedImports.has(G)||SBUnsavedAutosaves.has(G)||Object.keys(SB.errors).length)return false;
 const el=document.getElementById("sb-status");
 if(!el||el.getAttribute("role")!=="status")return false;
 if(!SB.pending){
  if(saveBrowserStatusH()!=="")return false;
  if(el.parentNode)el.remove();
  return true;
 }
 const small=el.querySelector("small");
 if(!small)return false;
 small.textContent=saveBrowserPendingText(SB.pending);
 return true;
}
async function saveBrowserWrite(k,q){
 k=String(k);
 if(!G||!["A","1","2","3"].includes(k))return false;
 const career=G,request=++SB.seq;
 const priorWarning=Object.keys(SB.errors).length>0||(typeof SVWARN!=="undefined"&&(SVWARN||SVFAIL));
 if(k==="A")SBUnsavedAutosaves.set(career,request);
 // A skipped autosave must outlive older writes that finish after this request.
 if(saveBrowserQueueFull()){saveBrowserQueueNotice();return false}
 if(!SB.ready||!SB.store){SB.errors[k]="Storage is unavailable; current career kept.";return false}
 SB.latest[k]=request;SB.pending++;
 let completed=false;
 try{
  const meta=JSON.parse(JSON.stringify(metaOf()));
  const committed=await saveBrowserCommit(k,meta);
  completed=true;saveBrowserAnnounce(k);
  SBUnsavedImports.delete(career);
  const outstanding=SBUnsavedAutosaves.get(career);
  if(outstanding!==undefined&&request>=outstanding)SBUnsavedAutosaves.delete(career);
  SB.metas[k]=meta;
  if(Number.isSafeInteger(committed?.revision))SBDisplayed[k]=committed.revision;
  delete SBUnreadable[k];
  if(SB.latest[k]===request){delete SB.errors[k];if(k==="A"&&career===G){SVWARN=0;SVFAIL=""}if(!q&&career===G)msg="Saved to slot "+k+"."}
  return true;
 }catch(e){
  // Display the conflicting slot without authorizing overwrite from the stale career.
  if(e?.name==="SaveConflictError"&&SB.latest[k]===request){
   try{const record=await SB.store.read(k,{observe:false});if(SB.latest[k]===request)saveBrowserRemember(k,record)}catch(_){if(SB.latest[k]===request)SB.metas[k]={bad:1}}
  }
  if(SB.latest[k]===request){
   let reason="Save failed. The previous committed save is preserved. Export the current career or retry.";
   if(e?.name==="SaveConflictError")reason="This slot may have changed in another tab. Your current career is still open. Export it or save to another slot before loading the newer save; retrying this slot will not overwrite it.";
   if(e?.name==="SaveWorkerError")reason="Save failed. Background saving is unavailable. Retry to save the current career directly in this tab.";
   SB.errors[k]=reason;
   if(k==="A"&&career===G){SVWARN=1;SVFAIL=reason}
   if(!q&&career===G)msg=reason;
  }
  return false;
 }finally{SB.pending--;if(!SB.busy){if(completed&&q&&!priorWarning&&saveBrowserLiveStatus()){}else render()}}
}
// Continue is offered from menu metadata. Re-read all slots before acting on it.
async function saveBrowserRefreshArchive(showBusy=true){
 if(G||SB.busy||SB.pending||!SB.ready||!SB.store)return null;
 SB.busy="Refreshing saved careers";if(showBusy)render();
 const records=Object.create(null),slots=["A","1","2","3"];let failed=false;
 try{
  if(typeof SB.store.peekBatch==="function"){
   try{
    const batch=await SB.store.peekBatch(slots);
    for(const k of slots){
     if(batch.errors[k]){failed=true;SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Retry before continuing."}
     else{records[k]=batch.results[k];saveBrowserRemember(k,records[k]);if(!SB.metas[k]?.bad)delete SB.errors[k]}
    }
   }catch(e){failed=true;for(const k of slots){SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Retry before continuing."}}
  }else await Promise.all(slots.map(async k=>{
   try{records[k]=await SB.store.peek(k);saveBrowserRemember(k,records[k]);if(!SB.metas[k]?.bad)delete SB.errors[k]}
   catch(e){failed=true;SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Retry before continuing."}
  }));
  if(failed){SB.continueNotice="The archive could not be refreshed. Retry from Load career before continuing.";return null}
  SB.continueNotice="";
  return records;
 }finally{SB.busy="";if(showBusy)render()}
}
async function saveBrowserContinue(){
 if(G||SB.busy||SB.pending)return false;
 const view=MN.v,shown=bestSlot(),before=shown&&JSON.stringify(shown),version=shown&&SBDisplayed[shown[0]];
 // Continue is one load action: keep the menu painted until saveBrowserLoad shows its own busy screen.
 const records=await saveBrowserRefreshArchive(false);
 if(!records){render();return false}
 // The menu remains interactive during the batch read. Respect navigation away.
 if(G||MN.v!==view||SB.pending||SB.busy){render();return false}
 const newest=bestSlot();
 if(!newest){SB.continueNotice="No readable saved career was found.";render();return false}
 if(JSON.stringify(newest)!==before||(version!==undefined&&version!==SBDisplayed[newest[0]])){
  SB.continueNotice="Newer saved career or changed archive found. Review the updated label and select Continue again.";
  render();return false;
 }
 SB.continueNotice="";
 return saveBrowserLoad(newest[0],records[newest[0]]);
}
async function saveBrowserLoad(k,expected){
 k=String(k);if(SB.busy||!SB.ready||!SB.store)return false;
 // A worker can still be serializing a save which has not entered the IDB queue.
 // Do not read the previous committed snapshot while that newer save is pending.
 if(SB.pending){SB.errors[k]="A save is still pending. Retry loading when pending writes finish.";render();return false}
 SB.busy="Loading career";render();
 try{
  const record=await SB.store.read(k,{observe:false});
  if(!record){SB.store.forget(k);saveBrowserRemember(k,null);return saveBrowserRejectLoad(k,"That slot is empty.")}
  if(expected&&(record.text!==expected.text||record.revision!==expected.revision||JSON.stringify(record.meta)!==JSON.stringify(expected.meta))){SB.store.forget(k);saveBrowserRemember(k,record);SB.continueNotice="Saved career changed again. Review the updated label and select Continue again.";return false}
  if(!expected&&SBDisplayed[k]!==undefined&&
     (SBDisplayed[k]!==saveBrowserVersion(record)||
      (!SB.metas[k]?.bad&&JSON.stringify(SB.metas[k])!==JSON.stringify(saveMetaFrom(record.text,record.meta))))){
   SB.store.forget(k);saveBrowserRemember(k,record);
   return saveBrowserRejectLoad(k,"This slot changed. Check the updated career and choose Load again. Nothing was replaced.");
  }
  if(!loadText(record.text)){
   SB.store.forget(k);
   if(Number.isSafeInteger(record.revision))SBUnreadable[k]=record.revision;
   SB.metas[k]={bad:1};
   return saveBrowserRejectLoad(k,"That save could not be opened. It is still stored. Choose a different save or import a backup.");
  }
  SB.store.acknowledge(k,record);
  SBLastSnapshotChars=record.text.length;
  saveBrowserRemember(k,record);delete SB.errors[k];SB.continueNotice="";MN.on=0;tab="Office";PRO=null;MNU=0;msg="Loaded "+(k==="A"?"autosave":"slot "+k)+".";return true;
 }catch(e){SB.store.forget(k);return saveBrowserRejectLoad(k,"Storage could not be read. Your current career is unchanged.")}
 finally{SB.busy="";render()}
}
async function saveBrowserThenProceed(k){
 if(SB.busy)return false;
 SB.busy="Saving before replacing career";render();
 let ok=false;
 try{ok=await saveBrowserWrite(k,1)}
 finally{SB.busy="";render()}
 if(ok)proceed();
 else{MN.saveError="Save failed or the slot changed. Your current career is still open. Review the updated choices, export, or cancel.";render()}
 return ok;
}
// Legacy payloads AND orphan labels count as occupied. Fail closed if unavailable.
function saveBrowserFreshArchive(){
 if(!SB.enabled||!SB.ready||SB.busy||SB.pending||!["A","1","2","3"].every(k=>SB.metas[k]===null))return false;
 try{return ["A","1","2","3"].every(k=>localStorage.getItem("rps"+k)===null&&localStorage.getItem("rpm"+k)===null)}catch(e){return false}
}
// A user-selected import into an empty isolated archive gets an acknowledged
// first autosave. Never migrate automatically; never overwrite an observed or
// concurrently created slot. The existing revision check remains authoritative.
async function saveBrowserImportedCareer(){
 if(!G||!saveBrowserFreshArchive())return false;
 SB.busy="Keeping imported career";render();
 try{
  const ok=await saveBrowserWrite("A",1);
  msg=ok?"Imported career saved to autosave.":"Imported career is open but not saved. Export it or save to another slot before closing.";
  return ok;
 }finally{SB.busy="";render()}
}
async function saveBrowserExit(){
 if(SB.busy)return false;
 if(!G){MN.on=1;MN.v="bye";render();return true}
 SB.busy="Saving career before exit";render();
 try{
  if(!await saveBrowserWrite("A",1)){MN.on=1;MN.v="main";return false}
  G=null;MN.on=1;MN.v="bye";return true;
 }finally{SB.busy="";render()}
}
