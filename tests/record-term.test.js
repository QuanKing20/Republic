"use strict";
// "Legislative record": the career record voters and rivals cite when you run for a higher seat (recordPts, src/office.js).
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
// The record term belongs to the experiment switch: the default build must not read it (independent
// acceptance found it moved the macro balance gate to 19.2% when it was always on).
const probe=(acc,yrs,q)=>JSON.parse(newGame("OH","D",3).run(`JSON.stringify((()=>{G.yrs=__qaData.yrs;G.me.acc=__qaData.acc.map(a=>({q:G.n.q-a,t:"L",iss:["edu"]}));
 ELX=1;const e=pollEx();ELX=0;return{pts:+recordPts().toFixed(2),terms:e.map(t=>t[0])}})())`, {acc,yrs}));
test("the default build does not read the legislative record in an election",()=>{
 const g=newGame("OH","D",3);
 assert.ok(!g.run("pollEx().map(t=>t[0])").includes("Legislative record"),"ELX 0 = shipped rules");
 g.run("G.me.acc=[{q:G.n.q-1,t:'L',iss:['edu']}];G.yrs=6");
 assert.ok(!g.run("pollEx('pres').map(t=>t[0])").includes("Legislative record"),"a strong record changes no default term");
});
test("a new member carries no record penalty, a long career with nothing to show for it does, and a delivered record is rewarded",()=>{
 assert.equal(probe([],0).pts,0);
 assert.ok(probe([],12).pts<-.5,"twelve empty years: "+probe([],12).pts);
 const good=probe([1,3,6,10,14],6);assert.ok(good.pts>1,"five recent laws in six years: "+good.pts);
 assert.ok(good.pts>probe([],6).pts,"delivering beats not delivering at the same tenure");
});
test("laws fade: the same laws count for less when they are old, and the term is bounded",()=>{
 const fresh=probe([0,1,2,3],6).pts,old=probe([40,41,42,43],6).pts;assert.ok(fresh>old,"fresh "+fresh+" vs old "+old);
 const huge=probe(Array.from({length:60},()=>0),2).pts;assert.equal(huge,3);
 assert.equal(probe([],200).pts,-1.5);
});
test("the term appears among the election terms so election night can explain it",()=>{
 assert.ok(probe([],0).terms.includes("Legislative record"));
});
