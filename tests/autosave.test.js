// Advancing several quarters writes one autosave, taken after the last quarter: same safety, a fraction of the cost.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
test("nq(4) autosaves once, and the autosave is the state after the fourth quarter", () => {
  const g = newGame("OH", "D", 5); g.run("render=function(){}");
  g.run("var SAVES=0;const _sv=sv;sv=function(k,q){SAVES++;return _sv(k,q)}");
  const q0 = g.run("G.n.q"); g.run("nq(4)");
  assert.equal(g.run("SAVES"), 1, "one autosave for four quarters"); assert.equal(g.run("G.n.q"), q0 + 4);
  const slot = JSON.parse(g.run("localStorage.getItem('rpsA')")); assert.equal(slot.G.n.q, q0 + 4, "the autosave holds the last quarter");
  g.run("tick()"); assert.equal(g.run("SAVES"), 2, "a single tick() still autosaves");
});
test("an interrupted advance still autosaves where it stopped", () => {
  const g = newGame("OH", "D", 5); g.run("render=function(){}");
  g.run("var SAVES=0;const _sv=sv;sv=function(k,q){SAVES++;return _sv(k,q)};const _t=tick;let n=0;tick=function(s){if(++n==3)throw new Error('boom');return _t(s)}");
  assert.throws(() => g.run("nq(4)"), /boom/); assert.equal(g.run("SAVES"), 1, "the progress made is saved"); assert.equal(JSON.parse(g.run("localStorage.getItem('rpsA')")).G.n.q, g.run("G.n.q"));
});


test("IndexedDB load does not read an older slot while worker serialization is pending", async()=>{
 const g=newGame("OH","D",5);g.run("render=function(){};SB.ready=true;SB.pending=1;var readCalls=0;SB.store={read:async()=>{readCalls++;return null}}");
 const before=g.run("saveText()");assert.equal(await g.run("saveBrowserLoad('A')"),false);assert.equal(g.run("readCalls"),0);assert.equal(g.run("saveText()"),before);assert.match(g.run("SB.errors.A"),/still pending/);
 g.run("SB.pending=0");assert.equal(await g.run("saveBrowserLoad('A')"),false);assert.equal(g.run("readCalls"),1);
});
