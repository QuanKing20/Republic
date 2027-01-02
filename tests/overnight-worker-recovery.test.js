"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const source=require("node:fs").readFileSync(require("node:path").resolve(__dirname,"../tools/runtime-profile/overlay/save-browser.js"),"utf8");
function fixture(){
 const workers=[],writes=[],timers=new Set();
 class Worker{
  constructor(){workers.push(this)}
  postMessage(request){this.request=structuredClone(request)}
  terminate(){this.closed=true}
  reply(){this.onmessage({data:{id:this.request.id,text:JSON.stringify(this.request.snapshot)}})}
 }
 const ctx=vm.createContext({Worker,location:{search:"?storage=idb",protocol:"http:"},URLSearchParams,
  setTimeout:fn=>{timers.add(fn);return fn},clearTimeout:id=>timers.delete(id),
  G:{q:1},R:42,SAVE_VER:1,SVWARN:0,SVFAIL:"",msg:"",render(){},
  metaOf:()=>({q:ctx.G.q}),saveText:()=>JSON.stringify({app:"federalis",v:1,G:ctx.G,R:42}),
  store:{write:async(k,text,meta)=>writes.push([k,JSON.parse(text).G.q,meta.q])}});
 const run=s=>vm.runInContext(s,ctx);
 run(source);
 run("SB.ready=true;SB.store=store");
 return {workers,writes,timers,run,ctx};
}
for(const fault of ["error","messageerror","timeout"]){
 test("worker "+fault+" rejects all pending snapshots and permits a new synchronous retry",async()=>{
  const {workers,writes,timers,run,ctx}=fixture();
  const first=run('saveBrowserWrite("A",1)');
  ctx.G.q=2;
  const second=run('saveBrowserWrite("1",1)');
  assert.equal(workers.length,1);
  if(fault==="timeout")timers.values().next().value();
  else workers[0]["on"+fault]();
  workers[0].reply(); // late response from the failed worker
  assert.deepEqual(await Promise.all([first,second]),[false,false]);
  assert.deepEqual(writes,[]);
  assert.equal(timers.size,0);
  assert.equal(workers[0].closed,true);
  assert.equal(run("SB.pending+SBWorkerPending.size"),0);
  assert.equal(run("saveWorkerEnabled()"),false);
  assert.match(ctx.SVFAIL,/retry/i);
  ctx.G.q=3;
  const retry=run('saveBrowserWrite("A",1)');
  ctx.G.q=4;
  assert.equal(await retry,true);
  assert.deepEqual(writes,[["A",3,3]]);
  assert.equal(workers.length,1);
  assert.equal(ctx.SVFAIL,"");
  assert.equal(run("SB.errors.A"),undefined);
  assert.ok(run('SB.errors["1"]'));
 });
}
test("storage failure does not disable a healthy worker or cause a second write",async()=>{
 const {workers,run,ctx}=fixture();
 let count=0;
 ctx.store.write=async()=>{count++;throw Error("quota")};
 const attempt=run('saveBrowserWrite("A",1)');
 workers[0].reply();
 assert.equal(await attempt,false);
 assert.equal(count,1);
 assert.equal(run("saveWorkerEnabled()"),true);
 assert.match(ctx.SVFAIL,/Save failed/);
});
