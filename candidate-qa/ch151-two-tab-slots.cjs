"use strict";
// CH151 regression tests: two real tabs writing identical-looking slots,
// same-slot conflicts, shared fresh import, legacy upgrade race and ordering.
// Usage: node candidate-qa/ch151-two-tab-slots.cjs [root=desktop-preview] [--out=json]
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const H=require("./ch151-save-helpers.cjs");
const FIXED_TIME=new Date("2026-12-19T14:00:00Z");
const tmpFile=name=>path.join(os.tmpdir(),"ch151-"+name+"-"+process.pid+"-"+Date.now()+".json");
async function watch(p,errors){p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept())}
const VISIBLE=["nm","off","home","when","p","app","age","ap"];

async function sameLookingConcurrentWriteConflict(){
 const {dir,ctx}=await H.freshCtx("tt-conflict");const errors=[];
 try{
  const a=await ctx.newPage(),b=await ctx.newPage();await watch(a,errors);await watch(b,errors);
  await H.installRawIdb(a);await H.installRawIdb(b);
  await a.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(a);
  await b.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(b);
  await H.startCareer(a);await H.advance1(a);
  await H.reloadReady(b);await b.clock.setFixedTime(FIXED_TIME);await H.clickContinue(b);
  await a.clock.setFixedTime(FIXED_TIME);await b.clock.setFixedTime(FIXED_TIME);
  await a.evaluate(()=>{G.cash+=111;render()});
  await b.evaluate(()=>{G.cash+=222;render()});
  await Promise.all([a,b].map(p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))));
  const liveA=await a.evaluate(()=>({text:saveText(),r:R,q:G.n.q,cash:G.cash}));
  const liveB=await b.evaluate(()=>({text:saveText(),r:R,q:G.n.q,cash:G.cash}));
  assert.notEqual(liveA.text,liveB.text,"tabs hold distinguishable hidden state");assert.notEqual(liveA.cash,liveB.cash,"tabs hold different hidden cash");
  const results=await Promise.all([
   a.evaluate(()=>saveBrowserWrite("2",1).then(ok=>({ok,err:SB.errors["2"]||""}),e=>({ok:false,err:String(e&&e.message||e)}))),
   b.evaluate(()=>saveBrowserWrite("2",1).then(ok=>({ok,err:SB.errors["2"]||""}),e=>({ok:false,err:String(e&&e.message||e)})))
  ]);
  const winnerIdx=results.findIndex(r=>r.ok),loserIdx=results.findIndex(r=>!r.ok);
  assert.equal(winnerIdx>=0,true,"one tab committed the identical-looking slot");assert.equal(loserIdx>=0,true,"the other tab reported a conflict");
  assert.match(results[loserIdx].err,/changed in another tab/i);
  const winnerLive=winnerIdx===0?liveA:liveB,loserPage=loserIdx===0?a:b,loserLive=loserIdx===0?liveA:liveB;
  const rec=await a.evaluate(()=>__rawGet("2"));
  assert.ok(rec,"slot 2 record exists");assert.equal(rec.revision,1);assert.equal(rec.text,winnerLive.text,"record holds the winning tab snapshot");
  assert.equal(JSON.parse(rec.text).G.cash,winnerLive.cash,"record holds the winning tab's hidden cash exactly");
  assert.notEqual(JSON.parse(rec.text).G.cash,loserLive.cash,"record does not hold the losing tab's hidden cash");
  const labels=await Promise.all([a,b].map(p=>p.evaluate(()=>({meta:SB.metas["2"],text:saveText()}))));
  const fields=i=>VISIBLE.map(k=>labels[i].meta&&labels[i].meta[k]);
  assert.deepEqual(fields(0),fields(1),"both tabs expose identical visible metadata for the conflicting slot");
  assert.equal(labels[loserIdx].text,loserLive.text,"losing tab keeps its live career state");
  const loserNotice=await loserPage.evaluate(()=>({error:SB.errors["2"]||"",status:saveBrowserStatusH(),visible:/another tab/i.test(document.body.innerText)}));
  assert.match(loserNotice.error,/changed in another tab/i);assert.equal(loserNotice.visible,true,"conflict message is visible in the losing tab");
  await H.reloadReady(a);await H.reloadReady(b);
  const labelsAfter=await Promise.all([a,b].map(p=>p.evaluate(()=>SB.metas["2"])));
  assert.deepEqual(labelsAfter[0],labelsAfter[1],"reloaded archive labels agree");
  await H.clickContinue(a);
  const final=await a.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  assert.equal(final.text,rec.text,"Continue after reload loads the winning slot exactly");assert.equal(final.r,JSON.parse(rec.text).R);
  assert.deepEqual(errors,[]);
  return {winner:winnerIdx===0?"tabA":"tabB",conflictNotice:results[loserIdx].err,recordRevision:rec.revision,metadataIdentical:true,conflictVisible:loserNotice.visible,reloadExact:final.text===rec.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function twoTabsImportSameBackup(){
 const seed=await H.freshCtx("tt-imp-seed"),target=await H.freshCtx("tt-imp-target");const file=tmpFile("tt-import");const errors=[];
 try{
  const p=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(p,errors);
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await H.exportToFile(p,file);
  const a=await target.ctx.newPage(),b=await target.ctx.newPage();const tErrors=[];
  for(const tab of [a,b]){
   await watch(tab,tErrors);await H.installRawIdb(tab);await tab.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(tab);
   await tab.clock.setFixedTime(FIXED_TIME);await H.openLoadScreen(tab);
  }
  await Promise.all([a.setInputFiles("#imp",file),b.setInputFiles("#imp",file)]);
  await Promise.all([a,b].map(tab=>tab.waitForFunction(()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending,{timeout:15000})));
  await H.sleep(700);
  const states=await Promise.all([a,b].map(tab=>tab.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),unsaved:SBUnsavedImports.has(G),errA:SB.errors.A||"",rec:await __rawGet("A")}))));
  const rec=await a.evaluate(()=>__rawGet("A"));
  assert.ok(rec,"the fresh archive has one autosave record");assert.equal(rec.revision,1);assert.equal(rec.text,q1.text,"single autosave holds the imported backup exactly");
  assert.equal(states.filter(s=>s.text===q1.text).length,2,"both tabs loaded the backup");
  assert.equal(states.some(s=>s.unsaved||/another tab/i.test(s.errA)),true,"losing tab reports the conflict or unsaved state");
  assert.equal(states.filter(s=>!s.unsaved&&!s.errA).length>=1,true,"winning tab owns the committed autosave");
  await H.reloadReady(a);await H.clickContinue(a);
  const final=await a.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(final.text,q1.text);assert.equal(final.r,q1.r);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {recordRevision:rec.revision,tabStates:states.map(s=>({unsaved:s.unsaved,errA:s.errA?/another tab/i.test(s.errA):false})),reloadExact:final.text===q1.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true});try{fs.unlinkSync(file)}catch(e){}}
}

async function twoTabsLegacyUpgradeRace(){
 const seed=await H.freshCtx("tt-legacy-seed"),target=await H.freshCtx("tt-legacy-target");const errors=[];
 try{
  const s=seed.ctx.pages()[0]||await seed.ctx.newPage();await watch(s,errors);
  await H.installRawIdb(s);await s.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(s);
  await H.startCareer(s);await H.advance1(s);
  const q1=await s.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  const packed=await s.evaluate(t=>packText(t),q1.text);assert.ok(packed.startsWith("RPP1:"));
  const setup=await target.ctx.newPage();await watch(setup,errors);await H.installRawIdb(setup);await setup.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(setup);
  await setup.evaluate(({packed})=>{
   localStorage.setItem("rps1",packed);localStorage.setItem("rpm1",JSON.stringify({nm:"Legacy Race",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}));
  },{packed});
  await setup.close();
  const a=await target.ctx.newPage(),b=await target.ctx.newPage();const tErrors=[];
  for(const tab of [a,b]){await watch(tab,tErrors);await H.installRawIdb(tab);await tab.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(tab)}
  const labels=await Promise.all([a,b].map(tab=>tab.evaluate(()=>SB.metas["1"]&&SB.metas["1"].nm)));
  assert.deepEqual(labels,["Legacy Race","Legacy Race"],"both tabs load the legacy slot label");
  const loads=await Promise.all([a,b].map(tab=>tab.evaluate(async()=>{const ok=await saveBrowserLoad("1");return {ok,q:G.n.q,r:R,text:saveText()}})));
  assert.equal(loads[0].ok,true);assert.equal(loads[1].ok,true);assert.equal(loads[0].text,q1.text);assert.equal(loads[1].text,q1.text);
  const first=await a.evaluate(async()=>({ok:await saveBrowserWrite("1",1),rec:await __rawGet("1"),legacy:localStorage.getItem("rps1"),text:saveText()}));
  assert.equal(first.ok,true);assert.equal(first.rec.revision,1);assert.equal(first.rec.text,q1.text);assert.equal(first.legacy,packed,"legacy payload preserved by upgrade shadow write");
  const stale=await b.evaluate(async()=>({ok:await saveBrowserWrite("1",1),err:SB.errors["1"]||"",rec:await __rawGet("1"),legacy:localStorage.getItem("rps1"),text:saveText()}));
  assert.equal(stale.ok,false,"stale second tab cannot overwrite the upgraded slot");assert.match(stale.err,/changed in another tab/i);
  assert.deepEqual(stale.rec,first.rec,"upgraded record preserved byte-identically");assert.equal(stale.legacy,packed);
  await H.reloadReady(b);await H.clickContinue(b);
  const after=await b.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(after.text,first.rec.text);assert.equal(after.r,q1.r);
  assert.deepEqual(errors,[]);assert.deepEqual(tErrors,[]);
  return {upgradeRevision:first.rec.revision,staleConflict:stale.ok===false&&/changed in another tab/i.test(stale.err),legacyPreserved:stale.legacy===packed,reloadExact:after.text===first.rec.text};
 }finally{await seed.ctx.close();await target.ctx.close();fs.rmSync(seed.dir,{recursive:true,force:true});fs.rmSync(target.dir,{recursive:true,force:true})}
}

async function distinctSaveTimesOrderNewerSlot(){
 const {dir,ctx}=await H.freshCtx("tt-order-clock");const errors=[];
 try{
  const a=await ctx.newPage(),b=await ctx.newPage();await watch(a,errors);await watch(b,errors);
  await H.installRawIdb(a);await H.installRawIdb(b);
  await a.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(a);await b.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(b);
  await H.startCareer(a);await H.advance1(a);
  await H.reloadReady(b);await H.clickContinue(b);
  await a.clock.setFixedTime(FIXED_TIME);
  await a.evaluate(()=>{G.cash+=111;render()});await b.evaluate(()=>{G.cash+=222;render()});
  await Promise.all([a,b].map(p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))));
  const first=await a.evaluate(async()=>{const ok=await saveBrowserWrite("1",1);return {ok,text:saveText(),meta:SB.metas["1"],cash:G.cash}});
  // Playwright's clock is shared by pages in one context, so move it forward after the first save committed.
  await b.clock.setFixedTime(new Date(FIXED_TIME.getTime()+5000));
  const second=await b.evaluate(async()=>{const ok=await saveBrowserWrite("2",1);return {ok,text:saveText(),meta:SB.metas["2"],cash:G.cash}});
  assert.equal(first.ok,true);assert.equal(second.ok,true);
  assert.notEqual(first.text,second.text,"slots hold different hidden state");
  assert.deepEqual(VISIBLE.map(k=>first.meta[k]),VISIBLE.map(k=>second.meta[k]),"slots have identical visible labels despite different save times");
  await H.reloadReady(a);
  const best=await a.evaluate(()=>({slot:bestSlot()&&bestSlot()[0],metas:{one:SB.metas["1"],two:SB.metas["2"]}}));
  await H.clickContinue(a);
  const loaded=await a.evaluate(()=>saveText());
  assert.equal(best.slot,"2","later save time orders slot 2 ahead of slot 1: "+JSON.stringify({metas:best.metas,first:first.meta,second:second.meta}));
  assert.equal(loaded,second.text,"Continue loads the later save when save times differ");
  assert.deepEqual(errors,[]);
  return {bestSlot:best.slot,oneTs:best.metas.one&&best.metas.one.ts,twoTs:best.metas.two&&best.metas.two.ts,oneOrder:(best.metas.one&&best.metas.one.continueOrder)??null,twoOrder:(best.metas.two&&best.metas.two.continueOrder)??null,reloadExact:loaded===second.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function identicalLookingSlotOrderingTie(){
 const {dir,ctx}=await H.freshCtx("tt-order");const errors=[];
 try{
  const a=await ctx.newPage(),b=await ctx.newPage();await watch(a,errors);await watch(b,errors);
  await H.installRawIdb(a);await H.installRawIdb(b);
  await a.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(a);await b.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(b);
  await H.startCareer(a);await H.advance1(a);
  await H.reloadReady(b);await H.clickContinue(b);
  await a.clock.setFixedTime(FIXED_TIME);await b.clock.setFixedTime(FIXED_TIME);
  await a.evaluate(()=>{G.cash+=111;render()});await b.evaluate(()=>{G.cash+=222;render()});
  await Promise.all([a,b].map(p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))));
  // Tab A saves slot 1, then tab B saves slot 2 while it is in-game (its archive metadata is stale).
  const first=await a.evaluate(async()=>{const ok=await saveBrowserWrite("1",1);return {ok,text:saveText(),meta:SB.metas["1"],r:R}});
  const second=await b.evaluate(async()=>{const ok=await saveBrowserWrite("2",1);return {ok,text:saveText(),meta:SB.metas["2"],r:R}});
  assert.equal(first.ok,true);assert.equal(second.ok,true);
  assert.notEqual(first.text,second.text,"slots hold different hidden state");
  assert.deepEqual(VISIBLE.map(k=>first.meta[k]),VISIBLE.map(k=>second.meta[k]),"slots have identical visible labels");
  const info=await (async()=>{
   await H.reloadReady(a);
   const best=await a.evaluate(()=>({slot:bestSlot()&&bestSlot()[0],metas:{one:SB.metas["1"],two:SB.metas["2"]}}));
   await H.clickContinue(a);
   const loaded=await a.evaluate(()=>({text:saveText(),r:R,q:G.n.q}));
   const loadedSlot=loaded.text===second.text?"2":loaded.text===first.text?"1":"other";
   return {bestSlot:best.slot,loadedSlot,oneOrder:best.metas.one&&best.metas.one.continueOrder,twoOrder:best.metas.two&&best.metas.two.continueOrder,oneTs:best.metas.one&&best.metas.one.ts,twoTs:best.metas.two&&best.metas.two.ts};
  })();
  if(info.bestSlot!=="2"||info.loadedSlot!=="2")throw Error(`Continue chose slot ${info.loadedSlot} (bestSlot ${info.bestSlot}) instead of the newer identical-looking slot 2: ${JSON.stringify(info)}`);
  assert.deepEqual(errors,[]);
  return info;
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

H.runSuite({
 schema:"republic.ch151.two-tab-slots/1",
 scenarios:{
  sameLookingConcurrentWriteConflict,
  twoTabsImportSameBackup,
  twoTabsLegacyUpgradeRace,
  distinctSaveTimesOrderNewerSlot,
  identicalLookingSlotOrderingTie
 }
}).catch(e=>{console.error(e.stack||e);process.exitCode=2});
