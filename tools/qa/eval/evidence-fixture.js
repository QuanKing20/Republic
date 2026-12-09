"use strict";
// Builds a small but structurally complete design-evidence directory so the gate can be tested against corruption without a 30 MB real pack.
// The layout mirrors what `visual-audit.js --game --design` writes (report, screens/, crops/, evidence/, package/).
const fs = require("node:fs");
const path = require("node:path");
const PNG = require("../visual/png");
const G = require("./evidence-gate");

const REVISION = "3f910725abeeae6a3ecb9114f19c2772883b8f4f";
function put(dir, rel, bytes) { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, bytes); return G.sha256(bytes); }
function png(w, h, shade) { const img = PNG.solid(w, h, [shade, 240, 235, 255]); PNG.fillRect(img, 10, 10, 40, 8, [20, 20, 30, 255]); return PNG.encode(img); }

function build(dir, { revision = REVISION, now = Date.now(), views = [["w1440", 1440, 900], ["w1920", 1920, 1080]], scenarios = ["alpha", "beta"] } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  // package: three files, hashed the way verifiedPackage does
  const files = { "index.html": "<!doctype html><title>x</title>", "src/a.js": "var a=1;", "assets/b.txt": "asset", "HOW_TO_PLAY.txt": "how" };
  const hashes = {}; for (const [name, text] of Object.entries(files)) hashes[name] = put(dir, "package/" + name, text);
  const runtime = Object.keys(files).filter(n => n !== "HOW_TO_PLAY.txt").sort();
  const design = { package: { sha256: "a".repeat(64), files: Object.keys(files).length, runtimeSha256: G.sha256(JSON.stringify(runtime.map(n => [n, hashes[n]]))) },
    runStarted: new Date(now - 600000).toISOString(), elapsedMs: 5000, browserVersion: "158.0", playwrightVersion: "1.63.0", osRelease: "6.0", auditSha256: "b".repeat(64),
    scenarioInventory: scenarios.map(id => ({ id, source: "engine-seeded" })), deferred: [], performed: scenarios.slice(), views: views.map(v => v[0]), scope: "periodic", semanticContractCases: 0, semanticContractFailures: [] };
  const rows = [], findings = [];
  for (const id of scenarios) for (const [label, w, h] of views) {
    const shot = "screens/" + id + "-" + label + ".png", shotSha = put(dir, shot, png(w, h, 200 + (id.length * 7) % 30));
    const evRel = "evidence/" + id + "-" + label + ".json", evSha = put(dir, evRel, JSON.stringify({ scenario: id, screenshot: shot, facts: {}, snapshot: {} }));
    rows.push({ scenario: id, view: label, screenshot: shot, texts: 3, controls: 1, evidence: { file: evRel, sha256: evSha, screenshotSha256: shotSha, contracts: [] } });
  }
  const crop = "crops/contrast.text_0001.png", cropSha = put(dir, crop, png(60, 20, 210));
  findings.push({ id: "contrast.text:0001", check: "contrast.text", severity: "high", scenario: scenarios[0], state: { label: views[0][0] }, selector: "#main > p", rect: { x: 10, y: 10, w: 40, h: 8 },
    evidence: { screenshot: rows[0].screenshot, crop: { x: 0, y: 0, w: 60, h: 20 }, cropFile: crop, cropSha256: cropSha } });
  const doc = { schema: "republic.visual.findings/1", revision, scenarios: rows, findings, review: [], summary: { total: 1 }, coverage: { views: rows.length, expected: rows.length, complete: true, errors: [] }, design };
  fs.writeFileSync(path.join(dir, "visual-findings.json"), JSON.stringify(doc, null, 1));
  return doc;
}
const read = dir => JSON.parse(fs.readFileSync(path.join(dir, "visual-findings.json"), "utf8"));
const write = (dir, doc) => fs.writeFileSync(path.join(dir, "visual-findings.json"), JSON.stringify(doc, null, 1));
module.exports = { build, read, write, put, png, REVISION };
