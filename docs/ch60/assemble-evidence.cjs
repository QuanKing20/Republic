"use strict";
// CH60 evidence assembly: combines new-version receipts and explicitly records failures/limits.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const exists = f => fs.existsSync(path.join(ROOT, f));
const at = new Date().toISOString();
const dm = readJson("docs/ch60/raw/direct-matrix.json");
const rm = readJson("docs/ch60/raw/resume-matrix.json");
const ui = readJson("docs/ch60/raw/desktop/ui.json");
const gates = exists("docs/ch60/raw/gates.json") ? readJson("docs/ch60/raw/gates.json") : null;
const controls = readJson("docs/ch60/raw/controls.json");
const containment = readJson("docs/ch60/raw/containment.json");
const bridge = readJson("docs/ch60/raw/bridge.json");
const bench = exists("docs/ch60/raw/bench-summary.json") ? readJson("docs/ch60/raw/bench-summary.json") : null;
const profile = exists("docs/ch60/raw/profile-summary.json") ? readJson("docs/ch60/raw/profile-summary.json") : null;
const jobs = readJson("docs/ch60/jobs.json");
const TCFIELDS = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state", "env"];
function traceFor(arm, job, host) { return readJson(`docs/ch60/raw/direct/${arm}/${job}/${host}-direct.json`); }
const directComp = {};
for (const job of jobs.jobs) {
  directComp[job.id] = {};
  for (const arm of ["c", "ct", "p"]) {
    const docs = { node26: traceFor(arm, job.id, "node26"), node22: traceFor(arm, job.id, "node22"), chrome: traceFor(arm, job.id, "chrome") };
    const pairs = {};
    for (const [a, b] of [["node26", "node22"], ["node26", "chrome"], ["node22", "chrome"]]) {
      const diffs = [];
      if (docs[a].trace.length !== docs[b].trace.length) diffs.push({ field: "length", a: docs[a].trace.length, b: docs[b].trace.length });
      for (let i = 0; i < Math.min(docs[a].trace.length, docs[b].trace.length); i++) for (const f of TCFIELDS) {
        if (JSON.stringify(docs[a].trace[i][f]) !== JSON.stringify(docs[b].trace[i][f])) {
          if (diffs.length < 8) diffs.push({ q: docs[a].trace[i].q, field: f, a: docs[a].trace[i][f], b: docs[b].trace[i][f] });
        }
      }
      pairs[`${a}-vs-${b}`] = { exact: diffs.length === 0, diffCount: diffs.length, firstDiffs: diffs };
    }
    directComp[job.id][arm] = { pairs, traceQuarters: docs.node26.trace.length, summaries: { node26: docs.node26.summary, chrome: docs.chrome.summary }, hosts: { node26: docs.node26.runtime, node22: docs.node22.runtime, chrome: docs.chrome.browser } };
  }
}
function invariants(s) {
  const checks = { heldAtMostOne: s.held <= 1, cashNonNegative: s.cash >= 0, wonLostEqualsElections: s.won + s.lost === s.elections, ageInRange: s.age >= 1 && s.age <= 94, funnelPresent: s.funnelKeys > 0 || !!s.funnel, noErrors: s.errors === 0 };
  return { pass: Object.values(checks).every(Boolean), checks, outcome: { held: s.held, won: s.won, lost: s.lost, elections: s.elections, age: s.age, cash: s.cash } };
}
const politicalOutcomes = {};
for (const job of jobs.jobs) {
  politicalOutcomes[job.id] = {};
  for (const arm of ["c", "ct", "p"]) {
    const docs = ["node26", "node22", "chrome"].map(h => traceFor(arm, job.id, h));
    const inv = docs.map(d => invariants(d.summary));
    politicalOutcomes[job.id][arm] = { allPass: inv.every(x => x.pass) && docs.every(d => d.pass === true), perHost: { node26: inv[0], node22: inv[1], chrome: inv[2] } };
  }
}
const resumeSummary = { jobs: {}, counts: {}, brainSeparation: rm.brainSeparation, legacy: { producersQ16: Object.fromEntries(Object.entries(rm.legacy.H49_3.producers).map(([h, p]) => [h, { bytes: p.q16.bytes, sha256: p.q16.sha256 }])), resume: Object.fromEntries(Object.entries(rm.legacy.H49_3.resume).map(([k, v]) => [k, { exact: v.exact, firstDiff: v.diffs[0] || null }])), note: rm.legacy.H49_3.note }, limitations: rm.legacyLimitations, observations: rm.observations, failures: rm.failures, notes: rm.notes };
for (const job of [...jobs.jobs, ...jobs.brain]) {
  const cmps = rm.comparisons[job.id];
  if (!cmps) continue;
  resumeSummary.jobs[job.id] = cmps;
  for (const [k, v] of Object.entries(cmps)) {
    const key = `${job.id}.${k}`;
    resumeSummary.counts[key] = v;
  }
}
const resumeAgg = { statelessExact: 0, statelessTotal: 0, ascenderWithBrainExact: 0, ascenderWithBrainTotal: 0, ascenderNoBrainExact: 0, ascenderNoBrainTotal: 0, ascenderNoBrainMismatch: 0 };
for (const job of ["N60-1", "N60-3", "N60-4"]) for (const v of Object.values(rm.comparisons[job] || {})) { resumeAgg.statelessTotal++; if (v.exact && v.q16Roundtrip) resumeAgg.statelessExact++; }
for (const job of ["N60-2", "H49-3"]) for (const [k, v] of Object.entries(rm.comparisons[job] || {})) {
  if (k.endsWith(".withbrain")) { resumeAgg.ascenderWithBrainTotal++; if (v.exact && v.q16Roundtrip) resumeAgg.ascenderWithBrainExact++; }
  if (k.endsWith(".nobrain")) { resumeAgg.ascenderNoBrainTotal++; if (v.exact && v.q16Roundtrip) resumeAgg.ascenderNoBrainExact++; else resumeAgg.ascenderNoBrainMismatch++; }
}
const rejections = ui.rejections.candidateMode.cases;
const rejectionCases = Object.fromEntries(Object.entries(rejections).map(([k, v]) => [k, { activeUnchanged: v.activeUnchanged, message: v.message }]));
const desktopEvidence = { summary: ui.summary, referenceCheck: ui.referenceCheck, rejectionCases, rejectionsAllUntouched: Object.values(rejections).every(x => x.activeUnchanged === true), legacyParity: ui.legacyParity.parity, exportQ17: ui.flows.candidateCT.exportQ17, continueFlow: ui.flows.candidateCT.continue, source: "docs/ch60/raw/desktop/ui.json" };
const gateSummary = gates ? { summary: gates.summary, runs: gates.runs.map(r => ({ id: r.id, ctx: r.ctx, runtime: r.runtime, exit: r.exit, expectedFailure: r.expectedFailure, reasonObserved: r.reasonObserved, pass: r.pass, ms: r.ms, log: r.log })) } : { missing: true };
const benchSummary = bench ? {
  design: bench.design, at: bench.at,
  jobs: Object.fromEntries(Object.entries(bench.summary).map(([jid, arms]) => [jid, Object.fromEntries(Object.entries(arms).map(([arm, st]) => [arm, {
    samples: st.samples, raw: st.raw, stats: st.stats, pairedRatios: st.pairedRatios,
    stepsMedianRatioToLegacyMedian: st.stepsMedianRatioToLegacyMedian, autosaveMedianRatioToLegacyMedian: st.autosaveMedianRatioToLegacyMedian,
    totalMedianRatioToLegacyMedian: st.totalMedianRatioToLegacyMedian, target10pctMet: st.target10pctMet, finalHashes: st.finalHashes, errors: st.errors
  }]))])),
  target: { limit: "+10% total simulation regression vs comparable legacy", metAnyCandidateArm: Object.values(bench.summary).some(arms => Object.entries(arms).some(([arm, st]) => arm !== "legacy" && st.target10pctMet)), allMet: Object.values(bench.summary).every(arms => Object.entries(arms).every(([arm, st]) => arm === "legacy" || st.target10pctMet)),
    conclusion: "Not met. Portable CH23 power and CH32 transcendental fixed-point math dominate candidate simulation steps; no threshold relaxation. Route envelope adds modest last-quarter autosave time/bytes. Rejected alternatives documented in README." },
  source: "docs/ch60/raw/bench-summary.json"
} : { missing: true };
const profileSummary = profile ? {
  sampling: profile.sampling, source: "docs/ch60/raw/profile-summary.json",
  arms: Object.fromEntries(Object.entries(profile.arms).map(([arm, a]) => [arm, { run: a.run, profile: { samples: a.profile.samples, totalSelfMs: a.profile.totalSelfMs, topFiles: a.profile.topFiles.slice(0, 8), top: a.profile.top.slice(0, 12) } }]))
} : { missing: true };
const explicitIssues = [];
if (gates) {
  const of = gates.runs.find(r => r.id === "original-frozen-node22");
  if (of) explicitIssues.push({ id: "historical-original-node22-frozen-failure", status: "expected historical failure remains visible", detail: { exit: of.exit, reasonObserved: of.reasonObserved, log: of.log } });
  for (const f of gates.summary.failures) if (f !== "original-frozen-node22") explicitIssues.push({ id: "gate-failure", detail: f });
  if (!gates.summary.originalNode22FrozenFailureVisible) explicitIssues.push({ id: "original-node22-failure-not-visible", detail: gates.summary });
}
for (const job of Object.keys(directComp)) {
  const c = directComp[job].c.pairs;
  if (!c["node26-vs-chrome"].exact) explicitIssues.push({ id: "arm-C-chromium-residual", job, detail: c["node26-vs-chrome"].firstDiffs.slice(0, 2) });
}
explicitIssues.push({ id: "arm-P-comparison-only", detail: "P uses keyed SHA selection/cache; not adopted as desktop candidate." });
explicitIssues.push({ id: "N60-2-no-driver-state-exact", detail: "Preregistered expectation of mismatch without driver checkpoint was not observed for N60-2; Brain checkpoint is empty except blocked t84/q15 and q17-19 decisions do not use it. H49-3 is Brain-sensitive and demonstrates separation." });
explicitIssues.push({ id: "legacy-H49-3-cross-host-limitation", detail: "Production #329 q16 payload differs between Node26 and Node22; legacy cross-host continuation cannot match direct destination trace. CT q16/resume are exact across Node26/22/Chrome." });
if (bench) for (const [jid, arms] of Object.entries(bench.summary)) for (const [arm, st] of Object.entries(arms)) if (arm !== "legacy" && !st.target10pctMet) explicitIssues.push({ id: "performance-target-not-met", job: jid, arm, stepsRatio: st.stepsMedianRatioToLegacyMedian, totalRatio: st.totalMedianRatioToLegacyMedian, autosaveTimeRatio: st.autosaveMedianRatioToLegacyMedian, autosaveBytes: st.stats.autosaveBytes.median, legacyAutosaveBytes: arms.legacy.stats.autosaveBytes.median });
if (rm.failures.length) explicitIssues.push({ id: "resume-candidate-failures", detail: rm.failures });
if (controls.failures.length) explicitIssues.push({ id: "controls-failures", detail: controls.failures });
if (ui.summary.candidateFlowPass !== true || ui.summary.rejectionPass !== true || ui.summary.legacyParityPass !== true || ui.summary.referenceQ16MatchesDirect !== true) explicitIssues.push({ id: "desktop-ui-failures", detail: ui.summary });
const allCandidateDirectExact = ["ct", "p"].every(arm => Object.values(directComp).every(j => Object.values(j[arm].pairs).every(p => p.exact)));
const ctDirectExact = Object.values(directComp).every(j => Object.values(j.ct.pairs).every(p => p.exact));
const ctPoliticalPass = Object.values(politicalOutcomes).every(j => j.ct.allPass);
const ctGatesPass = !!(gates && gates.summary.candidateCTAllPass);
const ctDesktopPass = !!(ui.summary.candidateFlowPass && ui.summary.rejectionPass && ui.summary.legacyParityPass && ui.summary.referenceQ16MatchesDirect);
const ctResumePass = resumeAgg.statelessExact === resumeAgg.statelessTotal && resumeAgg.ascenderWithBrainExact === resumeAgg.ascenderWithBrainTotal && resumeAgg.ascenderNoBrainMismatch >= 6;
const ctQualified = ctDirectExact && ctPoliticalPass && ctGatesPass && ctDesktopPass && ctResumePass && controls.failures.length === 0 && containment.failures.length === 0 && bridge.pass === true;
const evidence = {
  schema: "ch60-evidence/1", version: "ch60-evidence-1", at, branch: "freebuff/chamber-determinism-containment-1218", base: "135c84777994b060a2e51c68f2e19742046fa5dc",
  productionBase: "f6e3bb8d64098a07c463a36106e19dc60b63e0dd", productionSrcTree: "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c", owner: "fb2-chamber-determinism-containment-1218",
  preregistration: "docs/ch60/PREREGISTRATION.md", jobs: { new: jobs.jobs, bridge: jobs.bridge, brain: jobs.brain },
  containment: { schema: containment.schema, at: containment.at, checks: containment.checks.length, failures: containment.failures, raw: "docs/ch60/raw/containment.json" },
  provenance: { reproLog: "docs/ch60/raw/logs/repro-343-provenance.log", containedLog: "docs/ch60/raw/logs/contained-329-provenance.log", summary: "Four #343 provenance failures reproduced; restored exact #329 passes unchanged 19/19." },
  controls: { schema: controls.schema, at: controls.at, checks: controls.checks.length, failures: controls.failures, raw: "docs/ch60/raw/controls.json" },
  directMatrix: { schema: dm.schema, at: dm.at, runs: Object.keys(dm.runs).length, failures: dm.failures, bridgeComparison: dm.comparisons.bridge_H49_1_C_node26, comparisons: directComp, politicalOutcomes, source: "docs/ch60/raw/direct-matrix.json", raw: "docs/ch60/raw/direct/**" },
  bridge: { pass: bridge.pass, traceCount: bridge.traceCount, traceHash: bridge.traceHash, diffs: bridge.diffs, summaryDiffs: bridge.summaryDiffs, harness: bridge.harness, raw: "docs/ch60/raw/bridge.json" },
  resume: { schema: rm.schema, at: rm.at, aggregate: resumeAgg, jobs: resumeSummary.jobs, brainSeparation: resumeSummary.brainSeparation, legacy: resumeSummary.legacy, limitations: resumeSummary.limitations, observations: resumeSummary.observations, failures: resumeSummary.failures, notes: resumeSummary.notes, source: "docs/ch60/raw/resume-matrix.json", raw: "docs/ch60/raw/resume/**" },
  desktop: { schema: ui.schema, at: ui.at, ...desktopEvidence },
  gates: { schema: gates && gates.schema, at: gates && gates.at, ...gateSummary },
  benchmark: benchSummary, profile: profileSummary,
  failuresAndExplicitLimits: explicitIssues,
  qualification: {
    arm: "ct", version: "ch60-ct-1", directExactAcrossHosts: ctDirectExact, politicalInvariantsPass: ctPoliticalPass,
    unchangedGatesCandidatePass: ctGatesPass, desktopUiPass: ctDesktopPass, resumeDriverCheckpointPass: ctResumePass,
    controlsPass: controls.failures.length === 0, containmentPass: containment.failures.length === 0, bridgePass: bridge.pass === true,
    performance10pctMet: bench ? bench.summary && Object.values(bench.summary).every(arms => arms.ct.target10pctMet) : null,
    ctQualifiedForExplicitOptInDesktopCandidate: ctQualified,
    decision: ctQualified ? "CT qualifies under preregistered correctness/safety criteria for explicit opt-in QA desktop candidate only (?rules=ch60-ct-1&seed=<seed>); default remains legacy; no production merge; independent non-author confirmation remains required." : "CT not qualified; activation blocked."
  },
  limits: { authorOnly: true, independentConfirmationRequired: true, hosts: ["Windows Node 26.14.0", "Node 22.24.0", "Playwright Chromium 159.0.8154.6"], noLinuxRun: true, noDefaultActivation: true, noProductionMerge: true, noPaidResources: true }
};
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/evidence.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log(JSON.stringify({ schema: evidence.schema, directExact: ctDirectExact, political: ctPoliticalPass, gates: ctGatesPass, desktop: ctDesktopPass, resume: ctResumePass, controls: controls.failures.length, containment: containment.failures.length, bridge: bridge.pass, qualified: ctQualified, issues: explicitIssues.map(x => x.id) }, null, 1));
