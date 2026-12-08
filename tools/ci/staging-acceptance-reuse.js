"use strict";

const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { readZip, entryData } = require("../qa/package-acceptance");

const REPO = "QuanKing20/Republic";
const { isDeepStrictEqual } = require("node:util");
const STAGING = "chatgpt/next-acceptance-validation";
const WORKFLOW = ".github/workflows/next-acceptance-validation.yml";
const WORKFLOW_ID = 443656252;
const REVIEWED_INPUTS = "55e7effd481f6506993b7b33bd24bfc9ed3845bd";
// The staging workflow invokes this script only in independent-visual.
const SCREENSHOT_TOOL = "tools/qa/screen-shots.js";
const SHA = /^[a-f0-9]{40}$/;
const NODE = "v22.23.5";
const PLAYWRIGHT = "1.65.2";
const CHROMIUM = "159.0.8154.6";
const CASES = 109;
const CAREERS = 104;
const SEED = 20261204;
const JOBS = ["combined-full", "combined-gui",
  ...Array.from({ length: 8 }, (_, index) => "combined-cases (" + (index + 1) + ")")];
const HASH = /^[a-f0-9]{64}$/;
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

function git(cwd, ...args) {
  return execFileSync("git", ["--no-replace-objects", ...args], {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  });
}

function compareInputs(cwd, source, target) {
  if (!SHA.test(source) || !SHA.test(target)) throw Error("Two exact commit SHAs are required");
  const tree = commit => git(cwd, "rev-parse", "--verify", commit + "^{tree}").trim();
  const sourceTree = tree(source);
  const targetTree = tree(target);
  git(cwd, "merge-base", "--is-ancestor", source, target);
  const changed = git(cwd, "diff", "--name-only", "--no-renames", "--no-ext-diff", "--no-textconv", "-z", source, target)
    .split("\0").filter(Boolean);
  if (changed.length && (changed.length !== 1 || changed[0] !== SCREENSHOT_TOOL)) {
    throw Error("Combined-full dependencies changed");
  }
  if (changed.length) {
    for (const commit of [source, target]) {
      const entry = git(cwd, "ls-tree", "--full-tree", commit, "--", SCREENSHOT_TOOL);
      if (!entry.startsWith("100644 blob ")) throw Error("Screenshot tool must remain a regular tracked file");
    }
  }
  return { source, target, sourceTree, targetTree, changed };
}

function validateRun(run, id, source) {
  if (run.id !== id || run.repository?.full_name !== REPO || run.head_repository?.full_name !== REPO ||
      !Number.isSafeInteger(run.repository.id) || run.repository.id < 1 || run.head_repository.id !== run.repository.id ||
      run.workflow_id !== WORKFLOW_ID || run.event !== "push" || run.path !== WORKFLOW || run.head_branch !== STAGING ||
      run.head_sha !== source || run.status !== "completed" || run.conclusion !== "success" ||
      !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1) {
    throw Error("Expected a successful bounded staging run on the exact source commit");
  }
}

function validateJobs(jobs, run) {
  for (const name of JOBS) {
    const matches = jobs.filter(job => job.name === name);
    if (matches.length !== 1 || matches[0].run_id !== run.id || matches[0].run_attempt !== run.run_attempt ||
        matches[0].head_sha !== run.head_sha || matches[0].status !== "completed" ||
        matches[0].conclusion !== "success") throw Error("Missing successful same-attempt job: " + name);
  }
}

function validateArtifact(artifacts, run, now) {
  const named = artifacts.filter(artifact => artifact.name === "acceptance-full-evidence");
  if (named.length !== 1) throw Error("Expected one combined acceptance artifact");
  const [artifact] = named;
  const origin = artifact.workflow_run;
  if (artifact.expired !== false || !(Date.parse(artifact.expires_at) > now) ||
      !Number.isSafeInteger(artifact.id) || artifact.id < 1 ||
      !Number.isSafeInteger(artifact.size_in_bytes) || artifact.size_in_bytes < 1 ||
      origin?.id !== run.id || origin.head_sha !== run.head_sha || origin.head_branch !== STAGING ||
      origin.repository_id !== run.repository.id || origin.head_repository_id !== run.repository.id ||
      !/^sha256:[a-f0-9]{64}$/.test(artifact.digest || "")) {
    throw Error("Combined acceptance artifact is stale or has incomplete provenance");
  }
  return artifact;
}

function verifyArchive(bytes, run, tree) {
  const entries = new Map();
  for (const entry of readZip(bytes)) {
    if (entries.has(entry.name)) throw Error("Duplicate entry in the acceptance archive");
    entries.set(entry.name, entry);
  }
  const file = name => {
    const entry = entries.get(name);
    if (!entry || entry.size > 8 * 1024 * 1024) throw Error("Missing or oversized acceptance entry: " + name);
    return entryData(bytes, entry);
  };
  const json = name => JSON.parse(file(name).toString("utf8"));
  const report = json("report.json");
  const simulation = json("simulation-report.json");
  const distributed = json("distributed-proof.json");
  const graphical = json("gui.json");
  const combined = report.combined;
  const sameRun = record => record?.commit === run.head_sha && record.tree === tree &&
    record.run === String(run.id) && record.attempt === String(run.run_attempt) && record.node === NODE;
  const sameReport = record => record.mode === "full" && record.provenance?.commit === run.head_sha &&
    record.provenance?.machine?.node === NODE && record.provenance.dirty === 0 &&
    record.provenance.gameHash === combined.gameHash && record.provenance.qaHash === combined.qaHash &&
    record.provenance.command?.split(" ").includes("--prop-seed=" + SEED);
  if (!sameRun(combined) || !sameRun(distributed) || !sameRun(graphical.provenance) ||
      !sameReport(report) || !sameReport(simulation) || combined.workflowCommit !== run.head_sha ||
      !isDeepStrictEqual(combined.graphicalProvenance, graphical.provenance) ||
      !Array.isArray(graphical.result?.findings) ||
      ![combined.gameHash, combined.qaHash].every(hash => /^[a-f0-9]{16}$/.test(hash)) ||
      graphical.provenance.gameHash !== combined.gameHash || graphical.provenance.qaHash !== combined.qaHash ||
      graphical.provenance.playwright !== PLAYWRIGHT || graphical.provenance.chromium !== CHROMIUM ||
      combined.cases !== CASES || combined.shards !== 8 || distributed.cases !== CASES ||
      distributed.count !== 8 || distributed.seed !== SEED || Object.keys(report.metrics ?? {}).length !== CAREERS ||
      ![distributed.caseDigest, distributed.planDigest, distributed.timingDigest].every(hash => /^[a-f0-9]{64}$/.test(hash))) {
    throw Error("Archive contents do not match the reviewed source run and toolchain");
  }
  const linked = { "simulation-report.json": combined.simulationReportSha256,
    "distributed-proof.json": combined.simulationProofSha256, "gui.json": combined.graphicalEvidenceSha256 };
  for (const [name, digest] of Object.entries(linked)) {
    if (sha256(file(name)) !== digest) throw Error("Linked acceptance content changed: " + name);
  }
  const { cases, durations, ...contract } = distributed;
  const ids = Object.keys(durations ?? {}).sort();
  const storedCases = [...entries.keys()].filter(name => /^jobs\/[a-f0-9]{16}\.json$/.test(name)).sort();
  if (distributed.schema !== 1 || ids.length !== CASES ||
      !isDeepStrictEqual(storedCases, ids.map(id => "jobs/" + id + ".json")) ||
      sha256(ids.join("\n")) !== distributed.caseDigest) {
    throw Error("Archive case inventory digest or membership mismatch");
  }
  const stamp = sha256(JSON.stringify(contract));
  for (const id of ids) {
    const row = json("jobs/" + id + ".json");
    const caseId = row.job && createHash("sha1").update(JSON.stringify(row.job)).digest("hex").slice(0, 16);
    if (caseId !== id || row.stamp !== stamp || row.ok !== true ||
        !Number.isSafeInteger(row.wall) || row.wall < 1 || row.wall !== durations[id] ||
        !Array.isArray(row.res?.findings)) throw Error("Invalid archived case result: " + id);
  }
  const screenshotNames = [...new Set(graphical.result.findings.map(finding => finding.screenshot).filter(Boolean))].sort();
  if (screenshotNames.some(name => typeof name !== "string" || !/^screens\/[a-zA-Z0-9-]+\.png$/.test(name))) {
    throw Error("Unexpected graphical screenshot path");
  }
  const screenshots = Object.fromEntries(screenshotNames.map(name => [name, sha256(file(name))]));
  const archivedScreenshots = [...entries.keys()].filter(name => name.startsWith("screens/") && !name.endsWith("/")).sort();
  if (!isDeepStrictEqual(screenshots, graphical.screenshots) || !isDeepStrictEqual(screenshotNames, archivedScreenshots)) {
    throw Error("Graphical screenshot proof mismatch");
  }
  const environment = entries.has("environment.json") ? json("environment.json") : null;
  return { gitTree: tree, gameHash: combined.gameHash, qaHash: combined.qaHash,
    node: NODE, playwright: PLAYWRIGHT, chromium: CHROMIUM, seed: SEED, cases,
    caseDigest: distributed.caseDigest, planDigest: distributed.planDigest, environment };
}

// A matching tool version is insufficient. Require job-scoped observations from
// the authenticated archives, including the resolved system and tool bytes.
function validateEnvironment(environment, identity) {
  if (environment?.schema !== 1 || environment.commit !== identity.commit ||
      environment.tree !== identity.tree || environment.run !== identity.run ||
      environment.attempt !== identity.attempt ||
      !isDeepStrictEqual(Object.keys(environment.jobs ?? {}).sort(), JOBS.slice().sort())) {
    throw Error("Missing exact hosted environment provenance");
  }
  for (const [name, job] of Object.entries(environment.jobs)) {
    const browser = name === "combined-gui";
    if (!job || job.os !== "Linux" || job.arch !== "X64" ||
        !/^ubuntu(?:22|24|26)$/.test(job.imageOS ?? "") ||
        !/^\d{8}\.\d+\.\d+$/.test(job.imageVersion ?? "") ||
        typeof job.kernel !== "string" || !/^[\w.-]+$/.test(job.kernel) ||
        !HASH.test(job.nodeDigest ?? "") || !HASH.test(job.systemDigest ?? "") ||
        (browser && (!HASH.test(job.browserDigest ?? "") || !HASH.test(job.playwrightDigest ?? ""))) ||
        (!browser && (job.browserDigest !== undefined || job.playwrightDigest !== undefined))) {
      throw Error("Incomplete runner or resolved dependency evidence: " + name);
    }
  }
  return environment.jobs;
}

function environmentMatch(donor, target, donorIdentity, targetIdentity) {
  const sourceJobs = validateEnvironment(donor, donorIdentity);
  const targetJobs = validateEnvironment(target, targetIdentity);
  if (!isDeepStrictEqual(sourceJobs, targetJobs)) throw Error("Hosted environments differ");
}

function hostedEvidence(revision, tree, runId, request, now) {
  if (!/^[1-9]\d*$/.test(runId) || !Number.isSafeInteger(Number(runId))) throw Error("A numeric Actions run ID is required");
  const runPath = "actions/runs/" + runId;
  const json = endpoint => JSON.parse(request(endpoint).toString("utf8"));
  const run = json(runPath);
  validateRun(run, Number(runId), revision);
  validateJobs(json(runPath + "/attempts/" + run.run_attempt + "/jobs?per_page=100").jobs, run);
  const artifact = validateArtifact(json(runPath + "/artifacts?per_page=100").artifacts, run, now);
  const bytes = request("actions/artifacts/" + artifact.id + "/zip");
  const digest = "sha256:" + sha256(bytes);
  if (bytes.length !== artifact.size_in_bytes || digest !== artifact.digest) throw Error("Artifact content does not match the hosted digest and size");
  const { environment, ...provenance } = verifyArchive(bytes, run, tree);
  const latest = json(runPath);
  validateRun(latest, Number(runId), revision);
  if (latest.run_attempt !== run.run_attempt) throw Error("The hosted run attempt changed during verification");
  return { identity: { commit: revision, tree, run: String(run.id), attempt: String(run.run_attempt) },
    environment, evidence: { run: run.id, attempt: run.run_attempt, artifact: artifact.id, digest, provenance } };
}

function proofFor(cwd, source, target, runId, request, now = Date.now(), reviewedInputs = REVIEWED_INPUTS, targetRunId) {
  compareInputs(cwd, reviewedInputs, source);
  const inputs = compareInputs(cwd, source, target);
  const donor = hostedEvidence(source, inputs.sourceTree, runId, request, now);
  let environment = "unverified";
  if (targetRunId !== undefined) {
    validateEnvironment(donor.environment, donor.identity);
    if (runId === targetRunId) throw Error("Use a distinct hosted target run");
    const current = hostedEvidence(target, inputs.targetTree, targetRunId, request, now);
    environmentMatch(donor.environment, current.environment, donor.identity, current.identity);
    for (const key of ["caseDigest", "planDigest"]) {
      if (donor.evidence.provenance[key] !== current.evidence.provenance[key]) throw Error("Hosted case plans differ");
    }
    environment = { status: "equivalent", comparedWith: current.evidence };
  }
  return {
    schema: 2,
    status: "fresh-required",
    reason: environment === "unverified" ? "Exact hosted environment equivalence is unverified" : "No reviewed adoption policy is active",
    scope: "staging combined-full",
    requiresCurrentRevisionGates: true,
    reviewedInputs,
    inputs,
    evidence: donor.evidence,
    environment,
    rerun: inputs.changed.length ? ["independent-visual (combined)", "independent-visual (freebuff)"] : [],
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    if (args.length < 3 || args.length > 4) throw Error("Usage: node tools/ci/staging-acceptance-reuse.js SOURCE_SHA TARGET_SHA SOURCE_RUN_ID [TARGET_RUN_ID]");
    const [source, target, donorRunId, targetRunId] = args;
    const request = endpoint => execFileSync("gh", ["api", "--hostname", "github.com", "--method", "GET", "repos/" + REPO + "/" + endpoint], {
      maxBuffer: 32 * 1024 * 1024,
      timeout: 30000,
      stdio: ["ignore", "pipe", "ignore"],
    });
    console.log(JSON.stringify(proofFor(process.cwd(), source, target, donorRunId, request,
      Date.now(), REVIEWED_INPUTS, targetRunId), null, 2));
    process.exitCode = 1;
  } catch (error) {
    console.error(JSON.stringify({ status: "fresh-required", reason: error.message }));
    process.exitCode = 1;
  }
}

module.exports = { compareInputs, proofFor, environmentMatch };
