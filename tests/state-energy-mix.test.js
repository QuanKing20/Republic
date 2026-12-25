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
test("every mix is recomputed from the raw EIA values kept in the repo (Hawaii's oil rides on the gas slot)", () => {
  const fs = require("node:fs"), path = require("node:path");
  const run = runtime(ROOT);
  const rows = fs.readFileSync(path.join(ROOT, "..", "docs", "research", "data", "eia-2024-state-generation.csv"), "utf8").trim().split("\n").slice(1).map(l => l.split(","));
  assert.equal(rows.length, 50);
  for (const [st, all, cow, ng, nuc, wnd, sun, hyc] of rows) {
    let v = [cow, ng, nuc, wnd, sun, hyc].map(Number);
    const t = v.reduce((a, b) => a + b, 0);
    if (st === "HI") v = [0, Number(all) - Number(wnd) - Number(sun) - Number(hyc), 0, Number(wnd), Number(sun), Number(hyc)];
    const tt = v.reduce((a, b) => a + b, 0), got = JSON.parse(run(`JSON.stringify(EMIX.${st})`));
    v.forEach((x, i) => assert.ok(Math.abs(x / (st === "HI" ? tt : t) - got[i]) < .0015, `${st} source ${i}: ${x / t} vs ${got[i]}`));
  }
});
