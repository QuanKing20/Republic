"use strict";
// The Laws tab labels each state tax as what it is: a top (headline) rate, not what a typical household pays.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the rules-in-force panel says top rate for income and corporate tax and state rate for sales tax", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "CA", pt: "D", sd: 3, nm: "Tester", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0`);
  const html = run("vLaws()");
  assert.match(html, /Income tax, top rate/);
  assert.match(html, /Sales tax, state rate/);
  assert.match(html, /Corporate tax, top rate/);
  assert.ok(html.includes("<b>13.3%</b><small>Income tax, top rate"), "California's real top income-tax rate: 13.3%");
});
