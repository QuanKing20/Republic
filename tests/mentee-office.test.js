"use strict";
// A governor or president has no chamber to be a senior member of: the mentee request must not name one ("in their first years in the undefined").
// Found by tools/sim-long.js (NY D seed 405, quarter 104, playing as a statewide officeholder).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
for (const off of [1, 2])
  test(`no mentee request names a missing chamber while holding office ${off}`, () => {
    const g = newGame("NY", "D", 405); g.run("render=function(){}");
    g.run(`G.off=${off};G.me.yrs=10;G.me.al=G.me.al||{xp:0,pr:[]}`);
    let asked = 0;
    for (let q = 0; q < 120; q++) { g.run(`G.n.q=${q};G.inbox=[];wrTick()`); asked += g.run("G.inbox.filter(i=>i.sub=='mentee').length"); const bad = g.run("JSON.stringify(G.inbox.filter(i=>/undefined|null|NaN/.test(String(i.body)+String(i.t))).map(i=>i.body))"); assert.equal(bad, "[]", "placeholder text in an inbox item"); }
    assert.equal(asked, 0, "a statewide officeholder is not offered mentees from a chamber they do not sit in");
  });
test("a sitting legislator is still asked, and the request names the real chamber", () => {
  const g = newGame("NY", "D", 405); g.run("render=function(){}");
  g.run("G.me.yrs=10;G.me.al=G.me.al||{xp:0,pr:[]}");
  let body = null;
  for (let q = 0; q < 200 && !body; q++) { g.run(`G.n.q=${q};G.inbox=[];wrTick()`); body = g.run("(G.inbox.find(i=>i.sub=='mentee')||{}).body") || null; }
  assert.ok(body, "a mentee request appears within 200 quarters for a veteran legislator");
  assert.match(body, /in their first years in the State (House|Senate|Assembly)|first years in the [A-Z][A-Za-z. ]+,/);
});
