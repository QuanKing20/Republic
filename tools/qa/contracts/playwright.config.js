"use strict";
// Interaction-contract runner (issue #53). Run it with `node tools/qa/qa.js contracts` or `npx playwright test -c tools/qa/contracts/playwright.config.js`.
// REPUBLIC_ROOT picks the game to test (default: this checkout), QA_MUTANT=<id> runs against one deliberately broken copy of a source file (see mutants.js).
// The viewport, scale, locale, time zone and colour scheme are pinned so a screenshot only changes when the game changes.
const path = require("path");
const OUT = process.env.QA_OUT || path.join(__dirname, "out");
module.exports = {
  testDir: __dirname, testMatch: process.env.QA_REPRO ? /[\\/]repro[\\/].*\.spec\.js$/ : /.*\.spec\.js$/, testIgnore: process.env.QA_REPRO ? [] : /[\\/]repro[\\/]/, outputDir: path.join(OUT, "artifacts"),
  snapshotPathTemplate: path.join(__dirname, "baselines", "{testFileName}", "{arg}-{platform}{ext}"),
  // a baseline that does not exist is a failure, never an automatic acceptance: pass --update-snapshots (qa.js contracts --update-visual) to write one, then a person reviews it
  updateSnapshots: process.env.QA_UPDATE_VISUAL ? "changed" : "none",
  fullyParallel: true, workers: process.env.QA_WORKERS ? +process.env.QA_WORKERS : undefined, retries: 0, timeout: 60000, expect: { timeout: 8000, toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled", caret: "hide" } },
  reporter: [["list"], ["json", { outputFile: path.join(OUT, "results.json") }], [path.join(__dirname, "lib", "ledger-reporter.js"), { out: OUT }]],
  use: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "en-US", timezoneId: "UTC", colorScheme: "dark", trace: "retain-on-failure", screenshot: "only-on-failure", video: "off", launchOptions: { args: ["--font-render-hinting=none", "--disable-lcd-text", "--force-color-profile=srgb"] } },
};
