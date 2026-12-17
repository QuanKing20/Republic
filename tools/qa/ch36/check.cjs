"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {newGame}=require("../../../tests/harness");
const {start}=require("./run.cjs");
test("eight quarters, grace, cap, distinct quarters and actual repair",()=>{
 const {record}=start(newGame(),false);
 const g={n:{q:10},me:{acc:[]},pub:[],inbox:[]};
 const miss=end=>({k:"con",end,st:"expired"});
 g.inbox=[miss(2),miss(11),miss(3),miss(3),{k:"con",st:"open",end:4}];
 assert.equal(record(g).letters,1);assert.equal(record(g).points,0);
 g.inbox.push({k:"con",st:"done",end:4,res:"No reply sent."});
 assert.equal(record(g).points,.625);
 g.pub.push({q:7,k:"betray",w:-3},{q:7,k:"betray",w:-3});
 assert.equal(record(g).points,1.875);
 g.pub.push({q:8,k:"service",w:.4},{q:8,k:"kept",w:.8});
 g.me.acc.push({q:8},{q:8});
 assert.equal(record(g).points,.625);
 g.inbox.push(...[5,6,7,8,9,10].map(miss));
 assert.equal(record(g).points,2.5);
 g.n.q=18;assert.equal(record(g).points,0);
});
test("negative service events from the idle pilot cannot repair neglect",()=>{
 const g=require("../../../tests/harness").load();
 g.run("newGame(__qaData)",{st:"PA",pt:"D",sd:361703,start:"office",se:"comp",nm:"QA Player",ix:-40,pri:["edu","hlt"]});
 g.run("render=function(){};for(let i=0;i<7;i++)tick(1)");
 const r=start(g,true).record(g.run("G"));
 assert.equal(g.run('G.pub.filter(x=>x.k==="service"&&x.w<0).length'),2);
 assert.equal(r.repair,0);assert.equal(r.points,1.25);
});
test("a genuine inbox action distinguishes helping from declining to reply",()=>{
 const src=fs.readFileSync(path.resolve(__dirname,"../../../src/office.js"),"utf8");
 assert(src.includes('done("No reply sent.")'));
 for(const action of ["help","ign","pledge"]){
  const g=newGame(),rule=start(g,true);
  g.run(`render=function(){};G.n.q=4;G.inbox=[{k:"con",st:"expired",end:2}];G.pub=[];
    var letter36=post("con",{cid:G.con[0].id,opts:[{id:__qaData}]});inboxAct(letter36.id,__qaData)`,action);
  const rec=rule.record(g.run("G"));
  assert.equal(rec.letters,action==="ign"?2:1);
  assert.equal(rec.repair,action==="help"?1:0);
 }
});
for(const party of ["D","R"])test(party+" incumbent polls and final vote use the same bounded shift",()=>{
 const g=newGame("OH",party,83);
 g.run(`render=function(){};var race36=buildContest("seat",2028);
 race36.nom[G.me.p]=G.me;race36.nom[G.me.p==="D"?"R":"D"]=race36.hop[G.me.p==="D"?"R":"D"][0];
 race36.ph="gen";G.n.q=6;G.pub=[];G.inbox=Array.from({length:6},(_,end)=>({k:"con",st:"expired",end}));`);
 const rule=start(g,true),C=g.run("race36"),me=g.run("G.me");
 const prior=g.run("saveText()");
 for(const poll of [0,1]){
  const a=rule.original(C,{poll}),b=rule.adjusted(C,{poll});
  assert.deepEqual(b.x.P.slice(0,-1),a.x.P);
  assert(Math.abs((b.x.sh-a.x.sh)*(party==="D"?1:-1)+2.5)<1e-10);
  assert.equal(b.x.P.filter(x=>x[0]==="Unanswered letters and broken promises").length,1);
 }
 assert(g.run("saveText()")===prior);
 const t=rule.original(C);
 for(const patch of [{player:false},{seat:null},{ch:"GOV"},{k:"pres"}])assert(!rule.eligible({...C,...patch},t));
 assert(!rule.eligible(C,{D:null,R:null}));
 me.aff="I";assert(!rule.eligible(C,t));
});
