"use strict";
// CH61-R1 focused screenshots of the corrected states + a labeled contact sheet.
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch61/r1-shots.cjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const GAME = path.join(ROOT, "dist", "ChamberV84Consolidated", "Game");
const OUT = path.join(ROOT, "docs", "ch61");
const DENSE = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;render();`;
const CASES = [
  ["r1-people-B-1440x900", "?ch57=B", "People", "People B · content-aware hero"],
  ["r1-people-A-compact-1440x900", "?ch57=A", "People", "People A · optional Compact 24/page", true],
  ["r1-elections-B-1440x900", "?elx=2", "Elections", "Elections B · ballot heading ink + switch"],
  ["r1-office-A-1440x900", "?ofx=1", "Office", "Office A · readable queue + switch"],
  ["r1-office-C-1440x900", "?ofx=3", "Office", "Office C · readable power cards + switch"],
  ["r1-nation-1440x900", "", "State", "Nation default · metric accessible names"],
  ["r1-office-A-chamber-a-1440x900", "?ofx=1&theme=chamber-a", "Office", "Office A · Chamber 01 A theme"],
  ["r1-elections-B-chamber-b-1440x900", "?elx=2&theme=chamber-b", "Elections", "Elections B · Chamber 01 B theme"]
];
(async () => {
  const b = await chromium.launch({ headless: true });
  const rows = [];
  try {
    for (const [name, q, tabName, label, compact] of CASES) {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(pathToFileURL(path.join(GAME, "index.html")).href + q); await p.waitForTimeout(280);
      await p.evaluate(src => (0, eval)("(function(){" + src + "})()"), DENSE); await p.waitForTimeout(200);
      await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName); await p.waitForTimeout(450);
      if (compact) { await p.locator("[data-ch61-compact-toggle]").click(); await p.waitForTimeout(350); }
      await p.mouse.move(2, 2); await p.waitForTimeout(120);
      const file = "shots/" + name + ".jpg";
      await p.screenshot({ path: path.join(OUT, "shots", name + ".jpg"), type: "jpeg", quality: 86, animations: "disabled" });
      rows.push({ name, file, label, query: q, tab: tabName, errors: errs.length });
      await ctx.close();
    }
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CH61-R1 corrected states</title><style>
      body{margin:20px;background:#0f141c;color:#e9e4d8;font:14px/1.4 "Segoe UI",Arial,sans-serif}
      h1{font-size:22px;margin:0 0 4px}p.sub{margin:0 0 14px;color:#b9b2a2;max-width:1500px}
      .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
      figure{margin:0;background:#171f2b;border:1px solid #2d3849;border-radius:6px;overflow:hidden}
      figure img{display:block;width:100%;height:auto;border-bottom:1px solid #2d3849}
      figcaption{padding:7px 9px 8px;font-size:11.5px;color:#d7cfbf}figcaption b{display:block;font-size:12px;color:#f4cd85;margin-bottom:2px}
      </style></head><body><h1>CH61-R1 · Corrected integrated states · 1440×900</h1>
      <p class="sub">Internal comparison only. Author-captured Playwright Chromium. Shows the corrected CH56 switch/contrast, CH57 People B hero and optional compact People A, Nation accessible-name repair, and two alternate themes.</p>
      <div class="grid">${rows.map(r => `<figure><img src="${r.file}" alt="${r.name}"><figcaption><b>${r.label}</b>${r.query || "default"} · ${r.tab} · ${r.file}</figcaption></figure>`).join("")}</div></body></html>`;
    const tmp = path.join(OUT, "_r1_sheet.html"); fs.writeFileSync(tmp, html);
    const p = await b.newPage({ viewport: { width: 1800, height: 1000 } });
    await p.goto(pathToFileURL(tmp).href); await p.waitForLoadState("load"); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(OUT, "contact-r1-fixes.jpg"), type: "jpeg", quality: 86, fullPage: true, animations: "disabled" });
    await p.close(); fs.rmSync(tmp, { force: true });
    fs.writeFileSync(path.join(OUT, "r1-shots.json"), JSON.stringify({ schema: "federalis-ch61-r1-shots/1", generated: new Date().toISOString(), sheet: "contact-r1-fixes.jpg", rows }, null, 2) + "\n");
    console.log(JSON.stringify({ shots: rows.length, sheet: "contact-r1-fixes.jpg", errors: rows.reduce((a, r) => a + r.errors, 0) }));
  } finally { await b.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
