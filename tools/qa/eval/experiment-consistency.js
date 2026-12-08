"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const S = require("./stats"), ST = require("./states"), C = require("./consistency");
async function run({ root, out, stateId, tabs = ["Office", "Stories", "People", "Elections", "Legislature", "Economy", "Executive", "News"] }) {
  const state = ST.UNSEEN.find(s => s.id === stateId); ST.assertUnseen(root, [state]);
  fs.mkdirSync(out, { recursive: true }); const file = path.join(out, stateId + ".jsonl"); if (fs.existsSync(file)) throw Error("Choose a fresh output directory");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true, reducedMotion: "reduce", locale: "en-US", timezoneId: "UTC" });
    for (const tab of tabs) for (const prop of C.PROPS) for (const kind of ["inconsistent", "restyle"]) {
      await ST.boot(page, root, state); await ST.show(page, tab); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(120);
      const k = S.hash32(stateId + "|" + tab + "|" + prop);
      let rec; try { rec = await C.trial(page, { kind, k, prop }); } catch (e) { rec = { kind, prop, valid: false, why: "error: " + String(e.message).split("\n")[0].slice(0, 100) }; }
      fs.appendFileSync(file, JSON.stringify({ state: stateId, tab, ...rec }) + "\n");
    }
  } finally { await browser.close(); }
}
module.exports = { run };
