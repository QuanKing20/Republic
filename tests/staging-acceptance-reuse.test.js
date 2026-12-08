"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { compareInputs, proofFor, environmentMatch } = require("../tools/ci/staging-acceptance-reuse");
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

function remote(source, tree, change = () => {}, id = 42, alterJob = () => {}) {
  const repository = { full_name: "QuanKing20/Republic", id: 5 };
  const run = { id, workflow_id: 443656252, repository, head_repository: repository, event: "push",
    path: ".github/workflows/next-acceptance-validation.yml", head_branch: "chatgpt/next-acceptance-validation",
    head_sha: source, run_attempt: 2, status: "completed", conclusion: "success" };
  const jobs = ["combined-full", "combined-gui",
    ...Array.from({ length: 8 }, (_, index) => "combined-cases (" + (index + 1) + ")")]
    .map(name => ({ name, run_id: run.id, run_attempt: run.run_attempt, head_sha: source,
      status: "completed", conclusion: "success" }));
  const identity = { commit: source, tree, run: String(id), attempt: "2", node: "v22.23.5" };
  const hashes = { gameHash: "a".repeat(16), qaHash: "b".repeat(16) };
  const simulation = { mode: "full", provenance: { ...hashes, commit: source, dirty: 0,
    machine: { node: identity.node }, command: "qa.js full --prop-seed=20261204" } };
  const digestBytes = value => createHash("sha256").update(value).digest("hex");
  const jobsById = Object.fromEntries(Array.from({ length: 109 }, (_, n) => {
    const job = { type: "fixture", spec: { n } };
    const id = createHash("sha1").update(JSON.stringify(job)).digest("hex").slice(0, 16);
    return [id, job];
  }));
  const ids = Object.keys(jobsById);
  const durations = Object.fromEntries(ids.map(id => [id, 1]));
  const contract = { schema: 1, ...identity, seed: 20261204, count: 8,
    caseDigest: digestBytes(ids.slice().sort().join("\n")), planDigest: "d".repeat(64), timingDigest: "e".repeat(64) };
  const distributed = { ...contract, cases: 109, durations };
  const graphical = { provenance: { ...identity, ...hashes, playwright: "1.65.2", chromium: "159.0.8154.6" },
    result: { findings: [] }, screenshots: {} };
  const files = Object.fromEntries(ids.map(id => ["jobs/" + id + ".json", JSON.stringify({
    job: jobsById[id], stamp: digestBytes(JSON.stringify(contract)), ok: true, wall: 1, res: { findings: [] },
  })]));
  change({ distributed, graphical, simulation, files, identity });
  files["simulation-report.json"] = JSON.stringify(simulation);
  files["distributed-proof.json"] = JSON.stringify(distributed);
  files["gui.json"] = JSON.stringify(graphical);
  const digest = file => createHash("sha256").update(files[file]).digest("hex");
  files["report.json"] = JSON.stringify({ ...simulation,
    metrics: Object.fromEntries(Array.from({ length: 104 }, (_, index) => [index, {}])),
    combined: { ...identity, ...hashes, workflowCommit: source, cases: 109, shards: 8,
      simulationReportSha256: digest("simulation-report.json"), simulationProofSha256: digest("distributed-proof.json"),
      graphicalEvidenceSha256: digest("gui.json"), graphicalProvenance: graphical.provenance },
  });
  const perJob = [];
  if (files["environment.json"]) {
    for (const [job, environment] of Object.entries(JSON.parse(files["environment.json"]).jobs)) {
      const record = { schema: 1, ...identity, job, environment, system: systemFixture };
      alterJob(record);
      if (job === "combined-full") {
        files["environment-job.json"] = JSON.stringify(record);
        continue;
      }
      const suffix = job === "combined-gui" ? "gui" : "shard-" + job.match(/\((\d)\)$/)[1];
      perJob.push({ name: "combined-2-" + suffix, bytes: makeZip({ "environment-job.json": JSON.stringify(record) }) });
    }
  }
  const bytes = makeZip(files);
  const artifact = { id: id - 18, name: "acceptance-full-evidence", expired: false, expires_at: "2099-01-01T00:00:00Z",
    size_in_bytes: bytes.length, digest: "sha256:" + createHash("sha256").update(bytes).digest("hex"),
    workflow_run: { id: run.id, head_sha: source, head_branch: run.head_branch, repository_id: 5, head_repository_id: 5 } };
  const jobArchives = new Map();
  for (const [index, job] of perJob.entries()) {
    const jobId = id * 100 + index;
    jobArchives.set("actions/artifacts/" + jobId + "/zip", job.bytes);
    job.artifact = { ...artifact, id: jobId, name: job.name,
      size_in_bytes: job.bytes.length, digest: "sha256:" + digestBytes(job.bytes) };
  }
  const runPath = "actions/runs/" + id;
  const responses = { [runPath]: run, [runPath + "/attempts/2/jobs?per_page=100"]: { jobs },
    [runPath + "/artifacts?per_page=100"]: { artifacts: [artifact, ...perJob.map(job => job.artifact)] } };
  function request(endpoint) {
    if (endpoint === "actions/artifacts/" + artifact.id + "/zip") return bytes;
    if (jobArchives.has(endpoint)) return jobArchives.get(endpoint);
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
  assert.equal(proof.status, "fresh-required");
  assert.equal(proof.environment, "unverified");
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
  }), /hosted run attempt changed/);
  const archivedAttempt = service(({ distributed }) => { distributed.attempt = "1"; });
  assert.throws(() => verify(archivedAttempt), /Archive contents do not match/);
  const chromium = service(({ graphical }) => { graphical.provenance.chromium = "old"; });
  assert.throws(() => verify(chromium), /Archive contents do not match/);
});

test("recomputes the case inventory and validates archived case provenance", t => {
  const { root, source, sourceTree, target } = fixture(t);
  const verify = change => proofFor(root, source, target, "42", remote(source, sourceTree, change).request, Date.now(), source);
  assert.throws(() => verify(({ distributed }) => { distributed.caseDigest = "0".repeat(64); }), /case inventory digest/);
  assert.throws(() => verify(({ files }) => { files[Object.keys(files)[0]] = "{}"; }), /Invalid archived case result/);
  assert.throws(() => verify(({ graphical }) => {
    graphical.result.findings = [{ screenshot: "screens/missing.png" }];
  }), /Missing or oversized acceptance entry/);
});

const systemFixture = { packages: ["libc6\t1.0\tinstalled"], libraries: [["/lib/libc.so", "/lib/libc.so", "a".repeat(64)]] };

function environments(identity) {
  const base = { os: "Linux", arch: "X64", imageOS: "ubuntu24", imageVersion: "20261201.1.0",
    kernel: "7.0.0-azure", nodeDigest: "a".repeat(64), systemDigest: createHash("sha256").update(JSON.stringify(systemFixture)).digest("hex") };
  const browser = { ...base, browserDigest: "c".repeat(64), playwrightDigest: "d".repeat(64) };
  return { schema: 2, ...identity, jobs: {
    "combined-gui": { ...browser }, "combined-full": { ...base },
    ...Object.fromEntries(Array.from({ length: 8 }, (_, index) => ["combined-cases (" + (index + 1) + ")", { ...base }])),
  } };
}

test("environment proof binds every job to exact hosted identities and compares resolved dependencies", () => {
  const source = { commit: "a".repeat(40), tree: "b".repeat(40), run: "42", attempt: "2" };
  const target = { commit: "c".repeat(40), tree: "d".repeat(40), run: "43", attempt: "1" };
  const donor = environments(source);
  const receiver = environments(target);
  assert.doesNotThrow(() => environmentMatch(donor, receiver, source, target));
  assert.throws(() => environmentMatch(donor, null, source, target), /Missing exact hosted environment/);
  assert.throws(() => environmentMatch(donor, { ...receiver, attempt: "2" }, source, target), /Missing exact hosted environment/);
  receiver.jobs["combined-gui"].systemDigest = "e".repeat(64);
  assert.throws(() => environmentMatch(donor, receiver, source, target), /Hosted environments differ/);
  delete receiver.jobs["combined-gui"].playwrightDigest;
  assert.throws(() => environmentMatch(donor, receiver, source, target), /Incomplete runner or resolved dependency/);
  delete receiver.jobs["combined-cases (8)"];
  assert.throws(() => environmentMatch(donor, receiver, source, target), /Missing exact hosted environment/);
});

test("two matching authenticated evidence bundles cannot activate reuse policy", t => {
  const { root, source, sourceTree, target, git } = fixture(t);
  const addEnvironment = ({ files, identity }) => {
    files["environment.json"] = JSON.stringify(environments(identity));
  };
  const donor = remote(source, sourceTree, addEnvironment);
  const receiver = remote(target, git("rev-parse", target + "^{tree}"), addEnvironment, 43);
  const request = endpoint => endpoint.startsWith("actions/runs/43") || /^actions\/artifacts\/(25|430\d)\/zip$/.test(endpoint)
    ? receiver.request(endpoint) : donor.request(endpoint);
  const receipt = proofFor(root, source, target, "42", request, Date.now(), source, "43");
  assert.equal(receipt.environment.status, "equivalent");
  assert.equal(receipt.evidence.run, 42);
  assert.equal(receipt.environment.comparedWith.run, 43);
  assert.equal(receipt.status, "fresh-required");
  assert.match(receipt.reason, /No reviewed adoption policy/);
});

test("rejects missing, altered, or foreign-attempt environment artifacts", t => {
  const { root, source, sourceTree, target } = fixture(t);
  const addEnvironment = ({ files, identity }) => {
    files["environment.json"] = JSON.stringify(environments(identity));
  };
  const missing = remote(source, sourceTree, addEnvironment);
  const index = missing.responses["actions/runs/42/artifacts?per_page=100"].artifacts.findIndex(
    artifact => artifact.name === "combined-2-shard-8");
  missing.responses["actions/runs/42/artifacts?per_page=100"].artifacts.splice(index, 1);
  assert.throws(() => proofFor(root, source, target, "42", missing.request, Date.now(), source),
    /Expected one authenticated artifact: combined-2-shard-8/);

  const intact = remote(source, sourceTree, addEnvironment);
  const altered = endpoint => endpoint === "actions/artifacts/4200/zip" ? Buffer.alloc(1) : intact.request(endpoint);
  assert.throws(() => proofFor(root, source, target, "42", altered, Date.now(), source),
    /Artifact content does not match/);

  const foreign = remote(source, sourceTree, addEnvironment, 42, record => {
    if (record.job === "combined-gui") record.attempt = "1";
  });
  assert.throws(() => proofFor(root, source, target, "42", foreign.request, Date.now(), source),
    /Invalid per-job environment provenance: combined-gui/);

  const drift = remote(source, sourceTree, addEnvironment, 42, record => {
    if (record.job === "combined-full") record.system = { ...systemFixture, packages: ["libc6 different"] };
  });
  assert.throws(() => proofFor(root, source, target, "42", drift.request, Date.now(), source),
    /Invalid per-job environment provenance: combined-full/);
});

test("a valid new artifact with changed simulation output still requires fresh evidence", t => {
  const { root, source, sourceTree, target, git } = fixture(t);
  const addEnvironment = ({ files, identity }) => {
    files["environment.json"] = JSON.stringify(environments(identity));
  };
  const donor = remote(source, sourceTree, addEnvironment);
  const receiver = remote(target, git("rev-parse", target + "^{tree}"), payload => {
    addEnvironment(payload);
    const caseFile = Object.keys(payload.files).find(name => name.startsWith("jobs/"));
    const changed = JSON.parse(payload.files[caseFile]);
    changed.res.decisions = ["changed"];
    payload.files[caseFile] = JSON.stringify(changed);
  }, 43);
  const request = endpoint => endpoint.startsWith("actions/runs/43") || /^actions\/artifacts\/(25|430\d)\/zip$/.test(endpoint)
    ? receiver.request(endpoint) : donor.request(endpoint);
  assert.throws(() => proofFor(root, source, target, "42", request, Date.now(), source, "43"),
    /Hosted acceptance results differ: outcomeDigest/);
});

test("PR shadow evidence requires the authenticated synthetic tree and both ordered parents", t => {
  const { root, source, sourceTree, target, git } = fixture(t);
  const addEnvironment = ({ files, identity }) => {
    files["environment.json"] = JSON.stringify(environments(identity));
  };
  const donor = remote(source, sourceTree, addEnvironment);
  const receiver = remote(target, git("rev-parse", target + "^{tree}"), addEnvironment, 43);
  const rawHead = "c".repeat(40), base = "d".repeat(40);
  const donorBranch = "codex/staging-acceptance-reuse-proof";
  const targetBranch = "codex/staging-acceptance-reuse-shadow-one";
  Object.assign(donor.run, {
    event: "pull_request", head_branch: donorBranch, head_sha: rawHead,
    pull_requests: [{ number: 165, base: { ref: "chatgpt/next-acceptance-validation", sha: base, repo: { id: 5 } },
      head: { ref: donorBranch, sha: rawHead, repo: { id: 5 } } }],
  });
  donor.jobs.forEach(job => { job.head_sha = rawHead; });
  for (const artifact of donor.responses["actions/runs/42/artifacts?per_page=100"].artifacts) {
    Object.assign(artifact.workflow_run, { head_branch: donorBranch, head_sha: rawHead });
  }
  receiver.run.head_branch = targetBranch;
  for (const artifact of receiver.responses["actions/runs/43/artifacts?per_page=100"].artifacts) {
    artifact.workflow_run.head_branch = targetBranch;
  }
  const merge = { sha: source, tree: { sha: sourceTree }, parents: [{ sha: base }, { sha: rawHead }] };
  donor.responses["git/commits/" + source] = merge;
  const request = endpoint => endpoint.startsWith("actions/runs/43") || /^actions\/artifacts\/(25|430\d)\/zip$/.test(endpoint)
    ? receiver.request(endpoint) : donor.request(endpoint);
  const verify = () => proofFor(root, source, target, "42", request, Date.now(), source, "43", true);
  assert.equal(verify().status, "fresh-required");
  assert.deepEqual(verify().environment.changedResults, []);
  merge.parents.reverse();
  assert.throws(verify, /exact ordered parents/);
});
