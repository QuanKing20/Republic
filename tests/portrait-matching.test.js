"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../src/pface.js"),"utf8");
function context(){
 const lib=[{i:"a",g:0,sk:[1],hc:1,fh:0,gl:0,b:[0,1,2,3,4],n:5},{i:"b",g:2,sk:[1],hc:1,fh:0,gl:0,b:[0,1,2,3,4],n:5},{i:"c",g:0,sk:[6],hc:1,fh:0,gl:0,b:[0,1,2,3,4],n:5},{i:"d",g:0,sk:[1],hc:1,fh:0,gl:0,b:[0,2,4],n:5}];
 const ctx=vm.createContext({PLIB:lib,G:{pf:{}},lookOf:m=>m.app,ageFor:m=>m.agx});
 vm.runInContext(code,ctx);
 return s=>vm.runInContext(s,ctx);
}
test("an unused incompatible portrait cannot displace a compatible match",()=>{
 const run=context();
 assert.equal(run('pfBest({g:0,sk:1,hairC:1},1,new Set(["a","d"])).g'),0);
 assert.equal(run('pfBest({g:0,sk:1,hairC:1},1,new Set(["a","d"])).sk[0]'),1);
 assert.equal(run('pfBest({g:2,sk:7,hairC:1},1,null)'),null);
 assert.equal(run('pfChoices({g:2,sk:7,hairC:1},12).length'),0);
});
test("permanent selection and recorded NPC identity survive filter and age changes",()=>{
 const run=context();
 assert.equal(run('pfFile({P:1,app:{pid:"a",g:2,sk:7},agx:85})'),"ae");
 assert.equal(run('G.pf[9]="d";pfFile({id:9,app:{g:0,sk:1},agx:57})'),"dc");
 assert.equal(run('pfBand(42,pfIdx().get("d"))'),0);
});
test("a replacement library invalidates the cached portrait choice",()=>{
 const run=context();
 assert.equal(run('pfPick({id:7,app:{g:2,sk:1,hairC:1}}).i'),"b");
 assert.equal(run('PFL=[{i:"new",g:2,sk:[1],hc:1,fh:0,gl:0,b:[0],n:5}];pfPick({id:7,app:{g:2,sk:1,hairC:1}}).i'),"new");
});
