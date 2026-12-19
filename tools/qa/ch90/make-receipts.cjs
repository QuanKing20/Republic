"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.resolve(__dirname, "..", "..", ".."), dir = path.join(root, "docs", "ch90");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const files = [];
(function walk(d) {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})(path.join(dir, "shots"));
const manifest = files.sort().map(f => ({ path: path.relative(root, f).replace(/\\/g, "/"), bytes: fs.statSync(f).size, sha256: sha(f) }));
fs.writeFileSync(path.join(dir, "screenshot-manifest.json"), JSON.stringify({ schema: "republic-ch90-screenshots/1", count: manifest.length, files: manifest }, null, 2) + "\n");
const panel = JSON.parse(fs.readFileSync(path.join(dir, "panel.json"), "utf8"));
const raw = panel.cases.map(c => { const p = "docs/ch90/raw/" + c.id + ".json"; return { case: c.id, path: p, sha256: sha(path.join(root, p)) }; });
const attempts = [];
(function walkA(d) {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walkA(p); else attempts.push({ path: path.relative(root, p).replace(/\\/g, "/"), sha256: sha(p) });
  }
})(path.join(dir, "raw", "attempts"));
const summary = JSON.parse(fs.readFileSync(path.join(dir, "summary.json"), "utf8"));
const d = summary.denominators;
const receipts = {
  schema: "republic-ch90-receipts/1", mission: "CH90", dispatch: "CH82-1219-v3", branch: panel.branch, owner: panel.owner, base: panel.base, artifact: panel.artifact,
  panel: { path: "docs/ch90/panel.json", sha256: sha(path.join(dir, "panel.json")) },
  summary: { json: { path: "docs/ch90/summary.json", sha256: sha(path.join(dir, "summary.json")) }, csv: { path: "docs/ch90/summary.csv", sha256: sha(path.join(dir, "summary.csv")) } },
  raw, attempts,
  screenshots: { path: "docs/ch90/screenshot-manifest.json", count: manifest.length, sha256: sha(path.join(dir, "screenshot-manifest.json")) },
  harness: { path: "tools/qa/ch90/higher-office.cjs", sha256: sha(path.join(root, "tools/qa/ch90/higher-office.cjs")) },
  summarizer: { path: "tools/qa/ch90/summarize.cjs", sha256: sha(path.join(root, "tools/qa/ch90/summarize.cjs")) },
  results: {
    completedCases: summary.runs.filter(r => r.status === "completed").length,
    ssFilings: d.target_state_senate.filingsAllKinds, ssWins: d.target_state_senate.wins,
    govFilings: d.target_governor.filingsAllKinds, govWins: d.target_governor.wins,
    ussFilings: d.target_us_senate.filingsAllKinds, ussWins: d.target_us_senate.wins,
    presFilings: d.target_president.filingsAllKinds, presWins: d.target_president.wins,
    lawsTotal: d.laws_total, executiveActions: d.executive_actions.total,
    saveMidExact: d.save_load_midcampaign_exact.achievedCases, saveOfficeExact: d.save_load_after_office_change_exact.exact,
    pageErrors: d.page_errors, consoleErrors: d.console_errors, labelMismatches: d.label_mismatches, hardDefects: d.hard_reproducible_defects.confirmed
  },
  hostedNote: "Hosted exact-head checks are tracked on the CH90 draft PR; no hosted CH90 green claim is made here."
};
fs.writeFileSync(path.join(dir, "receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ screenshots: manifest.length, receiptsSha256: sha(path.join(dir, "receipts.json")) }));
