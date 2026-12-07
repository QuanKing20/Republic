"use strict";
// Claude 2 QA lane (issue #65): the machine-readable review inventory. A finding must carry a severity from the written rubric, a decided task is never listed as
// unreviewed, and the counts in the committed inventory agree with the reports they were built from (the plan itself is a CI artifact and is not in the repository).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "../qa-review"), reports = fs.readdirSync(path.join(dir, "reports")).filter(f => f.endsWith(".json")).map(f => [f, JSON.parse(fs.readFileSync(path.join(dir, "reports", f), "utf8"))]);
const decisions = reports.flatMap(([f, r]) => (r.decisions || []).map(d => ({ ...d, report: f })));
const FINDING = ["defect", "improvement", "needs-evidence"];

test("every defect, improvement and needs-evidence decision has a severity from the rubric", () => {
  const bad = decisions.filter(d => FINDING.includes(d.disposition) && !["high", "medium", "low"].includes(d.severity));
  assert.deepEqual(bad.map(d => d.report + ":" + d.key.slice(0, 8)), [], "rate each finding: high = a gate/test/report can pass or stay silent while broken; medium = a tool misreports or loses evidence, or a player-facing fault with a workaround; low = robustness or cosmetic");
});
test("a defect that is marked fixed says what fixed it, and an open one says what is next", () => {
  for (const d of decisions.filter(d => d.disposition === "defect")) assert.ok(String(d.evidence || "").length > 40, d.key.slice(0, 8) + " has evidence");
  for (const d of decisions.filter(d => FINDING.includes(d.disposition) && d.status !== "fixed")) assert.ok(String(d.nextAction || "").length > 10, "open finding " + d.key.slice(0, 8) + " names its next action");
});
test("the committed inventory agrees with the reports", () => {
  const inv = JSON.parse(fs.readFileSync(path.join(dir, "inventory", "inventory.json"), "utf8")), uniq = new Map(decisions.map(d => [d.key, d]));
  assert.equal(inv.summary.reviewed, uniq.size, "decisions in reports = tasks reviewed in the inventory (run: node tools/qa/review-packets.js inventory --to=qa-review/inventory)");
  const findings = [...uniq.values()].filter(d => FINDING.includes(d.disposition));
  assert.equal(inv.findings.length, findings.length); assert.equal(inv.summary.unratedFindings, 0);
  assert.equal(inv.findings.filter(f => f.status === "open").length, findings.filter(d => d.status !== "fixed").length, "open findings agree");
  const un = fs.readFileSync(path.join(dir, "inventory", "unreviewed.jsonl"), "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l).key);
  assert.equal(un.length, inv.summary.unreviewed); assert.equal(un.some(k => uniq.has(k)), false, "a decided task is not listed as unreviewed"); assert.equal(inv.summary.tasks, inv.summary.reviewed + inv.summary.unreviewed);
});
