"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { Registry, rec, make, ready, toTesting, throwsCode, at, H, A, B, SHA } = require("./coordination-helpers");
const { analyze, cycles, filesOverlap } = require("../tools/coordination/graph"), G = require("../tools/coordination/gates"), Rep = require("../tools/coordination/report");
const an = (r, h = 2) => analyze(r.toJSON(), at(h));

/** a task driven all the way to accepted, reviewed by dev-c and accepted by boss */
function accept(r, id, dev = "dev-a", rev = A) { toTesting(r, id, dev, rev); r.transition(id, "review-ready", dev, at(2)); r.addReview(id, { reviewer: "dev-c", verdict: "approve", revision: rev }, at(3)); r.transition(id, "integration-ready", "boss", at(4)); r.transition(id, "accepted", "boss", at(5)); return r; }

test("circular dependencies are found, named, and keep every member out of the ready list", () => {
  const r = make(rec("AA-001", { deps: ["AA-003"] }), rec("AA-002", { deps: ["AA-001"] }), rec("AA-003", { deps: ["AA-002"] }), rec("AA-004"));
  const raw = JSON.parse(r.text()); raw.tasks["AA-005"] = rec("AA-005", { deps: ["AA-005"] }); throwsCode(() => r.addTask(rec("AA-005", { deps: ["AA-005"] }), "dev-a", at(1)), "INVALID_TASK");   // the registry refuses a self-dependency...
  const a = analyze(raw, at(2));                                                                                                                             // ...and the analyser still catches one that arrives in a file assert.deepEqual(a.cycles.map(c => c.slice().sort()), [["AA-001", "AA-002", "AA-003"], ["AA-005"]].sort(), "the three-task loop and the self-dependency");
  assert.deepEqual(a.ready, ["AA-004"]); for (const id of ["AA-001", "AA-002", "AA-003", "AA-005"]) assert.ok(a.blocked.find(b => b.id === id && b.why.some(w => w.kind === "cycle")), id + " is blocked by the cycle");
  throwsCode(() => r.transition("AA-001", "ready", "dev-a", at(1)), "DEPS_UNMET");
  assert.ok(a.actions.some(x => x.type === "fix-registry"), "the graph defect is reported as an action");
});

test("a dependency on a task that does not exist is reported, not ignored", () => {
  const r = make(rec("AA-001", { deps: ["ZZ-999"] }), rec("AA-002")); const a = an(r);
  assert.deepEqual(a.missing, [{ task: "AA-001", dep: "ZZ-999" }]); assert.ok(a.blocked.some(b => b.id === "AA-001" && b.why.some(w => w.kind === "missing" && /ZZ-999/.test(w.text))));
  assert.equal(Rep.build(r, at(2)).release.noRecordedBlockers, false, "a registry with a missing dependency cannot pass the release gate"); assert.ok(Rep.build(r, at(2)).release.blockers.some(b => /missing dependency ZZ-999/.test(b.why)));
});

test("dependent tasks become ready only when their dependencies are accepted", () => {
  const r = make("AA-001", rec("AA-002", { deps: ["AA-001"] }), rec("AA-003", { deps: ["AA-002"] }));
  assert.deepEqual(an(r).ready, ["AA-001"]); assert.deepEqual(an(r).blocked.map(b => b.id), ["AA-002", "AA-003"]);
  accept(r, "AA-001"); assert.deepEqual(an(r).ready, ["AA-002"], "only the next link opens");
  throwsCode(() => r.transition("AA-003", "ready", "dev-b", at(6)), "DEPS_UNMET");
});

test("file ownership overlap is detected for exact, directory and glob claims, and not for disjoint files", () => {
  assert.deepEqual(filesOverlap(["src/a.js"], ["src/b.js"]), []); assert.ok(filesOverlap(["src/"], ["src/a.js"]).length); assert.ok(filesOverlap(["tests/coord*.test.js"], ["tests/coordination-a.test.js"]).length);
  assert.ok(filesOverlap(["src/office.js"], ["src/office.js"]).length); assert.deepEqual(filesOverlap(["docs/"], ["src/"]), []);
  const r = make(rec("AA-001", { files: ["src/office.js"] }), rec("AA-002", { files: ["src/"] }), rec("AA-003", { files: ["docs/x.md"] }));
  assert.deepEqual(an(r).overlaps, [], "unstarted work does not own files yet");
  for (const [id, dev] of [["AA-001", "dev-a"], ["AA-002", "dev-b"], ["AA-003", "dev-b"]]) { ready(r, id, 1); r.claim(id, dev, at(1), { overlapAck: ["AA-001"] }); }
  const o = an(r).overlaps; assert.equal(o.length, 1); assert.deepEqual([o[0].a, o[0].b].sort(), ["AA-001", "AA-002"]);
});

test("integration-first: completed work is integrated before new feature work is offered", () => {
  const r = make("AA-001", "AA-002", rec("AA-003", { kind: "integration" })); toTesting(r, "AA-001"); r.transition("AA-001", "review-ready", "dev-a", at(2));
  ready(r, "AA-002", 2); ready(r, "AA-003", 2);
  let a = an(r); assert.equal(a.integrationPending, true); assert.ok(a.held.some(h => h.id === "AA-002" && /integration-first/.test(h.reason)), "the feature is held"); assert.ok(!a.suggestions.some(s => s.id === "AA-002"), "and not suggested"); assert.ok(a.suggestions.some(s => s.id === "AA-003"), "integration work is still offered");
  assert.deepEqual(a.awaitingReview, ["AA-001"]); assert.equal(a.actions[0].type, "review", "the first action is to review finished work");
  assert.ok(analyze(r.toJSON(), at(2), { allowFeatures: true }).suggestions.some(s => s.id === "AA-002"), "an explicit override releases features");
});

test("integration order follows dependencies, then priority, deterministically", () => {
  const r = make(rec("AA-001", { priority: "P2" }), rec("AA-002", { priority: "P0", deps: ["AA-001"] }), rec("AA-003", { priority: "P1" }));
  for (const id of ["AA-001", "AA-003"]) toTesting(r, id, "dev-a", id === "AA-001" ? A : B);
  // AA-002 depends on AA-001, so it cannot leave queued; force its status through the data to test ordering alone
  const d = JSON.parse(r.text()); for (const id of ["AA-001", "AA-003"]) { d.tasks[id].status = "integration-ready"; d.tasks[id].reviews = [{ reviewer: "dev-c", verdict: "approve", revision: d.tasks[id].revision, at: at(3) }]; d.tasks[id].lease = null; d.tasks[id].owner = null; }
  const o1 = analyze(d, at(4)).integrationOrder; assert.deepEqual(o1, ["AA-003", "AA-001"], "P1 before P2 when independent"); assert.deepEqual(analyze(JSON.parse(JSON.stringify(d)), at(4)).integrationOrder, o1, "same input, same order");
  d.tasks["AA-003"].deps = ["AA-001"]; assert.deepEqual(analyze(d, at(4)).integrationOrder, ["AA-001", "AA-003"], "a dependency forces its order");
});

test("stale or unavailable owners are surfaced with a notice action, never reassigned", () => {
  const r = ready(make("AA-001", "AA-002"), "AA-002"); ready(r, "AA-001"); r.claim("AA-001", "dev-a", at(0), { leaseMs: 6 * H }); r.claim("AA-002", "dev-b", at(0), { leaseMs: 100 * H });
  let a = an(r, 3); assert.deepEqual(a.stalled.map(x => x.id), [], "recent activity, valid lease"); a = an(r, 7); assert.deepEqual(a.stalled.map(x => x.id), ["AA-001"], "lease expired");
  assert.equal(a.actions.find(x => x.task === "AA-001").type, "lease-notice"); assert.equal(r.task("AA-001").owner, "dev-a");
  a = an(r, 30); assert.ok(a.stalled.some(x => x.id === "AA-002" && !x.leaseExpired), "quiet for 24 h even though the lease is long"); assert.equal(a.actions.find(x => x.task === "AA-002").type, "ask-status");
  assert.equal(r.task("AA-002").owner, "dev-b");
});

test("reviewers are never suggested for their own work; work awaiting consolidation is listed", () => {
  const r = toTesting(make("AA-001"), "AA-001"); r.transition("AA-001", "review-ready", "dev-a", at(2)); const a = an(r);
  assert.ok(a.actions.find(x => x.type === "review" && x.task === "AA-001") && !(a.actions.find(x => x.type === "review").reviewers || []).includes("dev-a"));
  r.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: A }, at(3)); r.transition("AA-001", "integration-ready", "boss", at(4)); r.transition("AA-001", "accepted", "boss", at(5));
  assert.deepEqual(an(r, 6).awaitingConsolidation, ["AA-001"]); r.consolidate("AA-001", B, "boss", at(6)); assert.deepEqual(an(r, 7).awaitingConsolidation, []);
  assert.equal(r.consolidate("AA-001", B, "boss", at(8)).duplicate, true); throwsCode(() => r.consolidate("AA-001", "xyz", "boss", at(8)), "BAD_REVISION");
});

test("the release gate refuses open release blockers, open security work, unproven acceptance and graph defects", () => {
  const r = make(rec("RB-001", { releaseBlocker: true }), rec("SE-001", { kind: "security", security: true }), "AA-001");
  let g = G.releaseGate(r.toJSON()); assert.equal(g.ok, false); assert.ok(g.blockers.some(b => b.task === "RB-001") && g.blockers.some(b => b.task === "SE-001"));
  const d = JSON.parse(r.text()); d.tasks["AA-001"].status = "accepted"; assert.ok(G.releaseGate(d).blockers.some(b => b.task === "AA-001" && /without proof/.test(b.why)), "accepted without evidence or reviews is not proof");
  const acc = make(rec("RB-001", { releaseBlocker: true })); accept(acc, "RB-001"); assert.equal(G.releaseGate(acc.toJSON()).ok, false, "accepted but not consolidated"); acc.consolidate("RB-001", B, "boss", at(6)); g = G.releaseGate(acc.toJSON()); assert.equal(g.ok, true, JSON.stringify(g.blockers));
  acc.addTask(rec("AA-009", { deps: ["ZZ-001"] }), "dev-a", at(7)); assert.equal(G.releaseGate(acc.toJSON(), analyze(acc.toJSON(), at(8))).ok, false, "a dangling dependency blocks release");
});

test("stale evidence cannot satisfy the gate, even through the accept path", () => {
  const r = toTesting(make("AA-001"), "AA-001"); r.transition("AA-001", "review-ready", "dev-a", at(2)); r.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: A }, at(3)); r.transition("AA-001", "integration-ready", "boss", at(4));
  r.setRevision("AA-001", B, "dev-a", at(5)); assert.equal(r.task("AA-001").status, "active", "new commit invalidates review and evidence");
  const d = JSON.parse(r.text()); d.tasks["AA-001"].status = "integration-ready"; d.tasks["AA-001"].lease = null; d.tasks["AA-001"].owner = null; const t = d.tasks["AA-001"];
  assert.equal(G.acceptGate(d, t).ok, false); assert.ok(G.acceptGate(d, t).problems.some(p => /tests/.test(p)) && G.acceptGate(d, t).problems.some(p => /approval|review/i.test(p)));
});
