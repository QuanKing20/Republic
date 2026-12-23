"use strict";
// CH151 regression tests: desktop backup export/import, replacement prompts,
// legacy/corrupt backups and import while the load screen re-renders.
// Usage: node candidate-qa/ch151-backup-transfer.cjs [root=desktop-preview] [--out=json]
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const H=require("./ch151-save-helpers.cjs");
const tmpFile=name=>path.join(os.tmpdir(),"ch151-"+name+"-"+process.pid+"-"+Date.now()+".json");
async function watch(p,errors){p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept())}

async function exportFreshImportAndReload(){
 const seed=await H.freshCtx("bk-seed"),target=await H.freshCtx("bk-target");const file=tmpFile("export"),bad=tmpFile("bad");
 try{
  const errors=[];
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  const exported=await H.exportToFile(p,file);
  assert.equal(exported,q1.text,"exported backup file equals the live save text byte-for-byte");
  fs.writeFileSync(bad,"{not a save");
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(t);
  await t.setInputFiles("#imp",bad);
  await t.waitForFunction(()=>MN.importError&&MN.v==="load"&&!SB.busy&&!SB.pending);
  const invalid=await t.evaluate(()=>({err:MN.importError,hasG:typeof G!=="undefined"&&!!G,metas:SB.metas,errors:Object.keys(SB.errors)}));
  assert.match(invalid.err,/could not be read/i);assert.equal(invalid.hasG,false,"invalid backup does not open a career");
  await t.setInputFiles("#imp",file);
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const imported=await t.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A"),unsaved:SBUnsavedImports.has(G)}));
  assert.equal(imported.q,1);assert.equal(imported.r,q1.r);assert.equal(imported.text,q1.text);assert.equal(imported.rec.revision,1);assert.equal(imported.rec.text,q1.text);assert.equal(imported.unsaved,false);
  await H.reloadReady(t);await H.clickContinue(t);
  const after=await t.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  assert.equal(after.text,q1.text);assert.equal(after.r,q1.r);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {exportExact:exported===q1.text,invalidMessage:invalid.err,autoRevision:imported.rec.revision,reloadExact:after.text===q1.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});for(const f of [file,bad])try{fs.unlinkSync(f)}catch(e){}}
}

async function activeCareerImportFlows(){
 const seed=await H.freshCtx("bk-active-seed"),target=await H.freshCtx("bk-active-target");const file=tmpFile("active");
 const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.startCareer(t,{...H.CFG,sd:77,nm:"Current Player"});await H.advance1(t);
  const current=await t.evaluate(()=>({text:saveText(),r:R,q:G.n.q}));
  await H.openLoadScreen(t);
  await t.setInputFiles("#imp",file);
  await t.waitForFunction(()=>MN.v==="ask"&&MN.ask==="imp"&&!SB.busy);
  assert.equal(await t.evaluate(()=>saveText()),current.text,"replacement prompt keeps current career");
  const cancelOk=await t.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(x=>/Cancel: keep my career/.test(x.textContent));if(!b)return false;b.click();return true});
  assert.equal(cancelOk,true);await t.waitForFunction(()=>MN.v==="load"&&!MN.ask);
  assert.equal(await t.evaluate(()=>saveText()),current.text,"cancel keeps current career");
  await t.setInputFiles("#imp",file);await t.waitForFunction(()=>MN.v==="ask"&&MN.ask==="imp"&&!SB.busy);
  const proceedOk=await t.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(x=>/Import this file without saving/.test(x.textContent));if(!b)return false;b.click();return true});
  assert.equal(proceedOk,true);
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const replaced=await t.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),unsaved:SBUnsavedImports.has(G),recA:await __rawGet("A")}));
  assert.equal(replaced.q,q1.q);assert.equal(replaced.r,q1.r);assert.equal(replaced.text,q1.text);assert.equal(replaced.unsaved,true,"replacement import stays marked unsaved");
  assert.equal(replaced.recA.text,current.text,"previous career autosave record remains intact");
  await t.evaluate(()=>sv("2"));await t.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  const saved=await t.evaluate(async()=>({rec:await __rawGet("2"),unsaved:SBUnsavedImports.has(G),errors:Object.keys(SB.errors),text:saveText()}));
  assert.equal(saved.rec.revision,1);assert.equal(saved.rec.text,q1.text);assert.equal(saved.unsaved,false);assert.deepEqual(saved.errors,[]);
  await H.reloadReady(t);await H.clickContinue(t);
  const after=await t.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  assert.equal(after.text,q1.text);assert.equal(after.r,q1.r);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {cancelKept:true,importedExact:replaced.text===q1.text,warningCleared:saved.unsaved===false,slot2Revision:saved.rec.revision,reloadExact:after.text===q1.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

async function saveCurrentThenContinueImport(){
 const seed=await H.freshCtx("bk-savecur-seed"),target=await H.freshCtx("bk-savecur-target");const file=tmpFile("savecur");
 const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.startCareer(t,{...H.CFG,sd:77,nm:"Current Player"});await H.advance1(t);
  const current=await t.evaluate(()=>({text:saveText(),r:R}));
  await H.openLoadScreen(t);
  await t.setInputFiles("#imp",file);await t.waitForFunction(()=>MN.v==="ask"&&MN.ask==="imp"&&!SB.busy);
  const btn=await t.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(x=>/Save this career to Slot 1, then continue/.test(x.textContent));if(!b)return false;b.click();return true});
  assert.equal(btn,true,"prompt offers saving the current career before import");
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&G.me.nm==="Perf Tester"&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const after=await t.evaluate(async()=>({text:saveText(),r:R,q:G.n.q,rec1:await __rawGet("1"),unsaved:SBUnsavedImports.has(G),errors:Object.keys(SB.errors)}));
  assert.equal(after.rec1.revision,1);assert.equal(after.rec1.text,current.text,"current career saved to Slot 1 exactly before import");
  assert.equal(after.text,q1.text);assert.equal(after.r,q1.r);assert.equal(after.q,q1.q);assert.equal(after.unsaved,true);assert.deepEqual(after.errors,[]);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {slot1SavedRev:after.rec1.revision,slot1Exact:after.rec1.text===current.text,importedExact:after.text===q1.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

async function legacyV10AndUnicodeBomImport(){
 const seed=await H.freshCtx("bk-mig-seed"),v10Target=await H.freshCtx("bk-v10-target"),bomTarget=await H.freshCtx("bk-bom-target");
 const v10File=tmpFile("v10"),bomFile=tmpFile("bom");const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p,{...H.CFG,nm:"José 🗳️ O’Brien"});await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText(),nm:G.me.nm}));
  const v10=await p.evaluate(t=>{const o=JSON.parse(t);o.v=10;delete o.G.cau;return JSON.stringify(o)},q1.text);
  fs.writeFileSync(v10File,v10);fs.writeFileSync(bomFile,"\uFEFF"+q1.text+"\r\n");
  const a=v10Target.ctx.pages()[0]||await v10Target.ctx.newPage();const aErr=[];await watch(a,aErr);
  await H.installRawIdb(a);await a.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(a);await a.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(a);await a.setInputFiles("#imp",v10File);
  await a.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const migrated=await a.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),ver:JSON.parse(saveText()).v,cau:Array.isArray(G.cau),rec:await __rawGet("A"),unsaved:SBUnsavedImports.has(G)}));
  assert.equal(migrated.q,1);assert.equal(migrated.r,q1.r);assert.equal(migrated.ver,11);assert.equal(migrated.cau,true);assert.equal(migrated.rec.revision,1);assert.equal(migrated.unsaved,false);
  await H.reloadReady(a);await H.clickContinue(a);
  const aAfter=await a.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(aAfter.text,migrated.text);assert.equal(aAfter.r,q1.r);
  const b=bomTarget.ctx.pages()[0]||await bomTarget.ctx.newPage();const bErr=[];await watch(b,bErr);
  await H.installRawIdb(b);await b.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(b);await b.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(b);await b.setInputFiles("#imp",bomFile);
  await b.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const bom=await b.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),nm:G.me.nm,rec:await __rawGet("A"),unsaved:SBUnsavedImports.has(G)}));
  assert.equal(bom.q,1);assert.equal(bom.r,q1.r);assert.equal(bom.text,q1.text,"BOM+CRLF backup imports exact save state");assert.equal(bom.nm,q1.nm);assert.equal(bom.rec.revision,1);assert.equal(bom.unsaved,false);
  await H.reloadReady(b);await H.clickContinue(b);
  const bAfter=await b.evaluate(()=>({text:saveText(),r:R}));assert.equal(bAfter.text,q1.text);assert.equal(bAfter.r,q1.r);
  assert.deepEqual(errors,[]);assert.deepEqual(aErr,[]);assert.deepEqual(bErr,[]);
  return {v10Upgraded:migrated.ver,v10AutoRevision:migrated.rec.revision,bomUnicodeName:bom.nm,bomExact:bom.text===q1.text};
 }finally{await seed.ctx.close();await v10Target.ctx.close();await bomTarget.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(v10Target.dir,{recursive:true,force:true});fs.rmSync(bomTarget.dir,{recursive:true,force:true});for(const f of [v10File,bomFile])try{fs.unlinkSync(f)}catch(e){}}
}

async function invalidBackupsKeepCurrentCareer(){
 const seed=await H.freshCtx("bk-invalid-seed"),target=await H.freshCtx("bk-invalid-target");
 const files={future:tmpFile("future"),noversion:tmpFile("noversion"),damaged:tmpFile("damaged")};const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>saveText());
  const future=await p.evaluate(t=>{const o=JSON.parse(t);o.v=12;return JSON.stringify(o)},q1);
  const noversion=await p.evaluate(t=>{const o=JSON.parse(t);delete o.v;return JSON.stringify(o)},q1);
  const damaged=await p.evaluate(t=>{const o=JSON.parse(t);o.G.n.q=1.5;return JSON.stringify(o)},q1);
  fs.writeFileSync(files.future,future);fs.writeFileSync(files.noversion,noversion);fs.writeFileSync(files.damaged,damaged);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.startCareer(t,{...H.CFG,sd:77,nm:"Current Player"});await H.advance1(t);
  const current=await t.evaluate(async()=>({text:saveText(),recA:await __rawGet("A"),metas:JSON.parse(JSON.stringify(SB.metas))}));
  const cases=[
   {name:"future",file:files.future,expect:/newer version/i},
   {name:"noversion",file:files.noversion,expect:/no valid version/i},
   {name:"damaged",file:files.damaged,expect:/damaged/i}
  ];
  const seen={};
  for(const c of cases){
   await H.openLoadScreen(t);
   await t.setInputFiles("#imp",c.file);
   await t.waitForFunction(()=>MN.v==="ask"&&MN.ask==="imp"&&!SB.busy&&!SB.pending);
   assert.equal(await t.evaluate(()=>saveText()),current.text,c.name+" replacement prompt keeps the current career");
   await t.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(x=>/Import this file without saving/.test(x.textContent));if(!b)throw Error("Missing import proceed button");b.click()});
   await t.waitForFunction(()=>MN.on===1&&MN.v==="load"&&!!MN.importError&&!SB.busy&&!SB.pending);
   const st=await t.evaluate(async()=>({text:saveText(),nm:G&&G.me.nm,importError:MN.importError||"",body:document.body.innerText,recA:await __rawGet("A"),metas:JSON.parse(JSON.stringify(SB.metas)),errors:Object.keys(SB.errors)}));
   assert.equal(st.text,current.text,c.name+" backup does not replace the current career");
   assert.equal(st.nm,"Current Player",c.name+" backup keeps the live career active");
   assert.match(st.importError,c.expect,c.name+" backup reports the reason");
   assert.equal(st.body.includes(st.importError),true,c.name+" error is visible on the load screen");
   assert.equal(st.recA.revision,current.recA.revision,c.name+" backup leaves autosave revision unchanged");
   assert.equal(st.recA.text,current.recA.text,c.name+" backup leaves autosave text unchanged");
   assert.deepEqual(st.metas,current.metas,c.name+" backup leaves archive metadata unchanged");
   assert.deepEqual(st.errors,[],c.name+" backup adds no storage error");
   seen[c.name]=st.importError;
  }
  await H.reloadReady(t);await H.clickContinue(t);
  const final=await t.evaluate(()=>saveText());assert.equal(final,current.text,"Continue after rejected backups loads the untouched current career");
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {rejected:seen,careerUntouched:true,autosaveRevision:current.recA.revision,reloadExact:final===current.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});for(const f of Object.values(files))try{fs.unlinkSync(f)}catch(e){}}
}

async function importRenderDuringRead(){
 const seed=await H.freshCtx("bk-race-seed"),target=await H.freshCtx("bk-race-target");const file=tmpFile("race");
 const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(t);
  // A pending autosave completes, a broadcast archive refresh arrives, or any
  // other state change repaints the same load screen while FileReader reads.
  await t.evaluate(()=>{const orig=FileReader.prototype.readAsText;FileReader.prototype.readAsText=function(...args){const r=orig.apply(this,args);render();return r}});
  await t.setInputFiles("#imp",file);
  await H.sleep(500);
  const state=await t.evaluate(()=>({hasG:typeof G!=="undefined"&&!!G,q:G&&G.n?G.n.q:null,view:MN.v,on:MN.on,err:MN.importError||"",busy:SB.busy,pending:SB.pending,metas:SB.metas}));
  if(!state.hasG)throw Error("valid backup import was silently dropped when the load screen re-rendered during file read: "+JSON.stringify(state));
  assert.equal(state.q,q1.q);assert.equal(state.err,"");assert.deepEqual(tErrors,[]);
  return state;
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

async function staleErrorFromReplacedCareer(){
 const seed=await H.freshCtx("bk-stale-seed"),target=await H.freshCtx("bk-stale-target");const file=tmpFile("stale");const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.startCareer(t,{...H.CFG,sd:77,nm:"Failing Player"});
  await t.evaluate(()=>{const orig=SB.store.write.bind(SB.store);let fail=true;SB.store.write=function(...a){if(fail){fail=false;return Promise.reject(new DOMException("The quota has been exceeded.","QuotaExceededError"))}return orig(...a)}});
  await H.advance1(t);
  const failed=await t.evaluate(()=>({errA:SB.errors.A||"",q:G.n.q}));
  assert.match(failed.errA,/Save failed/i);
  await H.openLoadScreen(t);
  await t.setInputFiles("#imp",file);await t.waitForFunction(()=>MN.v==="ask"&&MN.ask==="imp"&&!SB.busy);
  await t.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(x=>/Import this file without saving/.test(x.textContent));b.click()});
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&G.me.nm==="Perf Tester"&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const afterImport=await t.evaluate(()=>({errors:SB.errors,svfail:SVFAIL,svwarn:SVWARN,unsaved:SBUnsavedImports.has(G),hasAlert:/Save failed/.test(document.body.innerText)}));
  await t.evaluate(()=>sv("2"));await t.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  const afterSave=await t.evaluate(()=>({errors:SB.errors,svfail:SVFAIL,unsaved:SBUnsavedImports.has(G),hasAlert:/Save failed/.test(document.body.innerText)}));
  const leftovers=[];
  if(afterImport.errors.A)leftovers.push("after import SB.errors.A="+JSON.stringify(afterImport.errors.A)+" alert="+afterImport.hasAlert);
  if(afterSave.errors.A)leftovers.push("after manual save SB.errors.A="+JSON.stringify(afterSave.errors.A)+" alert="+afterSave.hasAlert);
  if(leftovers.length)throw Error("previous career autosave error persists after replacement: "+leftovers.join(" | "));
  assert.equal(afterImport.svfail,"");assert.equal(afterSave.unsaved,false);assert.deepEqual(tErrors,[]);
  return {afterImport:afterImport.errors,afterSave:afterSave.errors};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

async function zeroRngBackupImport(){
 const seed=await H.freshCtx("bk-r0-seed"),target=await H.freshCtx("bk-r0-target");const file=tmpFile("r0");const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const z=await p.evaluate(()=>{R=(-0x6D2B79F5)|0;rnd();const text=saveText();return {r:JSON.parse(text).R,text}});
  assert.equal(z.r,0);fs.writeFileSync(file,z.text);
  const t=target.ctx.pages()[0]||await target.ctx.newPage();const tErrors=[];await watch(t,tErrors);
  await H.installRawIdb(t);await t.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(t);await t.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
  await H.openLoadScreen(t);await t.setInputFiles("#imp",file);
  await t.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
  const imported=await t.evaluate(async()=>({q:G.n.q,r:R,recR:JSON.parse((await __rawGet("A")).text).R,text:saveText()}));
  assert.equal(imported.q,1);
  assert.equal(imported.r,0,"backup import with R=0 must keep RNG state 0");
  assert.equal(imported.recR,0);assert.equal(imported.text,z.text);assert.deepEqual(tErrors,[]);
  return imported;
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

H.runSuite({
 schema:"republic.ch151.backup-transfer/1",
 scenarios:{
  exportFreshImportAndReload,
  activeCareerImportFlows,
  saveCurrentThenContinueImport,
  legacyV10AndUnicodeBomImport,
  invalidBackupsKeepCurrentCareer,
  importRenderDuringRead,
  staleErrorFromReplacedCareer,
  zeroRngBackupImport
 }
}).catch(e=>{console.error(e.stack||e);process.exitCode=2});
