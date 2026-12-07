"use strict";
// Writes out/ledger.json: one row per contract with its status on three separate axes. A contract title looks like "[CR-012] creator: Neutral never shows another presentation @semantic".
//   executed  - the controls it really clicked (annotations of type "control"); a green line count says nothing about this
//   semantic  - did the read-only state/visible outcome match the expectation (verified | failed | blocked)
//   visual    - did a screenshot match its reviewed baseline (verified | failed | blocked | none)
const fs = require("fs"), path = require("path");
class LedgerReporter {
  constructor(o) { this.out = (o && o.out) || path.join(__dirname, "..", "out"); this.rows = []; }
  onTestEnd(test, result) {
    const m = /^\[([A-Z]+-[\w.-]+)\]\s*([^:]+):\s*(.*?)(?:\s+@(\w+))?$/.exec(test.title) || [null, "UNNAMED", "?", test.title, "semantic"];
    const ann = test.annotations, ctl = ann.filter(a => a.type === "control").map(a => a.description), blocked = (ann.find(a => a.type === "blocked") || {}).description;
    const axis = m[4] || "semantic", status = blocked ? "blocked" : result.status === "passed" ? "verified" : result.status === "skipped" ? "blocked" : result.status === "interrupted" ? "interrupted" : "failed";
    const err = String((result.errors && result.errors[0] && result.errors[0].message) || "").replace(/\u001b\[[0-9;]*m/g, "").split("\n").slice(0, 14).join("\n");
    const ev = (result.attachments || []).filter(a => a.path).map(a => path.relative(this.out, a.path));
    this.rows.push({ id: m[1], feature: m[2].trim(), expectation: m[3].trim(), axis, status, executed: [...new Set(ctl)], ms: result.duration, error: status === "failed" ? err : undefined, blocked, evidence: ev, project: test.parent.project() && test.parent.project().name, root: (ann.find(a => a.type === "root") || {}).description, mutant: (ann.find(a => a.type === "mutant") || {}).description });
  }
  onEnd(result) {
    fs.mkdirSync(this.out, { recursive: true }); this.rows.sort((a, b) => a.id < b.id ? -1 : 1);
    const by = s => this.rows.filter(r => r.status === s).length;
    const doc = { schema: 1, when: new Date().toISOString(), root: this.rows[0] && this.rows[0].root, mutant: this.rows[0] && this.rows[0].mutant || null, runStatus: result.status, total: this.rows.length, verified: by("verified"), failed: by("failed"), blocked: by("blocked"), interrupted: by("interrupted"), rows: this.rows };
    fs.writeFileSync(path.join(this.out, "ledger.json"), JSON.stringify(doc, null, 1));
  }
}
module.exports = LedgerReporter;
