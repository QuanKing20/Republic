"use strict";
// The distributed full-simulation gate is the longest check on a pull request. These tests keep its schedule honest:
// the recorded per-case durations must describe the real case inventory, the plan model must agree with the measured
// runner, more shards must lower the critical path without dropping a case, and a stale profile must be ignored rather
// than block or weaken acceptance.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process"), { createHash } = require("node:crypto");
const { readProfile, assign, wall, plan } = require("../tools/ci/plan-simulation");
const { ingest } = require("../tools/ci/ingest-simulation");
const { profileCovers, balance, caseKeys, contract } = require("../tools/qa/lab/distributed-careers");
const { plan: casePlan } = require("../tools/qa/lab/case-plan");
const ROOT = path.resolve(__dirname, "..");
const PROFILE = path.join(ROOT, "tools/ci/simulation-times-1214.json");

// Measured on run 49357142393 (tree 137ccd6c), the slowest of the four shard jobs: 18:12:21 -> 18:29:27.
const MEASURED_4_SHARD_WALL_SEC = 1025;

test("the recorded profile covers each case once and predicts the measured runner within 10%", () => {
  const p = readProfile(ROOT, "tools/ci/simulation-times-1214.json");
  const shards = assign(p, 4);
  const ids = shards.flatMap(s => s.cases).sort();
  assert.deepEqual(ids, Object.keys(p.durations).sort(), "every case is assigned exactly once");
  assert.equal(ids.length, 109);
  const model = plan(p, 4, 3);
  for (const s of shards) assert.ok(Math.abs(s.ms - shards[0].ms) / shards[0].ms < 0.01, "shards carry equal work");
  const error = Math.abs(model.criticalSec - MEASURED_4_SHARD_WALL_SEC) / MEASURED_4_SHARD_WALL_SEC;
  assert.ok(error < 0.1, `model ${model.criticalSec}s vs measured ${MEASURED_4_SHARD_WALL_SEC}s (${(error * 100).toFixed(1)}% off)`);
});

test("the full inventory is 133 cases and the older 109-case profile is partial, never enforced", t => {
  const jobs = casePlan("full", {}), ids = caseKeys(jobs);
  assert.equal(jobs.length, 133, "the full simulation inventory");
  assert.equal(new Set(ids).size, 133, "every case has its own identity");
  const profile = readProfile(ROOT, "tools/ci/simulation-times-1214.json");
  const measured = Object.keys(profile.durations);
  assert.equal(measured.length, 109, "the measured profile");
  assert.ok(measured.every(id => ids.includes(id)), "no measured case is foreign to the inventory");
  const digest = createHash("sha256").update([...ids].sort().join("\n")).digest("hex");
  assert.equal(profileCovers(profile, digest, ids), false, "the profile does not describe all 133 cases");
  const shards = balance(jobs, 6, profile.durations);
  assert.deepEqual(shards.flatMap(s => caseKeys(s.cases)).sort(), [...ids].sort(), "every case appears on exactly one shard");
  assert.ok(shards.every(s => s.cases.length > 0), "no shard is empty");

  // The runner must keep the 109 measured weights and estimate only the 24 new ladder cases. It must not discard the
  // profile, and it must never drop a case or weaken the acceptance contract.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sim-contract-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...a) => cp.execFileSync("git", a, { cwd: dir, encoding: "utf8" }).trim();
  git("init", "--initial-branch=work/fixture"); git("config", "user.email", "fixture@example.invalid"); git("config", "user.name", "Fixture"); git("config", "commit.gpgsign", "false");
  fs.writeFileSync(path.join(dir, "case.txt"), "fixture"); git("add", "."); git("commit", "-m", "fixture");
  const commit = git("rev-parse", "HEAD"), tree = git("rev-parse", "HEAD^{tree}");
  // The fixture repository is not the workflow checkout, so the inherited Actions revision does not describe it.
  // Run the contract as a hosted checkout of this exact fixture, then prove the same check still rejects a wrong
  // revision and a dirty tree.
  const hosted = (sha, fn) => {
    const saved = { GITHUB_ACTIONS: process.env.GITHUB_ACTIONS, GITHUB_SHA: process.env.GITHUB_SHA };
    process.env.GITHUB_ACTIONS = "true"; process.env.GITHUB_SHA = sha;
    try { return fn(); } finally {
      for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) delete process.env[k]; else process.env[k] = v;
      }
    }
  };
  const ctx = hosted(commit, () => contract(dir, jobs, 6, PROFILE, "77", "1"));
  assert.equal(ctx.proof.commit, commit, "the proof names the fixture revision");
  assert.equal(ctx.proof.tree, tree, "the proof names the fixture tree");
  assert.throws(() => hosted("0".repeat(40), () => contract(dir, jobs, 6, PROFILE, "77", "1")),
    /Checkout differs from workflow revision/, "a different workflow revision must fail");
  fs.writeFileSync(path.join(dir, "case.txt"), "dirty");
  assert.throws(() => hosted(commit, () => contract(dir, jobs, 6, PROFILE, "77", "1")), /clean checkout/,
    "a dirty checkout must fail");
  fs.writeFileSync(path.join(dir, "case.txt"), "fixture");
  assert.equal(ctx.proof.timing, "partial");
  assert.equal(ctx.proof.timingCases, 109);
  assert.equal(ctx.shards.flatMap(s => s.cases).length, 133);
  assert.deepEqual(ctx.shards.flatMap(s => caseKeys(s.cases)).sort(), [...ids].sort());
});

test("six shards lower the predicted critical path by at least a quarter on the same work", () => {
  const p = readProfile(ROOT, "tools/ci/simulation-times-1214.json");
  const four = plan(p, 4, 3), six = plan(p, 6, 3);
  assert.equal(four.totalSec, six.totalSec, "the same total work");
  assert.ok(six.criticalSec <= four.criticalSec * 0.75, `${six.criticalSec}s vs ${four.criticalSec}s`);
  assert.ok(six.shards.length === 6 && six.shards.every(s => s.cases > 0));
});

test("a shard never finishes before its work divided by workers or its longest case", () => {
  let seed = 20261214;
  const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let round = 0; round < 20; round++) {
    const durations = {};
    for (let i = 0; i < 12; i++) durations[("00000000000000" + i.toString(16)).slice(-16)] = 1000 + Math.floor(next() * 90000);
    const p = { durations };
    const shards = assign(p, 3);
    for (const s of shards) {
      const w = wall(s, p, 3);
      assert.ok(w >= Math.max(s.ms / 3, Math.max(...s.cases.map(k => durations[k]))) - 1, "worker model is a lower bound");
      assert.ok(w <= s.ms + 1, "one worker is never slower than the shard's whole work");
    }
  }
});

test("a timing profile that does not describe this plan is ignored, never enforced", () => {
  const p = readProfile(ROOT, "tools/ci/simulation-times-1214.json");
  const ids = Object.keys(p.durations);
  assert.equal(profileCovers(p, p.caseDigest, ids), true);
  assert.equal(profileCovers(p, "0".repeat(64), ids), false, "a different case inventory is not covered");
  assert.equal(profileCovers({ ...p, seed: 1 }, p.caseDigest, ids), false, "a different seed is not covered");
  assert.equal(profileCovers(p, p.caseDigest, ids.slice(1)), false, "a missing case is not covered");
  assert.equal(profileCovers(null, p.caseDigest, ids), false);
});

test("ingest rebuilds a profile from case artifacts and refuses a different case set", t => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "sim-ingest-"));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  const base = path.join(d, "base.json");
  const keys = ["0123456789abcdef", "fedcba9876543210"];
  fs.writeFileSync(base, JSON.stringify({ run: "1", tree: "a".repeat(40), seed: 5, caseDigest: "d".repeat(64), durations: Object.fromEntries(keys.map(k => [k, 1])) }));
  const out = path.join(d, "next.json");
  const args = { from: path.join(d, "cases"), run: "77", tree: "b".repeat(40), out, base };
  fs.mkdirSync(path.join(args.from, "shard-1/jobs"), { recursive: true });
  keys.forEach((k, i) => fs.writeFileSync(path.join(args.from, "shard-1/jobs", k + ".json"), JSON.stringify({ ok: true, wall: 1000 + i })));
  const r = ingest(args);
  assert.equal(r.cases, 2);
  const written = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.equal(written.caseDigest, "d".repeat(64), "the case inventory is unchanged, so the digest is kept");
  assert.deepEqual(written.durations, { [keys[0]]: 1000, [keys[1]]: 1001 });
  fs.rmSync(path.join(args.from, "shard-1/jobs", keys[1] + ".json"));
  assert.throws(() => ingest({ ...args, out: path.join(d, "bad.json") }), /plan changed/);
  fs.writeFileSync(path.join(args.from, "shard-1/jobs", keys[1] + ".json"), JSON.stringify({ ok: false, wall: 1 }));
  assert.throws(() => ingest({ ...args, out: path.join(d, "bad.json") }), /no measured wall time/);
});

test("the workflow's shard count is consistent everywhere and every branch gets the calibrated profile", () => {
  // The count is measured (four and six were both run on a hosted runner), so the test guards consistency rather than a
  // magic number: the matrix, the concurrency limit, both qa.js calls and the artifact rename must agree.
  const yml = fs.readFileSync(path.join(ROOT, ".github/workflows/distributed-simulation.yml"), "utf8");
  const matrix = /shard: \[([\d, ]+)\]/.exec(yml);
  assert.ok(matrix, "the matrix lists its shards");
  const shards = matrix[1].split(",").map(s => Number(s.trim()));
  assert.deepEqual(shards, shards.map((_, i) => i + 1), "the matrix is 1..n");
  const count = shards.length;
  assert.ok(count >= 2 && count <= 8, `a measured shard count: ${count}`);
  assert.match(yml, new RegExp("max-parallel: " + count));
  assert.doesNotMatch(yml, /GITHUB_HEAD_REF/, "no branch is excluded from the calibrated schedule");
  assert.equal((yml.match(new RegExp("--shards=" + count, "g")) || []).length, 2, "prepare and assembly use the same count");
  assert.equal((yml.match(/--timings=tools\/ci\/simulation-times-1214\.json/g) || []).length, 2);
  const endurance = fs.readFileSync(path.join(ROOT, ".github/workflows/alpha-endurance.yml"), "utf8");
  assert.match(endurance, /freebuff\/desktop-consolidated-1214/, "the consolidated candidate runs the endurance gate");
  const security = fs.readFileSync(path.join(ROOT, ".github/workflows/desktop-head-security.yml"), "utf8");
  assert.match(security, /work\/desktop-next-1214/, "the consolidated PR base runs the head security gate");
  assert.match(yml, new RegExp("for shard in " + Array.from({ length: count }, (_, i) => i + 1).join(" ") + "; do"));
});
