"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..", "..", ".."), BASE_DIR = path.join(ROOT, "docs", "career-fix-1219"), DIR = path.join(BASE_DIR, "correction");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
const file = p => path.join(ROOT, p);
const entry = p => { const b = fs.readFileSync(file(p)); return { path: p.replace(/\\/g, "/"), bytes: b.length, sha256: sha(b), lfSha256: sha(lf(b)) }; };
const treeFiles = d => fs.existsSync(file(d)) ? fs.readdirSync(file(d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? treeFiles(d + "/" + e.name) : [d + "/" + e.name]).sort() : [];
const panel = JSON.parse(fs.readFileSync(file("docs/career-fix-1219/panel.json"), "utf8"));
const base = panel.base;
let diff = "";
try { diff = cp.execFileSync("git", ["diff", base, "--", "src/career.js", "src/sim.js"], { cwd: ROOT, encoding: "utf8" }); } catch (e) { diff = "DIFF_UNAVAILABLE:" + e.message; }
const rawFinal = treeFiles("docs/career-fix-1219/correction/raw").filter(p => p.endsWith(".json") && !p.includes("/attempts"));
const rawAttempts = treeFiles("docs/career-fix-1219/correction/raw").filter(p => p.endsWith(".json") && p.includes("/attempts"));
const shots = treeFiles("docs/career-fix-1219/correction/shots").map(p => ({ ...entry(p), group: p.includes("/attempts") ? "attempt" : "final" }));
const shotManifest = { mission: "CAREER-FIX-1219", kind: "correction", generatedAt: new Date().toISOString(), note: "Correction screenshots come from the six frozen panel cases in the real UI after the consequence fix. Original evidence is retained under docs/career-fix-1219/shots/.", finalCount: shots.filter(s => s.group === "final").length, attemptCount: shots.filter(s => s.group === "attempt").length, files: shots };
fs.writeFileSync(file("docs/career-fix-1219/correction/screenshot-manifest.json"), JSON.stringify(shotManifest, null, 2) + "\n");
const receipts = {
  schema: "republic-career-fix-1219-correction-receipts/1", mission: "CAREER-FIX-1219", dispatch: "CAREER-FIX correction comment 7873186055", generatedAt: new Date().toISOString(),
  owner: panel.owner, branch: panel.branch, baseCommit: base, correctionAssignmentComment: 7873186055, reviewComment: 7873124049, assignmentComments: panel.assignment_comments,
  parentObserved: { head: "8e74eee5bbdb0724d6b9d1da9e50d03e669fe145", compareInspected: true, srcChanged: false },
  sourcePackage: { entry: entry("index.html"), careerJs: entry("src/career.js"), simJs: entry("src/sim.js"), candidacyJs: entry("src/candidacy.js"), contestJs: entry("src/contest.js"), congressJs: entry("src/congress.js"), tests: entry("tests/career-fix-1219.test.js"), evidenceTests: entry("tests/career-fix-1219-evidence.test.js"), harness: entry("tools/qa/career-fix/career-fix.cjs"), summarize: entry("tools/qa/career-fix/summarize.cjs"), receiptsTool: entry("tools/qa/career-fix/receipts.cjs") },
  repairDiff: { base, files: ["src/career.js", "src/sim.js"], baseCareerJsSha256: sha(cp.execFileSync("git", ["show", base + ":src/career.js"], { cwd: ROOT })), currentCareerJsLfSha256: entry("src/career.js").lfSha256, diffSha256: sha(Buffer.from(diff)) },
  historicalEvidence: { preservedNotReplaced: true, rawWindowsSrcTreeSha256: "930b348134589a4c61d47d80fd2b6a49ec97ea34ac4c8fea604a735007ee403a", lfNormalizedSrcTreeSha256: "4324f67762e7b853e791ea190963284679664b488d6fdcbb9a4e955fc54ca560", summaryJson: entry("docs/career-fix-1219/summary.json"), receiptsJson: entry("docs/career-fix-1219/receipts.json") },
  evidence: { panel: entry("docs/career-fix-1219/panel.json"), provenance: entry("docs/career-fix-1219/correction/provenance.json"), summaryJson: entry("docs/career-fix-1219/correction/summary.json"), summaryCsv: entry("docs/career-fix-1219/correction/summary.csv"), screenshotManifest: entry("docs/career-fix-1219/correction/screenshot-manifest.json"), readme: entry("docs/career-fix-1219/correction/README.md") },
  rawFinal: rawFinal.map(entry), rawAttempts: rawAttempts.map(entry), screenshots: shots,
  artifactsUsed: { kind: "exact repository source package", note: "Playwright opened exact worktree index.html; #368 artifact was not used. srcTree identity uses LF-normalized src/*.js.", entrySha256: entry("index.html").lfSha256 },
  constraints: { productionMerge: false, spending: false, productionDataWrites: false, forcedWins: false, seedShoppingForOutcomes: false, thresholdRngSimulationEdits: false, electionRulesChanged: false, saveSchemaChanged: false }
};
fs.writeFileSync(file("docs/career-fix-1219/correction/receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ finalRaw: rawFinal.length, attempts: rawAttempts.length, finalShots: shotManifest.finalCount, attemptShots: shotManifest.attemptCount, diffSha256: receipts.repairDiff.diffSha256 }, null, 2));
