"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.resolve(__dirname, "..", "..", ".."), dir = path.join(root, "docs", "ch81");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})(path.join(dir, "shots"));
const manifest = files.sort().map(f => ({ path: path.relative(root, f).replace(/\\/g, "/"), bytes: fs.statSync(f).size, sha256: sha(f) }));
fs.writeFileSync(path.join(dir, "screenshot-manifest.json"), JSON.stringify({ schema: "republic-ch81-screenshots/1", count: manifest.length, files: manifest }, null, 2) + "\n");
const panel = JSON.parse(fs.readFileSync(path.join(dir, "panel.json"), "utf8"));
const raw = panel.cases.map(c => { const p = "docs/ch81/raw/" + c.id + ".json"; return { case: c.id, path: p, sha256: sha(path.join(root, p)) }; });
const attempt = "docs/ch81/raw/attempts/oh-d-citizen-8111-attempt1-wizard.json";
const receipts = {
  schema: "republic-ch81-receipts/1", mission: "CH81", dispatch: "CH82-1219-v1", branch: panel.branch, owner: panel.owner, base: panel.base, artifact: panel.artifact,
  panel: { path: "docs/ch81/panel.json", sha256: sha(path.join(dir, "panel.json")) },
  summary: { json: { path: "docs/ch81/summary.json", sha256: sha(path.join(dir, "summary.json")) }, csv: { path: "docs/ch81/summary.csv", sha256: sha(path.join(dir, "summary.csv")) } },
  raw,
  attempts: [{ path: attempt, sha256: sha(path.join(root, attempt)), status: "failed", phase: "wizard locator before gameplay" }],
  screenshots: { path: "docs/ch81/screenshot-manifest.json", count: manifest.length, sha256: sha(path.join(dir, "screenshot-manifest.json")) },
  harness: { path: "tools/qa/ch81/career-coverage.cjs", sha256: sha(path.join(root, "tools/qa/ch81/career-coverage.cjs")) },
  summarizer: { path: "tools/qa/ch81/summarize.cjs", sha256: sha(path.join(root, "tools/qa/ch81/summarize.cjs")) },
  results: { completedCases: 4, quartersPerCase: 56, midCampaignSaveLoadExact: 4, pageErrors: 0, consoleErrors: 0, higherOfficeFilingCases: 4, higherOfficeWinCases: 3, ushContests: 7, ushWins: 3, hardDefectsConfirmed: 0 },
  hostedNote: "Hosted exact-head checks are tracked on PR #368 and the CH81 draft PR; no hosted CH81 green claim is made here."
};
fs.writeFileSync(path.join(dir, "receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ screenshots: manifest.length, receiptsSha256: sha(path.join(dir, "receipts.json")) }));
