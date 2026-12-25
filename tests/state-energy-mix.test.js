"use strict";
// Every state opens with its real generation mix; no state gets a random one.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("all 50 states have a sourced mix that sums to one, and Vermont has no coal and no nuclear", () => {
  const run = runtime(ROOT);
  const ids = JSON.parse(run('JSON.stringify(Object.keys(EMIX))'));
  assert.equal(ids.length, 50);
  for (const id of ids) { const sum = JSON.parse(run(`EMIX.${id}.reduce((a,b)=>a+b,0)`)); assert.ok(Math.abs(sum - 1) < .01, id + " sums to " + sum); }
  const vt = JSON.parse(run("JSON.stringify(EMIX.VT)"));
  assert.equal(vt[0], 0, "Vermont coal"); assert.equal(vt[2], 0, "Vermont nuclear");
  assert.ok(vt[5] > .6, "Vermont is mostly hydro");
});
