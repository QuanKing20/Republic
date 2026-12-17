"use strict";
// CH26 focused checks: evidence invariants, no silent ruleset adoption, and protected paths untouched.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.join(__dirname, "../.."), R = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch26/results.json"), "utf8"));
const BASE = R.meta.base;

test("baseline reproduction matches the frozen gate evidence", () => {
  assert.equal(R.baseline.elx, 0);
  assert.equal(R.baselineGate.node22.exitCode, 1);
  assert.equal(R.baselineGate.node26.exitCode, 0);
  assert.match(R.baselineGate.node22.error, /1 of 5 hold one/);
  assert.match(R.logs.baseline22, /holding >= 2|passive and noisy play is not ejected from every office \(1 of 5 hold one\)/);
  assert.match(R.logs.baseline26, /pass 4/);
  assert.equal(R.baseline.holdout.node22.held, 1);
  assert.equal(R.baseline.holdout.node26.held, 4);
});

test("holdout per-job outcomes and election accounting are recorded", () => {
  const exp = {
    22: { cautious: [0, 4, 1, 50], chaos: [0, 4, 4, 35], idle: [0, 2, 6, 44], statesman: [0, 6, 3, 5], grassroots: [1, 5, 1, 32] },
    26: { cautious: [1, 8, 0, 46], chaos: [1, 3, 4, 49], idle: [0, 1, 7, 48], statesman: [1, 7, 1, 16], grassroots: [1, 5, 1, 35] }
  };
  for (const node of ["node22", "node26"]) for (const r of R.baseline.holdout[node].results) {
    const e = exp[node === "node22" ? 22 : 26][r.player.split("/")[0]];
    assert.deepEqual([r.held, r.won, r.lost, r.approval], e, `${node} ${r.player}`);
    assert.equal(r.elections.length, r.won + r.lost);
    for (const el of r.elections) {
      assert.ok(el.preAppr >= 0 && el.preAppr <= 100, "approval stays a percentage");
      assert.ok(el.preShare == null || (el.preShare >= 0 && el.preShare <= 100), "pre-election share is a percentage");
      assert.ok(el.poll == null || (el.poll >= 0 && el.poll <= 100), "poll is a percentage");
      for (const [, v] of el.terms) assert.ok(Number.isFinite(v) && Math.abs(v) <= 40, "vote terms are finite and bounded");
    }
  }
});

test("preregistered new-seed matrix covers 5 strategies x 6 seeds on both runtimes", () => {
  for (const node of ["node22", "node26"]) {
    const s = R.baseline.newSeeds[node];
    assert.equal(s.jobs, 30); assert.equal(s.results.length, 30);
    assert.deepEqual(Object.keys(s.aggregate.byStrategy).sort(), ["cautious", "chaos", "grassroots", "idle", "statesman"]);
    for (const [k, o] of Object.entries(s.aggregate.byStrategy)) {
      assert.equal(o.jobs, 6, k);
      assert.equal(o.held, s.results.filter(r => r.player.startsWith(k + "/") && r.held).length, k);
    }
    assert.equal(s.aggregate.passiveNoisy.held + s.aggregate.strategic.held, s.held);
  }
  assert.equal(R.baseline.newSeeds.node22.aggregate.passiveNoisy.held, 9);
  assert.equal(R.baseline.newSeeds.node26.aggregate.passiveNoisy.held, 9);
  assert.equal(R.baseline.newSeeds.node22.aggregate.strategic.held, 11);
  assert.equal(R.baseline.newSeeds.node26.aggregate.strategic.held, 11);
});

test("key-race terms show approval, economy, partisan lean and incumbency", () => {
  const k = R.baseline.keyRaces;
  const caut22 = k.find(x => x.player.startsWith("cautious/") && x.node === 22 && x.yr === 2036);
  const caut26 = k.find(x => x.player.startsWith("cautious/") && x.node === 26 && x.yr === 2036);
  assert.ok(caut22 && caut26, "cautious OH 2036 is in both runtimes");
  assert.equal(caut22.won, false); assert.equal(caut26.won, true);
  const mood = x => (x.terms.find(t => t[0] === "Economic mood") || [0, 0])[1];
  assert.ok(mood(caut22) < 0 && mood(caut26) > 0, "2036 differs through macro mood, not approval");
  const st = k.filter(x => x.player.startsWith("statesman/") && x.node === 26 && x.won);
  assert.ok(st.some(x => x.yr === 2040 && x.terms.some(t => t[0] === "Partisan lean" && t[1] < -20)), "statesman safe-seat win records partisan lean");
});

test("ELX=1 is an explicitly flagged experimental arm, not silently adopted", () => {
  const c = R.experimentalCandidate;
  assert.equal(c.experimental, true); assert.equal(c.adopted, false);
  assert.match(c.whyNotAdopted, /not be enabled silently|experimental ruleset/i);
  assert.equal(c.holdout.node22.held, 2); assert.equal(c.holdout.node22.gatePassed, true);
  assert.equal(c.holdout.node26.held, 3); assert.equal(c.holdout.node26.gatePassed, true);
  // It still leaves passive/noisy carriers in office on the new seeds, especially on Node 26.
  assert.equal(c.newSeeds.node26.aggregate.passiveNoisy.held, R.baseline.newSeeds.node26.aggregate.passiveNoisy.held);
  for (const r of c.holdout.node22.results.concat(c.holdout.node26.results)) {
    assert.ok(r.elections.every(e => Number.isFinite(e.share) || e.share == null));
  }
});

test("default switch stays off in source and probe only sets ELX on the explicit flag", () => {
  const office = fs.readFileSync(path.join(ROOT, "src/office.js"), "utf8");
  assert.match(office, /typeof ELX!="undefined"\?ELX:0/);
  const probe = fs.readFileSync(path.join(ROOT, "tools/qa/ch26/probe.cjs"), "utf8");
  assert.match(probe, /if \(elx\) bot\.g\.run\(`var ELX=\$\{elx\}`\)/);
  assert.equal(R.experimentalCandidate.adopted, false);
});

test("no production, frozen test, QA strategy, research or workflow file changed from base", () => {
  const r = cp.spawnSync("git", ["diff", "--quiet", BASE, "--", "src", "tests", "tools/qa/play", "docs/research", ".github", "tools/career-bench.js", "tools/checkpoint.js"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, `protected paths changed from base: ${r.stderr || cp.spawnSync("git", ["diff", "--name-only", BASE, "--", "src", "tests", "tools/qa/play", "docs/research", ".github"], { cwd: ROOT, encoding: "utf8" }).stdout}`);
  const files = cp.spawnSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" }).stdout.split(/\r?\n/).filter(Boolean).map(s => s.slice(3).trim());
  const allowed = p => p.startsWith("tools/qa/ch26/") || p === "tools/qa/ch26-check.cjs" || p.startsWith("docs/ch26/") || p === "docs/CHECKPOINT.json" || p.startsWith("docs/checkpoints/");
  assert.ok(fs.existsSync(path.join(ROOT, "docs/ch26/results.json")));
  assert.ok(files.every(allowed), `unexpected changed path: ${files.filter(p => !allowed(p)).join(", ")}`);
});
