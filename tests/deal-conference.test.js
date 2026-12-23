"use strict";
// A commitment made after a bill's first floor vote is tested by the conference report vote, not voided when the bill becomes law.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("a real conference() call tests a commitment made after the first floor vote", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const b=G.bills.find(x=>x.st=="committee"||x.st=="calendar");if(!b)return null;const o=oth(b.org);
    const P=(b.ver&&b.ver[b.org])||b.p;b.ver=b.ver||{};b.ver[b.org]=P.map(p=>({...p}));b.ver[o]=P.map(p=>({...p}));b.pass={};b.st="conference";
    const m=members(b.org).find(x=>!x.P&&x.id);G.dl=[];const d=mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t});
    conference(b);return {st:d.st,m:m.id}})())`));
  assert.ok(r, "a live bill exists");
  assert.ok(r.st === "kept" || r.st === "broken", "the commitment was judged by the conference vote, not left open: " + r.st);
});
