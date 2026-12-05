"use strict";
// Acceptance tests for the painted catalog integration. Deliberately red on the
// currently inspected catalog. Do not weaken these assertions to ship it.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const context = vm.createContext({});
for (const file of ["assets/portraits/index.js", "src/pface.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, {filename:file});
}
const run = expression => JSON.parse(vm.runInContext("JSON.stringify(" + expression + ")", context));
test("painted integration offers all three explicitly curated presentations", () => {
  const groups = run("PFL.reduce((a,e)=>(a[e.g]=(a[e.g]||0)+1,a),{})");
  for (const g of [0,1,2]) assert.ok(groups[g] > 0, "Missing curated presentation " + g);
});
test("neutral is a presentation, not a wildcard for feminine or masculine", () => {
  for (const g of [0,1,2]) {
    assert.equal(run("pfCompatible({g:1,sk:3},{g:"+g+",sk:[3]})"), g===1,
      "Neutral must only match verified neutral identities");
  }
});
test("every painted creator option matches the requested presentation across skin tones", () => {
  for (const g of [0,1,2]) for (let sk=0;sk<8;sk++) {
    const result=run("pfChoices({g:"+g+",sk:"+sk+",hairC:1,facial:0,glasses:0},12).map(e=>({i:e.i,g:e.g,sk:e.sk}))");
    assert.ok(result.length, "No painted choices for presentation "+g+", skin tone "+sk);
    assert.ok(result.every(e=>e.g===g && e.sk.some(t=>Math.abs(t-sk)<=1)), JSON.stringify({g,sk,result}));
  }
});
