"use strict";
// A bill cut back or made a pilot asks less of an executive who dislikes it; members' votes and unamended bills are unchanged.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"PA",pt:"D",sd:23,nm:"Size QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 4; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const MW = `const mw=[{t:"mw",d:2,lvl:9.25}];const b=mkB("Wage Act",mw,{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,pch(),false);const P=b.p,x=G.gov;x.p="R";x.ideo=.51;`;
test("cutting a provision to half its size moves the executive's gap toward the executive; the unamended bill reads as before", () => {
  const g = setup();
  const r = J(g, `(()=>{${MW}const Q=sc1(P[0],.5),b0=bv(b,P),b1=bv(b,[Q]);return {i0:b0.i,iz0:b0.iz,i1:b1.i,iz1:b1.iz,g0:xgap(x,b0),g1:xgap(x,b1),sz:Q.sz}})()`);
  assert.equal(r.iz0, r.i0, "an unamended bill has exactly the old position");
  assert.equal(r.sz, .5);
  assert.ok(r.g1 < r.g0 - .25, `gap ${r.g0} -> ${r.g1}`);
});
test("members' votes do not read the size-aware position", () => {
  const g = setup();
  const r = J(g, `(()=>{${MW}const b0=bv(b,P),b1=bv(b,[sc1(P[0],.5)]);return {i0:b0.i,i1:b1.i}})()`);
  assert.equal(r.i1, r.i0);
});
test("the executive's price now exists for a single-provision bill, and a pilot counts too", () => {
  const g = setup();
  const r = J(g, `(()=>{${MW}b.ch=pch();const o=amendOpts(b,P),gap0=xgap(x,bv(b,P));const best=id=>{const a=o.find(z=>z.id==id);return a?xgap(x,bv(b,a.fn(P))):null};
    return {gap0,half:best("sc0:0.5"),pilot:best("su0")}})()`);
  assert.ok(r.half != null && r.half < r.gap0 - .25);
  assert.ok(r.pilot != null && r.pilot < r.gap0 - .05);
});
test("asking the price offers a scale-back amendment instead of saying nothing could earn a signature", () => {
  const g = setup();
  const r = J(g, `(()=>{${MW}b.ch=pch();G.cap=9;G.inbox=[];if(!vetoes(x,b,bv(b,P)))return{skip:1};b.ver[b.ch]=P.map(p=>({...p}));signAsk(b.id);const it=G.inbox.find(i=>i.k=="sign"&&i.bill==b.id);return {offer:!!it,labels:it?it.alts.map(a=>a.l):[]}})()`);
  assert.ok(!r.skip, "scenario: the Republican governor would veto a wage rise");
  assert.equal(r.offer, true);
  assert.ok(r.labels.some(l => /Reduce|pilot/.test(l)), JSON.stringify(r.labels));
});
