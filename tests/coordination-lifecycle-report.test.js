"use strict";
// An ended AI turn is not a completed assignment: only exact-revision evidence in the registry can say a task is tested or completed.
const test = require("node:test"), assert = require("node:assert/strict");
const { make, rec, toTesting, at, A, B } = require("./coordination-helpers");
const L = require("../tools/coordination/lifecycle-report");
const lane = events => ({ actor: "dev-a", records: events.map(([event, h]) => ({ actor: "dev-a", event, at: at(h), session: "a".repeat(64) })), sessions: [], invalid: 0 });
const json = r => JSON.parse(JSON.stringify(r.toJSON()));
const row = (r, ev, id = "AAA-001", h = 10) => L.build({ actor: "dev-a", lane: lane(ev), registry: json(r), now: at(h) }).tasks.find(t => t.id === id);

test("a turn that ends while the task is active is reported as an ended turn, never as done", () => {
  const r = make(rec("AAA-001")); r.transition("AAA-001", "ready", "dev-a", at(0)); r.claim("AAA-001", "dev-a", at(1)); r.transition("AAA-001", "active", "dev-a", at(1));
  const t = row(r, [["Stop", 3], ["SessionEnd", 4]]);
  assert.equal(t.completion, "not-complete"); assert.match(t.note, /session ended .* not complete: do not report it as done/); assert.equal(t.lastActivityEnd.event, "SessionEnd");
});
test("passing evidence typed by a person does not make a task tested; the same evidence read from GitHub does", () => {
  const r = make(rec("AAA-001")); r.transition("AAA-001", "ready", "dev-a", at(0)); r.claim("AAA-001", "dev-a", at(1)); r.transition("AAA-001", "active", "dev-a", at(1)); r.setRevision("AAA-001", A, "dev-a", at(1), null);
  r.addEvidence("AAA-001", { kind: "tests", result: "pass", revision: A, runId: "typed" }, "dev-a", at(2));
  let t = row(r, [["Stop", 3]]); assert.equal(t.completion, "not-complete"); assert.ok(t.why.some(w => /typed by a person/.test(w)), t.why.join("; "));
  r.addEvidence("AAA-001", { kind: "tests", result: "pass", revision: A, runId: "gh1" }, "github", at(3));
  t = row(r, [["Stop", 4]]); assert.equal(t.completion, "tested"); assert.match(t.note, /tested, not accepted/);
});
test("evidence for an older revision does not count after the branch moves", () => {
  const r = toTesting(make(rec("AAA-001")), "AAA-001", "dev-a", A); assert.equal(row(r, []).completion, "tested");
  r.setRevision("AAA-001", B, "dev-a", at(5), null); const t = row(r, [["Stop", 6]]); assert.equal(t.completion, "not-complete"); assert.ok(t.why.some(w => /no tests evidence/.test(w)));
});
test("a failing hosted check is tests-failing even after the turn ended quietly", () => {
  const r = toTesting(make(rec("AAA-001")), "AAA-001", "dev-a", A); r.addEvidence("AAA-001", { kind: "tests", result: "fail", revision: A, runId: "gh2", check: "shard 2" }, "github", at(4));
  const t = row(r, [["Stop", 5]]); assert.equal(t.completion, "tests-failing"); assert.ok(t.why.some(w => /failed/.test(w)));
});
test("completed means accepted and the accept gate still passes; an accepted task whose proof is gone is not completed", () => {
  const r = toTesting(make(rec("AAA-001")), "AAA-001", "dev-a", A); r.addReview("AAA-001", { reviewer: "dev-c", verdict: "approve", revision: A }, at(6));
  const j = json(r), id = "AAA-001"; assert.equal(L.classify(j, j.tasks[id]).class, "tested", "evidence and a review are not yet acceptance");
  j.tasks[id].status = "accepted"; assert.equal(L.classify(j, j.tasks[id]).class, "completed");
  const noReview = JSON.parse(JSON.stringify(j)); noReview.tasks[id].reviews = []; assert.equal(L.classify(noReview, noReview.tasks[id]).class, "not-complete"); assert.match(L.classify(noReview, noReview.tasks[id]).why[0], /accept gate fails now/);
  const noProof = JSON.parse(JSON.stringify(j)); noProof.tasks[id].evidence = []; assert.equal(L.classify(noProof, noProof.tasks[id]).class, "not-complete");
  const out = L.build({ actor: "dev-a", lane: lane([["Stop", 8]]), registry: j, now: at(9) }).tasks[0]; assert.equal(out.completion, "completed"); assert.equal(out.note, undefined, "an ended turn adds nothing to a task that really is complete");
});
test("report is advisory, carries the statement, ignores other developers' tasks and unreadable records", () => {
  const r = make(rec("AAA-001"), rec("BBB-001")); r.transition("BBB-001", "ready", "dev-b", at(0)); r.claim("BBB-001", "dev-b", at(1));
  const out = L.build({ actor: "dev-a", lane: { records: [], sessions: [], invalid: 2 }, registry: json(r), now: at(2) });
  assert.equal(out.authorizes, false); assert.equal(out.advisory, true); assert.equal(out.tasks.length, 0); assert.match(out.statement, /not a completed assignment/); assert.match(out.warnings[0], /2 unreadable/);
});
