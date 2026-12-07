"use strict";
// A synthetic GitHub for tests of tools/ci/integration-controller.js. It answers exactly the REST reads the controller makes and records every `gh` call, so a test can state a
// precise evidence situation (a skipped job, a stale base, an expired artifact ...) and assert that no acceptance verdict follows. Nothing here talks to the network.
const fs = require("node:fs"), path = require("node:path");
const REPO = "QuanKing20/Republic", BASE = "chatgpt/integrated-alpha";
const B = "b".repeat(40), H = "a".repeat(40), C = "c".repeat(40), PUSH_BASE_PARENT = "d".repeat(40);
const WORKFLOWS = { gate: "integration-gate.yml", test: "test.yml", qa: "qa.yml", windows: "windows-compatibility.yml", career: "career-interface.yml" };
const JOBS = { gate: ["plan", "integration-required"], test: ["test"], qa: ["quick"], windows: ["windows"], career: ["real-interface", "visual-atlas"] };
const clone = x => JSON.parse(JSON.stringify(x));

function protection() { return { required_status_checks: { strict: true, checks: ["integration-required", "test", "quick"].map(context => ({ context, app_id: 15368 })) }, enforce_admins: { enabled: true }, required_pull_request_reviews: {}, allow_force_pushes: { enabled: false }, allow_deletions: { enabled: false } }; }
function prRun(key, id, over = {}) {
  const wf = WORKFLOWS[key];
  return { id, run_attempt: 1, event: "pull_request", status: "completed", conclusion: "success", head_sha: H, path: ".github/workflows/" + wf, repository: { full_name: REPO }, head_repository: { full_name: REPO }, pull_requests: [{ number: 7, base: { sha: B }, head: { sha: H } }], ...over };
}
function job(name, run, over = {}) { return { name, status: "completed", conclusion: "success", head_sha: run.head_sha, run_attempt: run.run_attempt, ...over }; }

/** a world in which candidate PR 7 is completely green; `files` decides which path-dependent workflows are required */
function world(opts = {}) {
  const w = {
    calls: [], pr: { number: 7, state: "open", draft: false, mergeable: true, merge_commit_sha: C, changed_files: 2, base: { ref: BASE, sha: B, repo: { full_name: REPO } }, head: { sha: H, repo: { full_name: REPO } } },
    baseRef: B, protection: protection(), compareStatus: "ahead", files: ["src/a.js", "tools/qa/b.js"], runs: {}, jobs: {}, artifacts: {}, proofs: {}, pushRuns: [], overrides: {}, prReads: 0, rereadHead: null,
  };
  let id = 1000;
  for (const key of Object.keys(WORKFLOWS)) { const run = prRun(key, ++id); w.runs[key] = run; w.jobs[run.id] = JOBS[key].map(n => job(n, run)); w.artifacts[run.id] = []; }
  const g = w.runs.gate; w.artifacts[g.id] = [{ name: "integration-proof-1", expired: false, size_in_bytes: 300, workflow_run: { id: g.id, head_sha: H, repository_id: 1, head_repository_id: 1 } }];
  w.proofs[g.id] = { schema: 1, event: "pull_request", pr: 7, base: B, head: H, combined: C, run: g.id, attempt: 1 };
  const push = { id: 2000, run_attempt: 1, event: "push", status: "completed", conclusion: "success", head_sha: B, path: ".github/workflows/integration-gate.yml", repository: { full_name: REPO }, head_repository: { full_name: REPO } };
  w.pushRuns = [push]; w.jobs[push.id] = ["plan", "post-merge-baseline", "integration-required"].map(n => job(n, push));
  w.artifacts[push.id] = [{ name: "integration-proof-1", expired: false, size_in_bytes: 300, workflow_run: { id: push.id, head_sha: B, repository_id: 1, head_repository_id: 1 } }];
  w.proofs[push.id] = { schema: 1, event: "push", pr: 0, base: PUSH_BASE_PARENT, head: B, combined: B, run: push.id, attempt: 1 };
  return Object.assign(w, opts);
}

function install(controller, w) {
  const files = () => w.files.map(f => ({ filename: f }));
  const runsFor = (wf, event, sha) => {
    const key = Object.keys(WORKFLOWS).find(k => WORKFLOWS[k] === wf);
    if (event === "push") return w.pushRuns.filter(r => r.head_sha === sha);
    const r = w.runs[key]; return r && r.head_sha === sha ? [r] : [];
  };
  const api = suffix => {
    let m;
    if ((m = /^pulls\/(\d+)$/.exec(suffix))) {
      if (+m[1] !== w.pr.number) throw Error("404 " + suffix);
      w.prReads++; const pr = clone(w.pr); if (w.rereadHead && w.prReads > 1) pr.head.sha = w.rereadHead; return pr;
    }
    if (suffix === "git/ref/heads/" + BASE) { w.refReads = (w.refReads || 0) + 1; return { object: { sha: w.refReads > 0 && w.baseMovesAfterRead ? "e".repeat(40) : w.baseRef } }; }
    if (suffix === "branches/" + encodeURIComponent(BASE) + "/protection") { if (!w.protection) throw Error("404"); return clone(w.protection); }
    if ((m = /^compare\/([0-9a-f]{40})\.\.\.([0-9a-f]{40})$/.exec(suffix))) return { status: w.compareStatus, behind_by: 0, ahead_by: 1 };
    if ((m = /^actions\/workflows\/([^/]+)\/runs\?event=(\w+)&head_sha=([0-9a-f]{40})/.exec(suffix))) return { workflow_runs: clone(runsFor(m[1], m[2], m[3])) };
    if ((m = /^actions\/runs\/(\d+)\/artifacts/.exec(suffix))) return { artifacts: clone(w.artifacts[m[1]] || []) };
    if ((m = /^git\/commits\/([0-9a-f]{40})$/.exec(suffix))) return { tree: { sha: "t" + m[1].slice(1) }, parents: [] };
    throw Error("unexpected api read: " + suffix);
  };
  const pages = suffix => {
    let m;
    if ((m = /^actions\/runs\/(\d+)\/attempts\/(\d+)\/jobs/.exec(suffix))) return [{ jobs: clone(w.jobs[m[1]] || []) }];
    if ((m = /^pulls\/(\d+)\/files/.exec(suffix))) return clone(files());
    if (/^actions\/runs\?head_sha=/.test(suffix)) { const sha = /head_sha=([0-9a-f]{40})/.exec(suffix)[1]; return [{ workflow_runs: clone([...Object.values(w.runs), ...w.pushRuns, ...(w.dispatches || [])].filter(r => r.head_sha === sha)) }]; }
    if (/^pulls\?state=open/.test(suffix)) return [clone(w.pr)];
    throw Error("unexpected pages read: " + suffix);
  };
  const gh = args => {
    w.calls.push(args.slice());
    if (args[0] === "run" && args[1] === "download") {
      const id = +args[2], dir = args[args.indexOf("--dir") + 1], proof = w.proofs[id]; if (!proof) throw Error("no artifact");
      fs.writeFileSync(path.join(dir, "integration-proof.json"), typeof proof === "string" ? proof : JSON.stringify(proof)); return "";
    }
    if (args[0] === "pr" && args[1] === "merge") return "merged";
    throw Error("unexpected gh call: " + args.join(" "));
  };
  Object.assign(controller.io, { api, pages, gh });
}
module.exports = { REPO, BASE, B, H, C, WORKFLOWS, JOBS, world, install, prRun, job, clone };
