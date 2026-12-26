"use strict";
// Run with the path to a previous extracted desktop-preview. Exercise real
// serializer, loader and seeded continuation without touching browser storage.
const assert = require("node:assert/strict");
const path = require("node:path");
const { runtime, ROOT } = require("../tests/lib/desktop-runtime");
if (!process.argv[2]) throw Error("Pass the previous desktop-preview directory");
const previous = path.resolve(process.argv[2]);
assert.notEqual(previous, ROOT);
const step = 'G.mm=[];if(G.en)enClose();tick(1);G.mm=[];if(G.en)enClose()';
for (const [st,pt,sd] of [["TX","R",302],["NE","D",303],["WI","D",64],["OH","D",301],["MS","D",304],["MS","R",305]]) {
  const old = runtime(previous), current = runtime(ROOT);
  old('render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0',
    {st,pt,sd,nm:"QA",start:"office",age:42,se:"comp"});
  for(let i=0;i<5;i++) old(step);
  const snapshot = old("saveText()");
  assert.ok(current("render=()=>{};loadText(__qaData)",snapshot),st+" load");
  assert.ok(current("saveText()")===snapshot,st+" changed on load");
  for(let q=6;q<=9;q++){
    old(step);
    current(step);
    assert.equal(current("G.n.q"),q,st+" stalled");
    assert.equal(current("R"),old("R"),st+" Q"+q+" RNG drift");
    assert.ok(current("saveText()")===old("saveText()"),st+" Q"+q+" state drift");
  }
  console.log(st, "PASS Q5 load and Q6–9 continuation");
}
