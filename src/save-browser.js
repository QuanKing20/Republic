"use strict";
// Opt-in browser integration candidate. The ordinary game remains on its existing
// synchronous storage backend until the exact offline/hosted UI tests and migration
// gates pass. Start with index.html?storage=idb; never deletes old localStorage slots.
const SB={enabled:typeof location!=="undefined"&&new URLSearchParams(location.search).get("storage")==="idb",store:null,metas:Object.create(null),errors:Object.create(null),busy:"",pending:0,ready:false,latest:Object.create(null),seq:0};
function saveBrowserBusyH(){return '<div class="mn"><div class="pane" role="status" aria-live="polite"><h2>'+esc(SB.busy)+'</h2><p>Waiting for browser storage. Do not close this tab.</p></div></div>'}
function saveBrowserStatusH(){const problems=Object.entries(SB.errors),pending=SB.pending;
 return '<div class="c" role="'+(problems.length?"alert":"status")+'" style="margin:8px 12px"><small>Large-career storage preview · IndexedDB'+(pending?" · "+pending+" save"+(pending===1?"":"s")+" pending":" · No pending writes")+'</small>'+problems.map(([k,m])=>'<p><b>'+esc(k==="A"?"Autosave":"Slot "+k)+':</b> '+esc(m)+'</p>').join("")+(problems.length&&G?'<button class="s" onclick="exportSave()">Export current career</button>':'')+'</div>'}
function saveBrowserRemember(k,record){SB.metas[k]=record?saveMetaFrom(record.text,record.meta):null}
async function saveBrowserInit(){
 if(!SB.enabled)return;
 SB.busy="Reading saved careers";render();
 try{
  let legacy=null;try{legacy=globalThis.localStorage}catch(e){}
  SB.store=RepublicSaveStore.create({idb:globalThis.indexedDB,legacy,decodeLegacy:unpackText});
  await Promise.all(["A","1","2","3"].map(async k=>{try{saveBrowserRemember(k,await SB.store.read(k))}catch(e){SB.metas[k]={bad:1};SB.errors[k]="Storage could not be read. Your previous data has not been overwritten."}}));
 }catch(e){for(const k of ["A","1","2","3"]){SB.metas[k]={bad:1};SB.errors[k]="Storage is unavailable."}}
 finally{SB.ready=true;SB.busy="";render()}
 window.addEventListener("beforeunload",e=>{if(SB.pending){e.preventDefault();e.returnValue=""}});
}
async function saveBrowserWrite(k,q){
 k=String(k);
 if(!G||!SB.ready||!SB.store||!["A","1","2","3"].includes(k)){if(G&&["A","1","2","3"].includes(k))SB.errors[k]="Storage is unavailable; current career kept.";return false}
 const career=G,request=++SB.seq;SB.latest[k]=request;SB.pending++;
 try{
  const raw=saveText(),meta=metaOf();
  await SB.store.write(k,raw,meta);
  SB.metas[k]=meta;
  if(SB.latest[k]===request){delete SB.errors[k];if(k==="A"&&career===G){SVWARN=0;SVFAIL=""}if(!q&&career===G)msg="Saved to slot "+k+"."}
  return true;
 }catch(e){
  if(SB.latest[k]===request){const reason="Save failed. The previous committed save is preserved. Export the current career or retry.";SB.errors[k]=reason;if(k==="A"&&career===G){SVWARN=1;SVFAIL=reason}if(!q&&career===G)msg=reason}
  return false;
 }finally{SB.pending--;if(!SB.busy)render()}
}
async function saveBrowserLoad(k){
 k=String(k);if(SB.busy||!SB.ready||!SB.store)return false;
 SB.busy="Loading career";render();
 try{
  const record=await SB.store.read(k);
  if(!record){SB.metas[k]=null;SB.errors[k]="That slot is empty.";return false}
  if(!loadText(record.text)){SB.errors[k]="That save could not be read; your current career is untouched.";return false}
  saveBrowserRemember(k,record);delete SB.errors[k];MN.on=0;tab="Office";PRO=null;MNU=0;msg="Loaded "+(k==="A"?"autosave":"slot "+k)+".";return true;
 }catch(e){SB.errors[k]="Storage could not be read; no older save was silently substituted.";return false}
 finally{SB.busy="";render()}
}
async function saveBrowserThenProceed(k){
 if(SB.busy)return false;
 SB.busy="Saving before replacing career";render();
 let ok=false;
 try{ok=await saveBrowserWrite(k,1)}
 finally{SB.busy="";render()}
 if(ok)proceed();
 return ok;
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
