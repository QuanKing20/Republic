"use strict";
// NPC candidate records (experiment switch NPR, src/office.js): built only from facts the world already keeps.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const run=(code)=>JSON.parse(newGame("OH","D",3).run(`JSON.stringify((()=>{alInit();${code}})())`));
test("a blank NPC has no record, a carried law helps and fades, a broken word and a scandal hurt, the player is never scored",()=>{
 const r=run(`const h=G.USH.find(m=>!m.P);G.al.ev.push({i:9999,q:G.n.q,k:"law",t:"x",ids:[h.id]});_NRC=null;const fresh=npcRec(h);
  G.n.q+=36;_NRC=null;const old=npcRec(h);G.n.q-=36;_NRC=null;
  const g=G.USH.find(m=>!m.P&&m!==h);const blank=npcRec(g);g.wb=2;const brk=npcRec(g);g.wb=0;g.sc=1;const sc=npcRec(g,false),scInc=npcRec(g,true);
  return{fresh,old,blank,brk,sc,scInc,me:npcRec(G.me)}`);
 assert.ok(r.fresh>.3,"fresh law "+r.fresh);assert.ok(r.old<r.fresh&&r.old>0,"fades "+r.old);
 assert.equal(r.blank,0);assert.ok(r.brk<=-1,"broken word "+r.brk);assert.ok(r.sc<=-2,"scandal "+r.sc);
 assert.equal(r.scInc,0,"an incumbent's scandal is already counted by the incumbent's record term");assert.equal(r.me,0);
});
test("the term is off by default and, when on, favours the better record and is bounded by the office weight",()=>{
 const r=run(`const a=G.USH.filter(m=>!m.P);const D=a.find(m=>m.p=="D"),R=a.find(m=>m.p=="R");const C={k:"ush",seat:null};
  const off=npcRecTerm(C,D,R);NPR=1;const eq=npcRecTerm(C,D,R);G.al.ev.push({i:9998,q:G.n.q,k:"law",t:"x",ids:[D.id]});_NRC=null;const on=npcRecTerm(C,D,R);
  R.wb=3;const both=npcRecTerm(C,D,R);NPR=0;return{off,eq,on,both}`);
 assert.equal(r.off,null);assert.equal(r.eq,null);assert.ok(r.on&&r.on[1]>0&&r.on[1]<2,JSON.stringify(r.on));assert.ok(r.both[1]>r.on[1]);
});
