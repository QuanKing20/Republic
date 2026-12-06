"use strict";
// A lost primary explains itself with the measured terms the player could see before the vote (name recognition, organization, party standing ...)
// and says plainly that part of the result cannot be measured; it never itemizes the unmeasured terms.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const earn = g => g.run("G.me.acc=G.me.acc||[]");
const lose = (seed, setup) => {
  const g = newGame("PA", "D", seed); g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}"); earn(g); g.run("G.cash=900;G.run='ush';G.camp=null;ensureCamp()");
  g.run(`(()=>{const C=G.camp,p=G.me.p,r=freshFor('USH',C.dl,p);regCand(C,r);C.hop[p]=[G.me,r];${setup};C.ph='prim';primResolve(C)})()`);
  return g;
};
test("a primary lost on name recognition and organization names those measures", () => {
  const g = lose(24, "cs(C,r).nid=99;cs(C,r).gnd=90;cs(C,r).end=3;cs(C,G.me).nid=5;cs(C,G.me).gnd=2");
  assert.equal(g.run("G.camp.out"), "primary");
  const b = g.run("G.news[0].b");
  assert.match(b, /The measures that separated you were [a-z ]*(name recognition|organization|endorsements)/, b);
  assert.match(b, /cannot be measured in advance/);
  assert.doesNotMatch(b, /late deciders|turnout|local factors|random/i, "unmeasured terms are never itemized");
});
test("primLoss is silent when the player won and never throws on a stranger", () => {
  const g = newGame("OH", "D", 5); g.run("render=function(){}");
  assert.equal(g.run("primLoss(G.camp||{},G.me.p,G.me)"), "");
  assert.equal(g.run("primLoss({},'D',{id:77777,nm:'X'})"), "");
});
