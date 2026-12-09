"use strict";
// Negative control for the newspaper semantic fix: keep the same News shell, but replace its editorial page with the
// controlled generic card grid. The altered page must still be rejected. This proves the fix is not a blanket pass.
const fs = require("node:fs"), path = require("node:path");
const { fresh, applyVariant, measure } = require("./dom-evidence");
const { evaluate } = require("./rubric");
const ROOT = path.join(__dirname, "..", "..", ".."), OUT = path.join(ROOT, "qa-report", "art-critic");

async function run() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await fresh(page, "News");
  const clean = await measure(page);
  const cleanR = evaluate({ ...clean, screen: "News", variant: "clean" });
  await applyVariant(page, "generic");
  await page.screenshot({ path: path.join(OUT, "news-generic-control.png") });
  const generic = await measure(page);
  const genericR = evaluate({ ...generic, screen: "News", variant: "generic" });
  await browser.close();
  const out = {
    schema: "republic.art.critic.validity-controls/1", at: new Date().toISOString(), errors,
    cases: [
      { id: "news-clean-control", variant: "clean", decision: cleanR.decision, acceptance: cleanR.functionalEligibility.status,
        aesthetic: cleanR.aestheticReview.status, fails: cleanR.findings.filter(f => f.status === "fail").map(f => f.id),
        genericScore: clean.genericScore, gridCards: clean.gridCards, narrative: clean.narrative, components: clean.components, articleCount: clean.articleCount },
      { id: "news-generic-negative-control", variant: "generic", decision: genericR.decision, acceptance: genericR.functionalEligibility.status,
        aesthetic: genericR.aestheticReview.status, fails: genericR.findings.filter(f => f.status === "fail").map(f => f.id),
        genericScore: generic.genericScore, gridCards: generic.gridCards, narrative: generic.narrative, components: generic.components, articleCount: generic.articleCount },
    ],
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "validity-controls.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify(out, null, 1));
}
run().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
