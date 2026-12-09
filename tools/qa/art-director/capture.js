"use strict";
// Render workspaces to PNG at a stated viewport, with an optional isolated stylesheet overlay.
//
// The improvement cycle this lane runs needs one repeatable capture step: same seed, same game state,
// same viewport, before and after a change, from the shipped `index.html`. Nothing here edits the game;
// an overlay is injected into a freshly loaded page and thrown away, exactly as `candidates.js` does.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")), f = process.argv.find(x => x === "--" + n); if (a) return a.slice(n.length + 3); return f ? true : null; };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

const DEFAULT_STATE = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office", quarters: 6 };

// The navigation rail shows "Nation", "Press" and "Drafting"; the game's tab keys are State, News and
// Draft. Without this map a capture silently photographed the Office screen instead.
const TAB_KEY = { Nation: "State", Press: "News", Drafting: "Draft" };
const tabKey = t => TAB_KEY[t] || t;

async function capture(opts = {}) {
  const { chromium } = require("playwright");
  const tabs = (opts.tabs || ["Office"]).map(tabKey);
  const out = path.resolve(opts.out || path.join("qa-report", "art-director", "capture", String(Date.now())));
  fs.mkdirSync(out, { recursive: true });
  const css = opts.css ? fs.readFileSync(path.resolve(ROOT, opts.css), "utf8") : null;
  const state = { ...DEFAULT_STATE, ...(opts.state || {}) };
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const shots = [];
  for (const tab of tabs) {
    const page = await browser.newPage({ viewport: { width: opts.width || 1440, height: opts.height || 900 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto("file://" + path.join(ROOT, "index.html"));
    await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 20000 });
    await page.evaluate(st => {
      newGame({ st: st.st, pt: st.pt, sd: st.sd, ix: st.ix, se: st.se, nm: st.nm, age: st.age, bg: st.bg, pri: st.pri, start: st.start });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
      for (let i = 0; i < (st.quarters || 0); i++) tick(1);
      G.en = null;
    }, state);
    // the tab name is a global in the game; set it and render through the game's own entry point
    await page.evaluate(t => { tab = t; if (typeof render === "function") render(); }, tab);
    if (css) await page.addStyleTag({ content: css });
    // freeze animation and settle fonts so two captures differ only by the change under test
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    await page.waitForTimeout(320);
    const file = path.join(out, tab.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png");
    await page.screenshot({ path: file });
    shots.push({ tab, file: rel(file), errors, scrollHeight: await page.evaluate(() => (document.querySelector(".shell > .main") || document.scrollingElement).scrollHeight) });
    await page.close();
  }
  await browser.close();
  const report = { schema: "republic.art.capture/1", at: new Date().toISOString(), viewport: [opts.width || 1440, opts.height || 900], state, overlay: opts.css || null, out: rel(out), shots };
  fs.writeFileSync(path.join(out, "capture.json"), JSON.stringify(report, null, 1) + "\n");
  return report;
}

module.exports = { capture, DEFAULT_STATE, TAB_KEY, tabKey };
if (require.main === module) {
  const tabs = String(arg("tabs") || "Office").split(",").map(s => s.trim()).filter(Boolean);
  capture({ tabs, css: arg("css") || null, out: arg("out") || null, width: Number(arg("width") || 1440), height: Number(arg("height") || 900), state: arg("quarters") ? { quarters: Number(arg("quarters")) } : {} })
    .then(r => console.log(JSON.stringify({ out: r.out, shots: r.shots.map(s => ({ tab: s.tab, file: s.file, errors: s.errors.length, scrollHeight: s.scrollHeight })) }, null, 1)))
    .catch(e => { console.error(e.message); process.exitCode = 1; });
}
