"use strict";
// Election integrity (desktop readiness, 2026-12-14). Two targeted mutants in src/contest.js survived the whole
// suite: the placings never had to name a Democratic winner, and the vote share never had to be held inside its
// documented bounds. Both lines are exercised here directly.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

test("the placings name the candidate who actually leads, in every party", () => {
  const g = newGame("OH", "D", 21);
  assert.equal(g.run("winP({D:70,R:30,I:0})"), "D", "a Democrat ahead of the Republican wins");
  assert.equal(g.run("winP({D:20,R:70,I:0})"), "R");
  assert.equal(g.run("winP({D:10,R:60,I:70})"), "I", "an independent ahead of both wins");
  assert.equal(g.run("winP({D:1,R:1,I:0})"), "R", "a dead heat does not invent a Democratic win");
});

test("a vote share stays inside its bounds when one candidate is overwhelmingly strong", () => {
  const g = newGame("OH", "D", 21); g.run("lbills=function(){};scandal=function(){};G.bills=[]");
  g.run("G.run='pres';G.camp=null;ensureCamp();G.camp.ph='gen';G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0];G.camp.ind=null");
  const rows = g.run(`(()=>{const C=G.camp,D=cs(C,C.nom.D),R=cs(C,C.nom.R),out=[];
    D.nid=100;D.gnd=100;D.ad=1e6;R.nid=0;R.gnd=0;R.ad=0;
    for(const dl of [-80,0,80]){const x=shareOf(C,{st:'OH',dl});out.push({who:'D',dl,sh:x.sh,d:x.V.D,r:x.V.R})}
    D.nid=0;D.gnd=0;D.ad=0;R.nid=100;R.gnd=100;R.ad=1e6;
    for(const dl of [-80,0,80]){const x=shareOf(C,{st:'OH',dl});out.push({who:'R',dl,sh:x.sh,d:x.V.D,r:x.V.R})}
    return out})()`);
  for (const r of rows) {
    assert.ok(Number.isFinite(r.sh), "a finite share: " + JSON.stringify(r));
    assert.ok(r.sh >= 0.5 && r.sh <= 99.5, "the share stays between 0.5% and 99.5%: " + JSON.stringify(r));
    assert.ok(r.d > 0 && r.r > 0, "a race never leaves a candidate with no votes at all: " + JSON.stringify(r));
  }
  // the bound is really reached, so the check is about the clamp and not about a number that never gets close
  assert.equal(rows.find(r => r.who === "D" && r.dl === 80).sh, 99.5, "a Democrat far ahead is held at the upper bound");
  assert.equal(rows.find(r => r.who === "R" && r.dl === -80).sh, 0.5, "a Democrat far behind is held at the lower bound");
});
