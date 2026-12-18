"use strict";
// F-3 (Claude 1, politics lane): once the standing agenda was exhausted, genBill's wider reservoir filed a title
// that was already in force or already moving, because the fallback loop checked `hard` but not `ex`. A title is not
// a label: re-filing "Schools Investment Act" while that law is active produces two laws with one name and no way
// for the player to tell them apart in the record.
const test = require("node:test"), assert = require("node:assert");
const { load } = require("./harness.js");

function game() {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:5,start:"office",se:"comp"})`);
  return g;
}

test("the wider reservoir does not file an excluded title while another title is available", () => {
  const g = game();
  const title = g.run(`(()=>{const ex=new Set([BL[0][0]]);const b=genBill(G.S[G.home],0,{id:-1,p:"D"},ex,null,"S");return b?b.t:null})()`);
  assert.ok(title, "a bill is still written");
  assert.notEqual(title, g.run("BL[0][0]"), "the excluded title was reused");
});

test("an exhausted reservoir returns no bill instead of a duplicate in-force title", () => {
  const g = game();
  const title = g.run(`(()=>{const ex=new Set(BL.map(c=>c[0]));const b=genBill(G.S[G.home],0,{id:-1,p:"D"},ex,null,"S");return b?b.t:null})()`);
  assert.equal(title, null, "a bill was written from an excluded title");
});

test("npcBill survives an exhausted state reservoir", () => {
  const g = game();
  const title = g.run(`(()=>{const h=G.S[G.home];h.laws=BL.map((c,i)=>({id:1000+i,title:c[0],q:G.n.q,st:"active",items:c[3](h).map(p=>({p,st:"active"}))}));
    const m=G.leg.find(x=>!x.P);const b=npcBill("SH",m);return b?b.t:null})()`);
  assert.equal(title, null, "an NPC bill reused a title that is in force");
});

test("npcBill's federal brake does not dereference an empty reservoir", () => {
  const g = game();
  const title = g.run(`(()=>{const h=G.S[G.home];h.laws=BL.map((c,i)=>({id:2000+i,title:c[0],q:G.n.q,st:"active",fed:1,items:c[3](h).map(p=>({p,st:"active"}))}));
    const m=G.leg.find(x=>!x.P);const b=npcBill("USH",m);return b?b.t:null})()`);
  assert.equal(title, null);
});
