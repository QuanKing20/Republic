"use strict";
// The sample bill on the Drafting desk is the first thing a new player analyzes. With "In 2 years." every effect fell outside the
// two-year window and the analysis printed a wall of +0.0 (found in a first-hour playtest), so the sample must show real effects.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the sample bill's analysis shows movement inside the two-year window, with no 'no effect yet' note", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.inbox=[]`);
  assert.equal(run("TXT"), run("DFTXT"), "a new game starts on the sample text");
  const h = run("(()=>{an();return vD()})()").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.doesNotMatch(h, /delay is longer than this window/);
  const u = /Unemployment ([\d.]+)% ([\d.]+)% ([+\u2212-][\d.]+)/.exec(h);
  assert.ok(u && Math.abs(+u[2] - +u[1]) >= 0.1, "unemployment moves by at least 0.1 point: " + (u && u[0]));
});
