"use strict";
// tools/qa/lab/assertion-census.js: counts the assertions each test really executes. It must count every kind of call, see a test that
// executes none, and never change the outcome of the test it watches.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const CENSUS = path.join(__dirname, "../tools/qa/lab/assertion-census.js"), { summarize } = require(CENSUS);

function census(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "census-")), f = path.join(dir, "sample.test.js"), out = path.join(dir, "out.jsonl"); fs.writeFileSync(f, source); fs.writeFileSync(out, "");
  const r = cp.spawnSync(process.execPath, ["--require", CENSUS, f], { env: { ...process.env, CENSUS_OUT: out, CENSUS_FILE: "sample.test.js" }, encoding: "utf8" });
  const rows = fs.readFileSync(out, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)); fs.rmSync(dir, { recursive: true, force: true }); return { rows, status: r.status, text: r.stdout + r.stderr };
}
const by = (rows, name) => rows.find(r => r.test === name);

test("every kind of assertion call is counted, in plain and strict assert, sync and async tests", () => {
  const { rows, status } = census(`
const test = require("node:test"), assert = require("node:assert"), strict = require("node:assert/strict");
test("plain", () => { assert.ok(true); assert.equal(1, 1); assert(true); assert.deepEqual([1], [1]); assert.throws(() => { throw new Error("x"); }); assert.match("ab", /a/); });
test("strict", () => { strict.equal(2, 2); strict.deepEqual({ a: 1 }, { a: 1 }); strict.notEqual(1, 2); });
test("async", async () => { await Promise.resolve(); assert.ok(1); await assert.rejects(Promise.reject(new Error("no"))); });
`);
  assert.equal(status, 0); assert.equal(by(rows, "plain").asserts, 6); assert.equal(by(rows, "strict").asserts, 3); assert.equal(by(rows, "async").asserts, 2);
});

test("a test whose assertions sit in a branch that never runs is reported with 0, an empty loop too", () => {
  const { rows, status } = census(`
const test = require("node:test"), assert = require("node:assert/strict");
test("skipped branch", () => { const helped = false; if (helped) { assert.ok(false, "never reached"); } });
test("empty loop", () => { for (const x of []) assert.ok(x); });
test("real", () => { assert.equal(1, 1); });
`);
  assert.equal(status, 0, "the zero-assertion tests pass, which is the problem"); assert.equal(by(rows, "skipped branch").asserts, 0); assert.equal(by(rows, "empty loop").asserts, 0); assert.equal(by(rows, "real").asserts, 1);
  const s = summarize({ files: 1, failedFiles: [], rows }); assert.deepEqual(s.zero, ["sample.test.js: skipped branch", "sample.test.js: empty loop"]); assert.equal(s.oneAssertion, 1);
});

test("watching a test never changes its outcome: a failing assertion still fails it and is still counted", () => {
  const { rows, status, text } = census(`
const test = require("node:test"), assert = require("node:assert/strict");
test("fails", () => { assert.equal(1, 2, "one is not two"); });
test("passes", () => { assert.equal(1, 1); });
`);
  assert.notEqual(status, 0, "the run fails because a test fails"); assert.match(text, /one is not two/); assert.equal(by(rows, "fails").asserts, 1); assert.equal(by(rows, "passes").asserts, 1);
});
