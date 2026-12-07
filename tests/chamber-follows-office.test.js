"use strict";
// Found by the natural browser career (Florida, Republican, seed 11): a Representative elected to the U.S. House kept the Chamber tab on the State House,
// which said "You have no bills in this chamber" while the player's own federal bill waited in the U.S. House (and the script's click on it timed out).
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");

test("the Chamber tab follows the player's chamber when the office changes, and keeps a manual choice until then", () => {
  const g = newGame("OH", "D", 8); g.run("render=function(){}");
  g.run('CHV="SH";CHVO=null');
  const all = ["SH", "SS", "USH", "USS"];
  const at = (po, pick) => g.run(`(()=>{${pick ? `CHV="${pick}";` : ""}return chvSync(${JSON.stringify(all)},${po ? `"${po}"` : "null"})})()`);
  assert.equal(at("SH"), "SH", "a state representative sees the State House");
  assert.equal(at("SH", "SS"), "SS", "a chamber chosen by the player stays while the office is unchanged");
  assert.equal(at("USH"), "USH", "elected to the U.S. House: the tab moves to the U.S. House");
  assert.equal(at("USH", "USS"), "USS", "and the player may still look at another chamber");
  assert.equal(at("USS"), "USS", "a new office in that chamber keeps it");
  assert.equal(at(null), "USS", "no chamber (out of office): the last view stays valid");
  g.run("CHV='XX'"); assert.equal(at(null), "SH", "an invalid view falls back to the first chamber");
});

test("loading or starting a game forgets the last office, so the tab re-syncs", () => {
  const g = newGame("OH", "D", 8); g.run("render=function(){}");
  g.run('CHVO="USH"'); g.run("dfReset()");
  assert.equal(g.run("CHVO"), null);
});
