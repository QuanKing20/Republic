"use strict";
// Held-out generalisation check: the Office screen was not part of the 27-case calibration and was not inspected
// before the mandatory-gate fix. Capture it at two desktop sizes, evaluate with the frozen rubric, and write the
// blind findings before reading any reviewer note. No tuning follows from this result.
//   NODE_PATH=<playwright> node tools/qa/art-critic/heldout-office.js
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const { evaluate } = require("./rubric");
const { fresh, measure } = require("./dom-evidence");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(__dirname, "evidence");

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const cases = [];
  for (const [w, h] of [[1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await fresh(page, "Office");
    const image = "heldout-office-" + w + ".png";
    await page.screenshot({ path: path.join(OUT, image) });
    const evidence = await measure(page);
    const r = evaluate({ ...evidence, screen: "Office", image });
    cases.push({ id: "office-" + w, screen: "Office", width: w, height: h, image, decision: r.decision,
      functional: r.functional, artistic: r.artistic, score: r.artisticScore, fails: r.findings.filter(f => f.status === "fail").map(f => f.id),
      acceptance: r.acceptance, screening: r.screening, evidence, findings: r.findings });
  }
  await browser.close();
  const report = {
    schema: "republic.art.critic.heldout/1",
    at: new Date().toISOString(),
    design: "Office screen of the real Republic build",
    heldout: "Not present in the 27-case calibration (Justice, Courts, Executive, Economy, Energy, Press); thresholds and gate semantics were frozen before this capture.",
    blind: "Written from the capture alone; no reviewer note for this screen was read first.",
    errors, cases,
  };
  fs.writeFileSync(path.join(OUT, "heldout-office.json"), JSON.stringify(report, null, 1) + "\n");

  const lines = ["# Held-out Office screen: blind findings", "",
    "Captured from the real build before reading any reviewer note for this screen. The rubric and gate semantics", "were frozen before the capture. No tuning follows from this result.", ""];
  for (const c of cases) {
    lines.push("## " + c.id + " (" + c.width + "x" + c.height + ")", "",
      "- Decision: **" + c.decision + "** (" + c.acceptance.status + ")",
      "- Screening: " + c.screening.verdict + "; functional " + c.functional + "; artistic " + c.artistic + "; score " + (c.score == null ? "n/a" : c.score.toFixed(2)),
      "- Failed criteria: " + (c.fails.length ? c.fails.join(", ") : "none"), "");
    for (const f of c.findings.filter(f => f.status !== "pass")) {
      lines.push("- **" + f.id + "** (" + f.status + "): " + f.reason + (f.action ? " Action: " + f.action : ""));
    }
    lines.push("");
  }
  lines.push("## Evidence", "", "- `heldout-office.json` (raw DOM, per-gate findings, acceptance and screening).",
    "- `heldout-office-1440.png`, `heldout-office-1920.png`.", "");
  fs.writeFileSync(path.join(OUT, "heldout-office.md"), lines.join("\n"));
  console.log(JSON.stringify({ errors, cases: cases.map(c => ({ id: c.id, decision: c.decision, functional: c.functional, artistic: c.artistic, score: c.score, fails: c.fails, acceptance: c.acceptance.status, screening: c.screening.verdict })) }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
