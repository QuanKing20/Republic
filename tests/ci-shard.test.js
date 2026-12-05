"use strict";
// The duration-balanced sharding must never lose, duplicate or reorder-away a test file: the merge gate depends on it.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const S = require("../tools/ci/shard.js"), ROOT = path.resolve(__dirname, "..");

test("every test file is in exactly one shard, for any shard count", () => {
  const all = S.listFiles();
  for (const n of [1, 2, 3, 4, 5, 6, 8, 12]) { const p = S.plan(n), seen = p.shards.flatMap(s => s.files); assert.equal(p.shards.length, n); assert.equal(new Set(seen).size, seen.length, "no file twice, n=" + n); assert.deepEqual([...seen].sort(), all, "no file missing, n=" + n); }
});

test("a new, unmeasured file is still run (estimated from its size) and the plan says so", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "shard-")); fs.writeFileSync(path.join(d, "a.test.js"), "x".repeat(2000)); fs.writeFileSync(path.join(d, "b.test.js"), "x".repeat(500)); fs.writeFileSync(path.join(d, "new.test.js"), "x".repeat(4000)); fs.writeFileSync(path.join(d, "helper.js"), "x");
  const t = path.join(d, "times.json"); fs.writeFileSync(t, JSON.stringify({ files: { "a.test.js": 20, "b.test.js": 5 } }));
  const p = S.plan(2, { dir: d, timesFile: t }); assert.deepEqual(p.shards.flatMap(s => s.files).sort(), ["a.test.js", "b.test.js", "new.test.js"], "helper.js is not a test; new.test.js is included"); assert.deepEqual(p.estimated, ["new.test.js"]);
  assert.ok(p.shards.flatMap(s => s.files).includes("new.test.js"));
});

test("packing balances: longest first onto the least loaded shard, never worse than the naive position split", () => {
  const files = Array.from({ length: 20 }, (_, i) => "f" + String(i).padStart(2, "0")), cost = Object.fromEntries(files.map((f, i) => [f, i === 0 ? 100 : 1 + (i * 7) % 11]));
  const naive = n => Math.max(...Array.from({ length: n }, (_, k) => files.filter((_, i) => i % n === k).reduce((a, f) => a + cost[f], 0)));
  for (const n of [2, 3, 4]) { const w = Math.max(...S.pack(files, cost, n, 1).map(s => s.sec)); assert.ok(w <= naive(n), `n=${n}: ${w} <= ${naive(n)}`); }
  assert.equal(Math.max(...S.pack(files, cost, 4, 3).map(s => s.wall)) >= 100, true, "the biggest file is a floor");
  assert.deepEqual(S.pack(files, cost, 4, 3).map(s => s.files), S.pack([...files].reverse(), cost, 4, 3).map(s => s.files), "same plan for any input order");
});

test("the real plan is deterministic and `files` prints exactly the planned files, relative to the repository", () => {
  const a = cp.execFileSync(process.execPath, ["tools/ci/shard.js", "files", "--shard=2", "--of=4"], { cwd: ROOT, encoding: "utf8" }).trim().split("\n"), b = S.plan(4).shards.find(s => s.index === 2).files.map(f => "tests/" + f);
  assert.deepEqual(a, b); for (const f of a) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  const v = cp.spawnSync(process.execPath, ["tools/ci/shard.js", "verify", "--of=4"], { cwd: ROOT, encoding: "utf8" }); assert.equal(v.status, 0, v.stderr);
});

test("no single test file dominates the suite: the largest recorded file is under a quarter of the total work", () => {
  const p = S.plan(4), big = Math.max(...p.shards.map(s => s.big)); assert.ok(big < p.total / 4, `largest file is ${big.toFixed(0)} s of ${p.total.toFixed(0)} s: split it so the shards can balance`);
});
