"use strict";
// CH151 regression tests: interrupted desktop saves, unload guards, aborted
// IndexedDB writes during legacy upgrade/autosave and interrupted import autosave.
// Usage: node candidate-qa/ch151-interrupted-saves.cjs [root=desktop-preview] [--out=json]
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const H=require("./ch151-save-helpers.cjs");
const tmpFile=name=>path.join(os.tmpdir(),"ch151-"+name+"-"+process.pid+"-"+Date.now()+".json");
async function watch(p,errors){p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept())}

async function pendingManualSaveGuardsUnload(){
 const {dir,ctx}=await H.freshCtx("int-manual");const errors=[];
 try{
  const p=ctx.pages()[0]||await ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await p.evaluate(()=>{const orig=SB.store.write.bind(SB.store);window.__hold=[];SB.store.write=function(...a){return new Promise((res,rej)=>{window.__hold.push(()=>orig(...a).then(res,rej))})}});
  const pending=await p.evaluate(()=>{saveBrowserWrite("2",1);const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);return {guarded:ev.defaultPrevented,pending:SB.pending,busy:SB.busy}});
  assert.equal(pending.guarded,true,"pending manual save guards unload");assert.equal(pending.pending,1);
  await p.waitForFunction(()=>window.__hold.length===1);
  await p.evaluate(async()=>{window.__hold.forEach(f=>f());await new Promise(r=>{const c=()=>SB.pending?setTimeout(c,10):r();c()})});
  const committed=await p.evaluate(async()=>{const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);return {guarded:ev.defaultPrevented,rec:await __rawGet("2"),text:saveText(),pending:SB.pending}});
  assert.equal(committed.guarded,false,"committed save clears unload guard");assert.equal(committed.pending,0);
  assert.equal(committed.rec.revision,1);assert.equal(committed.rec.text,committed.text);assert.equal(committed.text,q1.text);
  assert.deepEqual(errors,[]);
  return {pendingGuarded:pending.guarded,afterCommitGuarded:committed.guarded,revision:committed.rec.revision,exact:committed.rec.text===q1.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function pendingManualSaveCloseKeepsPrevious(){
 const {dir,ctx}=await H.freshCtx("int-manual-close");const errors=[];
 try{
  let p=ctx.pages()[0]||await ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(async()=>{const ok=await saveBrowserWrite("1",1);return {ok,q:G.n.q,r:R,text:saveText(),recA:await __rawGet("A")}});
  assert.equal(q1.ok,true);assert.equal(q1.recA.revision,1);assert.equal(q1.recA.text,q1.text);
  const rec1Before=await p.evaluate(()=>__rawGet("1"));
  assert.equal(rec1Before.revision,1);assert.equal(rec1Before.text,q1.text);
  const held=await p.evaluate(()=>{
   const orig=SB.store.write.bind(SB.store);window.__hold=[];SB.store.write=function(...a){return new Promise((res,rej)=>{window.__hold.push(()=>orig(...a).then(res,rej))})};
   G.cash+=555;render();
   saveBrowserWrite("1",1);
   const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);
   return {guarded:ev.defaultPrevented,pending:SB.pending,text:saveText()};
  });
  assert.equal(held.guarded,true,"pending manual overwrite guards unload");assert.equal(held.pending,1);
  assert.notEqual(held.text,q1.text,"live state differs from the committed slot");
  await p.waitForFunction(()=>window.__hold.length===1);
  await p.close({runBeforeUnload:false});
  p=await ctx.newPage();await watch(p,errors);await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await H.ready(p);
  const afterClose=await p.evaluate(async()=>({rec1:await __rawGet("1"),recA:await __rawGet("A"),errors:Object.keys(SB.errors)}));
  assert.equal(afterClose.rec1.revision,1,"interrupted manual overwrite kept the previous revision");
  assert.equal(afterClose.rec1.text,q1.text,"interrupted manual overwrite kept the previous slot text byte-exact");
  assert.equal(afterClose.recA.revision,1);assert.equal(afterClose.recA.text,q1.text);assert.deepEqual(afterClose.errors,[]);
  await H.clickContinue(p);
  const loaded=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(loaded.q,q1.q);assert.equal(loaded.r,q1.r);assert.equal(loaded.text,q1.text);
  await H.advance1(p);
  const retry=await p.evaluate(async()=>{const ok=await saveBrowserWrite("1",1);return {ok,q:G.n.q,r:R,text:saveText(),rec1:await __rawGet("1"),errors:Object.keys(SB.errors)}});
  assert.equal(retry.ok,true,"retry after interrupted manual overwrite succeeds");
  assert.equal(retry.rec1.revision,2);assert.equal(retry.rec1.text,retry.text);assert.deepEqual(retry.errors,[]);
  await H.reloadReady(p);await H.clickContinue(p);
  const final=await p.evaluate(()=>saveText());assert.equal(final,retry.text);
  assert.deepEqual(errors,[]);
  return {guarded:held.guarded,slot1AfterCloseRevision:afterClose.rec1.revision,slot1Preserved:afterClose.rec1.text===q1.text,retryRevision:retry.rec1.revision,reloadExact:final===retry.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function interruptedAutosaveCloseAndReplay(){
 const {dir,ctx}=await H.freshCtx("int-close");const errors=[];
 try{
  let p=ctx.pages()[0]||await ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A")}));
  assert.equal(q1.rec.revision,1);assert.equal(q1.rec.text,q1.text);
  await p.evaluate(()=>{const orig=SB.store.write.bind(SB.store);window.__delayOnce=true;SB.store.write=function(...a){if(!window.__delayOnce)return orig(...a);window.__delayOnce=false;return new Promise((res,rej)=>setTimeout(()=>orig(...a).then(res,rej),800))}});
  const live=await p.evaluate(()=>{document.querySelector('#bar button[onclick="nq(1)"]').click();return {q:G.n.q,r:R,text:saveText()}});
  await p.waitForFunction(()=>G.n.q===2&&SB.pending===1);
  await p.close({runBeforeUnload:false});
  p=await ctx.newPage();await watch(p,errors);await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await H.ready(p);
  const afterClose=await p.evaluate(async()=>({rec:await __rawGet("A"),continueBtn:!!([...document.querySelectorAll("button")].find(x=>/^Continue/.test(x.textContent.trim()))),errors:Object.keys(SB.errors)}));
  assert.equal(afterClose.rec.revision,1,"interrupted autosave did not advance the committed revision");
  assert.equal(afterClose.rec.text,q1.text,"previous committed autosave remained byte-exact");
  assert.equal(afterClose.continueBtn,true);assert.deepEqual(afterClose.errors,[]);
  await H.clickContinue(p);
  const reloaded=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(reloaded.q,1);assert.equal(reloaded.r,q1.r);assert.equal(reloaded.text,q1.text);
  await H.advance1(p);
  const replay=await p.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A")}));
  assert.equal(replay.q,2);assert.equal(replay.r,live.r,"replayed quarter matches the interrupted live RNG");
  assert.equal(replay.text,live.text,"replayed quarter matches the interrupted live state byte-for-byte");
  assert.equal(replay.rec.revision,2);assert.equal(replay.rec.text,replay.text);
  await H.reloadReady(p);await H.clickContinue(p);
  const final=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(final.text,replay.text);assert.equal(final.r,replay.r);
  assert.deepEqual(errors,[]);
  return {committedAfterInterrupt:afterClose.rec.revision,reloadedQ:reloaded.q,replayedExact:replay.text===live.text,nextRevision:replay.rec.revision};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function abortedLegacyUpgradeWrite(){
 const {dir,ctx}=await H.freshCtx("int-upgrade");const errors=[];
 try{
  const p=ctx.pages()[0]||await ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await p.evaluate(t=>{localStorage.setItem("rps3",t);localStorage.setItem("rpm3",JSON.stringify({nm:"Legacy Three",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}))},q1.text);
  await H.reloadReady(p);
  const loaded=await p.evaluate(async()=>{const ok=await saveBrowserLoad("3");return {ok,q:G.n.q,text:saveText()}});
  assert.equal(loaded.ok,true);assert.equal(loaded.text,q1.text);
  const aborted=await p.evaluate(async()=>{
   const orig=IDBObjectStore.prototype.put;let calls=0;
   IDBObjectStore.prototype.put=function(...a){calls++;try{this.transaction.abort()}catch(e){}throw Error("interrupted upgrade write")};
   let ok,received="",thrown="";
   try{ok=await saveBrowserWrite("3",0);received=String(ok)}catch(e){ok=false;thrown=String(e&&e.message||e)}
   IDBObjectStore.prototype.put=orig;
   return {ok,calls,thrown,rec:await __rawGet("3"),legacy:localStorage.getItem("rps3"),notice:SB.errors["3"],pending:SB.pending,text:saveText(),q:G.n.q};
  });
  assert.equal(aborted.ok,false,"aborted legacy upgrade write rejects");assert.ok(aborted.calls>=1);
  assert.equal(aborted.rec,null,"aborted upgrade leaves the IndexedDB slot empty");
  assert.equal(aborted.legacy,q1.text,"legacy payload remains intact after aborted upgrade");
  assert.equal(aborted.pending,0);assert.match(aborted.notice,/Save failed/i);
  const retry=await p.evaluate(async()=>{const ok=await saveBrowserWrite("3",0);return {ok,rec:await __rawGet("3"),legacy:localStorage.getItem("rps3"),text:saveText(),notice:SB.errors["3"],q:G.n.q}});
  assert.equal(retry.ok,true,"retry after aborted upgrade succeeds");assert.equal(retry.rec.revision,1);
  assert.equal(retry.rec.text,q1.text);assert.equal(retry.legacy,q1.text);assert.equal(retry.notice,undefined);
  await H.reloadReady(p);await H.clickContinue(p);
  const after=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(after.text,q1.text);assert.equal(after.r,q1.r);
  assert.deepEqual(errors,[]);
  return {abortedWriteRejected:!aborted.ok,idbAfterAbort:aborted.rec,legacyPreserved:aborted.legacy===q1.text,retryRevision:retry.rec.revision,reloadExact:after.text===q1.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function abortedAutosavePreservesPrevious(){
 const {dir,ctx}=await H.freshCtx("int-autosave");const errors=[];
 try{
  let p=ctx.pages()[0]||await ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A")}));
  assert.equal(q1.rec.revision,1);assert.equal(q1.rec.text,q1.text);
  const failed=await p.evaluate(async()=>{
   const orig=IDBObjectStore.prototype.put;let calls=0;
   IDBObjectStore.prototype.put=function(...a){calls++;try{this.transaction.abort()}catch(e){}throw Error("interrupted autosave")};
   document.querySelector('#bar button[onclick="nq(1)"]').click();
   await new Promise(resolve=>{const chk=()=>(G.n.q===2&&SB.ready&&!SB.busy&&SB.pending===0)?resolve():requestAnimationFrame(chk);chk()});
   IDBObjectStore.prototype.put=orig;
   const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);
   return {q:G.n.q,r:R,text:saveText(),calls,guarded:ev.defaultPrevented,svfail:SVFAIL,svwarn:SVWARN,errA:SB.errors.A||"",pending:SB.pending,rec:await __rawGet("A")};
  });
  assert.equal(failed.q,2);assert.ok(failed.calls>=1);assert.equal(failed.guarded,true,"interrupted autosave still guards unload");
  assert.match(failed.svfail,/Save failed/i);assert.match(failed.errA,/Save failed/i);assert.equal(failed.svwarn,1);assert.equal(failed.pending,0);
  assert.equal(failed.rec.revision,1,"previous committed autosave kept");assert.equal(failed.rec.text,q1.text);
  assert.notEqual(failed.text,q1.text,"live quarter advanced while previous autosave remained committed");
  await H.reloadReady(p);await H.clickContinue(p);
  const loaded=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText(),svfail:SVFAIL}));
  assert.equal(loaded.q,1);assert.equal(loaded.r,q1.r);assert.equal(loaded.text,q1.text);assert.equal(loaded.svfail,"");
  await H.advance1(p);
  const retry=await p.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A"),svfail:SVFAIL,svwarn:SVWARN,errA:SB.errors.A}));
  assert.equal(retry.q,2);assert.equal(retry.r,failed.r);assert.equal(retry.text,failed.text,"deterministic replay matches the interrupted live quarter");
  assert.equal(retry.rec.revision,2);assert.equal(retry.rec.text,retry.text);assert.equal(retry.svfail,"");assert.equal(retry.svwarn,0);assert.equal(retry.errA,undefined);
  await H.reloadReady(p);await H.clickContinue(p);
  const final=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(final.text,retry.text);assert.equal(final.r,retry.r);
  assert.deepEqual(errors,[]);
  return {guarded:failed.guarded,previousPreserved:failed.rec.text===q1.text,reloadedQ:loaded.q,retryExact:retry.text===failed.text,retryRevision:retry.rec.revision};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function importAutosaveFailureKeepsUnsavedGuard(){
 const seed=await H.freshCtx("int-imp-fail-seed"),target=await H.freshCtx("int-imp-fail-target");const file=tmpFile("imp-fail");const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(t);
  await t.evaluate(()=>{const orig=SB.store.write.bind(SB.store);let fail=true;window.__restoreWrite=()=>{SB.store.write=orig};SB.store.write=function(...a){if(fail){fail=false;return Promise.reject(new DOMException("The quota has been exceeded.","QuotaExceededError"))}return orig(...a)}});
  await t.setInputFiles("#imp",file);
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&!SB.busy&&!SB.pending&&!!SB.errors.A);
  const failed=await t.evaluate(async()=>{const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);return {q:G.n.q,r:R,text:saveText(),unsaved:SBUnsavedImports.has(G),errA:SB.errors.A||"",recA:await __rawGet("A"),guarded:ev.defaultPrevented,alert:/Save failed/i.test(document.body.innerText)}});
  assert.equal(failed.q,q1.q);assert.equal(failed.r,q1.r);assert.equal(failed.text,q1.text);
  assert.match(failed.errA,/Save failed/i);
  assert.equal(failed.unsaved,true,"failed import autosave keeps the unsaved warning");
  assert.equal(failed.recA,null,"failed import autosave leaves no stored record");
  assert.equal(failed.guarded,true,"failed import autosave still guards unload");
  assert.equal(failed.alert,true,"failed import autosave error is visible");
  await t.evaluate(()=>window.__restoreWrite());
  await H.advance1(t);
  const recovered=await t.evaluate(async()=>{const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);return {q:G.n.q,r:R,text:saveText(),unsaved:SBUnsavedImports.has(G),errA:SB.errors.A,recA:await __rawGet("A"),guarded:ev.defaultPrevented}});
  assert.equal(recovered.q,q1.q+1);assert.equal(recovered.unsaved,false,"successful autosave clears the unsaved warning");
  assert.equal(recovered.errA,undefined,"successful autosave clears the old error");
  assert.equal(recovered.recA.revision,1);assert.equal(recovered.recA.text,recovered.text);
  assert.equal(recovered.guarded,false,"successful autosave clears the unload guard");
  await H.reloadReady(t);await H.clickContinue(t);
  const final=await t.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(final.q,recovered.q);assert.equal(final.r,recovered.r);assert.equal(final.text,recovered.text);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {unsavedOnFailure:failed.unsaved,guardOnFailure:failed.guarded,errorVisible:failed.alert,recoveredQuarter:recovered.q,recoveredRevision:recovered.recA.revision,guardCleared:recovered.guarded===false,reloadExact:final.text===recovered.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

async function interruptedImportAutosave(){
 const seed=await H.freshCtx("int-imp-seed"),target=await H.freshCtx("int-imp-target");const file=tmpFile("import-int");const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  let t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(t);
  await t.evaluate(()=>{const orig=SB.store.write.bind(SB.store);window.__hold=[];SB.store.write=function(...a){return new Promise((res,rej)=>{window.__hold.push(()=>orig(...a).then(res,rej))})}});
  await t.setInputFiles("#imp",file);
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&window.__hold.length===1);
  const held=await t.evaluate(()=>{const ev=new Event("beforeunload",{cancelable:true});window.dispatchEvent(ev);return {guarded:ev.defaultPrevented,unsaved:SBUnsavedImports.has(G),pending:SB.pending,busy:SB.busy}});
  assert.equal(held.guarded,true,"pending import autosave guards unload");assert.equal(held.unsaved,true);
  await t.close({runBeforeUnload:false});
  t=await target.ctx.newPage();await watch(t,tErrors);await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);
  const afterClose=await t.evaluate(async()=>({rec:await __rawGet("A"),metas:SB.metas,continueBtn:!!([...document.querySelectorAll("button")].find(x=>/^Continue/.test(x.textContent.trim())))}));
  assert.equal(afterClose.rec,null,"interrupted first autosave of an import leaves no partial record");
  assert.ok(["A","1","2","3"].every(k=>afterClose.metas[k]===null),"no slot metadata committed by interrupted import");
  assert.equal(afterClose.continueBtn,false);
  await H.openLoadScreen(t);await t.setInputFiles("#imp",file);
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const retry=await t.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A"),unsaved:SBUnsavedImports.has(G)}));
  assert.equal(retry.q,1);assert.equal(retry.r,q1.r);assert.equal(retry.text,q1.text);assert.equal(retry.rec.revision,1);assert.equal(retry.rec.text,q1.text);assert.equal(retry.unsaved,false);
  await H.reloadReady(t);await H.clickContinue(t);
  const final=await t.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(final.text,q1.text);assert.equal(final.r,q1.r);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {guarded:held.guarded,recordAfterInterrupt:afterClose.rec,retryRevision:retry.rec.revision,retryExact:retry.text===q1.text,reloadExact:final.text===q1.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

H.runSuite({
 schema:"republic.ch151.interrupted-saves/1",
 scenarios:{
  pendingManualSaveGuardsUnload,
  pendingManualSaveCloseKeepsPrevious,
  interruptedAutosaveCloseAndReplay,
  abortedLegacyUpgradeWrite,
  abortedAutosavePreservesPrevious,
  importAutosaveFailureKeepsUnsavedGuard,
  interruptedImportAutosave
 }
}).catch(e=>{console.error(e.stack||e);process.exitCode=2});
