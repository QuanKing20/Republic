"use strict";
// Adopted from chatgpt/save-storage-benchmark (273830a) after running it unchanged against the integrated alpha fa3bf1b: adapter transaction checks (legacy exact, failed write rejected,
// previous save preserved) and a real 160-quarter game load from IndexedDB in a fresh browser profile (issue #65, branch reconciliation).
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright"),{newGame}=require("../../../tests/harness");
const ROOT=path.resolve(__dirname,"../../.."),URL=pathToFileURL(path.join(ROOT,"index.html")).href;
(async()=>{
 const g=newGame("OH","D",42);g.run("render=function(){}");for(let i=0;i<20;i++)g.run("tick(1)");const old=g.run("saveText()");
 for(let i=20;i<160;i++)g.run("tick(1)");const latest=g.run("saveText()");assert.equal(g.run("G.n.q"),160);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"republic-save-adapter-"));let ctx;
 const start=async()=>{ctx=await chromium.launchPersistentContext(dir,{headless:true,args:["--no-sandbox"]});const p=ctx.pages()[0]||await ctx.newPage();await p.goto(URL);await p.addScriptTag({path:path.join(ROOT,"src/save-store.js")});return p};
 try{
  let p=await start();
  const first=await p.evaluate(async({old,latest})=>{
   const store=RepublicSaveStore.create({name:"republic-adapter-test"});
   localStorage.setItem("rps1",old);localStorage.setItem("rpm1",JSON.stringify({q:20}));
   const legacy=await store.read(1);
   const m={q:20};const a=store.write("A",old,m);m.q=999;
   const b=store.write("A",latest,{q:160});
   await Promise.all([a,b]);
   const saved=await store.read("A");
   // Simulate a transaction error without changing adapter code.
   const put=IDBObjectStore.prototype.put;let rejected=false;
   try{IDBObjectStore.prototype.put=function(){throw Error("controlled failed write")};await store.write("A",old,{q:20})}catch(e){rejected=true}finally{IDBObjectStore.prototype.put=put}
   const after=await store.read("A");
   await store.write("1",latest,{q:160});
   const both=await store.read("1");
   return {legacyExact:legacy.text===old&&legacy.source==="legacy",latestExact:saved.text===latest&&saved.meta.q===160,failedWriteRejected:rejected,previousPreserved:after.text===latest&&after.meta.q===160,legacyUnchanged:localStorage.getItem("rps1")===old,explicitLegacyRecovery:store.readLegacy("1").text===old,preferCommitted:both.text===latest&&both.source==="indexeddb",empty:(await store.read("3"))===null};
  },{old,latest});
  for(const [k,v] of Object.entries(first))assert.equal(v,true,k);
  console.log("Adapter transaction checks:",JSON.stringify(first));
  await ctx.close();ctx=null;p=await start();
  const reopened=await p.evaluate(async latest=>{
   const store=RepublicSaveStore.create({name:"republic-adapter-test"}),saved=await store.read("A");
   const exact=saved.text===latest;
   const accepted=loadText(saved.text);
   return {exact,accepted,quarter:G.n.q,people:Object.keys(G.pool||{}).length,expected:Object.keys(JSON.parse(latest).G.pool||{}).length};
  },latest);
  assert.equal(reopened.exact,true);assert.equal(reopened.accepted,true);assert.equal(reopened.quarter,160);assert.equal(reopened.people,reopened.expected);
  console.log("Adapter restart and real game load:",JSON.stringify(reopened));
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
