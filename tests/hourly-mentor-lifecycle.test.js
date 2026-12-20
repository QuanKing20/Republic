"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../src/alliance.js"),"utf8");
function run(actions,{mentor=999,rel=20,cap=3,mq=1,reload=false}={}){
 const candidate={id:22,nm:"Morgan",P:false,p:"D",yrs:8,ideo:-.2,cat:"edu",amb:.2,rel};
 let G={off:0,n:{q:12},cap,me:{id:0,nm:"Player",p:"D",ideo:-.2,exp:"edu",nid:30,yrs:3,al:{xp:2,mt:mentor===null?null:{id:mentor,q:1,n:1,mq:1,in:[]},pr:[],cs:[],mq}}};
 if(reload)G=JSON.parse(JSON.stringify(G));
 const notices=[],memories=[];
 const globals={G,HL:{},who:id=>id===22?candidate:null,pch:()=>"SH",relOf:m=>m.rel,relPeek:m=>m.rel,cl:(x,a,b)=>Math.min(b,Math.max(a,x)),hn:()=>.05,remember:(...args)=>memories.push(args.slice(1)),chron:()=>{},digest:x=>notices.push(x),render:()=>{},msg:""};
 const fn=new Function(...Object.keys(globals),source+"\n"+actions+";return {G,msg}");
 const out=fn(...Object.values(globals));return {G:out.G,msg:out.msg,notices,memories};
}
test("quarter maintenance releases an unresolved mentor without spending a slot",()=>{
 const r=run("wrTick();wrTick()");assert.equal(r.G.me.al.mt,null);assert.equal(r.G.cap,3);assert.equal(r.notices.length,1);
});
test("a replacement request immediately clears a missing mentor and uses only one slot",()=>{
 const r=run("mtAsk(22)");assert.equal(r.G.me.al.mt.id,22);assert.equal(r.G.cap,2);assert.equal(r.G.me.al.mq,12);assert.equal(r.memories.length,1);
});
test("meeting an unavailable mentor clears the stale link without charging a slot",()=>{
 const r=run("mtMeet()");assert.equal(r.G.me.al.mt,null);assert.equal(r.G.cap,3);assert.equal(r.memories.length,0);
});
test("a real mentor cannot be replaced simply by asking again",()=>{
 const r=run("wrTick();mtAsk(22)",{mentor:22});assert.equal(r.G.me.al.mt.id,22);assert.equal(r.G.cap,3);assert.equal(r.notices.length,0);assert.equal(r.msg,"You already have a mentor.");
});
test("a soured real mentorship still ends normally",()=>{
 const r=run("wrTick()",{mentor:22,rel:-5});assert.equal(r.G.me.al.mt,null);assert.equal(r.notices.length,1);assert.match(r.notices[0],/relationship has soured/);
});
test("recovering a missing mentor does not bypass the request cooldown",()=>{
 const r=run("mtAsk(22)",{mq:11});assert.equal(r.G.me.al.mt,null);assert.equal(r.G.cap,3);assert.equal(r.G.me.al.mq,11);assert.match(r.msg,/Wait a year/);
});
test("recovering a missing mentor does not bypass the schedule limit",()=>{
 const r=run("mtAsk(22)",{cap:0});assert.equal(r.G.me.al.mt,null);assert.equal(r.G.cap,0);assert.equal(r.G.me.al.mq,1);assert.match(r.msg,/schedule is full/);
});
test("legacy-shaped alliance state has identical next actions after serialization",()=>{
 const a=run("wrTick();mtAsk(22)"),b=run("wrTick();mtAsk(22)",{reload:true});assert.equal(a.G.me.al.mt.id,22);assert.deepEqual(a,b);
});
