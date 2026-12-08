"use strict";

const fs = require("node:fs");
const { isDeepStrictEqual } = require("node:util");
const { createHash } = require("node:crypto");

const BASELINE = {
  commit:"cd9729c66fa3351b4e60458741bea70470156bed",tree:"e1eb4e59fd7aea50be9ce917b4231d0c215f1b12",
  job:147049776972,seconds:4372,node:"v22.23.5",seed:20261204,cases:109
};
const commit = /^[a-f0-9]{40}$/;
const sha = s => createHash("sha256").update(s).digest("hex");

function omitTrialTime(metrics) {
  return Object.fromEntries(Object.entries(metrics ?? {}).map(([name,row]) => {
    if (!Object.hasOwn(row.plan ?? {}, "trialMs")) return [name,row];
    const {trialMs,...plan} = row.plan;
    if (!Number.isFinite(trialMs) || trialMs < 0) throw Error("Invalid planner trial timing");
    return [name,{...row,plan}];
  }));
}
function compare(baseline,pilot,proof,jobSeconds) {
  if (baseline?.provenance?.commit!==BASELINE.commit || baseline.provenance.dirty!==0 ||
      pilot?.provenance?.commit!==proof?.commit || pilot.provenance.dirty!==0 || !commit.test(proof.commit) ||
      !commit.test(proof.tree) || baseline.mode!=="full" || pilot.mode!=="full" ||
      proof.seed!==BASELINE.seed || proof.node!==BASELINE.node || proof.cases!==BASELINE.cases ||
      !/^[a-f0-9]{64}$/.test(proof.caseDigest) || !Number.isSafeInteger(jobSeconds) || jobSeconds<=0 ||
      baseline.provenance.gameHash!==pilot.provenance.gameHash ||
      !Number.isFinite(baseline.timings?.["careers and scenarios"]) ||
      !isDeepStrictEqual(Object.keys(baseline.timings).sort(),Object.keys(pilot.timings ?? {}).sort()) ||
      Object.keys(baseline.metrics ?? {}).length!==104 ||
      !isDeepStrictEqual(omitTrialTime(baseline.metrics),omitTrialTime(pilot.metrics)) || !isDeepStrictEqual(baseline.coverage,pilot.coverage) ||
      !isDeepStrictEqual(baseline.summary,pilot.summary) || !isDeepStrictEqual(baseline.findings,pilot.findings) ||
      !isDeepStrictEqual(baseline.fixes,pilot.fixes) || !isDeepStrictEqual(baseline.funnel,pilot.funnel) || !isDeepStrictEqual(baseline.table,pilot.table)) {
    throw Error("Results are incomplete or differ in provenance, stage coverage, career metrics, or findings");
  }
  return {schema:1,baseline:BASELINE,pilot:{commit:proof.commit,tree:proof.tree,run:proof.run,attempt:proof.attempt,
    cases:proof.cases,caseDigest:proof.caseDigest,wallSeconds:jobSeconds,assemblyStagesSeconds:pilot.timings},
    comparison:{coverage:"equal",careerMetricsDigest:sha(JSON.stringify(omitTrialTime(pilot.metrics))),excludedTimingField:"metrics[career].plan.trialMs",findingCount:pilot.findings.length,
      observedWallReductionSeconds:BASELINE.seconds-jobSeconds,below25Minutes:jobSeconds<1500}};
}
if (require.main===module) {
  const [baseline,pilot,proof,seconds] = process.argv.slice(2);
  try {
    const read = f => JSON.parse(fs.readFileSync(f,"utf8").replace(/^\uFEFF/,""));
    console.log(JSON.stringify(compare(read(baseline),read(pilot),read(proof),Number(seconds)),null,2));
  } catch (e) { console.error(e.message); process.exitCode=1; }
}
module.exports = {compare,BASELINE};
