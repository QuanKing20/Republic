"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const menu=fs.readFileSync(path.join(__dirname,"../tools/runtime-profile/overlay/menu.js"),"utf8");
function archive(metas={},enabled=true){
 const c=vm.createContext({SB:{enabled,metas},slotMeta:k=>metas[k],G:{me:{nm:"Test"},home:"OH"},
  OFF:()=>"Office",ageFor:()=>45,appr:()=>50,dt:()=>"Q1",Date:{now:()=>c.now}});
 vm.runInContext(menu.slice(menu.indexOf("function metaOf()"),menu.indexOf("function metaPort("))+
  menu.slice(menu.indexOf("function bestSlot()"),menu.indexOf("const mbtn=")),c);
 return {record:t=>{c.now=t;return c.metaOf()},best:()=>c.bestSlot()?.[0]};
}
test("Continue follows a later save even when the displayed date moves back",()=>{
 const metas={"1":{ts:5000}},a=archive(metas);
 metas.A=a.record(4000);
 assert.equal(metas.A.ts,4000);
 assert.equal(a.best(),"A");
 const reopened=archive(JSON.parse(JSON.stringify(metas)));
 assert.equal(reopened.best(),"A");
});
test("queued snapshots with identical timestamps rank in request order after commit",()=>{
 const metas={},a=archive(metas);
 const auto=a.record(5000),first=a.record(5000),last=a.record(5000);
 assert.equal(a.best(),undefined);
 metas.A=auto;
 metas[3]=first;
 assert.equal(a.best(),"3");
 metas[2]=last;
 assert.equal(archive(metas).best(),"2");
 assert.deepEqual([auto.ts,first.ts,last.ts],[5000,5000,5000]);
});
test("failed saves do not replace Continue, unreadable slots are ignored and normal time catches up",()=>{
 const metas={A:{ts:9000,bad:1},"2":{ts:3000},"3":{ts:2000}},a=archive(metas);
 a.record(4000); // uncommitted
 assert.equal(a.best(),"2");
 metas[1]=a.record(2000);
 assert.equal(a.best(),"1");
 metas.A=a.record(6000);
 assert.equal(a.best(),"A");
 assert.equal(metas.A.continueOrder,undefined);
});
test("unranked archives keep existing tie priority and local storage keeps its original metadata",()=>{
 const metas={A:{ts:5000},"2":{ts:5000}};
 assert.equal(archive(metas).best(),"A");
 const legacy=archive(metas,false);
 metas[1]=legacy.record(4000);
 assert.equal(metas[1].continueOrder,undefined);
 assert.equal(legacy.best(),"A");
});
