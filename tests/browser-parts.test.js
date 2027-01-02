"use strict";
// The hosted browser run is shared by two machines: together they must run every browser test file once, and the job everybody looks at must wait for both.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, ".."), list = (...a) => cp.execFileSync(process.execPath, [path.join(ROOT, "tools/qa/run-browser-tests.js"), "--list", ...a], { encoding: "utf8" }).trim().split("\n");
test("the two parts of the browser run hold every file exactly once", () => {
  const all = list(), a = list("--part=1/2"), b = list("--part=2/2"); assert.ok(all.length > 130); assert.deepEqual([...a, ...b].sort(), all); assert.equal(a.length + b.length, all.length);
  assert.ok(Math.abs(a.length - b.length) <= 1); assert.throws(() => cp.execFileSync(process.execPath, [path.join(ROOT, "tools/qa/run-browser-tests.js"), "--list", "--part=3/2"], { stdio: "pipe" }));
});
test("the hosted job runs both parts, the save checks, and is green only when both are", () => {
  const y = fs.readFileSync(path.join(ROOT, ".github/workflows/browser-tests.yml"), "utf8");
  assert.match(y, /part: \[1, 2\]/); assert.match(y, /run-browser-tests\.js --part=\$\{\{ matrix\.part \}\}\/2/); assert.match(y, /\n  browser-tests:\n    needs: part\n    if: always\(\)/); assert.match(y, /needs\.part\.result \}\}" = success/);
  for (const f of ["ch148-two-tab-save-review", "ch146-save-reliability", "ch146-save-performance"]) assert.ok(y.includes(f), f);
});
