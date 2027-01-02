"use strict";
// CH51 labeled side-by-side artifact contact sheet for owner choice (A/B/R) and the default-off accessibility fix.
// Captures candidate V8.4.1 panels at 1440x900, composes a labeled HTML sheet, screenshots it to docs/chamber-v841/contact-sheet.jpg.
// Usage: node tools/qa/ch51/contact-sheet.cjs [candGameDir] [outputDir]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV841/Game");
const outDir = path.resolve(process.argv[3] || "docs/chamber-v841");
const capDir = path.join(outDir, "captures");
const url = q => pathToFileURL(path.join(root, "index.html")).href + q;
const bootInfo = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;
(async () => {
  fs.mkdirSync(capDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    // Creator panels: default off, A, B (Portrait step with a selected portrait)
    for (const [key, q] of [["creator-off", "?ch42=off"], ["creator-A", "?ch42=A"], ["creator-B", "?ch42=B"]]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      await p.goto(url(q)); await p.waitForTimeout(350);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(450);
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(capDir, `panel-${key}.jpg`), type: "jpeg", quality: 90, animations: "disabled" });
      await ctx.close();
    }
    // Accessibility fix panel: default off at 1440x900@200% emulation with #pv focused (visible focus ring, scrolled)
    {
      const ctx = await browser.newContext({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      await p.goto(url("?ch42=off")); await p.waitForTimeout(350);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(450);
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(300);
      await p.locator("#pv").focus(); await p.keyboard.press("PageDown"); await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(capDir, "panel-creator-off-pv-focus-200pct.jpg"), type: "jpeg", quality: 90, animations: "disabled" });
      await ctx.close();
    }
    // R information panels: Office, People, Stories
    for (const t of ["Office", "People", "Stories"]) {
      for (const [st, label] of [["citizen", "citizen"]]) {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(15000);
        await p.goto(url("?look=dusk&theme=foundation&ch42i=R")); await p.waitForTimeout(300);
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, bootInfo(st)); await p.waitForTimeout(250);
        await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(450);
        await p.screenshot({ path: path.join(capDir, `panel-info-R-${label}-${t}.jpg`), type: "jpeg", quality: 90, animations: "disabled" });
        await ctx.close();
      }
    }
  } finally { await browser.close(); }
  const panels = [
    ["V8.4.1 · Default OFF (no switch) · Creator · 1440×900", "Default presentation is visually unchanged from V8.4 (pixel-equal); the preview pane becomes keyboard-scrollable only when it actually scrolls.", "panel-creator-off.jpg"],
    ["A · ?ch42=A · Creator — Casting desk · 1440×900", "Candidate file checklist beside the form; aging strip beside the name form on Identity; no Review overlap.", "panel-creator-A.jpg"],
    ["B · ?ch42=B · Creator — Studio strip · 1440×900", "Full-width form, one-line candidate bar, large gallery; aging strip on Identity; no Review overlap.", "panel-creator-B.jpg"],
    ["R · ?ch42i=R · Office — Working desk · 1440×900", "Press echo returns in a closed fold; district sentence restored; relationship legend kept.", "panel-info-R-citizen-Office.jpg"],
    ["R · ?ch42i=R · People — relationship band · 1440×900", "Complete relationship legend/counts, each person's background, all outlets named.", "panel-info-R-citizen-People.jpg"],
    ["R · ?ch42i=R · Stories — outlet names · 1440×900", "Art-free hero, every outlet named by outlet; case files keep their own scene.", "panel-info-R-citizen-Stories.jpg"],
    ["V8.4.1 fix · Default OFF · 1440×900 at 200% emulation · #pv keyboard focus", "Before: axe scrollable-region-focusable on #pv (selected portrait). After: #pv has tabindex=0 only while scrollable, visible focus ring, PageDown scrolls it. No visual redesign.", "panel-creator-off-pv-focus-200pct.jpg"]
  ];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CH51 V8.4.1 contact sheet</title><style>
  body{margin:24px;background:#0f141c;color:#e9e4d8;font:15px/1.45 "Segoe UI",Arial,sans-serif}
  h1{font-size:24px;margin:0 0 4px}p.sub{margin:0 0 18px;color:#b9b2a2}
  .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
  figure{margin:0;background:#171f2b;border:1px solid #2d3849;border-radius:8px;overflow:hidden}
  figure img{display:block;width:100%;height:auto}
  figcaption{padding:10px 12px 12px}
  figcaption b{display:block;font-size:15px;margin-bottom:3px;color:#f4cd85}
  figcaption span{display:block;font-size:12.5px;color:#c9c2b2}
  .wide{grid-column:1/-1}
  </style></head><body>
  <h1>Federalis · Chamber Consolidated V8.4.1 — owner choice contact sheet (A / B / R)</h1>
  <p class="sub">CH51 accessibility closure over V8.4. Default art and the default presentation are unchanged. Every overlay is explicit and default off. Author-collected Playwright Chromium on one Windows machine, fixture Ohio career, 1440×900 unless stated.</p>
  <div class="grid">${panels.map(([t, d, f], i) => `<figure${i === 6 ? ' class="wide"' : ""}><img src="captures/${f}" alt="${t}"><figcaption><b>${t}</b><span>${d}</span></figcaption></figure>`).join("")}</div>
  </body></html>`;
  const htmlPath = path.join(outDir, "contact-sheet.html");
  fs.writeFileSync(htmlPath, html);
  const b2 = await chromium.launch({ headless: true });
  try {
    const p = await b2.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1 });
    await p.goto(pathToFileURL(htmlPath).href); await p.waitForLoadState("load"); await p.waitForTimeout(500);
    const shot = path.join(outDir, "contact-sheet.jpg");
    await p.screenshot({ path: shot, type: "jpeg", quality: 88, fullPage: true, animations: "disabled" });
    fs.rmSync(htmlPath, { force: true });
    console.log("contact-sheet", shot, fs.statSync(shot).size, "bytes", fs.readdirSync(capDir).length, "captures");
  } finally { await b2.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
