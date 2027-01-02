"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const source=require("node:fs").readFileSync(require("node:path").resolve(__dirname,"../tools/runtime-profile/overlay/save-browser.js"),"utf8");
async function fixture(){
 let unload;
 const store={read:async()=>null,write:async()=>{}};
 const ctx=vm.createContext({URLSearchParams,location:{protocol:"http:",search:"?storage=idb&saveworker=0"},
  window:{addEventListener:(event,fn)=>{if(event==="beforeunload")unload=fn}},
  FederalisSaveStore:{create:()=>store},unpackText:String,render(){},G:{q:1},SVWARN:0,SVFAIL:"",msg:"",
  metaOf:()=>({q:ctx.G.q}),saveText:()=>JSON.stringify(ctx.G)});
 const run=s=>vm.runInContext(s,ctx);
 run(source);
 await run("saveBrowserInit()");
 const guarded=()=>{let blocked=false;unload({preventDefault(){blocked=true}});return blocked};
 return {store,ctx,run,guarded,save:k=>ctx.saveBrowserWrite(k,1)};
}
test("failed autosave stays protected through failed manual recovery and clears after retry",async()=>{
 const x=await fixture();
 assert.equal(x.guarded(),false);
 x.store.write=async()=>{throw Error("quota")};
 assert.equal(await x.save("A"),false);
 assert.equal(x.run("SB.pending"),0);
 assert.equal(x.guarded(),true);
 assert.equal(await x.save("1"),false);
 assert.equal(x.guarded(),true);
 x.store.write=async()=>{};
 assert.equal(await x.save("A"),true);
 assert.equal(x.guarded(),false);
});
test("an older queued manual commit cannot clear a newer failed autosave",async()=>{
 const x=await fixture();
 x.store.write=async k=>{if(k==="A")throw Error("unavailable")};
 const first=x.save("1");
 x.ctx.G.q++;
 const second=x.save("A");
 assert.deepEqual(await Promise.all([first,second]),[true,false]);
 assert.equal(x.guarded(),true);
 assert.equal(await x.save("2"),true);
 assert.equal(x.guarded(),false);
});
test("protection follows the unsaved career and never enters the exported state",async()=>{
 const x=await fixture(),original=x.ctx.G;
 x.run("SB.store=null");
 assert.equal(await x.save("A"),false);
 assert.equal(x.guarded(),true);
 assert.equal(x.ctx.saveText(),'{"q":1}');
 x.ctx.G={q:1};
 assert.equal(x.guarded(),false);
 x.ctx.G=original;
 assert.equal(x.guarded(),true);
});
test("successful saves and manual-only failures leave the original clean state alone",async()=>{
 const x=await fixture();
 assert.equal(await x.save("A"),true);
 x.store.write=async()=>{throw Error("manual slot unavailable")};
 assert.equal(await x.save("1"),false);
 assert.equal(x.guarded(),false);
});
