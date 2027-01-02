"use strict";
// Independent benchmark only. Uses an ephemeral database and synthetic game careers;
// no production save schema, migration, durability policy or existing slots are modified.
const {newGame}=require("../../../tests/harness"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),http=require("node:http");
const {chromium,firefox,webkit}=require("playwright");
const name=(process.argv.find(x=>x.startsWith("--browser="))||"--browser=chromium").split("=")[1],driver={chromium,firefox,webkit}[name];
if(!driver)throw Error("Unsupported benchmark browser");
const root=path.resolve(__dirname,"../../.."),median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
async function boot(page,url){
 await page.goto(url);
 await page.addScriptTag({path:path.join(root,"src","pack.js")});
 await page.evaluate(()=>{
  const DB="federalis-isolated-compression-benchmark-v1",CAP=32*1024*1024,enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
  const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  const open=()=>new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore("records");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error("blocked"))});
  async function tx(mode,fn,abort=false){
   const db=await open();try{return await new Promise((ok,no)=>{
    let t,r;try{t=mode==="readwrite"?db.transaction("records",mode,{durability:"strict"}):db.transaction("records",mode);if(mode==="readwrite"&&t.durability!=="strict"){t.abort();no(Error("Strict durability unsupported"));return}t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error||Error("controlled abort"));r=fn(t.objectStore("records"));if(abort)t.abort()}catch(e){if(t)try{t.abort()}catch(_){}no(e)}
   })}finally{db.close()}
  }
  const write=(key,record,abort=false)=>tx("readwrite",s=>s.put(record,key),abort),read=key=>tx("readonly",s=>s.get(key));
  async function decode(r){
   if(!r||!Number.isSafeInteger(r.bytes)||r.bytes<1||r.bytes>CAP)throw Error("Invalid length");
   let text;
   if(r.kind==="raw")text=r.payload;
   else if(r.kind==="rpp1")text=unpackText(r.payload);
   else if(r.kind==="deflate"){
    const reader=new Blob([r.payload]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
    const chunks=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>r.bytes||n>CAP){await reader.cancel();throw Error("Expanded beyond declared size")}chunks.push(value)}}finally{reader.releaseLock()}
    if(n!==r.bytes)throw Error("Length mismatch");const bytes=new Uint8Array(n);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length}text=dec.decode(bytes);
   }else throw Error("Unknown format");
   if(typeof text!=="string")throw Error("Invalid decoded text");const b=enc.encode(text);if(b.length!==r.bytes||await sha(b)!==r.sha)throw Error("Integrity mismatch");return text;
  }
  async function encode(text,kind){
   const raw=enc.encode(text);if(raw.length>CAP)throw Error("Input too large");let payload;
   if(kind==="raw")payload=text;
   else if(kind==="rpp1")payload=packText(text);
   else if(kind==="deflate")payload=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer();
   else throw Error("Unknown codec");
   return {kind,payload,bytes:raw.length,sha:await sha(raw)};
  }
  globalThis.__bench={encode,decode,write,read};
 });
}
(async()=>{
 const g=newGame("OH","D",42);g.run("render=function(){}");
 const server=http.createServer((req,res)=>{res.setHeader("Content-Type","text/html");res.end("<!doctype html><title>Isolated Federalis storage benchmark</title>")});
 await new Promise((ok,no)=>{server.once("error",no);server.listen(0,"127.0.0.1",ok)});
 const url="http://127.0.0.1:"+server.address().port,dir=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-native-codec-"));let ctx,final,rows=[];
 const start=async()=>{ctx=await driver.launchPersistentContext(dir,{headless:true});const p=ctx.pages()[0]||await ctx.newPage();await boot(p,url);return p};
 try{
  let p=await start();
  for(const q of [50,162,200]){
   while(g.run("G.n.q")<q)g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");final=g.run("saveText()");
   const r=await p.evaluate(async({text,q})=>{
    const out=[],kinds=["raw","rpp1","deflate"],stat=Object.fromEntries(kinds.map(k=>[k,[]]));let corruptRejected=false,abortPreserved=false;
    for(let i=0;i<4;i++)for(const kind of i%2?[...kinds].reverse():kinds){
     const t=performance.now(),record=await __bench.encode(text,kind),encoded=performance.now();
     await __bench.write(kind,record);const durable=performance.now(),back=await __bench.read(kind),readAt=performance.now();
     const decoded=await __bench.decode(back),end=performance.now();if(decoded!==text)throw Error("Exact round trip failed");
     if(i)stat[kind].push({codecMs:encoded-t,durableMs:durable-t,readDecodeMs:end-durable,bytes:typeof record.payload==="string"?record.payload.length*2:record.payload.byteLength});
    }
    const intact=await __bench.read("deflate"),bad={...intact,payload:intact.payload.slice(0)};const u=new Uint8Array(bad.payload);u[Math.floor(u.length/2)]^=0x80;
    try{await __bench.decode(bad)}catch(e){corruptRejected=true}
    try{await __bench.write("deflate",{...intact,sha:"0".repeat(64)},true)}catch(e){abortPreserved=await __bench.decode(await __bench.read("deflate"))===text}
    if(!corruptRejected||!abortPreserved)throw Error("Corruption or aborted write was not rejected");
    return {q,stat,corruptRejected,abortPreserved,strict:true};
   },{text:final,q});for(const [kind,values] of Object.entries(r.stat))rows.push({q,kind,payloadBytes:values[0].bytes,codecMs:median(values.map(x=>x.codecMs)),durableMs:median(values.map(x=>x.durableMs)),readDecodeMs:median(values.map(x=>x.readDecodeMs)),strict:r.strict,corruptRejected:r.corruptRejected,abortPreserved:r.abortPreserved});
  }
  await ctx.close();ctx=null;p=await start();
  const reopen=await p.evaluate(async text=>{const r={};for(const k of ["raw","rpp1","deflate"])r[k]=await __bench.decode(await __bench.read(k))===text;return r},final);assert.ok(Object.values(reopen).every(Boolean));
  console.log("NATIVE_STORAGE_BENCH "+JSON.stringify({browser:name,revision:process.env.GITHUB_SHA||"local",rows,exactRestart:reopen,isolated:true}));
 }finally{if(ctx)await ctx.close();await new Promise(ok=>server.close(ok));fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
