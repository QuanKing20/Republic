"use strict";
// CH62-R1 evidence assembly: correction report and exact-performance feasibility study.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const v2 = readJson("docs/ch62/raw/bench-summary.v2.json");
const orig = readJson("docs/ch62/raw/bench-summary.json");
const r1 = readJson("docs/ch62/raw/bench-r1/bench-summary-r1.json");
const direct = readJson("docs/ch62/raw/r1/proto-direct-matrix.json");
const prof = readJson("docs/ch62/raw/r1/profile-r1.json");
const build = readJson("docs/ch62/candidate/proto/build.json");
const jobs = ["B62-1", "B62-2"], arms = ["legacy", "ct", "opt"];
const benchV2 = Object.fromEntries(jobs.map(j => [j, Object.fromEntries(arms.map(a => { const s = v2.summary[j][a]; return [a, { samples: s.samples, stepsMs: s.stats.stepsMs, totalMs: s.stats.totalMs, autosaveMs: s.stats.autosaveMs, peakRssKb: s.stats.peakRssKb, stepsRatio: s.stepsMedianRatioToLegacyMedian, totalRatio: s.totalMedianRatioToLegacyMedian, pairedSteps: s.pairedRatios.stepsMs, targetMet: s.target10pctMet, errors: s.errors, hashes: s.finalHashes }]; }))]));
const benchR1 = Object.fromEntries(jobs.map(j => [j, Object.fromEntries(["legacy", "opt", "proto"].map(a => { const s = r1.summary[j][a]; return [a, { samples: s.samples, stepsMs: s.stats.stepsMs, totalMs: s.stats.totalMs, autosaveMs: s.stats.autosaveMs, peakRssKb: s.stats.peakRssKb, stepsRatio: s.stepsMedianRatioToLegacyMedian, totalRatio: s.totalMedianRatioToLegacyMedian, pairedSteps: s.pairedRatios.stepsMs, targetMet: s.target10pctMet, errors: s.errors, hashes: s.finalHashes }]; }))]));
const ev = {
  schema: "ch62-r1-evidence/1", version: "ch62-r1-evidence-v1", at: new Date().toISOString(), branch: "freebuff/chamber-portable-performance-1218", base: "2d1406899aa97b9801c463e995545f20f102e48d", priorHead: "fa56ca67c1e05a9437678d0ebc081fe557c154a4", owner: "fb2-chamber-portable-performance-1218-r1",
  aggregationCorrection: {
    defect: "Historical docs/ch62/raw/bench-summary.json has jobs={} because run-bench.cjs initialized jobs:{} and never populated it; README ratio text read a non-existent stepRatio field and rendered '-' / NaN.",
    originalReceiptPreserved: { path: "docs/ch62/raw/bench-summary.json", jobsEmpty: Object.keys(orig.jobs).length === 0, samples: orig.samples.length, sha256: sha("docs/ch62/raw/bench-summary.json") },
    correctedReport: { path: "docs/ch62/raw/bench-summary.v2.json", schema: v2.schema, sources: v2.sources.length, sourceManifestSha256: v2.sourceManifestSha256, jobs: v2.jobs, summary: benchV2 },
    rawSamplesModified: false,
    recomputationScript: "docs/ch62/aggregate-recompute.cjs",
    regressionTests: { path: "docs/ch62/aggregate-recompute.test.cjs", log: "docs/ch62/raw/r1/aggregate-tests.log", cases: ["valid full matrix", "missing job/arm", "missing/non-finite metric", "duplicate samples", "invalid denominator", "actual raw recomputation"] },
    noBenchmarkRerunForDocumentation: true
  },
  feasibilityStudy: {
    timeboxMinutes: 35, decision: "STOP: strongest evidenced pure-JS exact prototype improves opt by ~4.8-6.2% paired median steps but remains ~1.87-1.98x legacy; target <=1.10x not met; no endless optimization.",
    profileFindings: { source: "docs/ch62/raw/profile-summary.json and docs/ch62/raw/r1/profile-r1.json", optHotspots: ["CH62_MATH cache dispatch wrapper 334.4 ms", "BigInt fast sine 308.8 ms", "twoProd 282.3 ms", "rPower wrapper 144.4 ms", "power 87.9 ms", "expParts 89.2 ms", "GC 122.1 ms"], protoHotspots: ["CH62_MATH cache dispatch wrapper 299.3 ms", "twoProd 281.6 ms", "rPower wrapper 128.6 ms", "expParts 93.1 ms", "GC 125.8 ms"], observedChange: "Replacing BigInt sine removes the 308.8 ms fast@ site; util.js sampled self time falls from 1783.0 to 1594.4 ms in the one-run profile." },
    consideredOptions: [
      { option: "guarded pure-IEEE double-double sine fast path (range |x|<=2^32, guard 2^-64, CH32 fallback)", verdict: "prototyped; exact on grid and careers; removes BigInt fast-sin hotspot; modest gain only" },
      { option: "allocation-free inline split inside exact twoProd", verdict: "prototyped; exact bitwise; no measurable hotspot reduction (V8 likely inlined split already)" },
      { option: "compiled deterministic math (WASM/native)", verdict: "not pursued; no clang/gcc/emcc/wat2wasm/wasm-ld in PATH; MSVC install has no wasm compiler path; no new dependency or spend allowed" },
      { option: "domain-specialized tables / input-specific precomputation", verdict: "rejected; 146k unique sine and 95k unique power misses in B62-1 vary broadly across inputs; input-specific tables would not generalize to untouched holdouts and would be overfit" },
      { option: "further cache/dispatch micro-optimization only", verdict: "insufficient; target requires cutting ~1.1 s from proto, while cache wrapper is only ~0.3 s and many independent exact-math sites remain" }
    ],
    prototype: { arm: "proto", version: build.routeVersion, candidate: "docs/ch62/candidate/proto", runtime: build.runtime, transforms: { prototypeTwoProd: build.transforms.prototypeTwoProd }, defaultOff: true, preservedOptAndCT: true },
    gridCheck: { log: "docs/ch62/raw/r1/proto-grid-check.log" },
    crossHostHoldouts: { source: "docs/ch62/raw/r1/proto-direct-matrix.json", comparisons: Object.keys(direct.comparisons).length, failures: direct.failures, exact: direct.failures.length === 0 && Object.values(direct.comparisons).every(c => c.exact), details: direct.comparisons },
    pairedBenchmark: { source: "docs/ch62/raw/bench-r1/bench-summary-r1.json", design: r1.design, jobs: benchR1, protoMatchesOptHashes: jobs.every(j => r1.summary[j].proto.finalHashes.length === 1 && r1.summary[j].proto.finalHashes[0] === r1.summary[j].opt.finalHashes[0]) },
    targetMet: false,
    explicitLimitOfPrototype: "Prototype was validated for direct cross-host holdouts and benchmark hash equality only; full desktop/resume/gates/long qualification was not rerun because the performance target still fails and the timebox ended. No production activation or merge."
  },
  preservedHistoricalReceipts: ["docs/ch62/raw/bench-summary.json", "docs/ch62/raw/evidence.json", "docs/ch62/raw/containment.json", "docs/ch62/raw/bench/runs/", "docs/ch62/raw/bench/warmup/"],
  limits: ["author-only Windows evidence", "Node 26.14.0 and Node 22.24.0 plus Playwright Chromium 159.0.8154.6", "no Linux/mobile/paid resources", "no independent non-author qualification yet", "no production merge"],
  noProductionMerge: true
};
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/evidence-r1.json"), JSON.stringify(ev, null, 1) + "\n");
console.log(JSON.stringify({ aggregationSources: v2.sources.length, protoDirectComparisons: Object.keys(direct.comparisons).length, protoFailures: direct.failures.length, protoTargetMet: ev.feasibilityStudy.targetMet, protoMatchesOptHashes: ev.feasibilityStudy.pairedBenchmark.protoMatchesOptHashes, report: "docs/ch62/raw/evidence-r1.json" }, null, 1));
