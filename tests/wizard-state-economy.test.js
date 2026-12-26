"use strict";
// The new-career state card must quote the same unemployment rate the first day shows (a first-hour playtest saw 4.0% in the
// wizard and 3.4% in the welcome briefing for Ohio), and must not promise a poverty rate to the decimal that the seeded world then changes.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the wizard's unemployment rate is the one the game opens with, for every state", () => {
  const run = runtime(ROOT);
  const states = JSON.parse(run("JSON.stringify(Object.keys(ECOSTART))"));
  assert.ok(states.length >= 50);
  for (const st of states.slice(0, 50)) {
    const card = +run(`ngEcon(${JSON.stringify(st)}).u`), real = +run(`ECOSTART[${JSON.stringify(st)}][0]`);
    assert.equal(card, real, st + ": wizard " + card + " vs real opening rate " + real);
  }
  run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"D",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0`);
  assert.equal(+run("ngEcon('OH').u").toFixed(1), +(+run("G.S.OH.u")).toFixed(1), "and it equals the game's first-quarter rate");
});
test("the state card says poverty is approximate", () => {
  const run = runtime(ROOT); run("NG.st='OH'");
  assert.match(run("conH()"), /poverty about \d+%/);
});
