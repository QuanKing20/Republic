"use strict";
// CH151 regression tests: desktop save upgrades from legacy localStorage,
// packed legacy saves and older IndexedDB records, using disposable profiles.
// Usage: node candidate-qa/ch151-save-upgrades.cjs [root=desktop-preview] [--out=json]
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const H=require("./ch151-save-helpers.cjs");

async function legacyVersionedSlotsUpgrade(){
 const {dir,ctx}=await H.freshCtx("up-legacy");
 try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  const old=await p.evaluate(text=>{
   const v10=JSON.parse(text);v10.v=10;delete v10.G.cau;
   const v8=JSON.parse(text);v8.v=8;delete v8.G.cau;delete v8.G.cmo;delete v8.G.sx;delete v8.G.F;delete v8.G.fed;delete v8.G.nrg;for(const id in v8.G.S)delete v8.G.S[id].ec;
   const v8text=JSON.stringify(v8);
   return {v10:JSON.stringify(v10),v8:v8text,v8packed:packText(v8text)};
  },q1.text);
  assert.ok(old.v8packed.startsWith("RPP1:"),"v8 legacy packed save payload generated");
  await p.evaluate(({v10,v8packed})=>{
   localStorage.setItem("rps1",v10);localStorage.setItem("rpm1",JSON.stringify({nm:"Legacy Ten",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}));
   localStorage.setItem("rps2",v8packed);localStorage.setItem("rpm2",JSON.stringify({nm:"Legacy Eight",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1699999999000}));
  },{v10:old.v10,v8packed:old.v8packed});
  await H.reloadReady(p);
  const labels=await p.evaluate(()=>({metas:SB.metas,errors:Object.keys(SB.errors)}));
  assert.equal(labels.metas["1"].nm,"Legacy Ten");assert.equal(labels.metas["2"].nm,"Legacy Eight");assert.deepEqual(labels.errors,[]);
  const loaded1=await p.evaluate(async()=>{const ok=await saveBrowserLoad("1");return {ok,q:G.n.q,r:R,text:saveText(),ver:JSON.parse(saveText()).v,cau:Array.isArray(G.cau),legacy:localStorage.getItem("rps1")}});
  assert.equal(loaded1.ok,true);assert.equal(loaded1.q,1);assert.equal(loaded1.r,q1.r);assert.equal(loaded1.ver,11);assert.equal(loaded1.cau,true);assert.equal(loaded1.legacy,old.v10,"legacy v10 payload preserved");
  const saved1=await p.evaluate(async()=>({ok:await saveBrowserWrite("1",0),rec:await __rawGet("1"),text:saveText(),legacy:localStorage.getItem("rps1")}));
  assert.equal(saved1.ok,true);assert.equal(saved1.rec.revision,1);assert.equal(saved1.rec.text,saved1.text);assert.equal(saved1.legacy,old.v10);
  const loaded2=await p.evaluate(async()=>{const ok=await saveBrowserLoad("2");return {ok,q:G.n.q,r:R,text:saveText(),ver:JSON.parse(saveText()).v,legacy:localStorage.getItem("rps2")}});
  assert.equal(loaded2.ok,true);assert.equal(loaded2.q,1);assert.equal(loaded2.r,q1.r);assert.equal(loaded2.ver,11);assert.equal(loaded2.legacy,old.v8packed,"legacy packed v8 payload preserved");
  const saved2=await p.evaluate(async()=>({ok:await saveBrowserWrite("2",0),rec:await __rawGet("2"),text:saveText(),legacy:localStorage.getItem("rps2")}));
  assert.equal(saved2.ok,true);assert.equal(saved2.rec.revision,1);assert.equal(saved2.rec.text,saved2.text);assert.equal(saved2.legacy,old.v8packed);
  await H.reloadReady(p);await H.clickContinue(p);
  const after=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  assert.equal(after.q,1);assert.equal(after.r,q1.r);assert.equal(after.text,saved2.text);
  assert.deepEqual(errors,[]);
  return {v10LoadedR:saved1.rec.revision,v8PackedLoadedR:saved2.rec.revision,legacyPreserved:true,reloadExact:after.text===saved2.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function legacyPackedAutosaveUpgrade(){
 const {dir,ctx}=await H.freshCtx("up-auto");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  const packed=await p.evaluate(t=>packText(t),q1.text);assert.ok(packed.startsWith("RPP1:"));
  await p.evaluate(({packed})=>{
   localStorage.setItem("rpsA",packed);localStorage.setItem("rpmA",JSON.stringify({nm:"Packed Auto",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}));
  },{packed});
  await p.evaluate(()=>__rawDel("A"));
  await H.reloadReady(p);
  const menu=await p.evaluate(()=>({meta:SB.metas.A,continueBtn:!!([...document.querySelectorAll("button")].find(x=>/^Continue/.test(x.textContent.trim())))}));
  assert.equal(menu.meta.nm,"Packed Auto");assert.equal(menu.continueBtn,true);
  await H.clickContinue(p);
  const loaded=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText(),legacy:localStorage.getItem("rpsA")}));
  assert.equal(loaded.q,1);assert.equal(loaded.r,q1.r);assert.equal(loaded.text,q1.text);assert.equal(loaded.legacy,packed);
  await H.advance1(p);
  const q2=await p.evaluate(async()=>({q:G.n.q,r:R,text:saveText(),rec:await __rawGet("A"),legacy:localStorage.getItem("rpsA")}));
  assert.equal(q2.q,2);assert.equal(q2.rec.revision,1);assert.equal(q2.rec.text,q2.text);assert.equal(q2.legacy,packed,"packed legacy autosave preserved after migration shadow");
  await H.reloadReady(p);await H.clickContinue(p);
  const after=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  assert.equal(after.q,2);assert.equal(after.r,q2.r);assert.equal(after.text,q2.text);
  assert.deepEqual(errors,[]);
  return {loadedQ:loaded.q,shadowRevision:q2.rec.revision,legacyPreserved:q2.legacy===packed,reloadExact:after.text===q2.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function olderVersions1to10LoadAndAdvance(){
 const {dir,ctx}=await H.freshCtx("up-vers");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  const res=await p.evaluate(({baseText,expectedR})=>{
   const strip=(g,v)=>{
    delete g.cau;delete g.cmo;delete g.sx;delete g.F;delete g.fed;delete g.nrg;
    for(const id in g.S)delete g.S[id].ec;
    if(v<8){g.ex=null;g.ct=null}
    if(v<6){delete g.pool;delete g.hq;delete g.cid;delete g.camp}
    if(v<5){delete g.stf;delete g.fl;delete g.met;delete g.bud;delete g.cap}
    if(v<3){delete g.floor}
   };
   const out={};
   for(let v=1;v<=10;v++){
    const old=JSON.parse(baseText);old.v=v;strip(old.G,v);
    const before=saveText();let ok=false,played=false,q=null,ver=null,r1=null,r2=null,text1="",text2="",err="";
    try{
     ok=loadText(JSON.stringify(old));
     if(ok){
      r1=R;text1=saveText();
      loadText(before);
      loadText(JSON.stringify(old));
      r2=R;text2=saveText();
      tick(1);tick(1);q=G.n.q;ver=JSON.parse(saveText()).v;played=q===3;
     }
    }catch(e){err=String(e&&e.message||e)}
    out["v"+v]={ok,played,q,ver,r1,r2,rPreserved:r1===expectedR,sameR:r1===r2,sameText:text1===text2,err};loadText(before);
   }
   return out;
  },{baseText:q1.text,expectedR:q1.r}).catch(e=>({thrown:String(e&&e.message||e)}));
  if(res.thrown)throw Error("older version probe threw: "+res.thrown);
  for(let v=1;v<=10;v++){
   assert.equal(res["v"+v].ok,true,"v"+v+" loads: "+JSON.stringify(res["v"+v]));
   assert.equal(res["v"+v].sameR,true,"v"+v+" migration is deterministic for RNG: "+JSON.stringify(res["v"+v]));
   assert.equal(res["v"+v].sameText,true,"v"+v+" migration is deterministic for save text: "+JSON.stringify(res["v"+v]));
   if(v>=8)assert.equal(res["v"+v].rPreserved,true,"v"+v+" keeps RNG state: "+JSON.stringify(res["v"+v]));
   assert.equal(res["v"+v].played,true,"v"+v+" advances: "+JSON.stringify(res["v"+v]));
   assert.equal(res["v"+v].ver,11,"v"+v+" saves as version 11");
  }
  assert.deepEqual(errors,[]);
  return {versions:[...Array(10)].map((_,i)=>{const x=res["v"+(i+1)];return {v:i+1,ok:x.ok,played:x.played,ver:x.ver,rPreserved:x.rPreserved,sameR:x.sameR,sameText:x.sameText}}),migrationDeterministic:true};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function oldIdbRevisionlessRecordUpgrade(){
 const {dir,ctx}=await H.freshCtx("up-idb");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  await p.evaluate(text=>__rawPut("3",{format:1,text,meta:{nm:"Old IDB",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}}),q1.text);
  await H.reloadReady(p);
  const label=await p.evaluate(()=>({nm:SB.metas["3"]&&SB.metas["3"].nm,displayed:SBDisplayed["3"]}));
  assert.equal(label.nm,"Old IDB");assert.equal(label.displayed,0);
  const loaded=await p.evaluate(async()=>{const ok=await saveBrowserLoad("3");return {ok,q:G.n.q,r:R,text:saveText()}});
  assert.equal(loaded.ok,true);assert.equal(loaded.q,1);assert.equal(loaded.text,q1.text);
  const saved=await p.evaluate(async()=>({ok:await saveBrowserWrite("3",0),rec:await __rawGet("3"),text:saveText()}));
  assert.equal(saved.ok,true);assert.equal(saved.rec.revision,1);assert.equal(saved.rec.text,saved.text);
  await H.reloadReady(p);await H.clickContinue(p);
  const after=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));assert.equal(after.text,saved.text);assert.equal(after.r,q1.r);
  assert.deepEqual(errors,[]);
  return {displayedRevision:label.displayed,upgradedRevision:saved.rec.revision,reloadExact:after.text===saved.text};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function corruptLegacyPackedSlotRejected(){
 const {dir,ctx}=await H.freshCtx("up-corrupt");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await p.evaluate(()=>{localStorage.setItem("rps1","RPP1:AAAA");localStorage.setItem("rpm1",JSON.stringify({nm:"Broken Pack",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}))});
  await H.reloadReady(p);
  const menu=await p.evaluate(()=>({meta:SB.metas["1"],err:SB.errors["1"]||""}));
  assert.deepEqual(menu.meta,{bad:1},"damaged packed legacy slot shows as unreadable");
  assert.match(menu.err,/could not be read/i);
  const blocked=await p.evaluate(async()=>{const ok=await saveBrowserLoad("1");return {ok,hasG:typeof G!=="undefined"&&!!G}});
  assert.equal(blocked.ok,false,"damaged legacy slot cannot be loaded");assert.equal(blocked.hasG,false);
  await H.startCareer(p);await H.advance1(p);
  const current=await p.evaluate(()=>({text:saveText(),legacy:localStorage.getItem("rps1")}));
  assert.equal(current.legacy,"RPP1:AAAA","damaged legacy payload left untouched");
  const attempt=await p.evaluate(async()=>{const before=saveText();const ok=await saveBrowserLoad("1");return {ok,before,after:saveText(),nm:G&&G.me.nm,legacy:localStorage.getItem("rps1")}});
  assert.equal(attempt.ok,false);assert.equal(attempt.after,attempt.before,"failed legacy load keeps the active career untouched");
  assert.equal(attempt.nm,H.CFG.nm);assert.equal(attempt.legacy,"RPP1:AAAA");
  await H.openLoadScreen(p);
  const card=await p.evaluate(()=>{const c=[...document.querySelectorAll(".slotc")].find(x=>/Slot 1/.test(x.textContent));const b=c&&[...c.querySelectorAll("button")].find(x=>/^Load$/.test(x.textContent.trim()));return {found:!!c,hasLoad:!!b,text:c?c.textContent:""}});
  assert.equal(card.found,true);assert.equal(card.hasLoad,false,"damaged legacy slot offers no Load action");
  assert.match(card.text,/could not be read/i);
  assert.deepEqual(errors,[]);
  return {badMeta:menu.meta,error:menu.err,loadRefused:!blocked.ok,payloadPreserved:current.legacy==="RPP1:AAAA",activeCareerKept:attempt.after===attempt.before,loadActionOffered:card.hasLoad};
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function zeroRngRoundTripReload(){
 const {dir,ctx}=await H.freshCtx("up-r0");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const state=await p.evaluate(()=>{
   R=(-0x6D2B79F5)|0;rnd();const text=saveText();const savedR=JSON.parse(text).R;
   const ok=loadText(text);return {savedR,ok,after:R,q:G&&G.n?G.n.q:null};
  });
  assert.equal(state.savedR,0,"constructed save captures RNG state 0");
  assert.equal(state.ok,true,"save with R=0 loads");
  assert.equal(state.after,0,"RNG state 0 must survive reload");
  assert.deepEqual(errors,[]);
  return state;
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

async function zeroRngLegacySlotUpgrade(){
 const {dir,ctx}=await H.freshCtx("up-r0-legacy");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const z=await p.evaluate(()=>{R=(-0x6D2B79F5)|0;rnd();const text=saveText();return {r:JSON.parse(text).R,text}});
  assert.equal(z.r,0);
  await p.evaluate(t=>{localStorage.setItem("rps1",t);localStorage.setItem("rpm1",JSON.stringify({nm:"Zero RNG",off:"State Representative",home:"OH",when:"Q2 2027",p:"D",ts:1700000000000}))},z.text);
  await H.reloadReady(p);
  const loaded=await p.evaluate(async()=>{const ok=await saveBrowserLoad("1");return {ok,q:G&&G.n.q,r:R,rec:null,text:G?saveText():null}});
  assert.equal(loaded.ok,true);
  assert.equal(loaded.r,0,"legacy v11 save with R=0 must keep RNG state 0");
  assert.deepEqual(errors,[]);
  return loaded;
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}

H.runSuite({
 schema:"republic.ch151.save-upgrades/1",
 scenarios:{
  legacyVersionedSlotsUpgrade,
  legacyPackedAutosaveUpgrade,
  olderVersions1to10LoadAndAdvance,
  oldIdbRevisionlessRecordUpgrade,
  corruptLegacyPackedSlotRejected,
  zeroRngRoundTripReload,
  zeroRngLegacySlotUpgrade
 }
}).catch(e=>{console.error(e.stack||e);process.exitCode=2});
