"use strict";
// A bill left without a sponsor says why: the term ended at the election, or the player moved to another chamber.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Text QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 3; i++) g.run("tick()");
  return g;
}
const MK = `const c=pch(),src=G.bills.find(x=>x.ch==c&&x.sp.id!=0&&x.p&&x.p.length);const b=mkB("Orphan Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);b.cos=[];`;
test("after a lost election the bill's record says the term ended", () => {
  const g = setup();
  const r = JSON.parse(g.run(`JSON.stringify((()=>{${MK}G.off=-1;abandonBills();return {st:b.st,why:b.why}})())`));
  assert.equal(r.st, "dead");
  assert.match(r.why, /^The bill lost its sponsor: your term ended at the election, so no one in the /);
  assert.doesNotMatch(r.why, /left that chamber/);
});
test("after moving to another chamber the record names the chamber", () => {
  const g = setup();
  const r = JSON.parse(g.run(`JSON.stringify((()=>{${MK}const o=b.org;G.off=3;syncSeat();abandonBills();return {st:b.st,why:b.why,o:CHN[o]}})())`));
  assert.equal(r.st, "dead");
  assert.match(r.why, /^The bill lost its sponsor: you moved to the /);
});
