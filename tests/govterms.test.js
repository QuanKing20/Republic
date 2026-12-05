// Governors' terms are one rule for everyone (BL-027): two consecutive terms except in the thirteen states with no limit.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
test("the thirteen no-limit states are exactly those listed by Ballotpedia", () => {
  const g = newGame("OH", "D", 3);
  assert.deepEqual(JSON.parse(g.run("JSON.stringify([...GVNL].sort())")), ["CT", "IA", "ID", "IL", "MA", "MN", "NH", "NY", "TX", "UT", "VT", "WA", "WI"]);
  assert.equal(g.run("govCap('OH')"), 2); assert.equal(g.run("govCap('TX')") > 50, true);
});
test("no NPC governor of a term-limited state serves a third consecutive term, while governors of unlimited states can", () => {
  let maxLimited = 0, maxFree = 0;
  for (const sd of [3, 4, 5]) {
    const g = newGame("OH", "D", sd); g.run("render=function(){};lbills=function(){}");
    for (let i = 0; i < 100; i++) {
      g.run("tick()");
      const r = JSON.parse(g.run("JSON.stringify(Object.entries(G.sx.gv).map(([st,id])=>{const m=who(id);return[st,m?(m.tr||0):0,GVNL.has(st)]}))"));
      for (const [st, tr, free] of r) { if (free) maxFree = Math.max(maxFree, tr); else maxLimited = Math.max(maxLimited, tr); }
    }
  }
  assert.ok(maxLimited <= 1, "a limited-state governor reached re-election count " + maxLimited);
  assert.ok(maxFree >= 2, "an unlimited-state governor served at least three terms in 25 years across three seeds (got re-election count " + maxFree + ")");
});
test("the player's own limit follows the state: barred after two terms in Ohio, not in Texas", () => {
  for (const [st, barred] of [["OH", true], ["TX", false]]) {
    const g = newGame(st, "D", 4); g.run("render=function(){}");
    const r = g.run("(()=>{G.off=1;G.me.tm=2;G.me.pt=0;return eligP('gov')})()");
    assert.equal(!!r, barred, st + ": " + r);
  }
});
