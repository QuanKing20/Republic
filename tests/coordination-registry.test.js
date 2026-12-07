"use strict";
process.env.REPUBLIC_COORD_TEST_CLOCK = "1"; // lets spawned CLI processes take --now, which is refused otherwise
const test = require("node:test"), assert = require("node:assert/strict");
const { Registry, rec, make, ready, toTesting, throwsCode, at, H, A, B, SHA } = require("./coordination-helpers");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const { save, withLock } = require("../tools/coordination/registry");

test("a task walks the whole lifecycle only through validated transitions", () => {
  const r = make("AA-001"); assert.equal(r.task("AA-001").status, "queued");
  throwsCode(() => r.transition("AA-001", "accepted", "dev-a", at(1)), "BAD_TRANSITION");
  throwsCode(() => r.transition("AA-001", "active", "dev-a", at(1)), "BAD_TRANSITION");
  ready(r, "AA-001"); r.claim("AA-001", "dev-a", at(1)); r.transition("AA-001", "active", "dev-a", at(2));
  r.setRevision("AA-001", A, "dev-a", at(2)); r.addEvidence("AA-001", { kind: "tests", result: "pass", revision: A, runId: "1" }, "github", at(3));
  r.complete("AA-001", "dev-a", at(3)); assert.equal(r.task("AA-001").status, "testing");
  r.transition("AA-001", "review-ready", "dev-a", at(4));
  throwsCode(() => r.transition("AA-001", "integration-ready", "dev-a", at(5)), "REVIEW_MISSING");
  r.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: A }, at(5));
  r.transition("AA-001", "integration-ready", "boss", at(6));
  throwsCode(() => r.transition("AA-001", "accepted", "dev-a", at(7)), "SELF_ACCEPT");
  r.transition("AA-001", "accepted", "boss", at(7)); assert.equal(r.task("AA-001").status, "accepted");
  throwsCode(() => r.transition("AA-001", "active", "dev-a", at(8)), "BAD_TRANSITION");
});

test("two developers cannot both hold a task; the second claim is refused and changes nothing", () => {
  const r = ready(make("AA-001"), "AA-001"); r.claim("AA-001", "dev-a", at(1)); const before = r.text();
  throwsCode(() => r.claim("AA-001", "dev-b", at(2)), "LEASE_HELD"); assert.equal(r.text(), before, "a refused claim leaves the registry byte-identical");
  assert.equal(r.task("AA-001").owner, "dev-a");
});

test("concurrent claims from two processes: exactly one wins, the other is told why", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coord-")), f = path.join(dir, "r.json");
  const r = ready(make("AA-001"), "AA-001"); fs.writeFileSync(f, r.text());
  const a = Registry.load(f), b = Registry.load(f), rev = a.rev;               // both read the same revision
  a.claim("AA-001", "dev-a", at(1)); save(f, a, rev);                           // the first writer wins
  b.claim("AA-001", "dev-b", at(1));                                            // valid against b's stale copy...
  throwsCode(() => save(f, b, rev), "REV_CONFLICT");                            // ...but the shared file refuses it
  assert.equal(Registry.load(f).task("AA-001").owner, "dev-a");
  // a held lock file blocks a second writer rather than letting both write
  fs.writeFileSync(f + ".lock", "123"); throwsCode(() => withLock(f, () => 1), "LOCKED"); fs.rmSync(f + ".lock");
  // a stale lock from a dead process is cleared
  fs.writeFileSync(f + ".lock", "123"); const old = new Date(Date.now() - 120e3); fs.utimesSync(f + ".lock", old, old); assert.equal(withLock(f, () => "ok"), "ok");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a real second process cannot overwrite the first: the CLI reports the conflict", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coord-")), f = path.join(dir, "r.json"), cli = path.join(__dirname, "../tools/coordination/cli.js");
  fs.writeFileSync(f, ready(make("AA-001"), "AA-001").text());
  const run = (dev) => { try { return { out: cp.execFileSync(process.execPath, [cli, "claim", "AA-001", `--file=${f}`, `--as=${dev}`, `--now=${at(1)}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }), code: 0 }; } catch (e) { return { code: e.status, err: String(e.stderr) }; } };
  const first = run("dev-a"), second = run("dev-b");
  assert.equal(first.code, 0); assert.equal(second.code, 2); assert.match(second.err, /LEASE_HELD/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("an expired lease is flagged once and never reassigned; only owner action or a noticed takeover changes ownership", () => {
  const r = ready(make("AA-001"), "AA-001"); r.claim("AA-001", "dev-a", at(0), { leaseMs: 24 * H }); r.transition("AA-001", "active", "dev-a", at(1));
  assert.deepEqual(r.sweep(at(10)), [], "a valid lease is untouched");
  assert.deepEqual(r.sweep(at(25)), ["AA-001"]); assert.deepEqual(r.sweep(at(26)), [], "flagged once, not every sweep");
  assert.equal(r.task("AA-001").owner, "dev-a", "expiry does not reassign"); assert.equal(r.task("AA-001").status, "active");
  throwsCode(() => r.claim("AA-001", "dev-b", at(30)), "LEASE_EXPIRED_UNRESOLVED");
  throwsCode(() => r.takeover("AA-001", "dev-b", at(30), "silent"), "GRACE_PERIOD");                 // 48 h grace not over
  throwsCode(() => r.takeover("AA-001", "dev-b", at(80), "silent"), "NO_NOTICE");                    // grace over, but nobody asked the owner
  r.notice("AA-001", "boss", at(70), "lease expired");
  throwsCode(() => r.takeover("AA-001", "dev-b", at(80), "x"), "NO_NOTICE");                          // notice is too recent (<24 h)
  r.touch("AA-001", "dev-a", at(85), "commit");
  throwsCode(() => r.takeover("AA-001", "dev-b", at(100), "x"), "OWNER_ACTIVE");                     // the owner was seen after expiry
  const r2 = ready(make("AA-002"), "AA-002"); r2.claim("AA-002", "dev-a", at(0)); r2.sweep(at(25)); r2.notice("AA-002", "boss", at(30), "ping");
  r2.takeover("AA-002", "dev-b", at(80), "no reply for 3 days"); assert.equal(r2.task("AA-002").owner, "dev-b"); assert.equal(r2.task("AA-002").prevOwners[0].owner, "dev-a");
  assert.equal(r2.task("AA-002").lease.owner, "dev-b", "the new lease belongs to the new owner");
  // the owner can always renew an expired lease
  const r3 = ready(make("AA-003"), "AA-003"); r3.claim("AA-003", "dev-a", at(0)); r3.sweep(at(30)); r3.renew("AA-003", "dev-a", at(31)); assert.equal(r3.leaseState(r3.task("AA-003"), at(32)), "valid");
  assert.equal(r3.task("AA-003").lease.expiredAt, undefined);
});

test("work in progress limits and ownership checks", () => {
  const r = make("AA-001", "AA-002", "AA-003", "AA-004"); for (const id of ["AA-001", "AA-002", "AA-003", "AA-004"]) ready(r, id);
  r.claim("AA-001", "dev-a", at(1)); r.claim("AA-002", "dev-a", at(1)); r.claim("AA-003", "dev-a", at(1));
  throwsCode(() => r.claim("AA-004", "dev-a", at(1)), "WIP_LIMIT");
  throwsCode(() => r.renew("AA-001", "dev-b", at(2)), "NOT_OWNER"); throwsCode(() => r.transition("AA-001", "active", "dev-b", at(2)), "NOT_OWNER");
  throwsCode(() => r.claim("AA-001", "ghost", at(2)), "NO_DEVELOPER"); throwsCode(() => r.claim("AA-099", "dev-b", at(2)), "NO_TASK");
});

test("conflicting file ownership is refused until acknowledged", () => {
  const r = make(rec("AA-001", { files: ["src/office.js"] }), rec("AA-002", { files: ["src/office.js", "src/x.js"] }), rec("AA-003", { files: ["docs/"] })); for (const id of ["AA-001", "AA-002", "AA-003"]) ready(r, id);
  r.claim("AA-001", "dev-a", at(1)); throwsCode(() => r.claim("AA-002", "dev-b", at(1)), "FILE_CONFLICT");
  r.claim("AA-003", "dev-b", at(1)); r.claim("AA-002", "dev-b", at(2), { overlapAck: ["AA-001"] }); assert.equal(r.task("AA-002").owner, "dev-b");
  assert.deepEqual(r.toJSON().events.find(e => e.type === "claimed" && e.task === "AA-002").data.overlapAck, ["AA-001"], "the acknowledgement is recorded");
});

test("evidence counts only for the task's exact revision; a new revision sends finished work back", () => {
  const r = toTesting(make("AA-001"), "AA-001");
  assert.equal(r.addEvidence("AA-001", { kind: "tests", result: "pass", revision: B, runId: "x" }, "dev-a", at(2)).stale, true, "evidence for another commit is recorded as stale");
  r.transition("AA-001", "review-ready", "dev-a", at(3));
  const mv = r.setRevision("AA-001", B, "dev-a", at(4)); assert.equal(mv.movedBackFrom, "review-ready"); assert.equal(r.task("AA-001").status, "active");
  // the stale B-evidence recorded earlier now matches, but A-evidence no longer does
  const G = require("../tools/coordination/gates"); assert.equal(G.evidenceStatus(r.task("AA-001")).ok, true);
  r.setRevision("AA-001", SHA("c"), "dev-a", at(5)); assert.equal(G.evidenceStatus(r.task("AA-001")).ok, false);
  assert.deepEqual(G.evidenceStatus(r.task("AA-001")).missing, ["tests"]); assert.equal(G.evidenceStatus(r.task("AA-001")).staleCount, 2);
  r.complete("AA-001", "dev-a", at(6)); throwsCode(() => r.transition("AA-001", "review-ready", "dev-a", at(6)), "EVIDENCE_MISSING");
});

test("a later failing run overrides an earlier pass; a duplicate result is stored once", () => {
  const r = toTesting(make("AA-001"), "AA-001"); const n = r.task("AA-001").evidence.length;
  assert.equal(r.addEvidence("AA-001", { kind: "tests", result: "pass", revision: A, runId: "r1" }, "dev-a", at(2)).duplicate, true); assert.equal(r.task("AA-001").evidence.length, n);
  r.addEvidence("AA-001", { kind: "tests", result: "fail", revision: A, runId: "r2", at: at(5) }, "dev-a", at(5));
  throwsCode(() => r.transition("AA-001", "review-ready", "dev-a", at(6)), "EVIDENCE_MISSING");
  throwsCode(() => r.addEvidence("AA-001", { kind: "tests", result: "pass", revision: "abc" }, "dev-a", at(6)), "BAD_EVIDENCE");
});

test("reviews must be independent, registered, and of the exact revision", () => {
  const r = toTesting(make("AA-001"), "AA-001"); r.transition("AA-001", "review-ready", "dev-a", at(2));
  throwsCode(() => r.addReview("AA-001", { reviewer: "dev-a", verdict: "approve", revision: A }, at(3)), "SELF_REVIEW");
  throwsCode(() => r.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: B }, at(3)), "REVISION_MISMATCH");
  throwsCode(() => r.addReview("AA-001", { reviewer: "nobody", verdict: "approve", revision: A }, at(3)), "NO_DEVELOPER");
  r.addReview("AA-001", { reviewer: "dev-c", verdict: "changes", revision: A }, at(3)); throwsCode(() => r.transition("AA-001", "integration-ready", "boss", at(4)), "REVIEW_MISSING");
  r.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: A, at: at(5) }, at(5)); r.transition("AA-001", "integration-ready", "boss", at(6));
  assert.equal(r.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: A, at: at(5) }, at(7)).duplicate, true);
});

test("security tasks need two independent approvals", () => {
  const r = make(rec("SEC-001", { kind: "security", security: true, releaseBlocker: true })); ready(r, "SEC-001"); r.claim("SEC-001", "dev-a", at(1)); r.transition("SEC-001", "active", "dev-a", at(1)); r.setRevision("SEC-001", A, "dev-a", at(1));
  r.addEvidence("SEC-001", { kind: "tests", result: "pass", revision: A, runId: "1" }, "dev-a", at(1)); r.addEvidence("SEC-001", { kind: "security", result: "pass", revision: A, runId: "2" }, "dev-a", at(1));
  r.complete("SEC-001", "dev-a", at(2)); r.transition("SEC-001", "review-ready", "dev-a", at(2)); r.addReview("SEC-001", { reviewer: "dev-c", verdict: "approve", revision: A }, at(3));
  throwsCode(() => r.transition("SEC-001", "integration-ready", "boss", at(4)), "REVIEW_MISSING"); r.addReview("SEC-001", { reviewer: "dev-d", verdict: "approve", revision: A }, at(4)); r.transition("SEC-001", "integration-ready", "boss", at(5));
});

test("duplicate completion events and repeated calls change nothing", () => {
  const r = make("AA-001"); ready(r, "AA-001"); r.claim("AA-001", "dev-a", at(1)); r.transition("AA-001", "active", "dev-a", at(1)); r.setRevision("AA-001", A, "dev-a", at(1)); r.addEvidence("AA-001", { kind: "tests", result: "pass", revision: A, runId: "1" }, "dev-a", at(1));
  assert.equal(r.complete("AA-001", "dev-a", at(2), "evt-9").duplicate, false); const snap = r.text();
  assert.equal(r.complete("AA-001", "dev-a", at(3), "evt-9").duplicate, true); assert.equal(r.complete("AA-001", "dev-a", at(4)).duplicate, true); assert.equal(r.text(), snap, "no event, no revision bump");
  assert.equal(r.observe("run:1:1", "AA-001", "dev-a", at(5), "ci").duplicate, false); assert.equal(r.observe("run:1:1", "AA-001", "dev-a", at(6), "ci").duplicate, true);
  assert.equal(r.setRevision("AA-001", A, "dev-a", at(7)).duplicate, true);
});

test("malformed task records and registries are rejected with a reason and never half-applied", () => {
  const r = make(); const before = r.text();
  for (const [bad, re] of [[{ ...rec("AA-001"), id: "bad id" }, /id/i], [{ ...rec("AA-001"), kind: "magic" }, /kind/i], [{ ...rec("AA-001"), priority: "P9" }, /priority/i], [{ ...rec("AA-001"), acceptance: "x" }, /acceptance/i], [{ ...rec("AA-001"), status: "ready" }, /start queued|queued/i], [{ ...rec("AA-001"), deps: "x" }, /deps/i], [null, /./]]) { assert.throws(() => r.addTask(bad, "dev-a", at(1)), re); }
  assert.equal(r.text(), before, "failed additions leave nothing behind");
  r.addTask(rec("AA-001"), "dev-a", at(1)); throwsCode(() => r.addTask(rec("AA-001"), "dev-a", at(2)), "DUPLICATE_TASK");
  r.addTask(rec("AA-002", { acceptance: [] }), "dev-a", at(1)); throwsCode(() => r.transition("AA-002", "ready", "dev-a", at(2)), "NO_ACCEPTANCE");   // a backlog idea may wait, but cannot be started without criteria
  throwsCode(() => Registry.parse("{nope"), "MALFORMED"); throwsCode(() => Registry.parse("[]"), "INVALID"); throwsCode(() => Registry.parse(JSON.stringify({ version: 2, rev: 0, developers: {}, tasks: {}, events: [] })), "INVALID");
  const d = JSON.parse(r.text()); d.tasks["AA-001"].status = "active"; throwsCode(() => new Registry(d), "INVALID");                       // active without a lease
  const e = JSON.parse(r.text()); e.tasks["AA-001"].owner = "x"; throwsCode(() => new Registry(e), "INVALID");
  const f = JSON.parse(r.text()); f.tasks["AA-001"].id = "AA-002"; throwsCode(() => new Registry(f), "INVALID");                            // key and id disagree
  const g = JSON.parse(r.text()); g.tasks["AA-001"].evidence = [{ kind: "tests", result: "pass", revision: "short", at: "x" }]; throwsCode(() => new Registry(g), "INVALID");
});

test("blocking records why, remembers the previous state, and resumes only when every blocker is cleared", () => {
  const r = make("AA-001"); ready(r, "AA-001"); r.claim("AA-001", "dev-a", at(1)); r.transition("AA-001", "active", "dev-a", at(1));
  r.block("AA-001", "waiting for hosted runner", "dev-a", at(2)); r.block("AA-001", "needs review of #1", "dev-a", at(2)); assert.equal(r.task("AA-001").status, "blocked");
  const [b1, b2] = r.task("AA-001").blockers.map(b => b.id); r.unblock("AA-001", b1, "dev-a", at(3)); assert.equal(r.task("AA-001").status, "blocked", "one blocker left");
  r.unblock("AA-001", b2, "dev-a", at(4)); assert.equal(r.task("AA-001").status, "active", "back where it was");
  throwsCode(() => r.unblock("AA-001", "nope", "dev-a", at(5)), "NO_BLOCKER");
});

test("the event log is bounded and keeps the newest events", () => {
  const r = Registry.empty({ "dev-a": { role: "d" } }); r.cfg.maxEvents = 50;
  for (let i = 0; i < 80; i++) r.addTask(rec("TS-" + i.toString().padStart(3, "0")), "dev-a", at(i));
  assert.equal(r.toJSON().events.length, 50); assert.equal(r.toJSON().dropped, 30); assert.match(r.toJSON().events[49].id, /created:TS-079/);
});

test("a completion event redelivered after the task was reopened does not complete it again", () => {
  const r = make("AA-001"); ready(r, "AA-001"); r.claim("AA-001", "dev-a", at(1)); r.transition("AA-001", "active", "dev-a", at(1)); r.setRevision("AA-001", A, "dev-a", at(1));
  assert.equal(r.complete("AA-001", "dev-a", at(2), "evt-1").duplicate, false); r.setRevision("AA-001", B, "dev-a", at(3)); assert.equal(r.task("AA-001").status, "active", "new commit reopened the work");
  assert.equal(r.complete("AA-001", "dev-a", at(3.5), "evt-1").duplicate, true, "the same event id is not a new completion"); assert.equal(r.task("AA-001").status, "active");
  assert.equal(r.complete("AA-001", "dev-a", at(4), "evt-2").duplicate, false); assert.equal(r.task("AA-001").status, "testing", "a genuinely new completion still works");
});

test("a review by the current owner never counts, even if it was recorded before a takeover", () => {
  const G = require("../tools/coordination/gates"); const t = rec("AA-001", { owner: "dev-c", revision: A, reviews: [{ reviewer: "dev-c", verdict: "approve", revision: A, at: at(1) }, { reviewer: "dev-d", verdict: "approve", revision: A, at: at(1) }] });
  assert.deepEqual(G.approvals(t).approve, ["dev-d"]);
});

test("checks sharing a long name prefix keep distinct evidence event identities", () => {
  const r = toTesting(make("AA-001"), "AA-001");
  const shared="desktop compatibility checks on Windows ";
  for (const [runId,suffix] of [["1","and Chromium"],["2","and Edge"]]) {
    r.addEvidence("AA-001", {kind:"browser",result:"pass",revision:A,check:shared+suffix,runId}, "dev-a", at(5));
  }
  const restored=Registry.parse(r.text());
  assert.equal(restored.task("AA-001").evidence.filter(e=>e.kind==="browser").length, 2);
});
