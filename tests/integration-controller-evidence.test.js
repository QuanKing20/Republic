"use strict";
// Verdict logic of tools/ci/integration-controller.js against a synthetic GitHub (tests/helpers/fake-github.js).
// The question every test asks: can this evidence situation ever yield "review-required" (the controller's only positive verdict)? Only the fully green, exact situation may.
const { test } = require("node:test"), assert = require("node:assert/strict");
const C = require("../tools/ci/integration-controller"), F = require("./helpers/fake-github");
const real = { ...C.io };
const run = (w, fn) => { F.install(C, w); try { return fn(); } finally { Object.assign(C.io, real); } };
const verdict = w => run(w, () => C.inspect(7, w.baseRef, w.protection)).status;
const reasons = w => run(w, () => C.inspect(7, w.baseRef, w.protection)).reasons.join(" | ");

test("the fully green, exact situation reaches review-required (and only that: it authorizes nothing by itself)", () => {
  const w = F.world(); assert.equal(verdict(w), "review-required"); assert.match(reasons(w), /Independent exact-revision review required/);
});

for (const key of Object.keys(F.WORKFLOWS)) {
  const required = { gate: true, test: true, qa: true, windows: true, career: true }[key];
  for (const bad of ["failure", "cancelled", "skipped", "timed_out", "neutral", null]) {
    test(`${key}: a run concluded ${bad === null ? "pending (no conclusion)" : bad} gives no verdict`, () => {
      const w = F.world(); const r = w.runs[key]; if (bad === null) { r.status = "in_progress"; r.conclusion = null; } else r.conclusion = bad;
      assert.ok(required); assert.equal(verdict(w), "blocked");
    });
  }
  test(`${key}: a missing run gives no verdict`, () => { const w = F.world(); delete w.runs[key]; assert.equal(verdict(w), "blocked"); });
  test(`${key}: a successful run for another base, another PR or another workflow path is stale evidence`, () => {
    for (const mod of [r => { r.pull_requests = [{ number: 7, base: { sha: "9".repeat(40) }, head: { sha: F.H } }]; }, r => { r.pull_requests = [{ number: 8, base: { sha: F.B }, head: { sha: F.H } }]; }, r => { r.path = ".github/workflows/other.yml"; }, r => { r.head_sha = "8".repeat(40); }, r => { r.event = "workflow_dispatch"; }, r => { r.repository = { full_name: "evil/fork" }; }, r => { r.head_repository = { full_name: "evil/fork" }; }]) {
      const w = F.world(); mod(w.runs[key]); assert.equal(verdict(w), "blocked");
    }
  });
  for (const bad of ["failure", "cancelled", "skipped", "neutral"]) {
    test(`${key}: run success but a required job is ${bad} (a green run can hide it)`, () => {
      const w = F.world(); const id = w.runs[key].id; w.jobs[id][0].conclusion = bad; assert.equal(verdict(w), "blocked");
    });
  }
  test(`${key}: required job missing, duplicated, pending or from another head/attempt gives no verdict`, () => {
    const mods = [j => j.shift(), j => j.push({ ...j[0] }), j => { j[0].status = "in_progress"; j[0].conclusion = null; }, j => { j[0].head_sha = "7".repeat(40); }, j => { j[0].run_attempt = 9; }];
    for (const m of mods) { const w = F.world(); m(w.jobs[w.runs[key].id]); assert.equal(verdict(w), "blocked"); }
  });
}

test("windows and career-interface are required only when the changed paths call for them", () => {
  const w = F.world({ files: ["docs/readme.md", "docs/b.md"] }); delete w.runs.windows; delete w.runs.career; assert.equal(verdict(w), "review-required");
  const x = F.world({ files: ["src/a.js", "docs/b.md"] }); delete x.runs.career; assert.equal(verdict(x), "blocked");
  const y = F.world({ files: ["package.json", "docs/b.md"] }); delete y.runs.windows; assert.equal(verdict(y), "blocked");
  const z = F.world({ files: ["QA/x.cmd", "docs/b.md"] }); delete z.runs.windows; assert.equal(verdict(z), "blocked");
});

test("the post-merge baseline of the CURRENT base must be exact and successful", () => {
  for (const mod of [w => { w.pushRuns = []; }, w => { w.pushRuns[0].conclusion = "failure"; }, w => { w.pushRuns[0].head_sha = "9".repeat(40); }, w => { w.jobs[w.pushRuns[0].id][1].conclusion = "skipped"; }, w => { w.jobs[w.pushRuns[0].id].pop(); },
    w => { w.proofs[w.pushRuns[0].id].head = F.C; }, w => { w.proofs[w.pushRuns[0].id].run = 1; }, w => { w.proofs[w.pushRuns[0].id].attempt = 2; }, w => { w.proofs[w.pushRuns[0].id].combined = F.C; }, w => { w.proofs[w.pushRuns[0].id].event = "pull_request"; }, w => { w.pushRuns[0].path = ".github/workflows/test.yml"; }]) {
    const w = F.world(); mod(w); assert.equal(verdict(w), "blocked");
  }
});

test("proof artifact: missing, expired, duplicated, oversize, from another run or another head gives no verdict", () => {
  const mods = [w => { w.artifacts[w.runs.gate.id] = []; }, w => { w.artifacts[w.runs.gate.id][0].expired = true; }, w => { w.artifacts[w.runs.gate.id].push({ ...w.artifacts[w.runs.gate.id][0] }); },
    w => { w.artifacts[w.runs.gate.id][0].size_in_bytes = 99999; }, w => { w.artifacts[w.runs.gate.id][0].size_in_bytes = 0; }, w => { w.artifacts[w.runs.gate.id][0].workflow_run.id = 5; },
    w => { w.artifacts[w.runs.gate.id][0].workflow_run.head_sha = "1".repeat(40); }, w => { w.artifacts[w.runs.gate.id][0].name = "integration-proof-2"; }, w => { w.artifacts[w.runs.gate.id][0].workflow_run.head_repository_id = 2; },
    w => { delete w.proofs[w.runs.gate.id]; }, w => { w.proofs[w.runs.gate.id] = "not json"; }, w => { w.proofs[w.runs.gate.id] = JSON.stringify({ schema: 2 }); }];
  for (const m of mods) { const w = F.world(); m(w); assert.equal(verdict(w), "blocked"); }
});

test("proof content must match PR, base, head, combined tree commit, run and attempt exactly", () => {
  for (const [k, v] of Object.entries({ pr: 8, base: F.H, head: F.B, combined: F.H, run: 1, attempt: 2, event: "push", schema: 2 })) {
    const w = F.world(); w.proofs[w.runs.gate.id][k] = v; assert.equal(verdict(w), "blocked", k);
  }
  const w = F.world(); w.pr.merge_commit_sha = "f".repeat(40); assert.equal(verdict(w), "blocked", "the PR's current test-merge commit is not the one the gate tested");
});

test("pull request state: draft, closed, conflicted, unknown mergeability, fork head, other target or moved base give no verdict", () => {
  const mods = [w => { w.pr.draft = true; }, w => { w.pr.state = "closed"; }, w => { w.pr.mergeable = false; }, w => { w.pr.mergeable = null; }, w => { w.pr.head.repo.full_name = "evil/fork"; }, w => { w.pr.base.ref = "main"; },
    w => { w.pr.base.sha = "9".repeat(40); }, w => { w.compareStatus = "diverged"; }, w => { w.compareStatus = "behind"; }, w => { w.pr.changed_files = 3; }, w => { w.protection = null; }, w => { w.protection.enforce_admins.enabled = false; },
    w => { w.protection.required_status_checks.strict = false; }, w => { w.protection.required_status_checks.checks[0].app_id = -1; }];
  for (const m of mods) { const w = F.world(); m(w); assert.equal(verdict(w), "blocked"); }
});

test("TOCTOU: a head, base or merge commit that changes while the evidence is read gives no verdict", () => {
  const a = F.world({ rereadHead: "5".repeat(40) }); assert.equal(verdict(a), "blocked"); assert.match(reasons(F.world({ rereadHead: "5".repeat(40) })), /changed while evidence was read/);
  const b = F.world({ baseMovesAfterRead: true }); assert.equal(verdict(b), "blocked");
});

test("a candidate that changes the gate that produced its own evidence is flagged, and automation refuses to merge it", () => {
  const w = F.world({ files: [".github/workflows/integration-gate.yml", "tools/ci/integration-plan.js"] }); w.pr.changed_files = 2;
  const row = run(w, () => C.inspect(7, w.baseRef, w.protection)); assert.equal(row.status, "review-required"); assert.equal(row.gateChanged, true); assert.match(row.reasons.join(), /self-attested/);
  assert.throws(() => run(w, () => C.merge ? C.merge(7, F.B, F.H, F.C) : (() => { throw Error("merge not exported"); })()), /blocked|not exported/);
  assert.equal(w.calls.some(c => c[0] === "pr" && c[1] === "merge"), false, "gh pr merge must never be called");
  const clean = F.world(); assert.equal(run(clean, () => C.inspect(7, clean.baseRef, clean.protection)).gateChanged, false);
});

test("stack audit names the reason: pass, failed, cancelled, skipped, pending, missing, stale, ambiguous", () => {
  const states = w => { const out = run(w, () => C.auditStack([7])); return Object.fromEntries(Object.entries(out.rows[0].checks).map(([k, v]) => [k, v.state])); };
  const w = F.world(); const base = states(w); assert.equal(base["test.yml"], "pass");
  const mk = (mod, key, wf, expected) => { const x = F.world(); mod(x); assert.equal(states(x)[wf], expected, key + " -> " + expected); };
  mk(x => { x.runs.test.conclusion = "failure"; }, "test", "test.yml", "failed");
  mk(x => { x.runs.test.conclusion = "cancelled"; }, "test", "test.yml", "cancelled");
  mk(x => { x.runs.test.conclusion = "skipped"; }, "test", "test.yml", "skipped");
  mk(x => { x.runs.test.status = "in_progress"; x.runs.test.conclusion = null; }, "test", "test.yml", "pending");
  mk(x => { delete x.runs.test; }, "test", "test.yml", "missing");
  mk(x => { x.runs.test.pull_requests = [{ number: 7, base: { sha: "9".repeat(40) }, head: { sha: F.H } }]; }, "test", "test.yml", "stale");
  mk(x => { x.jobs[x.runs.test.id].push({ ...x.jobs[x.runs.test.id][0] }); }, "test", "test.yml", "ambiguous");
  mk(x => { x.jobs[x.runs.test.id][0].conclusion = "skipped"; }, "test", "test.yml", "skipped");
  const ok = run(F.world(), () => C.auditStack([7])).rows[0].checks["test.yml"]; assert.equal(ok.ok, true);
  assert.equal(run(F.world(), () => C.auditStack([7])).authorizes, false);
});

test("stack audit: a successful workflow_dispatch run for the same head is listed separately and never counted as the PR's check", () => {
  const w = F.world(); delete w.runs.test; w.dispatches = [{ id: 77, event: "workflow_dispatch", path: ".github/workflows/test.yml", status: "completed", conclusion: "success", head_sha: F.H }];
  const row = run(w, () => C.auditStack([7])).rows[0]; assert.equal(row.checks["test.yml"].ok, false); assert.equal(row.dispatches.length, 1);
});
