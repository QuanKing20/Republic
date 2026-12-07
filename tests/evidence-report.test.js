"use strict";
// The exact-revision evidence report must say HOLD whenever any item is missing, stale, or moved, and may say READY-FOR-DECISION only for a complete, exact set.
const { test, beforeEach } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const C = require("../tools/ci/integration-controller"), E = require("../tools/ci/evidence-report"), F = require("./helpers/fake-github");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ev-"));
const asm = (over = {}) => { const f = path.join(tmp, "asm" + Math.random() + ".json"); fs.writeFileSync(f, JSON.stringify({ ok: true, commit: F.C, of: 4, casesDigest: "d".repeat(64), totals: { cases: 100, files: 10 }, problems: [], ...over })); return f; };
const fnd = (list = []) => { const f = path.join(tmp, "f" + Math.random() + ".json"); fs.writeFileSync(f, JSON.stringify({ findings: list })); return f; };
const good = (w) => ({ review: "https://github.com/QuanKing20/Republic/pull/7#pullrequestreview-1", assembly: asm(), findings: fnd(), now: 0 });
let w; beforeEach(() => { w = F.world(); F.install(C, w); });

test("a complete, exact evidence set is READY-FOR-DECISION and still authorizes nothing", () => {
  const r = E.build(7, good()); assert.deepEqual(r.hold, []); assert.equal(r.verdict, "READY-FOR-DECISION"); assert.equal(r.authorizes, false);
  assert.equal(r.revision.head, F.H); assert.equal(r.revision.combined, F.C); assert.match(r.revision.tree, /^t/); assert.equal(r.gate.status, "review-required");
  assert.ok(r.workflows["test.yml"].jobs.includes("test:pass")); assert.match(E.markdown(r), /READY-FOR-DECISION/); assert.equal(w.calls.filter(c => c[0] === "pr" && c[1] === "merge").length, 0);
});
test("missing review reference, assembly or findings list each force HOLD", () => {
  for (const [k, re] of [["review", /independent technical review/], ["assembly", /shard-assembly/], ["findings", /findings list/]]) { const o = good(); delete o[k]; const r = E.build(7, o); assert.equal(r.verdict, "HOLD", k); assert.match(r.hold.join("\n"), re); }
});
test("a failed, unassembled, wrong-commit or unresolved evidence item forces HOLD", () => {
  assert.match(E.build(7, { ...good(), assembly: asm({ ok: false, problems: ["x"] }) }).hold.join(), /not ok/);
  assert.match(E.build(7, { ...good(), assembly: asm({ commit: "9".repeat(40) }) }).hold.join(), /not on this head or combined/);
  assert.match(E.build(7, { ...good(), findings: fnd([{ id: "BL-1", status: "open" }]) }).hold.join(), /1 unresolved/);
  assert.equal(E.build(7, { ...good(), findings: fnd([{ id: "BL-1", status: "resolved" }]) }).verdict, "READY-FOR-DECISION");
  assert.match(E.build(7, { ...good(), assembly: "/nonexistent.json" }).hold.join(), /unreadable/);
});
test("a skipped, failed, cancelled or missing required check cannot produce READY", () => {
  for (const [key, patch] of [["test", { conclusion: "failure" }], ["test", { conclusion: "cancelled" }], ["qa", { conclusion: "skipped" }], ["gate", { status: "in_progress", conclusion: null }]]) {
    w = F.world(); w.runs[key] = { ...w.runs[key], ...patch }; F.install(C, w); assert.equal(E.build(7, good()).verdict, "HOLD", key + JSON.stringify(patch));
  }
  w = F.world(); delete w.runs.test; F.install(C, w); assert.equal(E.build(7, good()).verdict, "HOLD");
});
test("a candidate that changes the gate is HOLD (self-attested evidence)", () => {
  w = F.world({ files: ["tools/ci/shard.js", "tests/x.test.js"] }); F.install(C, w); const r = E.build(7, good()); assert.equal(r.verdict, "HOLD"); assert.match(r.hold.join(), /self-attested/); assert.equal(r.gate.gateChanged, true);
});
test("src changes need assembled full-suite evidence (risk class), and the risk class is reported", () => {
  const o = good(); delete o.assembly; const r = E.build(7, o); assert.ok(r.risk.full_required); assert.match(r.hold.join(), /FULL acceptance/);
});
test("a head that moves while the report is built is HOLD", () => {
  w = F.world({ rereadHead: "f".repeat(40) }); F.install(C, w); const r = E.build(7, good()); assert.equal(r.verdict, "HOLD");
});
test("an unreadable combined tree is HOLD", () => {
  const api = C.io.api; C.io.api = s => { if (/^git\/commits\//.test(s)) throw Error("404"); return api(s); }; try { assert.match(E.build(7, good()).hold.join(), /combined tree/); } finally { C.io.api = api; }
});
