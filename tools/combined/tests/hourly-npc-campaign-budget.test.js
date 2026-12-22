"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const source = ["util.js","politics.js","campaign.js","contest.js"].map(p=>readFileSync(join(__dirname,"..","src",p),"utf8")).join("\n");
// Run actual RNG, vote model, campaign and contest code. Only external office/war-room inputs
// are controlled here; no browser or full-career claims are made by this test.
const make = new Function(source + `
const h0=()=>G.S[G.home], mdVuln=()=>0, appr=()=>50, pollEx=()=>[], wrTerms=()=>[];
function setup(k,style,seed,ph="prim",inc=false){
 R=seed;
 const d={id:1,p:"D",nm:"NPC",amb:.5,ideo:-.4,yrs:4,cash:80}, me={id:0,P:1,p:"R",nm:"Player",ideo:.3,amb:.5,acc:[],eff:{}};
 const S=Object.fromEntries(["OH","CA","TX","NC","PA","AZ"].map((st,i)=>[st,{lean:10-i*3,pop:5+i,h:5,u:4.5,pov:11,mood:0}]));
 G={home:"OH",S,n:{q:0,pp:"R",u:4.5,mood:0},gov:{p:"R"},me,yrs:0,cash:50};
 const c={k,st:"OH",dl:10,ph,seat:inc?d:null,hop:{D:[d],R:[me]},nom:{D:d,R:me},ind:null,sa:{},hid:{nz:0,ld:0,tu:0,sw:0,sd:17},iss:issuesOf("OH"),cs:{}};
 const state=(st,cash)=>({st,cash,sp:0,nid:50,fav:0,ad:0,gnd:20,pr:{u:.1,s:.1,r:.1},end:0,deb:0});
 c.cs[1]=state(style,80);c.cs[0]=state("ground",50);
 return c;
}
function receipt(c,f){
 const d=c.hop.D[0],s=cs(c,d),prev={cash:s.cash,sp:s.sp,playerCash:G.cash,playerSp:cs(c,G.me).sp};
 const seed=R,draw=rnd();R=seed;
 const raised=Math.round((6+draw*8)*FS[c.k]*(.6+d.amb*.6)*(c.seat===d?1.3:1)*(f>.2?1:.5));
 aiAct(c,f);
 return {cash:s.cash,spent:s.sp-prev.sp,raised,before:prev.cash,playerCash:G.cash,playerSp:cs(c,G.me).sp,playerCashBefore:prev.playerCash,playerSpBefore:prev.playerSp,style:s.st};
}
function snapshot(c){return JSON.stringify({G,R,c})}
function resume(raw){const o=JSON.parse(raw);G=o.G;R=o.R;const c=o.c;const d=c.hop.D[0];c.hop.R=[G.me];c.nom={D:d,R:G.me};if(c.seat)c.seat=d;return c}
return {setup,receipt,snapshot,resume,advance:()=>G.n.q++,playerBuy(c){G.cash-=10;buyAds(c,G.me,6,"nat");buyField(c,G.me,4);return {cash:G.cash,spent:cs(c,G.me).sp,bookCash:cs(c,G.me).cash}}};
`);
function conserved(r){
 assert.ok(Math.abs(r.cash-(r.before+r.raised-r.spent))<1e-8,JSON.stringify(r));
 assert.equal(r.playerCash,r.playerCashBefore);
 assert.equal(r.playerSp,r.playerSpBefore);
 assert.ok(r.cash>=0);
}
for(const style of ["air","ground","attack","frontrunner"]){
 test("NPC state campaign purchases debit cash once: "+style,()=>{
  const sim=make(), c=sim.setup("gov",style,601);
  const r=sim.receipt(c,.4);
  assert.ok(r.spent>0);
  const plan=Math.round((r.before+r.raised)*.4);
  assert.ok(Math.abs(r.spent-plan*(style==="frontrunner"?.7:1))<1e-8);
  conserved(r);
 });
}
for(const style of ["air","ground","frontrunner"]){
 test("NPC presidential national and state ads plus field debit once: "+style,()=>{
  const sim=make(),c=sim.setup("pres",style,901);
  const r=sim.receipt(c,.3);
  assert.ok(r.spent>0);assert.equal(Object.keys(c.sa).length,6);
  conserved(r);
 });
}
test("incumbent general-election activity charges only purchased activity",()=>{
 const sim=make(),c=sim.setup("ush","air",43,"gen",true);
 const r=sim.receipt(c,.28);assert.ok(r.spent>0);conserved(r);
});
test("seeded campaign replay after serialized resume preserves cash and next action",()=>{
 const sim=make(),c=sim.setup("gov","ground",9601);
 for(const f of [.05,.12,.2,.28,.4]){conserved(sim.receipt(c,f));sim.advance()}
 const saved=sim.snapshot(c);
 const uninterrupted=sim.receipt(c,.4);conserved(uninterrupted);
 const after=sim.snapshot(c);
 const reloaded=sim.resume(saved);
 assert.deepEqual(sim.receipt(reloaded,.4),uninterrupted);
 assert.equal(sim.snapshot(reloaded),after);
});
test("player purchases are still debited by caller only",()=>{
 const sim=make(),c=sim.setup("gov","air",7);
 assert.deepEqual(sim.playerBuy(c),{cash:40,spent:10,bookCash:50});
});
