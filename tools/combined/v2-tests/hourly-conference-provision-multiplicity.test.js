"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,"..","src",n+".js"),"utf8");
const util=read("util"),congress=read("congress"),hn=read("politics").split("\n").find(l=>l.startsWith("const hn="));
assert.ok(hn,"load the real legislative hash");
const setup=`
const PASSP={},bi=()=>0,stat=()=>0,rev=()=>100,dt=()=>G.n.q,digest=()=>{},vote=m=>m.score;
function scenario(A,B,seed=1,weak=false,reload=false){
 R=seed;
 const M=start=>Array.from({length:15},(_,i)=>({id:start+i,p:"D",ideo:rnd()*.5,score:weak&&i<4?-1:1}));
 G={home:"OH",n:{q:10},off:0,me:{id:0,P:1,p:"D"},S:{OH:{}},leg:M(100),sen:M(200),USH:[],USS:[],act:{},dl:[],cm:{SH:[{id:"edu",chair:100,rank:101,mem:[100,101,102,103]}],SS:[{id:"edu",chair:200,rank:201,mem:[200,201,202,203]}]}};
 IX=null;
 let b={id:131,t:"Education grants",sp:{id:100,p:"D"},ch:"SS",org:"SH",cm:"edu",lvl:"S",st:"conference",ver:{SH:A,SS:B},hist:[],rc:[]};
 if(reload){const saved=JSON.parse(JSON.stringify({G,R,b}));G=saved.G;R=saved.R;b=saved.b;IX=null}
 const before=R,original=JSON.stringify([A,B]);
 conference(b);
 return {st:b.st,totals:b.fin.map(p=>[p.area,p.total/1e6]),history:b.hist,rc:b.rc,rng:R===before,inputs:original===JSON.stringify([A,B])};
}
const gr=(x,area="edu")=>({t:"grant",area,k:area,total:x*1e6,len:8,o:1});
`;
function run(expr){return JSON.parse(vm.runInNewContext(util+"\n"+congress+"\n"+hn+"\n"+setup+"\nJSON.stringify("+expr+")",{}))}
const totals=(expr)=>run(expr).totals;
test("two amended grants in one category each get their own compromise",()=>{
 const r=run("scenario([gr(10),gr(30)],[gr(8),gr(24)])");
 assert.deepEqual(r.totals,[["edu",9],["edu",27]]);
 assert.equal(r.st,"exec");assert.equal(r.rc.length,2);
});
test("reserve an unchanged later grant before pairing the earlier one; weak committee drops the removed grant",()=>{
 const r=run("scenario([gr(10),gr(30)],[gr(30)],1,true)");
 assert.deepEqual(r.totals,[["edu",30]]);
 assert.ok(r.history[0].t.includes("dropped provisions"));
 assert.equal(r.st,"exec");
});
test("an additional second-chamber grant survives a supportive committee",()=>{
 assert.deepEqual(totals("scenario([gr(10)],[gr(8),gr(24)])"),[["edu",9],["edu",24]]);
});
test("an additional second-chamber grant is dropped by a weak committee",()=>{
 assert.deepEqual(totals("scenario([gr(10)],[gr(8),gr(24)],1,true)"),[["edu",9]]);
});
test("unchanged reordered provisions retain their own amounts",()=>{
 assert.deepEqual(totals("scenario([gr(10),gr(30)],[gr(30),gr(10)])"),[["edu",10],["edu",30]]);
});
test("the previous one-to-one result and different-category lone rule still work",()=>{
 assert.deepEqual(totals("scenario([gr(10),gr(30,'hlt')],[gr(8),gr(24,'hlt')])"),[["edu",9],["hlt",27]]);
 assert.deepEqual(totals("scenario([gr(10),gr(30,'hlt')],[gr(8)],1,true)"),[["edu",9]]);
});
test("seeded conference outcome, roll calls and RNG agree after serialized-state restoration",()=>{
 const a=run("Array.from({length:12},(_,i)=>[scenario([gr(10),gr(30)],[gr(8),gr(24)],i+1),scenario([gr(10),gr(30)],[gr(8),gr(24)],i+1,false,true)])");
 for(const [x,y] of a){assert.deepEqual(x,y);assert.ok(x.rng&&x.inputs);assert.equal(x.rc.length,2)}
});
test("all same-key excess measures are kept or dropped individually, not by a key-wide decision",()=>{
 assert.deepEqual(totals("scenario([gr(10),gr(30),gr(50)],[gr(8),gr(30)],1,true)"),[["edu",9],["edu",30]]);
 assert.deepEqual(totals("scenario([gr(10),gr(30),gr(50)],[gr(8),gr(30)])"),[["edu",9],["edu",30],["edu",50]]);
});
