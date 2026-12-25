"use strict";
// The 2030 census apportionment (a published projection, not a count) first governs the 2032 elections: news in early 2031, new House map and electoral votes in early 2032.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the House stays at 435 and 538 electoral votes, Texas gains four, California loses four, and the new map arrives in 2032", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"PA",pt:"D",sd:6,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.en=null');
  const before = JSON.parse(run("JSON.stringify({ap:G.ap,n:G.USH.length})"));
  assert.equal(before.ap.TX, 38); assert.equal(before.ap.CA, 52);
  const adv = n => { for (let i = 0; i < n; i++) run("tick(1);try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };
  adv(16);
  assert.equal(run("G.ap.TX"), 38, "the new map does not apply in 2031");
  assert.ok(JSON.parse(run("JSON.stringify(G.news.map(n=>n.h))")).some(h => /2030 census moves House seats/.test(h)), "the census result is in the news in 2031");
  adv(4);
  const a = JSON.parse(run("JSON.stringify({ap:G.ap,ev:G.ev,n:G.USH.length,per:Object.keys(G.ap).map(id=>[id,G.USH.filter(m=>m.st==id).map(m=>m.dist).sort((a,b)=>a-b)])})"));
  assert.equal(a.n, 435);
  assert.equal(Object.values(a.ap).reduce((x, y) => x + y, 0), 435);
  assert.equal(Object.values(a.ev).reduce((x, y) => x + y, 0) + 3, 538);
  assert.equal(a.ap.TX, 42); assert.equal(a.ap.CA, 48); assert.equal(a.ap.FL, 30); assert.equal(a.ap.RI, 1); assert.equal(a.ev.TX, 44);
  for (const [id, d] of a.per) assert.deepEqual(d, Array.from({ length: a.ap[id] }, (_, i) => i + 1), id + " has districts 1 to " + a.ap[id]);
});
