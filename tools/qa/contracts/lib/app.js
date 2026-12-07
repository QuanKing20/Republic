"use strict";
// Fixtures for interaction contracts. `app` opens the real index.html over file:// (the way the owner plays) with page errors and console errors recorded.
// QA_MUTANT=<id> loads one deliberately broken source file instead (lib/mutants.js). Nothing here edits game state: every change goes through a real click or key press.
const { test: base, expect } = require("playwright/test");
const fs = require("fs"), path = require("path"), { MUTANTS, patch } = require("./mutants");
const ROOT = path.resolve(process.env.REPUBLIC_ROOT || path.join(__dirname, "..", "..", "..", ".."));
const MUTANT = process.env.QA_MUTANT || "";

/** wire one page to the game under test (error capture, clock, optional mutant); `app.goto()` opens index.html over file:// */
async function wire(page) {
  const app = { page, root: ROOT, mutant: MUTANT, errors: [], consoleErrors: [], failedAssets: [], time: process.env.QA_TIME || "2027-03-05T12:00:00Z" };
  page.on("pageerror", e => app.errors.push(e.message)); page.on("console", m => { if (m.type() === "error") app.consoleErrors.push(m.text()); });
  page.on("requestfailed", r => { if (/assets\//.test(r.url())) app.failedAssets.push(r.url().replace(/^.*assets\//, "assets/")); });
  if (MUTANT) { const m = MUTANTS[MUTANT]; await page.route("**/" + m.file, async route => { const text = fs.readFileSync(path.join(ROOT, m.file), "utf8"); await route.fulfill({ status: 200, contentType: m.file.endsWith(".css") ? "text/css" : "application/javascript", body: patch(MUTANT, m.file, text) }); }); }
  await page.clock.setFixedTime(new Date(app.time)); // the creator draws its first face from the clock: pinned, every run starts from the same face
  app.goto = async () => { await page.goto("file://" + ROOT + "/index.html"); await page.waitForFunction(() => typeof G !== "undefined" && typeof MN !== "undefined"); };
  return app;
}
const test = base.extend({
  app: async ({ page }, use, info) => {
    const app = await wire(page); info.annotations.push({ type: "root", description: ROOT }, { type: "time", description: app.time }); if (MUTANT) info.annotations.push({ type: "mutant", description: MUTANT });
    await use(app);
    // a page error during any contract is itself a failure: a control that throws did not work, whatever else the page shows
    expect(app.errors, "uncaught page errors").toEqual([]);
  },
});
/** record that a named control was really exercised by this contract (the ledger's "executed" column) */
test.exec = (...controls) => { for (const c of controls) test.info().annotations.push({ type: "control", description: c }); };
/** a contract that cannot run here says why; the ledger shows it as blocked and the gate fails on it */
test.blocked = (reason) => { test.info().annotations.push({ type: "blocked", description: reason }); test.skip(true, reason); };
module.exports = { test, expect, ROOT, MUTANT, wire };
