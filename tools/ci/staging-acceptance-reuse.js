"use strict";

const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { readZip, entryData } = require("../qa/package-acceptance");

const REPO = "QuanKing20/Republic";
const STAGING = "chatgpt/next-acceptance-validation";
const WORKFLOW = ".github/workflows/next-acceptance-validation.yml";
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
      run.event !== "push" || run.path !== WORKFLOW || run.head_branch !== STAGING ||
      run.head_sha !== source || run.status !== "completed" || run.conclusion !== "success" ||
      !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1) {
    throw Error("Expected a successful bounded staging run on the exact source commit");
  }
}

function validateJobs(jobs, run) {
  const required = ["combined-full", "combined-gui",
    ...Array.from({ length: 8 }, (_, index) => "combined-cases (" + (index + 1) + ")")];
  for (const name of required) {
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
  const durations = Object.entries(distributed.durations ?? {});
  const storedCases = [...entries.keys()].filter(name => /^jobs\/[a-f0-9]{16}\.json$/.test(name));
  if (durations.length !== CASES || storedCases.length !== CASES || durations.some(([id, ms]) =>
    !/^[a-f0-9]{16}$/.test(id) || !Number.isSafeInteger(ms) || ms < 1 || !entries.has("jobs/" + id + ".json"))) {
    throw Error("Archive does not contain the complete case inventory");
  }
  for (const [name, digest] of Object.entries(graphical.screenshots ?? {})) {
    if (!/^screens\/[a-zA-Z0-9-]+\.png$/.test(name) || sha256(file(name)) !== digest) {
      throw Error("Graphical screenshot proof mismatch");
    }
  }
  return { gitTree: tree, gameHash: combined.gameHash, qaHash: combined.qaHash,
    node: NODE, playwright: PLAYWRIGHT, chromium: CHROMIUM, seed: SEED, cases: CASES };
}

function proofFor(cwd, source, target, runId, request, now = Date.now(), reviewedInputs = REVIEWED_INPUTS) {
  if (!/^[1-9]\d*$/.test(runId) || !Number.isSafeInteger(Number(runId))) throw Error("A numeric Actions run ID is required");
  compareInputs(cwd, reviewedInputs, source);
  const inputs = compareInputs(cwd, source, target);
  const runPath = "actions/runs/" + runId;
  const json = endpoint => JSON.parse(request(endpoint).toString("utf8"));
  const run = json(runPath);
  validateRun(run, Number(runId), source);
  validateJobs(json(runPath + "/attempts/" + run.run_attempt + "/jobs?per_page=100").jobs, run);
  const artifact = validateArtifact(json(runPath + "/artifacts?per_page=100").artifacts, run, now);
  const bytes = request("actions/artifacts/" + artifact.id + "/zip");
  const digest = "sha256:" + sha256(bytes);
  if (bytes.length !== artifact.size_in_bytes || digest !== artifact.digest) throw Error("Artifact content does not match the hosted digest and size");
  const provenance = verifyArchive(bytes, run, inputs.sourceTree);
  const latest = json(runPath);
  validateRun(latest, Number(runId), source);
  if (latest.run_attempt !== run.run_attempt) throw Error("The source run attempt changed during verification");
  return {
    schema: 1,
    status: "reusable",
    scope: "staging combined-full",
    requiresCurrentRevisionGates: true,
    reviewedInputs,
    inputs,
    evidence: { run: run.id, attempt: run.run_attempt, artifact: artifact.id, digest, provenance },
    rerun: inputs.changed.length ? ["independent-visual (combined)", "independent-visual (freebuff)"] : [],
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    if (args.length !== 3) throw Error("Usage: node tools/ci/staging-acceptance-reuse.js SOURCE_SHA TARGET_SHA SOURCE_RUN_ID");
    const request = endpoint => execFileSync("gh", ["api", "--hostname", "github.com", "--method", "GET", "repos/" + REPO + "/" + endpoint], {
      maxBuffer: 32 * 1024 * 1024,
      timeout: 30000,
      stdio: ["ignore", "pipe", "ignore"],
    });
    console.log(JSON.stringify(proofFor(process.cwd(), ...args, request), null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: "fresh-required", reason: error.message }));
    process.exitCode = 1;
  }
}

module.exports = { compareInputs, proofFor };
