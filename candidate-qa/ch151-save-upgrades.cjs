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

async function olderVersions7to10LoadAndAdvance(){
 const {dir,ctx}=await H.freshCtx("up-vers");try{
  const p=ctx.pages()[0]||await ctx.newPage();const errors=[];
  p.on("pageerror",e=>errors.push(String(e)));p.on("dialog",d=>d.accept());
  await H.installRawIdb(p);await p.goto(H.ORIGIN+"/",{waitUntil:"load"});await H.ready(p);
  await H.startCareer(p);await H.advance1(p);
  const q1=await p.evaluate(()=>({q:G.n.q,r:R,text:saveText()}));
  const res=await p.evaluate(baseText=>{
   const strip={
    10:g=>{delete g.cau},
    9:g=>{delete g.cau;delete g.cmo;delete g.sx},
    8:g=>{delete g.cau;delete g.cmo;delete g.sx;delete g.F;delete g.fed;delete g.nrg;for(const id in g.S)delete g.S[id].ec},
    7:g=>{delete g.cau;delete g.cmo;delete g.sx;delete g.F;delete g.fed;delete g.nrg;for(const id in g.S)delete g.S[id].ec;g.ex=null;g.ct=null}
   };
   const out={};
   for(const v of [10,9,8,7]){
    const old=JSON.parse(baseText);old.v=v;strip[v](old.G);
    const before=saveText();let ok=false,played=false,q=null,ver=null,err="";
    try{ok=loadText(JSON.stringify(old));if(ok){tick(1);tick(1);q=G.n.q;ver=JSON.parse(saveText()).v;played=q===3;}}catch(e){err=String(e&&e.message||e)}
    out["v"+v]={ok,played,q,ver,err};loadText(before);
   }
   return out;
  },q1.text);
  for(const v of [10,9,8,7]){
   assert.equal(res["v"+v].ok,true,"v"+v+" loads: "+JSON.stringify(res["v"+v]));
   assert.equal(res["v"+v].played,true,"v"+v+" advances: "+JSON.stringify(res["v"+v]));
   assert.equal(res["v"+v].ver,11);
  }
  assert.deepEqual(errors,[]);
  return res;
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
  olderVersions7to10LoadAndAdvance,
  oldIdbRevisionlessRecordUpgrade,
  zeroRngRoundTripReload,
  zeroRngLegacySlotUpgrade
 }
}).catch(e=>{console.error(e.stack||e);process.exitCode=2});
