"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {start}=require("../tools/runtime-profile/launch.cjs");
test("view bookmarks retain the desktop save profile, view and rollback settings",async()=>{
 for(const rollback of [false,true]){
  const game=start(path.resolve(__dirname,".."),{testPort:rollback?47852:47851,ui:!rollback,worker:!rollback});
  await game.listen();
  try{
   for(const route of ["/?nat=2","/index.html?nat=2","/index.html?nat=2&tfui=0&saveworker=1"]){
    const res=await fetch(game.origin+route);
    assert.equal(res.status,200);const url=new URL(res.url);
    assert.equal(url.searchParams.get("nat"),"2");assert.equal(url.searchParams.get("storage"),"idb");
    assert.equal(url.searchParams.get("saveworker"),rollback?"0":"1");
    assert.equal(url.searchParams.get("tfui"),rollback?null:"1");await res.text();
   }
   const explicit=await fetch(game.origin+"/index.html?storage=idb&saveworker=0");
   assert.equal(explicit.redirected,false);await explicit.text();
  }finally{await new Promise(done=>game.server.close(done))}
 }
});
