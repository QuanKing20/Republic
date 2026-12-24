"use strict";
// A bill whose sponsor leaves the chamber is carried by a co-sponsor instead of dying, so commitments and deals made on it survive.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const PREP = `const b=G.bills.find(x=>x.st=="committee"||x.st=="calendar");const sen=members("SS").filter(m=>!m.P&&m.id);
 b.sp={id:0,p:G.me.p};b.req=0;b.org="SS";b.ch="SS";b.cos=[];b.cmt={};G.inbox=[];G.dl=[];`;
test("a co-sponsor in the bill's chamber takes over; the player stays on as co-sponsor and a commitment on the bill survives", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}b.cos=[sen[0].id];const d=mkDeal({k:"vote",by:"them",mid:sen[1].id,bill:b.id,t:b.t});
    abandonBills();return {alive:G.bills.includes(b)&&b.st!="dead",sp:b.sp.id,want:sen[0].id,cos:b.cos,deal:d.st,log:b.hist.some(e=>e.ev=="handoff")}})()`);
  assert.equal(r.alive, true);
  assert.equal(r.sp, r.want);
  assert.ok(r.cos.includes(0) && !r.cos.includes(r.want));
  assert.equal(r.deal, "open", "the commitment is still live");
  assert.equal(r.log, true);
});
test("a bill with no co-sponsor still serving dies when its sponsor leaves", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}abandonBills();return {st:b.st,why:b.why}})()`);
  assert.equal(r.st, "dead");
  assert.match(r.why, /lost its sponsor/);
});
