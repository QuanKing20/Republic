"use strict";
// BL-040 research only. Creates disposable seeded games and isolated browser profiles.
// Never reads, uploads or changes a player's actual saves. No production format change.
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{pathToFileURL}=require("node:url"),{performance}=require("node:perf_hooks"),{gzipSync,gunzipSync}=require("node:zlib");
const {newGame,load}=require("../../../tests/harness"),P=require("./provenance");
const ROOT=path.resolve(__dirname,"../../.."),URL=pathToFileURL(path.join(ROOT,"index.html")).href;
const cases=[{st:"OH",pt:"D",seed:42}];
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
function samples(){
 const out=[];
 for(const c of cases){
  const g=newGame(c.st,c.pt,c.seed);g.run("render=function(){}");
  for(let q=1;q<=160;q++){
   g.run("tick(1)");
   if(![20,80,160].includes(q))continue;
   assert.equal(g.run("G.n.q"),q,"career did not reach sample quarter");
   const t=performance.now(),raw=g.run("saveText()"),serializeMs=performance.now()-t;
   const parsed=JSON.parse(raw),encoded=Buffer.from(raw,"utf8");
   const times=[],decodeTimes=[];let compressed;
   for(let i=0;i<3;i++){
    let s=performance.now();compressed=gzipSync(encoded,{level:6});times.push(performance.now()-s);
    s=performance.now();assert.deepEqual(gunzipSync(compressed),encoded);decodeTimes.push(performance.now()-s);
   }
   const check=load();check.run("render=function(){}");
   assert.equal(check.run("loadText("+JSON.stringify(raw)+")"),true);
   assert.equal(check.run("G.n.q"),q);
   assert.equal(check.run("Object.keys(G.pool||{}).length"),Object.keys(parsed.G.pool||{}).length);
   out.push({c,q,raw,metrics:{q,people:Object.keys(parsed.G.pool||{}).length,chars:raw.length,utf8Bytes:encoded.length,gzipBytes:compressed.length,base64Chars:compressed.toString("base64").length,serializeMs:+serializeMs.toFixed(2),gzipMs:+median(times).toFixed(2),gunzipMs:+median(decodeTimes).toFixed(2)}});
   console.log("Node sample:",JSON.stringify(out.at(-1).metrics));
  }
 }
 return out;
}
async function browserExperiment(samples){
 const {chromium}=require("playwright");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"republic-save-research-"));
 let ctx;
 try{
  ctx=await chromium.launchPersistentContext(dir,{headless:true,args:["--no-sandbox"]});
  let page=ctx.pages()[0]||await ctx.newPage();await page.goto(URL);
  // A separate benchmark-only database. Commit completion, not put success, is the durability signal.
  const rows=[];
  for(const sample of samples){
   const m=await page.evaluate(async ({raw,q})=>{
    const row={q};
    const open=()=>new Promise((resolve,reject)=>{const req=indexedDB.open("republic-storage-research",1);req.onupgradeneeded=()=>req.result.createObjectStore("slots");req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result)});
    const tx=(db,mode,fn,abort=false)=>new Promise((resolve,reject)=>{
     const t=db.transaction("slots",mode),store=t.objectStore("slots");let req;
     t.oncomplete=()=>resolve(req&&req.result);t.onabort=()=>reject(t.error||Error("aborted"));t.onerror=()=>{};
     req=fn(store);if(abort)req.onsuccess=()=>t.abort();
    });
    try{
     let t=performance.now();localStorage.setItem("benchmark-plain",raw);row.plainWriteMs=performance.now()-t;
     row.plainExact=localStorage.getItem("benchmark-plain")===raw;
    }catch(e){row.plainError=e.name}
    finally{try{localStorage.removeItem("benchmark-plain")}catch(e){}}
    try{
     const rawBytes=new TextEncoder().encode(raw),start=performance.now(),gz=new Uint8Array(await new Response(new Blob([rawBytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
     row.compressMs=performance.now()-start;row.gzipBytes=gz.length;
     let text="";for(let i=0;i<gz.length;i+=16384)text+=String.fromCharCode(...gz.subarray(i,i+16384));
     const b64=btoa(text);row.base64Chars=b64.length;
     let t=performance.now();localStorage.setItem("benchmark-gzip",b64);row.gzipWriteMs=performance.now()-t;
     const from=Uint8Array.from(atob(localStorage.getItem("benchmark-gzip")),c=>c.charCodeAt(0));
     t=performance.now();const bytes=await new Response(new Blob([from]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
     row.decompressMs=performance.now()-t;row.gzipExact=new TextDecoder("utf-8",{fatal:true}).decode(bytes)===raw;
    }catch(e){row.gzipError=e.name+": "+e.message}
    let db;
    try{
     db=await open();let t=performance.now();await tx(db,"readwrite",s=>s.put(raw,"latest"));row.idbWriteMs=performance.now()-t;
     t=performance.now();row.idbExact=await tx(db,"readonly",s=>s.get("latest"))===raw;row.idbReadMs=performance.now()-t;
     let aborted=false;try{await tx(db,"readwrite",s=>s.put("bad replacement","latest"),true)}catch(e){aborted=true}
     row.abortPreserved=aborted&&(await tx(db,"readonly",s=>s.get("latest"))===raw);
    }catch(e){row.idbError=e.name+": "+e.message}finally{if(db)db.close()}
    return row;
   },{raw:sample.raw,q:sample.q});
   rows.push(m);console.log("Browser sample:",JSON.stringify(m));
   if(m.plainExact!==undefined)assert.equal(m.plainExact,true);
   if(m.gzipExact!==undefined)assert.equal(m.gzipExact,true);
   if(m.idbExact!==undefined){assert.equal(m.idbExact,true);assert.equal(m.abortPreserved,true)}
  }
  await ctx.close();ctx=null;
  ctx=await chromium.launchPersistentContext(dir,{headless:true,args:["--no-sandbox"]});
  page=ctx.pages()[0]||await ctx.newPage();await page.goto(URL);
  const latest=samples.at(-1).raw;
  const restart=await page.evaluate(async raw=>{
   const out={};let db;
   try{
    const text=localStorage.getItem("benchmark-gzip");
    if(!text)throw Error("no compressed save after reopen");
    const a=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
    const bytes=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    out.gzipExact=new TextDecoder("utf-8",{fatal:true}).decode(bytes)===raw;
   }catch(e){out.gzipError=e.name+": "+e.message}
   try{
    db=await new Promise((resolve,reject)=>{const r=indexedDB.open("republic-storage-research",1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    const result=await new Promise((resolve,reject)=>{const t=db.transaction("slots","readonly"),r=t.objectStore("slots").get("latest");t.oncomplete=()=>resolve(r.result);t.onabort=()=>reject(t.error);t.onerror=()=>{}});
    out.idbExact=result===raw;
   }catch(e){out.idbError=e.name+": "+e.message}finally{if(db)db.close()}
   return out;
  },latest);
  console.log("Browser restart:",JSON.stringify(restart));
  if(rows.at(-1).gzipExact===true)assert.equal(restart.gzipExact,true);
  if(rows.at(-1).idbExact===true)assert.equal(restart.idbExact,true);
  assert.ok(restart.gzipExact||restart.idbExact,"neither candidate survives browser restart");
  return {rows,restart};
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
}
(async()=>{
 const prov=P.capture("save-storage-benchmark"),s=samples(),browser=await browserExperiment(s);
 const report={provenance:{commit:prov.commit,gameHash:prov.gameHash,qaHash:prov.qaHash,node:process.version},case:"Natural idle career, synthetic test profile, file:// Chromium",node:s.map(x=>x.metrics),browser,limits:["Single seeded idle career; not a full gameplay or multi-browser benchmark","Browser profile is disposable; no real saves accessed","Neither compression nor IndexedDB is integrated yet","No crash/power-loss durability claim"]};
 fs.mkdirSync(path.join(ROOT,"qa-report"),{recursive:true});fs.writeFileSync(path.join(ROOT,"qa-report","storage-benchmark.json"),JSON.stringify(report,null,2)+"\n");
 console.log("STORAGE BENCHMARK:",JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
