"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { compareInputs, proofFor } = require("../tools/ci/staging-acceptance-reuse");
const { makeZip } = require("./helpers/make-zip");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "republic-staging-reuse-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  const file = "tools/qa/screen-shots.js";
  const write = (name, text) => {
    const dest = path.join(root, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text);
  };
  const commit = message => {
    git("add", "-A");
    git("-c", "user.name=QA fixture", "-c", "user.email=fixture@example.invalid",
      "-c", "commit.gpgsign=false", "commit", "-qm", message);
    return git("rev-parse", "HEAD");
  };
  git("init", "-q");
  write(file, "original capture tool\n");
  write("src/game.js", "original game file\n");
  const source = commit("Source");
  const sourceTree = git("rev-parse", source + "^{tree}");
  write(file, "improved capture tool\n");
  const target = commit("Screenshot-only change");
  return { root, source, sourceTree, target, file, write, commit, git };
}

function remote(source, tree, change = () => {}) {
  const repository = { full_name: "QuanKing20/Republic", id: 5 };
  const run = { id: 42, repository, head_repository: repository, event: "push",
    path: ".github/workflows/next-acceptance-validation.yml", head_branch: "chatgpt/next-acceptance-validation",
    head_sha: source, run_attempt: 2, status: "completed", conclusion: "success" };
  const jobs = ["combined-full", "combined-gui",
    ...Array.from({ length: 8 }, (_, index) => "combined-cases (" + (index + 1) + ")")]
    .map(name => ({ name, run_id: run.id, run_attempt: run.run_attempt, head_sha: source,
      status: "completed", conclusion: "success" }));
  const identity = { commit: source, tree, run: "42", attempt: "2", node: "v22.23.5" };
  const hashes = { gameHash: "a".repeat(16), qaHash: "b".repeat(16) };
  const simulation = { mode: "full", provenance: { ...hashes, commit: source, dirty: 0,
    machine: { node: identity.node }, command: "qa.js full --prop-seed=20261204" } };
  const durations = Object.fromEntries(Array.from({ length: 109 }, (_, n) => [n.toString(16).padStart(16, "0"), 1]));
  const distributed = { ...identity, seed: 20261204, cases: 109, count: 8, durations,
    caseDigest: "c".repeat(64), planDigest: "d".repeat(64), timingDigest: "e".repeat(64) };
  const graphical = { provenance: { ...identity, ...hashes, playwright: "1.65.2", chromium: "159.0.8154.6" }, screenshots: {} };
  change({ distributed, graphical, simulation });
  const files = Object.fromEntries(Object.keys(durations).map(id => ["jobs/" + id + ".json", "{}"]));
  files["simulation-report.json"] = JSON.stringify(simulation);
  files["distributed-proof.json"] = JSON.stringify(distributed);
  files["gui.json"] = JSON.stringify(graphical);
  const digest = file => createHash("sha256").update(files[file]).digest("hex");
  files["report.json"] = JSON.stringify({ ...simulation,
    metrics: Object.fromEntries(Array.from({ length: 104 }, (_, index) => [index, {}])),
    combined: { ...identity, ...hashes, workflowCommit: source, cases: 109, shards: 8,
      simulationReportSha256: digest("simulation-report.json"), simulationProofSha256: digest("distributed-proof.json"),
      graphicalEvidenceSha256: digest("gui.json") },
  });
  const bytes = makeZip(files);
  const artifact = { id: 24, name: "acceptance-full-evidence", expired: false, expires_at: "2099-01-01T00:00:00Z",
    size_in_bytes: bytes.length, digest: "sha256:" + createHash("sha256").update(bytes).digest("hex"),
    workflow_run: { id: run.id, head_sha: source, head_branch: run.head_branch, repository_id: 5, head_repository_id: 5 } };
  const responses = { "actions/runs/42": run, "actions/runs/42/attempts/2/jobs?per_page=100": { jobs },
    "actions/runs/42/artifacts?per_page=100": { artifacts: [artifact] } };
  function request(endpoint) {
    if (endpoint === "actions/artifacts/24/zip") return bytes;
    assert(Object.hasOwn(responses, endpoint), endpoint);
    return Buffer.from(JSON.stringify(responses[endpoint]));
  }
  return { run, jobs, artifact, bytes, responses, request };
}

test("separates the standalone visual checks from an otherwise identical combined-full workload", t => {
  const { root, source, sourceTree, target, file } = fixture(t);
  const { request, artifact } = remote(source, sourceTree);
  const verify = target => proofFor(root, source, target, "42", request, Date.now(), source);
  const proof = verify(target);
  assert.equal(proof.status, "reusable");
  assert.equal(proof.inputs.source, source);
  assert.equal(proof.inputs.target, target);
  assert.notEqual(proof.inputs.sourceTree, proof.inputs.targetTree);
  assert.deepEqual(proof.inputs.changed, [file]);
  assert.deepEqual(proof.rerun, ["independent-visual (combined)", "independent-visual (freebuff)"]);
  const { provenance, ...receipt } = proof.evidence;
  assert.deepEqual(receipt, { run: 42, attempt: 2, artifact: 24, digest: artifact.digest });
  assert.equal(provenance.qaHash, "b".repeat(16));
  assert.equal(provenance.gitTree, sourceTree);
  assert.deepEqual(verify(source).rerun, []);
});

test("requires fresh QA for another dependency, a deleted screenshot tool, or unrelated history", t => {
  const { root, source, target, file, write, commit, git } = fixture(t);
  write("src/game.js", "new simulation\n");
  const changed = commit("Gameplay change");
  assert.throws(() => compareInputs(root, source, changed), /dependencies changed/);
  assert.throws(() => proofFor(root, changed, changed, "42", () => assert.fail("unexpected network request"),
    Date.now(), source), /dependencies changed/);
  git("checkout", "--detach", target);
  fs.unlinkSync(path.join(root, file));
  const deleted = commit("Delete screenshot tool");
  assert.throws(() => compareInputs(root, source, deleted), /regular tracked file/);
  assert.throws(() => compareInputs(root, target, source), /is-ancestor/);
});

test("rejects foreign runs, missing or mixed job attempts, expired artifacts, and altered bytes", t => {
  const { root, source, sourceTree, target } = fixture(t);
  const service = change => remote(source, sourceTree, change);
  const verify = input => proofFor(root, source, target, "42", input.request, Date.now(), source);
  const forked = service();
  forked.run.head_repository = { full_name: "example/Republic" };
  assert.throws(() => verify(forked), /exact source commit/);
  const skipped = service();
  skipped.jobs[0].conclusion = "skipped";
  assert.throws(() => verify(skipped), /same-attempt job: combined-full/);
  const mixed = service();
  mixed.jobs[1].run_attempt = 1;
  assert.throws(() => verify(mixed), /same-attempt job: combined-gui/);
  const missing = service();
  missing.jobs.pop();
  assert.throws(() => verify(missing), /same-attempt job: combined-cases \(8\)/);
  const expired = service();
  expired.artifact.expires_at = "2000-01-01T00:00:00Z";
  assert.throws(() => verify(expired), /artifact is stale/);
  const corrupted = service();
  corrupted.bytes[0] ^= 1;
  assert.throws(() => verify(corrupted), /Artifact content does not match/);
  const replaced = service();
  const original = replaced.request;
  let reads = 0;
  assert.throws(() => verify({
    request(endpoint) {
      if (endpoint === "actions/runs/42" && ++reads === 2) replaced.run.run_attempt = 3;
      return original(endpoint);
    },
  }), /source run attempt changed/);
  const archivedAttempt = service(({ distributed }) => { distributed.attempt = "1"; });
  assert.throws(() => verify(archivedAttempt), /Archive contents do not match/);
  const chromium = service(({ graphical }) => { graphical.provenance.chromium = "old"; });
  assert.throws(() => verify(chromium), /Archive contents do not match/);
});
