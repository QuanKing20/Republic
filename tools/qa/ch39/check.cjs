"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {newGame,load}=require("../../../tests/harness"),{start,hash}=require("./run.cjs");
// Controlled mechanism tests only. No fixture is used by the natural panel.
function fixture(){
 const g=newGame(),rule=start(g,2);
 g.run(`render=function(){};G.n.q=6;G.cap=3;G.inbox=[];G.pub=[];G.dl=[];
 const letter39=cid=>post("con",{cid,opts:[{id:"help"},{id:"pledge"},{id:"ign"}]}).id;
 const a39=letter39(1),b39=letter39(2);`);
 return {g,rule,read:()=>rule.record(g.run("G"))};
}
test("one paid intake shared between choices, repeated clicks and reload cannot reopen capacity",()=>{
 for(const choice of ["help","pledge"]){
  const {g,read}=fixture();
  g.run("inboxAct(a39,__qaData)",choice);
  assert.equal(g.run("G.cap"),2);assert.equal(g.run("G.dl.length"),1);
  assert.equal(read().completed,0);
  if(choice==="help")assert.equal(g.run("G.pub.length"),0);
  const save=g.run("saveText()");
  for(const id of ["a39","b39"])for(const o of ["help","pledge"])g.run("inboxAct("+id+",__qaData)",o);
  assert.equal(hash(g.run("saveText()")),hash(save));
  const h=load();h.run("render=function(){}");const r=start(h,2);
  assert(h.run("loadText(__qaData)",save));
  assert.match(r.offer(),/full/);
  h.run('inboxAct(G.inbox.find(i=>i.st==="open").id,"help")');
  assert.equal(h.run("G.dl.length"),1);
  g.run('G.n.q++;inboxAct(b39,"help")');
  assert.equal(g.run("G.dl.length"),2);
 }
});
test("zero slots, no office, invalid option and lock never create a referral",()=>{
 for(const code of ["G.cap=0","G.off=-1","G.inbox[0].opts=[]","G.inbox[0].opts[0].lock=true"]){
  const {g}=fixture();g.run(code);
  const before=g.run("G.cap");
  g.run('inboxAct(a39,"help")');
  assert.equal(g.run("G.cap"),before);assert.equal(g.run("G.dl.length"),0);
  assert.equal(g.run("G.inbox[0].st"),"open");
 }
});
test("genuine commitment machinery requires a qualifying milestone and expires unresolved referrals",()=>{
 for(const hit of [false,true]){
  const {g,read}=fixture();
  g.run(`inboxAct(a39,"help");G.bills=[];G.done=[];G.n.q++;pledgesDue()`);
  assert.equal(read().completed,0);
  if(hit)g.run('G.bills.push({sp:{id:0},qn:7,p:[{k:G.con[0].iss}],hist:[{q:dt(),ev:"markup",t:"Markup: Education Committee voted 6–4 to report the bill to the floor."}]})');
  else g.run("G.n.q=12");
  g.run("pledgesDue()");
  assert.equal(g.run("G.dl[0].st"),hit?"kept":"broken");
  assert.equal(read().completed,Number(hit));assert.equal(read().failures,Number(!hit));
 }
});
test("credit requires closure, action and resolution, deduplicated by quarter",()=>{
 const {rule}=fixture();
 const s={k:"con",open:0,end:9,d:{res:1,how:"after your call"},act:[{q:8}]};
 const g={n:{q:10},pub:[{k:"service",w:1,q:9}],dl:[{by:"me",k:"pledge",st:"kept",q:7,end:9,grp:"lab"}],
  inbox:[3,4,5,6,7,8,9].map(end=>({k:"con",st:"expired",end})),sx:{st:[]}};
 for(const patch of [{open:1},{act:[]},{d:{res:0,how:"after your call"}},{d:{res:1,how:"a decision letter had already gone out"}},{end:2},{end:11}]){
  g.sx.st=[{...s,...patch}];assert.equal(rule.record(g).completed,0);
 }
 g.sx.st=[s,s];assert.equal(rule.record(g).completed,1);
 assert.equal(rule.record(g).points,2.5);
 g.inbox=g.inbox.slice(0,3);assert.equal(rule.record(g).points,.625);
 g.n.q=18;assert.equal(rule.record(g).points,0);
});
for(const p of ["D","R"])test(p+" polls and settlement preserve partisan, economic and campaign terms",()=>{
 const g=newGame("OH",p,83),rule=start(g,2);
 const C=g.run(`render=function(){};var C39=buildContest("seat",2028);
 C39.nom[G.me.p]=G.me;C39.nom[G.me.p==="D"?"R":"D"]=C39.hop[G.me.p==="D"?"R":"D"][0];
 C39.ph="gen";G.n.q=6;G.pub=[];G.inbox=Array.from({length:6},(_,end)=>({k:"con",st:"expired",end}));C39`);
 const before=hash(g.run("saveText()"));
 for(const poll of [0,1]){
  const a=rule.original(C,{poll}),b=rule.adjusted(C,{poll});
  assert.deepEqual(b.x.P.slice(0,-1),a.x.P);
  assert(Math.abs((b.x.sh-a.x.sh)*(p==="D"?1:-1)+2.5)<1e-9);
  for(const patch of [{seat:null},{player:false},{k:"gov"},{ch:"PRES"}])assert(!rule.eligible({...C,...patch},a));
 }
 assert.equal(hash(g.run("saveText()")),before);
});
test("proof excludes refusals, scheduled hearings, ties, unrelated, prior and late milestones",()=>{
 const proof=require("./proof.cjs"),d={q:5,iss:"edu",due:11};
 const event={ev:"markup",t:"Markup: Education Committee voted 6–4 to report the bill to the floor.",q:"Q3 2028"};
 const bill={sp:{id:0},qn:5,p:[{k:"edu"}]};
 const valid=(e,b={})=>proof({bills:[{...bill,hist:[{...event,...e}],...b}],done:[],n:{q:12}},d);
 assert(valid({}));
 for(const x of [{ev:"hearing"},{t:"Chair Smith (D) refused to hold a markup."},{t:event.t.replace("6–4","5–5")},{q:"Q2 2028"},{q:"Q1 2030"}])assert(!valid(x));
 for(const x of [{sp:{id:3}},{req:1},{p:[{k:"hlt"}]}])assert(!valid({},x));
 assert(valid({ev:"law",t:"Signed into law by the Governor."}));
 assert(valid({ev:"passage",t:"Passed the State House on third reading: Yeas 60, Nays 40."}));
});
test("same refused markup is falsely kept on stock and rejected by verified V2",()=>{
 for(const arm of [0,2]){
  const g=newGame(),rule=start(g,arm);
  g.run(`G.n.q=4;G.dl=[];mkDeal({k:"pledge",by:"me",mid:0,cid:1,iss:"edu",due:10,t:"act"});
   G.n.q=5;G.bills=[{sp:{id:0},qn:5,p:[{k:"edu"}],hist:[{q:dt(),ev:"markup",t:"Chair Smith (D) refused to hold a markup."}]}];pledgesDue()`);
  assert.equal(g.run("G.dl[0].st"),arm?"open":"kept");
  if(arm){
   g.run("G.n.q=10;pledgesDue()");
   assert.equal(g.run("G.dl[0].st"),"broken");
   g.run('G.dl[0].st="kept"');
   assert.equal(rule.record(g.run("G")).completed,0);
  }
 }
});
