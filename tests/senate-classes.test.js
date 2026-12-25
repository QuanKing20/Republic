"use strict";
// Each state's two Senate seats are in the two classes senate.gov lists, so the right seats come up in the right years (Ohio: classes 1 and 3, 2030/2036/2042 and 2028/2034/2040).
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("Ohio's seats are class 1 and class 3; no state has two seats in one class; the three classes hold 33, 33 and 34 seats", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0');
  const yrs = JSON.parse(run('JSON.stringify(G.USS.filter(m=>m.st=="OH").map(m=>m.cls).sort())'));
  assert.deepEqual(yrs, [0, 1], "Ohio: class 3 (cls 0) and class 1 (cls 1)");
  const byClass = JSON.parse(run('JSON.stringify([0,1,2].map(c=>G.USS.filter(m=>m.cls==c).length))'));
  assert.deepEqual(byClass, [34, 33, 33]);
  const dup = JSON.parse(run('JSON.stringify(Object.keys(G.S).filter(id=>new Set(G.USS.filter(m=>m.st==id).map(m=>m.cls)).size!=2))'));
  assert.deepEqual(dup, []);
  assert.equal(run("clsOf(2034)"), 0); assert.equal(run("clsOf(2036)"), 1); assert.equal(run("clsOf(2038)"), 2);
});
