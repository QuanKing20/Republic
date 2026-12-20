// Actual crew story delegation with controlled grassroots dependencies.
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const src=["util","crew"].map(n=>fs.readFileSync(path.join(__dirname,"..","src",n+".js"),"utf8"));
const deps="const STY={}, DK=[{}, {k:\"town\",pri:[\"edu\"]}], OOG={edu:\"lab\"}, CATS={edu:\"education\"}; const oo=()=>G.me.oo,ooC=(k,v)=>G.me.oo[k]=(G.me.oo[k]||0)+v,ooOrg=v=>oo().org+=v; const sxSlot=()=>{if(G.cap<1)return false;G.cap--;return true},sxLock=(c,t)=>c?null:t,remember=()=>{},sxEnd=(s,t)=>{s.open=0;s.out=t},digest=()=>{},fame=()=>5;";
const init="G={n:{q:8},cap:0,home:\"OH\",cash:7,grp:{lab:{rel:0}},me:{nid:22,oo:{org:14},crew:{ld:[{m:{id:11,nm:\"A Leader\"},pr:\"press\",sk:.9,fat:2.5,loy:.8,rest:0},{m:{id:12,nm:\"B Leader\"},pr:\"door\",sk:.9,fat:2.5,loy:.8,rest:0}],riv:{m:{nm:\"Rival\"},str:8},hist:[],ev:{},cm:0}}};R=601;const scene=kd=>({d:{kd,pk:\"edu\"},open:1});const rest=id=>STY.crw.act({d:{kd:\"burn\",i:id},open:1},\"rest\");const opt=(s,id)=>STY.crw.ask(s).opts.find(o=>o.id===id);const snap=s=>JSON.stringify({G,R,s});";
function play(body){return JSON.parse(vm.runInNewContext(src[0]+"\n"+deps+"\n"+src[1]+"\n"+init+"\nJSON.stringify((()=>{"+body+"})())",{}));}

for(const [kind,id] of [["forum","pr"],["fight","send"]]){
 test("resting delegates cannot act in "+kind,()=>{
  const x=play('rest(11);rest(12);const s=scene("'+kind+'");const before=snap(s);return {lock:opt(s,"'+id+'").lock,result:STY.crw.act(s,"'+id+'"),unchanged:before===snap(s)};');
  assert.match(x.lock,/rest/i);assert.equal(x.result,false);assert.equal(x.unchanged,true);
 });
 test("active and legacy delegates behave identically in "+kind,()=>{
  const body='const s=scene("'+kind+'");return {option:opt(s,"'+id+'"),result:STY.crw.act(s,"'+id+'"),G,R,s};';
  const a=play(body),b=play('for(const l of G.me.crew.ld)delete l.rest;'+body);
  assert.equal(a.option.lock,null);assert.equal(a.s.open,0);assert.equal(a.G.cap,0);
  for(const l of a.G.me.crew.ld)delete l.rest;assert.deepEqual(a,b);
 });
}
test("neighborhood meeting selects an available second leader",()=>{
 const a=play('rest(11);const s=scene("fight");return {option:opt(s,"send"),result:STY.crw.act(s,"send"),rest:G.me.crew.ld[0].rest,loy:G.me.crew.ld[0].loy};');
 assert.match(a.option.l,/B Leader/);assert.match(a.result,/B Leader/);assert.equal(a.option.lock,null);assert.equal(a.rest,1);assert.equal(a.loy,.86);
});
test("quarter maintenance restores availability",()=>{
 const a=play('rest(11);rest(12);crewQuarter();const s=scene("forum");return {lock:opt(s,"pr").lock,result:STY.crw.act(s,"pr"),rest:G.me.crew.ld.map(l=>l.rest)};');
 assert.equal(a.lock,null);assert.match(a.result,/A Leader/);assert.deepEqual(a.rest,[0,0]);
});
test("personal and ignore alternatives remain available while leaders rest",()=>{
 const a=play('rest(11);rest(12);G.cap=1;const s=scene("forum");const result=STY.crw.act(s,"resp");return {result,cap:G.cap,open:s.open,rest:G.me.crew.ld.map(l=>l.rest)};');
 assert.equal(a.cap,0);assert.equal(a.open,0);assert.deepEqual(a.rest,[1,1]);
 const b=play('rest(11);rest(12);const s=scene("fight");return {result:STY.crw.act(s,"ign"),open:s.open};');assert.equal(b.open,0);
});
test("seeded serialized crew state replays neighborhood outcomes",()=>{
 for(const seed of [601,602,603,604]){
  const init='R='+seed+';rest(11);let s=scene("fight");';
  const body='return {result:STY.crw.act(s,"send"),G,R,s};';
  assert.deepEqual(play(init+body),play(init+'G=JSON.parse(JSON.stringify(G));s=JSON.parse(JSON.stringify(s));'+body));
 }
});
test("missing programs still block delegation",()=>{
 for(const [kind,id] of [["forum","pr"],["fight","send"]]){
  const a=play('G.me.crew.ld=[];const s=scene("'+kind+'");const before=snap(s);return {lock:opt(s,"'+id+'").lock,result:STY.crw.act(s,"'+id+'"),unchanged:before===snap(s)};');
  assert.equal(typeof a.lock,"string");assert.equal(a.result,false);assert.equal(a.unchanged,true);
 }
});
