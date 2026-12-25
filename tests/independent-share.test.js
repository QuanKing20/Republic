"use strict";
// A major-party nominee keeps a core of party voters whatever an independent does, and independents take shares like real ones: mostly a few percent, rarely a quarter.
// Real anchors: Colorado 2010 (R nominee 11.1% against a 36.4% independent), Maine 2010 (D 19%), Rhode Island 2010 (D 23%); no statewide nominee finishes near 2%.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("an independent takes votes from both parties in proportion, and the weaker party keeps its core", () => {
  const run = runtime(ROOT);
  const v = (a, t, wD) => JSON.parse(run(`JSON.stringify(indV(${a},{t:${t},wD:${wD}}))`));
  const r = v(.85, .28, .5);
  assert.ok(r.R >= .09, `Republican nominee in a safe Democratic state with a 28% independent: ${r.R}`);
  assert.ok(Math.abs(r.D + r.R + r.I - 1) < 1e-9, "shares add to one");
  assert.ok(r.D > r.R && r.I > r.R, "the order is the order of strength");
  const small = v(.5, .05, .5);
  assert.ok(Math.abs(small.D - .475) < 1e-9 && Math.abs(small.R - .475) < 1e-9, "an even race loses evenly");
});
test("over simulated governor races no nominee collapses and big independent shares are rare", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:3,nm:"B",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0`);
  const r = JSON.parse(run(`JSON.stringify((()=>{const a=[];for(const st of Object.keys(G.S).filter((x,i)=>i%2==0)){G.home=st;for(let i=0;i<4;i++){const C=npcRun("gov",2030+i*4),v=C.res.V;a.push({ind:!!C.ind,lo:Math.min(v.D,v.R),I:v.I||0})}}return a})())`));
  assert.ok(r.length >= 90);
  const withInd = r.filter(x => x.ind);
  assert.ok(withInd.length >= 10, "scenario: independents run");
  assert.ok(Math.min(...r.map(x => x.lo)) >= .08, `lowest major-party share ${Math.min(...r.map(x => x.lo))}`);
  assert.ok(withInd.filter(x => x.I >= .25).length <= .08 * r.length, "an independent over 25% is rare");
  const med = withInd.map(x => x.I).sort((a, b) => a - b)[Math.floor(withInd.length / 2)];
  assert.ok(med < .08, `typical independent share ${med}`);
});
