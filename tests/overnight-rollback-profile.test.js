"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {run}=require("../tools/runtime-profile/desktop.cjs");
const {snapshot,start}=require("../tools/runtime-profile/launch.cjs");
const root=path.resolve(__dirname,"..");
test("desktop rollback overrides a restored worker bookmark but keeps the view and origin",async()=>{
 const game=await run(["--rollback","--no-open"],{root,log:()=>{},startRuntime:(dir,options)=>start(dir,{...options,desktop:true,testPort:37921})});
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
 const archive=require("../tools/qa/historical-chamber.cjs").historicalRoot();
 const earlier=require(path.join(archive,"tools/runtime-profile/launch.cjs"));
 // Exercise both profiles on their authentic input trees. The Federalis
 // version resolves old IndexedDB names as well as enforcing conflicts.
 for(const [dir,api,raw,guarded] of [
  [archive,earlier,"bdcfe747eabfdb47e9ad331fd13f7883d5889b547e60417ee40bf92066fb1333","55b601210abe302ccbfa430efe1f4be12b1a2a046d32dd30dfd92fa69a86757c"],
  [root,{snapshot,start},"8a60efa1e8d19e8cc43722865ea6c6b5780afbd653844815437329549ad12f81","aae7d85d5b9eb9f98d2307b5696edb051e430a3476f305f3a269b9e83fe42d9c"]
 ]){
   assert.equal(api.snapshot(dir,undefined,{baseline:true}).receipt.inventory[key].served,raw);
   for(const options of [{},{ui:false,worker:false}]){
     assert.equal(api.start(dir,options).receipt.inventory[key].served,guarded);
   }
 }

});
