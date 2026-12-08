#!/usr/bin/env node
"use strict";
// Matched before/after captures for owner review. For each changed surface: the element itself at 1920x1080 and
// 2560x1440 (same state, same seed), plus one full frame at 1920 for context. Small enough to review and to keep.
//   node tools/qa/probe-visual-shots.js --out=qa/screenshots/visual-after
// Run the same command on the pre-change tree to produce the "before" set.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report", "visual-shots"));
const S = require("./visual/scenarios");
const SIZES = [[1920, 1080], [2560, 1440]];

const SHOTS = [
  { id: "nation-map", setup: () => { G.inbox = []; tab = "State"; render(); }, sel: ".atlas-map", frame: 1 },
  { id: "nation-map-lower", setup: () => { G.inbox = []; tab = "State"; render(); }, sel: "small.m:has(.seg-sw), small.m:has-text(\"■\")", scroll: 640 },
  { id: "college-card", setup: S.SCENARIOS.find(s => s.id === "result").setup, sel: "div.c:has(.atlas-map)", scroll: 200, frame: 1 },
  { id: "courts-bench", setup: () => { G.inbox = []; tab = "Courts"; render(); }, sel: ".judicial-bench" },
  { id: "energy-report", setup: () => { G.inbox = []; tab = "Energy"; render(); }, sel: "div.c:has(svg.chart)" },
  { id: "history-record", setup: () => { G.inbox = []; tab = "History"; render(); }, sel: ".vrtiles" },
  { id: "map-focus", setup: () => { G.inbox = []; tab = "State"; render(); }, sel: ".atlas-map", focus: "CO" },
];

(async () => {
  const { chromium } = require("playwright");
  const b = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  fs.mkdirSync(OUT, { recursive: true });
  let n = 0;
  for (const [w, h] of SIZES) for (const s of SHOTS) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.goto("file://" + path.join(ROOT, "index.html"));
    await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 15000 });
    await p.evaluate(S.BOOT); await p.evaluate(s.setup);
    await p.evaluate(() => { const st = document.createElement("style"); st.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}"; document.head.appendChild(st); });
    await p.waitForTimeout(250);
    if (s.scroll) { await p.evaluate(y => scrollTo(0, y), s.scroll); await p.waitForTimeout(120); }
    if (s.focus) { await p.evaluate(id => { const el = [...document.querySelectorAll(".atlas-map .st")].find(e => e.dataset.id === id); if (el) el.focus({ preventScroll: true }); }, s.focus); await p.waitForTimeout(120); }
    const el = p.locator(s.sel).first();
    if (await el.count()) { await el.screenshot({ path: path.join(OUT, `${s.id}-${w}.png`) }).catch(() => {}); n++; }
    if (s.frame && w === 1920) { await p.screenshot({ path: path.join(OUT, `${s.id}-frame-${w}.png`) }); n++; }
    await p.close();
  }
  await b.close();
  console.log("wrote " + path.relative(ROOT, OUT) + " (" + n + " captures)");
})();
