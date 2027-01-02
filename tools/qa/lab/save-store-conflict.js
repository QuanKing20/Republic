"use strict";
// Real same-origin IndexedDB transactions from two independent pages. No game assets,
// production saves, external services or state edits. This is an adapter test, not a career.
const assert=require("node:assert/strict"),http=require("node:http"),path=require("node:path"),pw=require("playwright");
const browserName=(process.argv.find(a=>a.startsWith("--browser="))||"--browser=chromium").split("=")[1];
const source=path.resolve(__dirname,"../../../src/save-store.js");
const dbName="federalis-stale-write-fixture";
const server=http.createServer((req,res)=>{res.writeHead(200,{"Content-Type":"text/html"});res.end("<!doctype html><title>Storage conflict fixture</title>")});
const read=(p,k)=>p.evaluate(k=>testStore.read(k),k);
const write=(p,k,text,q)=>p.evaluate(async({k,text,q})=>{try{return {ok:true,value:await testStore.write(k,text,{q})}}catch(e){return {ok:false,name:e.name,message:e.message}}},{k,text,q});
const assertConflict=r=>{assert.equal(r.ok,false);assert.equal(r.name,"SaveConflictError")};
(async()=>{
 let browser,ctx;
 try{
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
  browser=await pw[browserName].launch({headless:true});ctx=await browser.newContext();
  const a=await ctx.newPage(),b=await ctx.newPage(),url="http://127.0.0.1:"+server.address().port+"/";
  const errors=[];
  for(const p of [a,b]){p.on("pageerror",e=>errors.push(e.message));await p.goto(url);await p.addScriptTag({path:source});await p.evaluate(name=>{globalThis.testStore=FederalisSaveStore.create({name,requireObserved:true})},dbName)}
  // Unknown slot must be read before it can be written.
  assertConflict(await write(a,"A","must-not-write",1));assert.equal(await read(a,"A"),null);
  // A legacy slot is not deleted or replaced in localStorage.
  await a.evaluate(()=>localStorage.setItem("rps1","legacy-original"));
  assert.equal((await read(a,"1")).source,"legacy");assert.equal((await read(b,"1")).text,"legacy-original");
  assert.equal((await write(a,"1","new-A",10)).value.revision,1);
  assertConflict(await write(b,"1","stale-B",9));
  assert.equal((await read(a,"1")).text,"new-A");
  assert.equal(await b.evaluate(()=>localStorage.getItem("rps1")),"legacy-original");
  // Explicit load of the current record refreshes the observed revision.
  assert.equal((await read(b,"1")).text,"new-A");
  assert.equal((await write(b,"1","new-B",11)).value.revision,2);
  assertConflict(await write(a,"1","stale-A",10));
  // Upgrade compatibility: preexisting format-1 record has no revision.
  await a.evaluate(name=>new Promise((resolve,reject)=>{
   const r=indexedDB.open(name,1);r.onerror=()=>reject(r.error);
   r.onsuccess=()=>{const db=r.result,tx=db.transaction("slots","readwrite");tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>{db.close();reject(tx.error)};tx.objectStore("slots").put({format:1,text:"unversioned",meta:{q:1}},"2")};
  }),dbName);
  assert.equal((await read(a,"2")).text,"unversioned");assert.equal((await read(b,"2")).text,"unversioned");
  const race=await Promise.all([write(a,"2","race-A",20),write(b,"2","race-B",21)]);
  assert.equal(race.filter(x=>x.ok).length,1);
  assertConflict(race.find(x=>!x.ok));
  const winner=race[0].ok?"race-A":"race-B",saved=await read(a,"2");
  assert.equal(saved.text,winner);assert.equal(saved.revision,1);
  // Same-page queued snapshots are allowed and remain in request order.
  assert.equal(await read(a,"3"),null);assert.equal(await read(b,"3"),null);
  const ordered=await a.evaluate(async()=>{const m={q:30};const first=testStore.write("3","first",m);m.q=999;const last=testStore.write("3","last",{q:31});return Promise.all([first,last])});
  assert.deepEqual(ordered.map(x=>x.revision),[1,2]);
  const latest=await read(a,"3");assert.equal(latest.text,"last");assert.equal(latest.meta.q,31);
  assertConflict(await write(b,"3","stale-empty",30));
  assert.equal((await read(b,"3")).text,"last");
  assert.deepEqual(errors,[]);
  console.log("STORAGE_CONFLICT_PROOF "+JSON.stringify({browser:browserName,unobservedRejected:true,legacyPreserved:true,staleRejected:true,refreshAllowed:true,unversionedCompatible:true,concurrentWinners:1,orderedRevisions:[1,2],pageErrors:errors.length}));
 }finally{if(ctx)await ctx.close();if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
