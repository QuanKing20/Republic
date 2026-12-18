"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const agg = require("./aggregate-recompute.cjs");
const mk = (arm, round, sweep) => ({ job: "B62-1", arm, round, sweep, mode: arm === "legacy" ? "legacy" : "candidate", version: arm === "legacy" ? undefined : arm === "ct" ? "ch60-ct-1" : "ch62-opt-1", stepsMs: arm === "legacy" ? 100 : 150, observerMs: 1, loadMs: 1, plainMs: 1, autosaveMs: 1, routePersistMs: 1, totalMs: arm === "legacy" ? 100 : 150, peakRssKb: 100, sizes: { plainBytes: 1, autosaveBytes: 1, routePersistBytes: 1 }, errors: 0, finalPlainSha256: "a".repeat(64) });
const full = () => { const out = []; for (let r = 1; r <= 3; r++) for (let s = 1; s <= 2; s++) for (const a of ["legacy", "ct", "opt"]) out.push(mk(a, r, s)); return out; };
test("valid full matrix returns 6 samples per arm and exact paired ratios", () => {
  const g = agg.validateSamples(full(), ["B62-1"]);
  assert.equal(g["B62-1"].legacy.length, 6);
  assert.equal(g["B62-1"].opt.length, 6);
  assert.equal(agg.pairedRatio(g, "B62-1", "opt", "stepsMs").median, 1.5);
});
test("rejects missing job and missing arm", () => {
  const noJob = full().filter(x => x.round !== 3);
  assert.throws(() => agg.validateSamples(noJob, ["B62-1"]), /MISSING_SAMPLES/);
  const noArm = full().filter(x => x.arm !== "opt");
  assert.throws(() => agg.validateSamples(noArm, ["B62-1"]), /MISSING_ARM/);
  assert.throws(() => agg.validateSamples(full(), []), /MISSING_JOBS/);
  assert.throws(() => agg.validateSamples(full(), ["B62-1"], []), /MISSING_ARMS/);
});
test("rejects missing and non-finite metrics", () => {
  const a = full(); delete a[0].stepsMs;
  assert.throws(() => agg.validateSamples(a, ["B62-1"]), /INVALID_METRIC/);
  const b = full(); b[1].peakRssKb = Infinity;
  assert.throws(() => agg.validateSamples(b, ["B62-1"]), /INVALID_METRIC/);
  const c = full(); c[2].sizes.autosaveBytes = NaN;
  assert.throws(() => agg.validateSamples(c, ["B62-1"]), /INVALID_METRIC/);
});
test("rejects duplicate samples", () => {
  const dup = full(); dup.push({ ...dup[0] });
  assert.throws(() => agg.validateSamples(dup, ["B62-1"]), /DUPLICATE_SAMPLE/);
});
test("rejects invalid legacy denominator", () => {
  for (const bad of [0, -1]) {
    const g = full();
    g.find(x => x.arm === "legacy" && x.round === 1 && x.sweep === 1).stepsMs = bad;
    const grouped = agg.validateSamples(g.map(x => ({ ...x })), ["B62-1"]);
    assert.throws(() => agg.pairedRatio(grouped, "B62-1", "opt", "stepsMs"), /INVALID_DENOMINATOR/);
  }
  for (const bad of [Infinity, NaN]) {
    const g = full();
    g.find(x => x.arm === "legacy" && x.round === 1 && x.sweep === 1).stepsMs = bad;
    assert.throws(() => agg.validateSamples(g, ["B62-1"]), /INVALID_METRIC/);
  }
});
test("actual raw recomputation has populated jobs and finite README-facing values", () => {
  const r = agg.recomputeFromRaw();
  assert.deepEqual(Object.keys(r.jobs).sort(), ["B62-1", "B62-2"]);
  assert.equal(r.sources.length, 36);
  for (const job of ["B62-1", "B62-2"]) for (const arm of ["legacy", "ct", "opt"]) {
    const s = r.summary[job][arm];
    assert.equal(s.samples, 6);
    assert.ok(Number.isFinite(s.stats.stepsMs.median) && Number.isFinite(s.stats.stepsMs.p95));
    assert.ok(Number.isFinite(s.stepsMedianRatioToLegacyMedian) && Number.isFinite(s.totalMedianRatioToLegacyMedian));
    assert.ok(s.target10pctMet === (s.stepsMedianRatioToLegacyMedian <= 1.1 && s.totalMedianRatioToLegacyMedian <= 1.1));
  }
  assert.equal(r.summary["B62-1"].opt.stepsMedianRatioToLegacyMedian, 1.9038);
  assert.equal(r.summary["B62-2"].opt.stepsMedianRatioToLegacyMedian, 1.9667);
});
