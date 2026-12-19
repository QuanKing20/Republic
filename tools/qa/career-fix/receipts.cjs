"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..", "..", ".."), DIR = path.join(ROOT, "docs", "career-fix-1219");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const file = p => path.join(ROOT, p);
const entry = p => { const b = fs.readFileSync(file(p)); return { path: p.replace(/\\/g, "/"), bytes: b.length, sha256: sha(b) }; };
const treeFiles = d => fs.existsSync(file(d)) ? fs.readdirSync(file(d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? treeFiles(d + "/" + e.name) : [d + "/" + e.name]).sort() : [];
const panel = JSON.parse(fs.readFileSync(file("docs/career-fix-1219/panel.json"), "utf8"));
const base = panel.base;
let diff = "";
try { diff = cp.execFileSync("git", ["diff", base, "--", "src/career.js"], { cwd: ROOT, encoding: "utf8" }); } catch (e) { diff = "DIFF_UNAVAILABLE:" + e.message; }
const rawFinal = treeFiles("docs/career-fix-1219/raw").filter(p => p.endsWith(".json") && !p.includes("/attempts"));
const rawAttempts = treeFiles("docs/career-fix-1219/raw").filter(p => p.endsWith(".json") && p.includes("/attempts"));
const shots = treeFiles("docs/career-fix-1219/shots").map(p => ({ ...entry(p), group: p.includes("/attempts") ? "attempt" : "final" }));
const shotManifest = { mission: "CAREER-FIX-1219", generatedAt: new Date().toISOString(), note: "Final screenshots come from the six frozen panel cases in the real UI. Attempts are retained failures, not evidence of success.", finalCount: shots.filter(s => s.group === "final").length, attemptCount: shots.filter(s => s.group === "attempt").length, files: shots };
fs.writeFileSync(file("docs/career-fix-1219/screenshot-manifest.json"), JSON.stringify(shotManifest, null, 2) + "\n");
const receipts = {
  schema: "republic-career-fix-1219-receipts/1", mission: "CAREER-FIX-1219", dispatch: "NEXT-1219-v2", generatedAt: new Date().toISOString(),
  owner: panel.owner, branch: panel.branch, baseCommit: base, assignmentComments: panel.assignment_comments,
  sourcePackage: { entry: entry("index.html"), careerJs: entry("src/career.js"), candidacyJs: entry("src/candidacy.js"), contestJs: entry("src/contest.js"), congressJs: entry("src/congress.js"), tests: entry("tests/career-fix-1219.test.js"), evidenceTests: entry("tests/career-fix-1219-evidence.test.js"), harness: entry("tools/qa/career-fix/career-fix.cjs"), summarize: entry("tools/qa/career-fix/summarize.cjs"), receiptsTool: entry("tools/qa/career-fix/receipts.cjs") },
  repairDiff: { base, baseCareerJsSha256: sha(cp.execFileSync("git", ["show", base + ":src/career.js"], { cwd: ROOT })), currentCareerJsSha256: entry("src/career.js").sha256, diffSha256: sha(Buffer.from(diff)), files: ["src/career.js"] },
  evidence: { panel: entry("docs/career-fix-1219/panel.json"), summaryJson: entry("docs/career-fix-1219/summary.json"), summaryCsv: entry("docs/career-fix-1219/summary.csv"), screenshotManifest: entry("docs/career-fix-1219/screenshot-manifest.json"), readme: entry("docs/career-fix-1219/README.md") },
  rawFinal: rawFinal.map(entry), rawAttempts: rawAttempts.map(entry), screenshots: shots,
  artifactsUsed: { kind: "exact repository source package", note: "Playwright opened exact worktree index.html; #368 artifact was not used.", entrySha256: entry("index.html").sha256 },
  constraints: { productionMerge: false, spending: false, productionDataWrites: false, forcedWins: false, seedShoppingForOutcomes: false, thresholdRngSimulationEdits: false }
};
fs.writeFileSync(file("docs/career-fix-1219/receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ finalRaw: rawFinal.length, attempts: rawAttempts.length, finalShots: shotManifest.finalCount, attemptShots: shotManifest.attemptCount, diffSha256: receipts.repairDiff.diffSha256 }, null, 2));
