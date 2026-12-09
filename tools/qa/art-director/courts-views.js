"use strict";
// Capture the three Courts workspaces from one synthetic state, at the desktop widths the owner reviews.
//
// The benchmark needs comparable evidence, so every candidate is photographed from the same save: one
// open federal case, one decided case, two precedents and a real Supreme Court vacancy with the nominees
// ctBench() produces. The script never edits the game and never injects a mock: it switches CTVIEW and
// calls the shipped render(). A fingerprint of the court state is taken before and after the sweep.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { DEFAULT_STATE } = require("./capture.js");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")), f = process.argv.find(x => x === "--" + n); if (a) return a.slice(n.length + 3); return f ? true : null; };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const VIEWS = ["bench", "casebook", "strategy"];
const MARKERS = { bench: ["ctw-bench-hero", "ctw-bench-grid"], casebook: ["ctw-casebook-shell", "ctw-casebook-reference"], strategy: ["ctw-strategy-grid", "ctw-map", "ctw-pipeline"] };
const WIDTHS = String(arg("widths") || "1440,1920,2560").split(",").map(Number).filter(Boolean);
const FOLD = { 1440: 900, 1920: 1080, 2560: 1440 };
const tag = String(arg("tag") || "courts-views");
const out = path.resolve(arg("out") || path.join(ROOT, "qa", "screenshots", "courts-workspaces", tag));
fs.mkdirSync(out, { recursive: true });

const FIXTURE = `G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
 for(let i=0;i<16;i++)tick(1);
 G.en=null;PRO=null;HLP=0;MNU=0;G.off=2;syncSeat();setExec('pres',G.me);
 G.ct.sc.F[1]=null;G.ct.vac=[{lv:'F',i:1,q:G.n.q-9}];ctBench();
 CTV='F';CTC=null;CTVIEW='bench';tab='Courts'`;
const fingerprint = () => `JSON.stringify({ct:G.ct,nom:G.ex.nom,inbox:G.inbox,q:G.n.q,off:G.off})`;

(async () => {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const report = {
    schema: "republic.courts.views/1",
    at: new Date().toISOString(),
    tag,
    out: rel(out),
    state: { ...DEFAULT_STATE, quarters: 16, court: "OH federal, vacancy seat 2, ctBench()" },
    views: VIEWS,
    widths: WIDTHS,
    shots: [],
    defects: []
  };
  for (const width of WIDTHS) {
    const foldH = FOLD[width] || 900;
    const page = await browser.newPage({ viewport: { width, height: foldH }, deviceScaleFactor: 1 });
    page.on("pageerror", e => report.defects.push({ width, view: "page", error: e.message }));
    page.on("console", m => { if (m.type() === "error") report.defects.push({ width, view: "console", error: m.text() }); });
    await page.goto("file://" + path.join(ROOT, "index.html"));
    await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 20000 });
    await page.evaluate(({ st, fx }) => { newGame({ st: st.st, pt: st.pt, sd: st.sd, ix: st.ix, se: st.se, nm: st.nm, age: st.age, bg: st.bg, pri: st.pri, start: st.start }); eval(fx); }, { st: { ...DEFAULT_STATE }, fx: FIXTURE });
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    const before = await page.evaluate(fingerprint);
    for (const view of VIEWS) {
      await page.evaluate(v => { CTVIEW = v; CTV = "F"; CTC = null; tab = "Courts"; render(); }, view);
      await page.waitForTimeout(350);
      const info = await page.evaluate(() => {
        const main = document.querySelector(".shell > .main");
        const root = document.querySelector("main.view");
        return {
          scrollHeight: main ? main.scrollHeight : document.documentElement.scrollHeight,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: innerWidth,
          html: root ? root.innerHTML.length : 0,
          h2: root ? [...root.querySelectorAll("h2")].map(h => h.textContent.trim()) : [],
          images: root ? [...root.querySelectorAll("img")].filter(i => i.complete && i.naturalWidth > 0).length : 0,
          zoom: parseFloat(getComputedStyle(document.body).zoom) || 1
        };
      });
      for (const marker of MARKERS[view]) if (info.html && !(await page.evaluate(m => document.querySelector("main.view").innerHTML.includes(m), marker))) report.defects.push({ width, view, error: "missing " + marker });
      if (info.scrollWidth > info.innerWidth) report.defects.push({ width, view, error: `horizontal overflow ${info.scrollWidth} > ${info.innerWidth}` });
      if (info.scrollHeight < 400) report.defects.push({ width, view, error: "view did not render" });
      const fold = path.join(out, `${view}-${width}.png`);
      await page.screenshot({ path: fold });
      const fullH = Math.min(4200, Math.ceil((info.scrollHeight + 130) * info.zoom));
      await page.setViewportSize({ width, height: fullH });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const full = path.join(out, `${view}-${width}-full.png`);
      await page.screenshot({ path: full });
      await page.setViewportSize({ width, height: foldH });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      report.shots.push({ view, width, fold: rel(fold), full: rel(full), foldHeight: foldH, fullHeight: fullH, scrollHeight: info.scrollHeight, h2: info.h2, portraits: info.images });
    }
    const after = await page.evaluate(fingerprint);
    if (after !== before) report.defects.push({ width, view: "all", error: "court state changed during the sweep" });
    report.shots.push({ width, fingerprint: crypto.createHash("sha256").update(before).digest("hex").slice(0, 16) });
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(out, "capture.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ out: report.out, shots: report.shots.filter(s => s.view).length, defects: report.defects, fingerprints: report.shots.filter(s => s.fingerprint).map(s => [s.width, s.fingerprint]) }, null, 1));
  if (report.defects.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
