"use strict";
// Opt-in browser integration candidate. The ordinary game remains on its existing
// synchronous storage backend until the exact offline/hosted UI tests and migration
// gates pass. Start with index.html?storage=idb; never deletes old localStorage slots.
const SB={enabled:typeof location!=="undefined"&&new URLSearchParams(location.search).get("storage")==="idb",store:null,metas:Object.create(null),errors:Object.create(null),busy:"",pending:0,ready:false,latest:Object.create(null),seq:0};
// Track the imported object only in this tab. A pending save from an older
// career must never dismiss the warning for a newly opened file.
// Careers kept automatically (see saveBrowserKeepEarlier). SB_ALL is every slot the archive reads.
const SB_KEPT=["R1","R2","R3","R4","R5","R6","R7","R8"],SB_ALL=["A","1","2","3",...SB_KEPT];
const SBLoadedFrom=new WeakMap();
// A career's id lives beside it, never inside the saved game text, so saved bytes stay reproducible. It travels in the slot label (meta.careerId).
const SBCareerIds=new WeakMap();
function careerIdOf(g,create){let id=SBCareerIds.get(g);if(!id&&create){id=saveBrowserNewId();SBCareerIds.set(g,id)}return id}
function careerAdopt(meta){try{if(G&&meta&&meta.careerId)SBCareerIds.set(G,meta.careerId)}catch(e){}}
const SBUnsavedImports=new WeakSet();
// A rejected autosave ends the pending write, but the quarter still needs
// protection. Only an equally recent or newer commit for this career counts.
const SBUnsavedAutosaves=new WeakMap();
// The wait screen. The title says what is happening, the line under it whether the window may be closed; the moving bar only says that work is going on.
const SB_WAIT={"Reading saved careers":["Finding your careers","This takes a moment."],"Refreshing saved careers":["Finding your careers","This takes a moment."],"Loading career":["Opening your career","Setting out your desk."],"Saving career before exit":["Saving your career","Keep this window open until it is done."],"Saving before replacing career":["Saving your career","Your current career is stored first. Keep this window open."],"Keeping imported career":["Adding the career from your file","Keep this window open until it is done."],"Storage is taking longer than usual. Retrying saved careers…":["Still looking for your careers","This is slower than usual, so the game is trying once more. Nothing is lost."]};
function saveBrowserBusyH(){const w=SB_WAIT[SB.busy]||[SB.busy,"Keep this window open until it is done."],me=typeof G!=="undefined"&&G&&G.me;let face="";try{face=me?portrait(me,190,"priority"):""}catch(e){}
 return '<div class="mn sb-wait">'+(typeof scenePaintH==="function"?scenePaintH("legislative-office","sky menu-paint"):"")+'<div class="sb-wait-in'+(face?" has-face":"")+'">'+(face?'<div class="sb-face">'+face+'</div>':"")+'<div class="sb-say" role="status" aria-live="polite"><h2>'+esc(w[0])+'</h2><p>'+esc(w[1])+'</p>'+(me?'<p class="sb-who">'+esc(me.nm)+(typeof OFF==="function"?" · "+esc(OFF()):"")+(G.n?" · "+esc(dt()):"")+'</p>':"")+'<div class="sb-bar" aria-hidden="true"><i></i></div></div></div></div>'}
function saveBrowserPendingText(pending){return pending?`Saving your career (${pending} ${pending===1?"save":"saves"} to finish). Keep this window open.`:Object.keys(SB.errors).length?"Part of your progress could not be saved.":"Nothing is waiting to be saved."}
function saveBrowserStatusH(shownAutoError){
 // Only the live shell has a separate autosave alert. Keep every other error.
 const problems=Object.entries(SB.errors).filter(([key,message])=>
  key!=="A" || !shownAutoError || message!==shownAutoError);
 const pending=SB.pending;
 const unsaved=SBUnsavedImports.has(G);
 const refreshed=SB.continueNotice?'<p role="status">'+esc(SB.continueNotice)+'</p>':"";
 const blocked=!pending&&!unsaved&&!SB.errors.A&&SBUnsavedAutosaves.has(G);
 let notice=blocked?'<div class="c" role="alert">Your latest progress is not saved. <button class="s" onclick="mnGo(\'load\')">Choose a save slot</button></div>':unsaved?'<div class="c" role="status" style="margin:8px 12px"><b>Imported career is not saved in this browser.</b> Save it to a slot before closing. '+
  (MN.on?"":'<button class="s" onclick="mnGo(\'load\')">Choose a save slot</button>')+"</div>":"";
 if(G&&SB.keptShow&&SB.keptQ!==undefined&&SB.keptQ!==G.n.q){SB.keptShow="";SB.keptQ=undefined}/* read once: the note leaves with the next quarter */
 const kept=G&&SB.keptShow?'<div class="c" role="status" style="margin:8px 12px">'+esc(SB.keptShow)+' <button class="s" onclick="SB.keptShow=\'\';render()">OK</button></div>':"";
 if(kept)notice=kept+notice;
 // Only speak about storage while a write is running or something went wrong; "nothing to save" is not news.
 if(!pending&&!problems.length)return notice+(G&&!MN.on?"":refreshed);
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
// A career that is stored but could not be opened is named on the title screen. Until 2026-12-28 Continue just disappeared and nothing on that screen said why.
const SBUnopened=Object.create(null);
function saveBrowserUnopenedH(){
 return Object.keys(SBUnopened).filter(k=>SB.metas[k]&&SB.metas[k].bad).map(k=>{const m=SBUnopened[k],who=m.nm?`The career of <b>${esc(m.nm)}</b>${m.off||m.when?" ("+[m.off,m.when].filter(Boolean).map(esc).join(", ")+")":""}`:"A saved career";
  return`<p class="op-unopened" role="alert">${who} is still stored on this computer, but this version of the game could not open it. Nothing was deleted. ${k==="A"&&m.nm?(saveBrowserRoom()?"If you start a new career, this one is kept under Load career.":"All save slots are full, so a new career cannot be autosaved until you delete a kept career under Load career."):"If you start a new career now, save it to an empty slot; the stored one stays where it is."}</p>`}).join("");
}
async function saveBrowserInit(){
 if(!SB.enabled)return;
 // main.js marks the first paint as busy before this runs; standalone callers still get the busy screen.
 if(SB.busy!=="Reading saved careers"){SB.busy="Reading saved careers";render();}
 try{
  let legacy=null;try{legacy=globalThis.localStorage}catch(e){}
  SB.store=FederalisSaveStore.create({idb:globalThis.indexedDB,legacy,decodeLegacy:unpackText,requireObserved:true});
  const slots=SB_ALL;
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
   SBChannel=new BroadcastChannel("federalis-save-v1");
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
 const slots=SB_ALL;let batch;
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
  try{w.postMessage({id,snapshot:saveSnap()})}
  catch(e){clearTimeout(timer);SBWorkerPending.delete(id);try{resolve(saveBrowserDirectText())}catch(err){reject(err)}}
 });
}
// A different career must never silently take over the autosave. Before the first autosave of a career that is not the one stored in slot A, the stored
// career is copied (put-if-absent, never replacing anything) to the first empty manual slot, or else to a kept slot, where Load career lists it.
// If the copy cannot be made the autosave is NOT replaced and the player is told. Runs inside the ordered write queue, so two quick saves keep it once.
// A career loaded from an older save while its autosave is further along: remembered so the newer autosave is kept before it is replaced.
const SBNewerAuto=new WeakMap();
function saveQuarterOf(text){try{const q=JSON.parse(text).G.n.q;return Number.isSafeInteger(q)?q:null}catch(e){return null}}
function saveBrowserSameCareer(stored,career){
 if(!stored)return true;
 if(stored.careerId)return stored.careerId===careerIdOf(career);
 return SBLoadedFrom.get(career)==="A"; // an older autosave without an id: the same career only if this one was loaded from it
}
// The browser keeps careers saved by a double-clicked index.html apart from careers saved by PLAY-FEDERALIS. With nothing saved here, the title screen says so.
function saveBrowserElsewhereH(){
 if(typeof location==="undefined"||location.protocol!=="file:"||!SB.enabled||!SB.ready||SB.busy||Object.values(SB.metas).some(Boolean))return"";
 return`<p class="op-unopened" role="note">No career is saved here yet. If you have been playing with <b>PLAY-FEDERALIS</b>, your careers are safe there; this page keeps its own. To bring one here, open it with PLAY-FEDERALIS, go to the main menu, then <b>Save &amp; load</b>, and choose <b>Export career to file</b>. Then come back to this page and choose <b>Load career</b> and <b>Import save file</b>.</p>`;
}
async function saveBrowserKeepEarlier(meta){
 const career=G;if(!career||!SB.store||typeof SB.store.keep!=="function")return null;
 const known=SB.metas.A;
 const newer=SBNewerAuto.get(career);
 if(!newer&&known&&!known.bad&&known.careerId&&known.careerId===careerIdOf(career))return null; // the usual case: no read needed
 const cur=await SB.store.peek("A");
 if(!cur)return null;
 // This window has not observed A's current revision (another window committed to it): the write below will be refused by the revision check, so nothing is replaced and nothing needs keeping.
 if(typeof SB.store.canReplace==="function"&&!SB.store.canReplace("A",cur))return null;
 const stored=saveMetaFrom(cur.text,cur.meta);
 // Same career: replace freely, unless the autosave is further along than this career (it was loaded from an older save).
 const lost=newer&&!stored.bad&&stored.careerId===careerIdOf(career)&&(saveQuarterOf(cur.text)??-1)>(career.n&&career.n.q);
 if(newer&&!lost)SBNewerAuto.delete(career);
 if(stored.bad||(!lost&&saveBrowserSameCareer(stored,career)))return null;
 // The player has just saved this career in a slot of their choice before starting another: a second copy would only fill the archive.
 if(!lost&&SB.kept1&&stored.careerId&&stored.careerId===SB.kept1.id&&(saveQuarterOf(cur.text)??1e9)<=SB.kept1.q)return null;
 const label=Object.assign({},stored,{kept:1,keptWhen:dt(),keptFrom:"autosave"});
 if(lost){
  // One "furthest along" copy per career. Any slot of this career already at least this far makes a new copy pointless; an older kept copy is refreshed in place; hand-saved slots are never touched.
  const aq=saveQuarterOf(cur.text);let mine=null;
  for(const k of ["1","2","3",...SB_KEPT]){
   const m=SB.metas[k];if(!m||m.bad||m.careerId!==stored.careerId)continue;
   let rec=null;try{rec=await SB.store.peek(k)}catch(e){continue}
   const q=rec&&saveQuarterOf(rec.text);
   if(q!==null&&q>=aq){SBNewerAuto.delete(career);return null}
   if(SB_KEPT.includes(k)&&m.keptFurthest&&!mine)mine=k;
  }
  label.keptFurthest=1;
  if(mine){
   await SB.store.refreshKept(mine,{text:cur.text,meta:label});
   saveBrowserRemember(mine,await SB.store.read(mine));SBNewerAuto.delete(career);
   SB.keptNote="The newer autosave of "+stored.nm+" ("+stored.when+") replaced your older kept copy of the same career. Find it under Load career.";return mine;
  }
  for(const k of [...SB_KEPT,"1","2","3"]){
   if(SB.metas[k])continue;
   try{await SB.store.keep(k,{text:cur.text,meta:label});saveBrowserRemember(k,await SB.store.read(k));
    SB.keptNote="The newer autosave of "+stored.nm+" ("+stored.when+") was kept automatically"+(SB_KEPT.includes(k)?"":" in slot "+k)+". Find it under Load career.";SBNewerAuto.delete(career);return k}
   catch(e){if(e&&e.name==="SaveExists")continue;throw Object.assign(Error("keep failed"),{name:"SaveKeepError",cause:e})}
  }
  throw Object.assign(Error("no room"),{name:"SaveKeepError"});
 }
 for(const k of ["1","2","3",...SB_KEPT]){
  if(SB.metas[k])continue; // occupied or unreadable: never touched
  try{
   await SB.store.keep(k,{text:cur.text,meta:label});
   const rec=await SB.store.read(k);saveBrowserRemember(k,rec);
   SB.keptNote=lost?"The newer autosave of "+stored.nm+" ("+stored.when+") was kept automatically"+(SB_KEPT.includes(k)?"":" in slot "+k)+". Find it under Load career."
    :"Your earlier career, "+stored.nm+", was kept automatically"+(SB_KEPT.includes(k)?"":" in slot "+k)+". Find it under Load career.";
   if(lost)SBNewerAuto.delete(career);
   return k;
  }catch(e){if(e&&e.name==="SaveExists")continue;throw Object.assign(Error("keep failed"),{name:"SaveKeepError",cause:e})}
 }
 throw Object.assign(Error("no room"),{name:"SaveKeepError"});
}
// Is there an empty place for a career that is about to be pushed out of the autosave? (Only matters when the autosave holds a readable career.)
function saveBrowserRoom(){return ["1","2","3",...SB_KEPT].some(k=>!SB.metas[k])}
function saveBrowserFull(){if(G||typeof SB==="undefined"||!SB.enabled)return false;const a=SB.metas&&SB.metas.A;return !!(a&&!a.bad&&a.nm)&&!saveBrowserRoom()}
function saveBrowserFullText(){const a=SB.metas&&SB.metas.A;return "All save slots are full, so your saved career"+(a&&a.nm?", "+a.nm+",":"")+" has nowhere to be kept. Open Load career and delete a kept career you no longer need (or export it to a file) before you begin."}
async function saveBrowserDeleteKept(k){
 if(!/^R[1-8]$/.test(k)||!SB.store||typeof SB.store.discard!=="function")return false;
 try{await SB.store.discard(k)}catch(e){MN.importError="That kept career could not be deleted. Nothing was changed.";render();return false}
 delete SB.metas[k];delete SBDisplayed[k];delete SB.errors[k];MN.del="";MN.importError="Kept career deleted.";
 try{await saveBrowserRefreshArchive(false)}catch(e){}
 render();return true;
}
function saveBrowserCommit(k,meta){
 // Capture the snapshot now, but serialize/commit in request order. Never let a
 // fallback or a failed write allow a newer slot to be replaced by an old snapshot.
 const raw=saveWorkerSnapshot();raw.catch(()=>{});
 const p=SBWriteTail.then(async()=>{const text=await raw;if(k==="A")await saveBrowserKeepEarlier(meta);return SB.store.write(k,text,meta)});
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
function saveBrowserNewId(){try{const a=new Uint32Array(3);crypto.getRandomValues(a);return Array.from(a,x=>x.toString(36)).join("")}catch(e){return "c"+Date.now().toString(36)}}
async function saveBrowserWrite(k,q){
 k=String(k);
 if(!G||!["A","1","2","3"].includes(k))return false;
 const career=G,request=++SB.seq;
 careerIdOf(career,true);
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
  if(SB.latest[k]===request){delete SB.errors[k];if(k==="A"&&career===G){SVWARN=0;SVFAIL=""}if(!q&&career===G)msg="Saved to slot "+k+".";if(SB.keptNote&&career===G){SB.keptShow=SB.keptNote;SB.keptQ=G.n.q;msg=SB.keptNote}SB.keptNote=""}
  return true;
 }catch(e){
  // Display the conflicting slot without authorizing overwrite from the stale career.
  if(e?.name==="SaveConflictError"&&SB.latest[k]===request){
   try{const record=await SB.store.read(k,{observe:false});if(SB.latest[k]===request)saveBrowserRemember(k,record)}catch(_){if(SB.latest[k]===request)SB.metas[k]={bad:1}}
  }
  if(SB.latest[k]===request){
   let reason="Save failed. The previous committed save is preserved. Export the current career or retry.";
   if(e?.name==="SaveConflictError")reason="This slot may have changed in another tab. Your current career is still open. Export it or save to another slot before loading the newer save; retrying this slot will not overwrite it.";
   if(e?.name==="SaveKeepError"&&e.message==="no room")reason="This career is not being autosaved. All save slots are full, so the earlier career in the autosave cannot be kept, and the game will not replace it. Export this career to a file now to be safe. Then open Save and load, delete a kept career you no longer need, come back and choose Retry autosave.";
   else if(e?.name==="SaveKeepError")reason="Your earlier career could not be kept (storage may be full), so the autosave was not replaced. Free some space or export the earlier career, then try again. Your current career is still open.";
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
 const records=Object.create(null),slots=SB_ALL;let failed=false;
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
 let loaded=false;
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
   const m=saveMetaFrom(record.text,record.meta);
   // A refused autosave whose label reads: note its revision, so that the next career begun in this window can autosave. saveBrowserKeepEarlier copies the
   // refused career to a free or kept slot first, or stops the autosave when there is no room. Any other refused slot stays blocked against writing.
   if(k==="A"&&!m.bad&&m.nm)SB.store.acknowledge(k,record);else SB.store.forget(k);
   if(Number.isSafeInteger(record.revision))SBUnreadable[k]=record.revision;
   SBUnopened[k]=m.bad?{}:{nm:m.nm,off:m.off,when:m.when};
   SB.metas[k]={bad:1};
   return saveBrowserRejectLoad(k,"That save could not be opened. It is still stored. Choose a different save or import a backup.");
  }
  SB.store.acknowledge(k,record);SBLoadedFrom.set(G,k);careerAdopt(record.meta);
  SBLastSnapshotChars=record.text.length;
  saveBrowserRemember(k,record);delete SB.errors[k];SB.continueNotice="";MN.on=0;tab="Office";PRO=null;MNU=0;msg="Loaded "+(k==="A"?"autosave":SB_KEPT.includes(k)?"your kept career":"slot "+k)+".";
  if(k!=="A"){
   // Is the autosave of this same career further along than what was just loaded? Say so, and keep it (see saveBrowserKeepEarlier).
   try{
    const a=await SB.store.peek("A"),am=a&&saveMetaFrom(a.text,a.meta),id=careerIdOf(G);
    if(am&&!am.bad&&id&&am.careerId===id){const aq=saveQuarterOf(a.text);
     if(aq!==null&&aq>G.n.q){SBNewerAuto.set(G,aq);const now=saveMetaFrom(record.text,record.meta).when;
      msg="Loaded "+(SB_KEPT.includes(k)?"your kept career":"slot "+k)+" ("+now+"). The autosave of this career is further along ("+am.when+"). It will be kept in Load career when you play on, so nothing is lost.";SB.keptShow=msg;SB.keptQ=G.n.q}}
   }catch(e){}
  }
  loaded=true;
  return true;
 }catch(e){SB.store.forget(k);return saveBrowserRejectLoad(k,"Storage could not be read. Your current career is unchanged.")}
 finally{
  SB.busy="";render();
  if(loaded&&typeof focusCareer==="function"){menuReturn=null;focusCareer()}
 }
}
async function saveBrowserThenProceed(k){
 if(SB.busy)return false;
 SB.busy="Saving before replacing career";render();
 let ok=false;
 try{ok=await saveBrowserWrite(k,1)}
 finally{SB.busy="";render()}
 if(ok){try{SB.kept1={id:careerIdOf(G),q:G.n.q}}catch(e){}proceed()}
 else{MN.saveError="Save failed or the slot changed. Your current career is still open. Review the updated choices, export, or cancel.";render()}
 return ok;
}
// Legacy payloads AND orphan labels count as occupied. Fail closed if unavailable.
function saveBrowserFreshArchive(){
 if(!SB.enabled||!SB.ready||SB.busy||SB.pending||!SB_ALL.every(k=>SB.metas[k]===null||SB.metas[k]===undefined))return false;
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
  if(typeof byeKeep==="function")byeKeep();G=null;MN.on=1;MN.v="bye";return true;
 }finally{SB.busy="";render()}
}
