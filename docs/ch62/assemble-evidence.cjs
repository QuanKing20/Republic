"use strict";
// CH62 evidence assembly from new-version receipts; never rewrites CH60/CH49 evidence.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const exists = f => fs.existsSync(path.join(ROOT, f));
const at = new Date().toISOString();
const direct = readJson("docs/ch62/raw/direct-matrix.json");
const resume = readJson("docs/ch62/raw/resume-matrix.json");
const controls = readJson("docs/ch62/raw/controls.json");
const desktop = readJson("docs/ch62/raw/desktop/ui.json");
const gates = readJson("docs/ch62/raw/gates.json");
const long = readJson("docs/ch62/raw/long-career.json");
const bench = readJson("docs/ch62/raw/bench-summary.json");
const profile = readJson("docs/ch62/raw/profile-summary.json");
const holdout22 = exists("docs/ch62/raw/holdout-node22.json") ? readJson("docs/ch62/raw/holdout-node22.json") : null;
const holdout26 = exists("docs/ch62/raw/holdout-node26.json") ? readJson("docs/ch62/raw/holdout-node26.json") : null;
const directComparisons = Object.entries(direct.comparisons).map(([k, v]) => ({ id: k, exact: v.exact, ref: v.ref, diffCount: v.diffCount, refSource: v.refSource || null }));
const directPass = directComparisons.length > 0 && directComparisons.every(x => x.exact);
const politicalPass = Object.values(direct.political).every(x => x.pass);
const resumeEntries = Object.entries(resume.resumes).flatMap(([job, pairs]) => Object.entries(pairs).map(([pair, v]) => ({ job, pair, exact: v.exact, q16RoundtripExact: v.q16RoundtripExact, diffCount: v.diffCount })));
const resumePass = resumeEntries.length === 12 && resumeEntries.every(x => x.exact && x.q16RoundtripExact) && resume.failures.length === 0;
const prodChecks = Object.values(resume.producers).flatMap(h => Object.values(h));
const producerPass = prodChecks.length === 6 && prodChecks.every(x => x.matchesDirectQ16 && x.noBrainFieldsInSave);
const rejectionCases = desktop.rejections.candidateMode.cases || {};
const desktopPass = desktop.summary.candidateFlowPass === true && desktop.summary.rejectionPass === true && desktop.summary.legacyParityPass === true && desktop.summary.referenceQ16MatchesDirect === true;
const gatesPass = gates.summary.fail === 0 && gates.summary.candidateOptAllPass === true && gates.summary.originalNode22FrozenFailureVisible === true;
const longPass = long.failures.length === 0 && Object.values(long.comparisons).every(c => c.exact);
const benchSummary = {};
for (const [jid, arms] of Object.entries(bench.summary)) {
  benchSummary[jid] = {};
  for (const [arm, st] of Object.entries(arms)) {
    benchSummary[jid][arm] = {
      samples: st.samples, raw: st.raw, stats: st.stats, pairedRatios: st.pairedRatios,
      stepsMedianRatioToLegacyMedian: st.stepsMedianRatioToLegacyMedian,
      autosaveMedianRatioToLegacyMedian: st.autosaveMedianRatioToLegacyMedian,
      totalMedianRatioToLegacyMedian: st.totalMedianRatioToLegacyMedian,
      peakRssMedianKb: st.stats.peakRssKb ? st.stats.peakRssKb.median : null,
      target10pctMet: st.target10pctMet, finalHashes: st.finalHashes, errors: st.errors
    };
  }
}
const targetOptMet = Object.values(bench.summary).every(arms => arms.opt.target10pctMet);
const issues = [];
if (!directPass) issues.push({ id: "direct-matrix-failures", failures: direct.failures });
if (!politicalPass) issues.push({ id: "political-structural-invariant-failure", political: direct.political });
if (!resumePass) issues.push({ id: "resume-failures", failures: resume.failures });
if (!producerPass) issues.push({ id: "producer-failures", producers: resume.producers });
if (!desktopPass) issues.push({ id: "desktop-ui-failures", summary: desktop.summary });
if (!gatesPass) issues.push({ id: "gate-failures", summary: gates.summary });
if (!longPass) issues.push({ id: "long-career-failures", failures: long.failures });
if (controls.failures.length) issues.push({ id: "controls-failures", failures: controls.failures });
if (!targetOptMet) issues.push({ id: "performance-target-not-met", target: "<=+10% step and total regression vs legacy", jobs: Object.fromEntries(Object.entries(bench.summary).map(([j, a]) => [j, { optStepsRatio: a.opt.stepsMedianRatioToLegacyMedian, optTotalRatio: a.opt.totalMedianRatioToLegacyMedian, ctStepsRatio: a.ct.stepsMedianRatioToLegacyMedian, ctTotalRatio: a.ct.totalMedianRatioToLegacyMedian }])) });
issues.push({ id: "independent-qualification-required", detail: "Author-only Windows evidence; no production activation or merge." });
const evidence = {
  schema: "ch62-evidence/1", version: "ch62-evidence-1", at, branch: "freebuff/chamber-portable-performance-1218", base: "2d1406899aa97b9801c463e995545f20f102e48d",
  productionBase: "f6e3bb8d64098a07c463a36106e19dc60b63e0dd", productionSrcTree: "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c", owner: "fb2-chamber-portable-performance-1218",
  preregistration: "docs/ch62/PREREGISTRATION.md",
  candidates: { ctReference: { version: "ch60-ct-1", source: "docs/ch60/candidate/ct (unchanged)" }, optimized: { version: "ch62-opt-1", build: "docs/ch62/candidate/opt/build.json", runtime: "docs/ch62/runtime/fast-sin.cjs, docs/ch62/runtime/opt-cache.cjs" } },
  controls: { checks: controls.checks.length, failures: controls.failures, raw: "docs/ch62/raw/controls.json" },
  directMatrix: { source: "docs/ch62/raw/direct-matrix.json", comparisons: directComparisons, comparisonsPass: directPass, politicalPass, political: direct.political, failures: direct.failures },
  resume: { source: "docs/ch62/raw/resume-matrix.json", producers: resume.producers, producerPass, resumes: resumeEntries, resumePass, saveTopKeys: resume.saveTopKeys, failures: resume.failures },
  desktop: { source: "docs/ch62/raw/desktop/ui.json", summary: desktop.summary, referenceCheck: desktop.referenceCheck, rejectionCases: Object.fromEntries(Object.entries(rejectionCases).map(([k, v]) => [k, { activeUnchanged: v.activeUnchanged, message: v.message }])), legacyParity: desktop.legacyParity.parity, continueFlow: desktop.flows.candidateOPT && desktop.flows.candidateOPT.continue, exportQ17: desktop.flows.candidateOPT && desktop.flows.candidateOPT.exportQ17 },
  gates: { source: "docs/ch62/raw/gates.json", summary: gates.summary, runs: gates.runs.map(r => ({ id: r.id, ctx: r.ctx, runtime: r.runtime, exit: r.exit, expectedFailure: r.expectedFailure, reasonObserved: r.reasonObserved, pass: r.pass, ms: r.ms, log: r.log })) },
  longCareer: { source: "docs/ch62/raw/long-career.json", job: long.job, comparisons: long.comparisons, runs: long.runs, cacheBounds: long.cacheBounds, failures: long.failures },
  benchmark: { source: "docs/ch62/raw/bench-summary.json", design: bench.design, jobs: benchSummary, target: { limit: "<=+10% steps and total vs comparable legacy", optAllMet: targetOptMet } },
  profile: { source: "docs/ch62/raw/profile-summary.json", sampling: profile.sampling, job: profile.job, arms: Object.fromEntries(Object.entries(profile.arms).map(([arm, a]) => [arm, { run: a.run, samples: a.profile.samples, totalSelfMs: a.profile.totalSelfMs, topFiles: a.profile.topFiles.slice(0, 8), top: a.profile.top.slice(0, 15) }])) },
  inheritedHoldout: {
    sourceTest: "tests/career-holdout.test.js (unchanged)",
    node22: holdout22, node26: holdout26,
    observation: holdout22 && holdout26 ? { node22Holding: holdout22.holding, node26Holding: holdout26.holding, node22Won: holdout22.wonTotal, node26Won: holdout26.wonTotal } : null,
    minimalRootCause: "Production #329 calls host-native Math transcendentals; Node 22.24.0 and Node 26.14.0 produce different last-bit/host results on the same seeded holdout career, cascading through election/world decisions. In the unchanged frozen holdout on Node22 only 1/5 careers hold office (test fails at the >=2 holding assertion); Node26 has 4/5 and passes. Candidate CT/opt portable math removes the host dependence and passes unchanged holdout on both runtimes. Production political outcomes were not tuned and the test was not rewritten; route to political correctness lane.",
    routedTo: "political correctness lane"
  },
  rejectedVariants: [
    "CH60 P-style keyed SHA selection/cache: changes selection semantics and still far above target.",
    "CH60 CH33 Map cache limit 4,096: clear-on-full loses locality; insufficient capacity.",
    "CH33 cache alone in CT: insufficient and would change arm definition; current opt uses bounded exact-key caches with larger fixed capacities.",
    "Fixed Float64Array open-addressed hash cache: slower on this Node host than Map due hashing/probing overhead, despite same hit rates; rejected.",
    "Approximate/native Math fast paths or tolerance guards: prohibited; only exact-guarded 128-bit sine with CH32 fallback is retained.",
    "Optimizing route serialization alone: overhead is small relative to simulation math."
  ],
  failuresAndExplicitLimits: issues,
  qualification: {
    correctnessAndContinuationPass: directPass && politicalPass && resumePass && producerPass && desktopPass && gatesPass && longPass && controls.failures.length === 0,
    performanceTargetMet: targetOptMet,
    decision: (directPass && politicalPass && resumePass && producerPass && desktopPass && gatesPass && longPass && controls.failures.length === 0) ? "Optimized candidate ch62-opt-1 is exact and passes continuation/desktop/gate controls, but the <=+10% performance target is NOT met; no production activation or merge. Independent non-author qualification remains mandatory." : "Qualification failed; see failures.",
    independentQualification: "mandatory, not yet provided", noProductionMerge: true, noDefaultActivation: true
  },
  limits: { authorOnly: true, hosts: ["Windows Node 26.14.0", "Node 22.24.0", "Playwright Chromium 159.0.8154.6"], noLinuxRun: true, noPaidResources: true, noMobile: true }
};
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/evidence.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log(JSON.stringify({ direct: directPass, political: politicalPass, producer: producerPass, resume: resumePass, desktop: desktopPass, gates: gatesPass, long: longPass, controls: controls.failures.length, performanceTarget: targetOptMet, issues: issues.map(x => x.id) }, null, 1));
