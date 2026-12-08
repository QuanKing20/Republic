"use strict";
// Replays the recorded misses of a mutation run, on a fresh page per trial, to test one explanation: that the mutated element sat under fixed application chrome.
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const D = require("./detector"), M = require("./mutate"), ST = require("./states");
(async () => {
  const [root, dir, outFile] = process.argv.slice(2), det = D.load(root);
  const rows = []; for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".jsonl"))) for (const l of fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter(Boolean)) rows.push(JSON.parse(l));
  const misses = rows.filter(r => r.kind === "defect" && r.valid && r.family !== "tiny" && !r.detected);
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"] }), out = [];
  for (const m of misses) {
    const state = ST.UNSEEN.find(s => s.id === m.state), page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true, locale: "en-US", timezoneId: "UTC" });
    await ST.boot(page, root, state); await ST.show(page, m.tab); await page.evaluate(M.LIB); await page.evaluate(() => document.fonts.ready); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const baseline = await det.inspect(page, m.scenario, "clean");
    const rec = await M.trial(page, det, { family: m.family, kind: "defect", k: m.k, scenario: m.scenario, baseline });
    out.push({ state: m.state, tab: m.tab, family: m.family, y: m.rect.y, h: m.rect.h, sameRect: JSON.stringify(rec.rect) === JSON.stringify(m.rect), replayDetected: rec.detected, chromeCover: rec.chromeCover });
    await page.close();
  }
  await browser.close(); fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.map(o => [o.state, o.tab, o.family, Math.round(o.y), o.sameRect, o.replayDetected, o.chromeCover])));
})();
