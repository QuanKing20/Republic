"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {run}=require("../tools/runtime-profile/desktop.cjs");
const {snapshot,start}=require("../tools/runtime-profile/launch.cjs");
const root=path.resolve(__dirname,"..");
test("desktop rollback overrides a restored worker bookmark but keeps the view and origin",async()=>{
 const game=await run(["--rollback","--no-open"],{root,log:()=>{}});
 try{
  for(const query of ["storage=idb&saveworker=1&tfui=1","storage=idb","tfui=1&storage=idb&saveworker=0","storage=idb&saveworker=0&tfpower=hybrid"]){
   const res=await fetch(game.origin+"/index.html?"+query+"&nat=2");
   await res.text();
   assert.equal(res.status,200);
   assert.equal(res.url,game.url+"&nat=2");
  }
  const direct=await fetch(game.url);
  assert.equal(direct.redirected,false);
  await direct.text();
 }finally{await new Promise(done=>game.server.close(done))}
});
test("desktop and rollback use the conflict guard while the historical store stays exact",()=>{
 const key="src/save-store.js";
 const baseline=snapshot(root,undefined,{baseline:true});
 assert.equal(baseline.receipt.inventory[key].served,"bdcfe747eabfdb47e9ad331fd13f7883d5889b547e60417ee40bf92066fb1333");
 for(const options of [{},{ui:false,worker:false}]){
  const runtime=start(root,options);
  assert.equal(runtime.receipt.inventory[key].served,"55b601210abe302ccbfa430efe1f4be12b1a2a046d32dd30dfd92fa69a86757c");
 }
});
