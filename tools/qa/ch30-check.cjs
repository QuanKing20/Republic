"use strict";
// CH30 evidence checker: validates scorecard arithmetic, raw measurement consistency and protected-path preservation.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), cp = require("child_process"), crypto = require("crypto");
const root = path.resolve(__dirname, "../.."), J = f => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const res = J("docs/ch30/results.json"), sc = J("docs/ch30/scorecard.json");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const W = { G1: 8, G2: 7, G3: 6, S1: 6, R1: 6, R2: 5, D1: 3, D2: 2 };

test("packages match published ZIP size and SHA-256 and manifest payloads", () => {
  for (const n of ["V7", "V8"]) {
    const p = res.packages[n];
    assert.equal(p.zip.match, true, n + " zip match");
    assert.equal(p.manifest.mismatched.length, 0, n + " payload hashes");
    assert.equal(p.manifest.revisionMatch, true, n + " manifest revision");
    assert.equal(p.manifest.revisionCommitExists, true, n + " revision exists");
    assert.deepEqual(p.manifest.unrecorded, ["MANIFEST.json"], n + " unrecorded");
    assert.equal(p.manifest.nestedZips.length, 0, n + " nested zips");
    assert.equal(p.manifest.recordedHashes + 1, p.manifest.payloadFiles, n + " payload count");
  }
  assert.equal(res.packages.V7.zip.size, 36438747); assert.equal(res.packages.V7.zip.sha256, "d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e");
  assert.equal(res.packages.V8.zip.size, 38243420); assert.equal(res.packages.V8.zip.sha256, "86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488");
  assert.equal(res.packages.V7.manifest.revision, "05e6089ce4b47c0442fee91643a3963030562df1");
  assert.equal(res.packages.V8.manifest.revision, "3de1d4840793c3c0375c2f729e833a5b6eb2f183");
});

test("offline launch and save roundtrip evidence is green on both packages", () => {
  for (const n of ["V7", "V8"]) {
    const o = res.offline[n];
    assert.equal(o.ok, true, n + " offline ok");
    assert.equal(o.httpRequests.length, 0, n + " no http");
    assert.equal(o.errors.length, 0, n + " no errors");
    assert.equal(o.gallery.brokenImages.length, 0, n + " gallery");
    assert.equal(o.game.sameAfterStart, true, n + " start roundtrip");
    assert.equal(o.game.sameAfterTick, true, n + " tick roundtrip");
    assert.equal(o.game.legacyLoaded, true, n + " legacy import");
  }
});

test("inherited test totals match committed raw runs and only Node 22 holdout fails", () => {
  for (const [n, total, pass, f] of [["V7", 190, 189, "career-holdout-node22"], ["V8", 221, 220, "career-holdout-node22"]]) {
    const t = res.tests[n];
    assert.equal(t.totals.tests, total, n + " tests");
    assert.equal(t.totals.pass, pass, n + " pass");
    assert.equal(t.totals.fail, 1, n + " fail");
    assert.deepEqual(t.totals.failedFiles, [f], n + " failed files");
    assert.deepEqual(t.failed[0].notOk, ["held-back careers keep the world consistent and still move"]);
    assert.equal(t.failed[0].tail.includes("# pass 3") && t.failed[0].tail.includes("# fail 1"), true, n + " holdout 3/1");
  }
  const v8only = res.tests.V8.files.filter(x => !res.tests.V7.files.some(y => y.label === x.label));
  assert.deepEqual(v8only.map(x => x.label).sort(), ["chamber-v8", "natview", "natview-hardening", "natview-v8-a11y", "natview-v8-compat"]);
  assert(v8only.every(x => x.exit === 0), "V8-only tests pass");
});

test("preregistered natural panel identical on both builds with invariants intact", () => {
  for (const n of ["V7", "V8"]) {
    const p = res.panel[n];
    assert.equal(p.meta.jobs, 30); assert.equal(p.completed, 30); assert.equal(p.failed, 0);
    assert.equal(p.held, 20); assert.equal(p.passiveNoisyHeld, 9); assert.equal(p.passiveNoisyN, 18);
    assert.equal(p.strategicHeld, 11); assert.equal(p.strategicN, 12);
    assert.equal(p.invariantsOk, 30); assert.equal(p.distinctTrajectories, 21);
    for (const s of ["statesman", "grassroots", "cautious", "chaos", "idle"]) { assert.equal(p.by[s].crashed, 0); assert.equal(p.by[s].errors, 0); assert.equal(p.by[s].roundTripOk, 6); }
    assert.equal(p.by.idle.held, 3); assert.equal(p.by.chaos.held, 5); assert.equal(p.by.cautious.held, 1);
  }
  assert.deepEqual(res.panel.V7.by, res.panel.V8.by);
});

test("hosted exact-head workflow counts match and failures are recorded", () => {
  assert.deepEqual(res.hosted.V7.counts, { total: 13, success: 7, failure: 1, skipped: 5, running: 0 });
  assert.deepEqual(res.hosted.V8.counts, { total: 11, success: 5, failure: 1, skipped: 5, running: 0 });
  const raw = J("docs/ch30/raw/hosted.json");
  assert.equal(raw.failedRuns.V7.jobs.length, 2); assert.equal(raw.failedRuns.V8.jobs.length, 1);
  assert.match(raw.failedRuns.V7.jobs[0].failure, /lg-paper\.css/);
  assert.match(raw.failedRuns.V7.jobs[1].failure, /career-holdout\.test\.js:43/);
  assert.match(raw.failedRuns.V8.jobs[0].failure, /career-holdout\.test\.js:43/);
});

test("scorecard arithmetic, caps, coverage and delta are exact", () => {
  for (const n of ["V7", "V8"]) {
    const b = sc.builds[n]; let earned = 0, rated = 0;
    for (const id of Object.keys(W)) {
      const g = b.grades[id]; assert.equal(g.weight, W[id]); assert.equal(g.earned, g.weight * g.grade / 4); earned += g.earned; rated += g.weight;
      assert(g.grade >= 0 && g.grade <= 4 && Number.isInteger(g.grade));
      if (["G1", "G3", "R2"].includes(id)) assert(g.grade <= 2, n + " " + id + " capped");
    }
    assert.equal(b.totals.earned, earned); assert.equal(b.totals.ratedWeight, rated); assert.equal(rated, 43);
    assert.equal(b.totals.observedPercentOfRated, earned / rated * 100);
    assert.deepEqual(b.totals.possibleWholeIndexInterval, [earned, earned + 100 - rated]);
    assert.equal(b.totals.independentlyVerifiedCoverage, 0);
    assert.equal(b.categories.Gameplay.ratedWeight, 21); assert.equal(b.categories.Gameplay.earned, 12.25);
    assert.equal(b.categories.ReliabilitySecurity.ratedWeight, 11); assert.equal(b.categories.ReliabilitySecurity.earned, 7);
    assert.equal(b.categories.Distribution.complete, true);
  }
  assert.equal(sc.builds.V7.grades.D2.grade, 2); assert.equal(sc.builds.V8.grades.D2.grade, 3);
  assert.equal(sc.builds.V7.totals.earned, 27); assert.equal(sc.builds.V8.totals.earned, 27.5);
  assert.equal(sc.delta.earnedDelta, 0.5); assert.equal(sc.delta.commonRatedWeight, 43);
  assert.deepEqual(sc.delta.gradeDeltas, { G1: 0, G2: 0, G3: 0, S1: 0, R1: 0, R2: 0, D1: 0, D2: 1 });
  assert.equal(sc.delta.observedPercentOfRatedDelta, (27.5 - 27) / 43 * 100);
});

test("evidence files exist and include logs, raw data, docs and checker", () => {
  for (const f of ["docs/ch30/README.md", "docs/ch30/results.json", "docs/ch30/scorecard.json", "tools/qa/ch30/verify-package.cjs", "tools/qa/ch30/offline.cjs", "tools/qa/ch30/panel.cjs", "tools/qa/ch30/run-tests.cjs", "tools/qa/ch30/study.cjs", "tools/qa/ch30-check.cjs",
    "docs/ch30/raw/pkg-v7.json", "docs/ch30/raw/pkg-v8.json", "docs/ch30/raw/offline-v7.json", "docs/ch30/raw/offline-v8.json", "docs/ch30/raw/tests-v7.json", "docs/ch30/raw/tests-v8.json", "docs/ch30/raw/panel-v7.json", "docs/ch30/raw/panel-v8.json", "docs/ch30/raw/hosted.json",
    "docs/ch30/logs/verify-v7.log", "docs/ch30/logs/verify-v8.log", "docs/ch30/logs/verify-v7-neg.log", "docs/ch30/logs/verify-v8-neg.log", "docs/ch30/logs/holdout-node22-v7.log", "docs/ch30/logs/holdout-node22-v8.log"]) assert(fs.existsSync(path.join(root, f)), f);
  for (const f of ["docs/ch30/logs/verify-v7.log", "docs/ch30/logs/verify-v8.log"]) assert.match(fs.readFileSync(path.join(root, f), "utf8"), /hashes/);
  for (const f of ["docs/ch30/logs/verify-v7-neg.log", "docs/ch30/logs/verify-v8-neg.log"]) assert.match(fs.readFileSync(path.join(root, f), "utf8"), /AssertionError|ERR_ASSERTION|expected|actual/i);
  for (const f of ["docs/ch30/logs/holdout-node22-v7.log", "docs/ch30/logs/holdout-node22-v8.log"]) assert.match(fs.readFileSync(path.join(root, f), "utf8"), /1 of 5 hold one/);
});

test("protected paths and both frozen packages are unchanged from the base revision", () => {
  const base = "156f6d1efd98c27453448afc173e7e9ff5dcf71f";
  const changed = cp.execFileSync("git", ["diff", "--name-only", base, "--", "src", "tests", "tools/qa/play", "tools/qa/comparison-v7", "tools/qa/comparison-v8", "docs/chamber-v7", "docs/chamber-v8", "docs/research", "workflows", ".github"], { cwd: root, encoding: "utf8" }).trim();
  assert.equal(changed, "", "protected paths changed: " + changed);
  const all = cp.execFileSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" }).trim().split("\n").filter(Boolean);
  // Only CH30 new files may be untracked or modified.
  for (const line of all) { const f = line.slice(3).trim(); assert(/^(tools\/qa\/ch30\/|tools\/qa\/ch30-check\.cjs$|docs\/ch30\/)/.test(f), "unexpected file: " + f); }
  assert.equal(sha(path.join(root, "tools/qa/comparison-v7/verify.cjs")).length, 64);
});
