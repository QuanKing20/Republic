"use strict";
// First ten minutes: portrait filters and "Pick for me", design switches only when Settings turns them on, caucus wording in the review.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function wiz() { const run = runtime(ROOT); run("render=()=>{};startFresh();MN.on=1"); return run; }
test("portrait filters narrow the real library and keep every face reachable", () => {
  const run = wiz();
  const all = run("PFL.length"); assert.ok(all >= 200);
  assert.equal(run("pfList().length"), all, "no filter shows every portrait");
  run("pfFilter('gl',1)");
  const withGlasses = run("pfList().length");
  assert.ok(withGlasses > 0 && withGlasses < all);
  assert.equal(run("pfList().every(e=>e.gl)"), true, "every listed portrait wears glasses");
  run("pfFilter('fh',1)");
  assert.equal(run("pfList().every(e=>e.gl&&e.fh)"), true, "filters combine");
  run("pfFilter('fh',1)"); assert.equal(run("pffOf().fh"), 0, "pressing a filter again clears it");
  run("pfClear()"); assert.equal(run("pfList().length"), all, "Show all restores every portrait");
  assert.match(run("pfGridH()"), /Pick for me/);
  run("pfFilter('g',0)");
  assert.equal(run("pfList().every(e=>e.g===0)"), true);
  assert.match(run("pfGridH()"), new RegExp(run("pfList().length") + " of " + all + " portraits"));
});
test("Pick for me chooses a portrait inside the filtered list and changes between presses", () => {
  const run = wiz();
  run("pfFilter('g',2)"); run("pfPickForMe()");
  const first = run("NG.app.pid");
  assert.ok(run(`pfList().some(e=>e.i===${JSON.stringify(first)})`), "picked from the filtered list");
  assert.equal(run("ngHasPortrait()"), true);
  const seen = new Set([first]);
  for (let i = 0; i < 8; i++) { run("pfPickForMe()"); seen.add(run("NG.app.pid")); assert.ok(run(`pfList().some(e=>e.i===${JSON.stringify(run("NG.app.pid"))})`)); }
  assert.ok(seen.size > 3, "successive picks differ");
});
test("Pick for me draws no game random numbers", () => {
  const a = wiz(), b = wiz();
  a("pfPickForMe();pfPickForMe()");
  assert.equal(a("rnd()"), b("rnd()"), "the seeded stream is untouched");
});
test("design switches are hidden unless Settings turns them on", () => {
  const run = wiz();
  run("ST.dsg=0"); run("Opening.select('C')");
  const off = run("Opening.screen()||''"), offStep = run("Opening.step()||''");
  assert.doesNotMatch(off + offStep, /op-switch/, "no switches by default");
  run("ST.dsg=1");
  assert.match(run("Opening.screen()||''"), /op-switch/, "Settings brings them back");
  assert.match(run("setH()"), /Opening screen designs \(preview\)/);
});
test("the review names the caucus you would join", () => {
  const run = wiz();
  run(`NG.nm="Dana";NG.pa="D"`);
  assert.match(run("sumH()"), /Caucus you would join: /);
});
