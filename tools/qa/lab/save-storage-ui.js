"use strict";
// Test the actual opt-in UI, not merely the detached storage adapter.
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright"),{newGame}=require("../../../tests/harness");
const ROOT=path.resolve(__dirname,"../../.."),WORKER=process.argv.includes("--worker");let URL=pathToFileURL(path.join(ROOT,"index.html")).href;
async function host(){const server=require("node:http").createServer((req,res)=>{try{const u=new globalThis.URL(req.url,"http://localhost"),f=path.resolve(ROOT,"."+decodeURIComponent(u.pathname));if(!f.startsWith(ROOT+path.sep)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml"};res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch(e){res.writeHead(404).end()}});await new Promise((ok,no)=>{server.once("error",no);server.listen(0,"127.0.0.1",ok)});URL="http://127.0.0.1:"+server.address().port+"/index.html";return server;}
// A multi-megabyte equality failure must identify the changed fields rather than dump the save.
function compare(label,a,b){
 if(a===b){console.log("STORAGE EXACT:",label,a.length);return}
 const paths=[],groups={};let count=0;
 function walk(x,y,p){if(Object.is(x,y))return;if(!x||!y||typeof x!=="object"||typeof y!=="object"){count++;const k=p.split(".").slice(0,3).join(".");groups[k]=(groups[k]||0)+1;if(paths.length<24)paths.push({path:p,beforeType:typeof x,afterType:typeof y,before:typeof x==="number"||typeof x==="boolean"?x:undefined,after:typeof y==="number"||typeof y==="boolean"?y:undefined});return}for(const k of new Set([...Object.keys(x),...Object.keys(y)]))walk(x[k],y[k],p+"."+k)}
 walk(JSON.parse(a),JSON.parse(b),"save");
 console.log("STORAGE DIFF:",JSON.stringify({label,bytesBefore:a.length,bytesAfter:b.length,semanticChanges:count,groups,paths}));
 assert.ok(a===b,label+" differs: "+count+" semantic changes");
}
(async()=>{
 const g=newGame("OH","D",42);g.run("render=function(){}");for(let i=0;i<8;i++)g.run("tick(1)");
 const old=g.run("saveText()");for(let i=8;i<160;i++)g.run("tick(1)");const large=g.run("saveText()");
 assert.ok(large.length>5*1024*1024,"long career must exceed ordinary localStorage capacity");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-storage-ui-"));let ctx,server;const errors=[];
 const start=async()=>{ctx=await chromium.launchPersistentContext(dir,{headless:true,args:["--no-sandbox"]});const p=ctx.pages()[0]||await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));return p};
 const boot=async p=>{await p.goto(URL+"?storage=idb"+(WORKER?"&saveworker=1":""));await p.waitForFunction(()=>SB.ready&&!SB.busy)};
 try{
  if(WORKER)server=await host();
  let p=await start();await p.goto(URL);
  await p.evaluate(old=>{localStorage.setItem("rps1",old);localStorage.removeItem("rpm1")},old);
  // Ordinary storage and packed legacy fallback must both work, not just IDB.
  const packedProof=await p.evaluate(raw=>{if(!loadText(raw))throw Error("fixture load failed");if(G.en)G.en.seen=1;const live=saveText(),ok=sv("3",1),stored=localStorage.getItem("rps3");return {ok,live,stored,packed:isPacked(stored),decoded:slotText("3")}},large);
  assert.equal(packedProof.ok,true);assert.equal(packedProof.packed,true);assert.ok(packedProof.stored.length<5*1024*1024);
  compare("default packed save round trip",packedProof.live,packedProof.decoded);
  await boot(p);
  const legacyPacked=await p.evaluate(async()=>{const r=await SB.store.read("3");return {text:r.text,source:r.source,raw:localStorage.getItem("rps3")}});
  assert.equal(legacyPacked.source,"legacy");compare("packed legacy through IndexedDB adapter",packedProof.live,legacyPacked.text);assert.equal(legacyPacked.raw,packedProof.stored);
  await p.evaluate(()=>{localStorage.removeItem("rps3");localStorage.removeItem("rpm3");SB.metas["3"]=null;render()});
  assert.equal(await p.evaluate(()=>bestSlot()[0]),"1");
  assert.equal(await p.evaluate(()=>slotMeta(1).when),"Q1 2029");
  await p.getByRole("button",{name:/Continue/}).click();await p.waitForFunction(()=>G&&G.n.q===8&&!SB.busy);
  assert.equal(await p.evaluate(old=>localStorage.getItem("rps1")===old,old),true);
  assert.equal(await p.evaluate(raw=>loadText(raw),large),true);
  // Controlled storage fixture: acknowledge election presentation before byte comparisons.
  // The separate election browser tests exercise the live animated overlay.
  await p.evaluate(()=>{if(G.en)G.en.seen=1;MN.on=0;render()});
  assert.equal(await p.evaluate(()=>sv("A",1)),true);
  if(WORKER)assert.equal(await p.evaluate(()=>saveWorkerEnabled()&&!!SBWorker&&SBWorkerId>0),true,"hosted worker must actually be used");
  assert.equal(await p.evaluate(()=>sv("2",0)),true);
  const saved=await p.evaluate(async()=>{const a=await SB.store.read("A"),b=await SB.store.read("2");return {a:a.text,b:b.text,live:saveText(),q:JSON.parse(a.text).G.n.q,source:a.source}});
  assert.equal(saved.q,160);assert.equal(saved.source,"indexeddb");
  compare("autosave vs manual save at q160",saved.a,saved.b);
  compare("manual save vs current rendered state",saved.b,saved.live);
  if(WORKER){
   const defaultPage=await ctx.newPage();
   const timings=[];
   try{
    await defaultPage.goto(URL);
    assert.equal(await defaultPage.evaluate(raw=>loadText(raw)&&saveText()===raw,saved.live),true,"same fixture in default browser storage");
    const modes=["default","indexeddb","indexeddb-worker"];
    for(let i=0;i<=20;i++)for(const mode of [...modes.slice(i%3),...modes.slice(0,i%3)]){
     const page=mode==="default"?defaultPage:p;
     const row=await page.evaluate(async mode=>{
      const local=mode==="default",worker=mode==="indexeddb-worker",slot=local?"3":"2";
      if(!local)history.replaceState(null,"","?storage=idb"+(worker?"&saveworker=1":""));
      if(SB.enabled===local||(!local&&saveWorkerEnabled()!==worker))throw Error("Unexpected storage mode");
      const t=performance.now(),pending=sv(slot,1),dispatchMs=performance.now()-t;
      const ok=await pending,durableMs=performance.now()-t;
      const restored=local?slotText(slot):(await SB.store.read(slot)).text;
      return {mode,dispatchMs,durableMs,readMs:performance.now()-t-durableMs,ok,exact:restored===saveText()};
     },mode);
     assert.ok(row.ok&&row.exact,mode+" retained the exact fixture");
     if(i)timings.push(row);
    }
    await defaultPage.reload();
    assert.equal(await defaultPage.evaluate(raw=>slotText("3")===raw,saved.live),true,"default slot survived a page reload");
   }finally{
    await p.evaluate(()=>{localStorage.removeItem("rps3");localStorage.removeItem("rpm3");history.replaceState(null,"","?storage=idb&saveworker=1")});
    await defaultPage.close();
   }
   compare("worker and direct commit at identical state",saved.live,await p.evaluate(async()=> (await SB.store.read("2")).text));
   const storageSummary=Object.fromEntries(["default","indexeddb","indexeddb-worker"].map(mode=>[
    mode,Object.fromEntries(["dispatchMs","durableMs","readMs"].map(key=>{
     const samples=timings.filter(row=>row.mode===mode).map(row=>row[key]).sort((a,b)=>a-b);
     return [key,{p50:samples[9],p95:samples[18]}];
    }))
   ]));
   console.log("STORAGE TIMING (hosted, interleaved; no CI speed threshold):",JSON.stringify({quarter:saved.q,n:20,storageSummary,timings}));
   assert.equal(await p.evaluate(async()=>{const p=sv("A",1);if(!SBWorker)throw Error("Worker not created");saveWorkerReset(SBWorker,Error("controlled worker failure"));return p}),false);
   compare("worker failure retained committed save",saved.a,await p.evaluate(async()=> (await SB.store.read("A")).text));
   assert.equal(await p.evaluate(()=>sv("A",1)),true,"worker can restart after failure");
  }
  await p.evaluate(()=>{tick(1);if(G.en)G.en.seen=1;globalThis.__savePut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw Error("controlled failed write")}});
  assert.equal(await p.evaluate(()=>sv("A",1)),false);
  assert.match(await p.locator('[role="alert"]').first().innerText(),/Save failed/);
  assert.equal(await p.evaluate(async()=>JSON.parse((await SB.store.read("A")).text).G.n.q),160);
  await p.evaluate(()=>{MN.on=1;MN.v="main";render()});
  await p.getByRole("button",{name:/Save and quit/}).click();await p.waitForFunction(()=>!SB.busy);
  assert.equal(await p.evaluate(()=>G.n.q),161,"failed save-and-quit must retain live career");
  await p.evaluate(()=>{MN.on=1;MN.v="ask";MN.ask="replace";render()});
  assert.equal(await p.evaluate(()=>askSave()),false,"failed save-before-replace must refuse replacement");
  assert.equal(await p.evaluate(()=>G.n.q),161,"failed replacement must retain live career");
  await p.evaluate(()=>{IDBObjectStore.prototype.put=__savePut;MN.on=0;render()});
  const queued=await p.evaluate(async()=>{const a=sv("A",1);tick(1);if(G.en)G.en.seen=1;const b=sv("A",1);return Promise.all([a,b])});assert.deepEqual(queued,[true,true]);
  const latest=await p.evaluate(()=>saveText());assert.equal(await p.evaluate(()=>G.n.q),162);
  await p.evaluate(()=>{MN.on=1;MN.v="main";render()});await p.getByRole("button",{name:/Save and quit/}).click();await p.waitForFunction(()=>MN.v==="bye"&&!SB.busy);
  assert.equal(await p.evaluate(()=>G),null);
  const persisted=await p.evaluate(async()=> (await SB.store.read("A")).text);
  compare("live before quit vs committed on quit",latest,persisted);
  await ctx.close();ctx=null;
  p=await start();await boot(p);
  const reopened=await p.evaluate(async()=> (await SB.store.read("A")).text);
  compare("committed bytes vs reopened bytes",persisted,reopened);
  await p.evaluate(()=>{const real=loadText;globalThis.__loadProof=null;loadText=function(t){const ok=real(t);globalThis.__loadProof={ok,raw:saveText()};return ok}});
  await p.getByRole("button",{name:/Continue/}).click();await p.waitForFunction(()=>G&&G.n.q===162&&!SB.busy);
  const loaded=await p.evaluate(()=>__loadProof);assert.equal(loaded.ok,true);
  compare("reopened bytes vs loadText result",reopened,loaded.raw);
  compare("loadText result vs rendered career",loaded.raw,await p.evaluate(()=>saveText()));
  assert.equal(await p.evaluate(old=>localStorage.getItem("rps1")===old,old),true,"legacy never overwritten");
  const m=await p.evaluate(()=>({quarter:G.n.q,people:Object.keys(G.pool||{}).length,slots:["A","1","2","3"].map(k=>!!slotMeta(k)),pending:SB.pending}));
  assert.deepEqual(m.slots,[true,true,true,false]);assert.equal(m.pending,0);assert.deepEqual(errors,[]);
  // Controlled fixture: another adapter writes a structurally valid but semantically invalid save.
  // Loading it must not grant the live older career authorization to overwrite the new record.
  const beforeFailure=await p.evaluate(()=>saveText());
  const corrupt="{not a federalis save}";
  await p.evaluate(async text=>{const other=FederalisSaveStore.create();await other.write("2",text,{q:999})},corrupt);
  assert.equal(await p.evaluate(()=>saveBrowserLoad("2")),false);
  compare("failed semantic load preserves current career",beforeFailure,await p.evaluate(()=>saveText()));
  assert.equal(await p.evaluate(()=>sv("2",1)),false,"failed load must not authorize a stale write");
  const retained=await p.evaluate(async()=> (await FederalisSaveStore.create().read("2")).text);
  assert.equal(retained,corrupt,"newer committed record must remain untouched");
  console.log("STORAGE UI:",JSON.stringify({chars:large.length,...m,legacyPreserved:true,failedQuitPreserved:true,queuedWrites:true,exactRestart:true,failedLoadCannotAuthorizeWrite:true}));
 }finally{if(ctx)await ctx.close();if(server)await new Promise(ok=>server.close(ok));fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
