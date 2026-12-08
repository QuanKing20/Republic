"use strict";
// One process, one unseen state: for every workspace, audit the clean screen, then inject each defect and each legitimate variation (one at a time, from a fresh
// render) and score the detector. Appends one JSON line per trial to <out>/<state>.jsonl and writes <out>/<state>.meta.json.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const S = require("./stats"), D = require("./detector"), M = require("./mutate"), ST = require("./states");

async function run({ root, out, stateId, tabs = ST.TABS, defects = Object.keys(M.DEFECTS), legit = Object.keys(M.LEGIT) }) {
  const state = ST.UNSEEN.find(s => s.id === stateId);
  if (!state) throw Error("Unknown state " + stateId);
  ST.assertUnseen(root, [state]);
  const det = D.load(root);
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, stateId + ".jsonl");
  if (fs.existsSync(file)) throw Error("Choose a fresh output directory");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  const meta = { stateId, detectorSha256: det.sha256, browser: browser.version(), root, started: new Date().toISOString(), screens: [], errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true, locale: "en-US", timezoneId: "UTC" });
    page.on("pageerror", e => meta.errors.push(String(e.message).slice(0, 160)));
    for (const tab of tabs) {
      const scenario = "unseen:" + stateId + ":" + tab;
      const settle = async () => { await page.evaluate(() => document.fonts.ready); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };
      const sig = () => page.evaluate(() => { const t = document.querySelector("[data-eval-target]"); return document.body.innerHTML.length + ":" + document.body.innerText.length + ":" + !!t; });
      const cold = async () => { await ST.boot(page, root, state); await ST.show(page, tab); await page.evaluate(M.LIB); await settle(); };
      await cold();
      const cleanSig = await sig();
      // a re-render restores the screen without a reboot; the page is rebooted whenever the restored DOM differs from the clean one
      const fresh = async () => { await page.evaluate(() => { document.querySelectorAll("[data-eval-cover]").forEach(x => x.remove()); G.inbox = []; G.en = null; render(); }); await settle(); if (await sig() !== cleanSig) { meta.reboots = (meta.reboots || 0) + 1; await cold(); } };
      const baseline = await det.inspect(page, scenario, "clean");
      meta.screens.push({ tab, baselineFindings: baseline.findings.length, baselineReview: baseline.review.length, baseline: baseline.findings.map(f => f.check + " " + f.selector).slice(0, 6) });
      const kinds = [...defects.map(f => ["defect", f]), ...legit.map(f => ["legit", f])];
      for (const [kind, family] of kinds) {
        const k = S.hash32(stateId + "|" + tab + "|" + family);
        await fresh();
        let rec;
        try { rec = await M.trial(page, det, { family, kind, k, scenario, baseline }); } catch (error) { rec = { kind, family, scenario, valid: false, why: "error: " + String(error.message).split("\n")[0].slice(0, 120), error: true }; }
        fs.appendFileSync(file, JSON.stringify({ state: stateId, tab, ...rec }) + "\n");
      }
    }
  } finally { await browser.close(); }
  meta.finished = new Date().toISOString();
  fs.writeFileSync(path.join(out, stateId + ".meta.json"), JSON.stringify(meta, null, 1) + "\n");
  return meta;
}
module.exports = { run };
