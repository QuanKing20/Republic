"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime");
const {apply,pending}=require("../tools/republic-inbox.cjs");
test("Buff restarts resume accepted fixes without stealing, reopening or acknowledging work",()=>{
 for(const role of ["buff1","buff2"]){
  const map=new Map();
  const add=s=>assert.equal(apply(map,"R1 "+s,map.size+1),true);
  add("localqa "+role+" VIS REQUEST inspect");
  add("chatgpt "+role+" FIX-1 REQUEST review");
  add("chatgpt "+role+" FIX-2 REQUEST inspect");
  add(role+" chatgpt FIX-2 ACK reviewing");
  const keys=()=>pending(map,role).map(t=>t.key);
  assert.deepEqual(keys(),["FIX-2","FIX-1","VIS"]);
  assert.deepEqual(pending(map,"localdev"),[]);
  assert.equal(apply(map,"R1 "+role+" chatgpt FIX-2 DONE no-proof",7),false);
  add(role+" chatgpt FIX-2 DONE https://github.com/QuanKing20/Republic/pull/914");
  add(role+" chatgpt FIX-1 BLOCKED conflict");
  assert.deepEqual(keys(),["VIS"]);
  assert.equal(map.get("VIS").status,"REQUEST");
 }
});
test("portrait timeline uses the selected identity and real bands without changing candidate or RNG",()=>{
 const r=runtime(ROOT);
 r("render=()=>{};startFresh()");
 assert.doesNotMatch(r("pvH()"),/op-age-strip/);
 for(const i of [0,42,128,200]){
  r("ngPid(PFL["+i+"].i)");
  const before=r("JSON.stringify([R,NG])");
  const strip=r("pvH()").split('class="op-age-strip"')[1];
  assert.ok(strip);
  assert.deepEqual([...strip.matchAll(/portraits\/([\w-]+)\.webp/g)].map(m=>m[1]),JSON.parse(r("JSON.stringify([25,45,65,75].map(age=>NG.app.pid+pfBand(age,pfIdx().get(NG.app.pid))))")));
  assert.equal(r("JSON.stringify([R,NG])"),before);
 }
 assert.doesNotMatch(r("MN.step=1;pvH()"),/op-age-strip/);
});
test("single pass portrait assignment matches the original stable ranking with varying roster pressure",()=>{
 const r=runtime(ROOT);
 assert.equal(r(`(()=>{
 const near=new Set(),counts=new Map();
 for(let id=0;id<500;id++){
  const a={g:id%2?2:0,sk:id%6,facial:id%3,glasses:id%4,hairC:id%10};
  const lib=id%9?PFL:PFL.slice(0,id%7);
  const compat=lib.filter(e=>pfCompatible(a,e)),same=lib.filter(e=>e.g===a.g);
  const ranked=(compat.length?compat:same.length?same:lib).map(e=>({e,l:+near.has(e.i),n:counts.get(e.i)||0,c:pfCost(a,e)+pfHash(id,e.i)}));
  ranked.sort((x,y)=>x.l-y.l||x.n-y.n||x.c-y.c||x.e.i.localeCompare(y.e.i));
  const m=pfCoverage(a,id,lib,counts,near);
  if(m!==(ranked[0]?.e||null))return false;
  if(id%25===0)near.clear();
  if(m){near.add(m.i);counts.set(m.i,(counts.get(m.i)||0)+1)}
 }
 return true})()`),true);
});
test("civic4401 resolves all seven age bands and survives native save reload",()=>{
 const r=runtime(ROOT);
 r("render=()=>{};startFresh();ngPid('civic4401')");
 assert.equal(r("NG.app.pid"),"civic4401");
 const paths=JSON.parse(r("JSON.stringify([22,30,40,50,60,70,80].map(age=>pfFile({...ngMe(0),agx:age})))"));
 assert.deepEqual(paths,[..."abcdefg"].map(k=>"civic4401"+k));
 for(const id of paths)assert.ok(require("fs").existsSync(ROOT+"/assets/portraits/"+id+".webp"));
 r("newGame(cfgOf());MN.on=0;G.intro=0");
 const before=r("saveText()");r("loadText(__qaData)",before);
 assert.equal(r("G.me.app.pid"),"civic4401");
 assert.equal(r("saveText()")===before,true);
});
test("decision status separates the deadline from the remaining schedule",()=>{
 const r=runtime(ROOT);
 r("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;sxDecisionBody=sxOptsH=()=>''",{st:"OH",pt:"D",sd:45123,nm:"Desk",start:"office",age:45});
 for(const [left,when,cap] of [[0,"now",2],[1,"next",0],[3,"later",4]]){
  r("G.cap=__qaData.cap;sxStatus=()=>({left:"+left+",a:{t:'Case',opts:[{lock:true},{}]}})",{cap});
  const html=r("sxDecH({k:'gen',due:1})");
  assert.ok(html.includes('data-deadline="'+when+'"'));
  assert.ok(html.includes('data-capacity="'+(cap?"open":"full")+'"'));
  assert.match(html,/<strong>1 of 2<\/strong>/);
 }
});
