"use strict";
// Losing office ends the office's resources in the same quarter: the Office budget and staff shown in the top ribbon must not
// outlive the seat. (Found by tools/sim-verify.js: a defeated member still showed "$16k Office budget" on the night of the loss.)
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const STEP = "tick(1);G.inbox=[];if(G.en)G.en.seen=1";
for (const [st, pt, sd] of [["OH", "R", 2], ["TX", "D", 1]])
  test(`defeat clears office budget and staff in the same quarter (${st} ${pt} seed ${sd})`, () => {
    const g = newGame(st, pt, sd); g.run("render=function(){}");
    let lost = false;
    for (let i = 0; i < 14 && !lost; i++) { g.run("G.stf=2"); const before = g.run("G.off"); g.run(STEP); if (before >= 0 && g.run("G.off") < 0) lost = true; }
    assert.ok(lost, "the idle player must lose office within 14 quarters on this seed");
    assert.equal(g.run("G.bud"), 0, "office budget must be zero once the seat is gone");
    assert.equal(g.run("G.stf"), 0, "staff must be zero once the seat is gone");
    assert.match(g.run("OFFN()"), /Former official/);
  });
test("holding office keeps its budget (the clear is only for office loss)", () => {
  const g = newGame("OH", "D", 42); g.run("render=function(){}");
  for (let i = 0; i < 3; i++) g.run(STEP);
  assert.ok(g.run("G.off") >= 0 && g.run("G.bud") > 0);
});
