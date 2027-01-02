"use strict";
// Build CH65 contact sheets from captures.json (author-collected screenshots).
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch65/shots.cjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", ".."), OUT = path.join(ROOT, "docs", "ch65");
const caps = JSON.parse(fs.readFileSync(path.join(OUT, "captures.json"), "utf8")).captures;
function sheet(name, title, subtitle, rows, cols = 2) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>
  body{margin:18px;background:#0f141c;color:#e9e4d8;font:13px/1.4 "Segoe UI",Arial,sans-serif}
  h1{font-size:21px;margin:0 0 4px}p.sub{margin:0 0 12px;color:#b9b2a2;max-width:1700px}
  .grid{display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:12px}
  figure{margin:0;background:#171f2b;border:1px solid #2d3849;border-radius:6px;overflow:hidden}
  figure img{display:block;width:100%;height:auto;border-bottom:1px solid #2d3849}
  figcaption{padding:6px 8px;font-size:11px;color:#d7cfbf}figcaption b{display:block;font-size:11.5px;color:#f4cd85;margin-bottom:1px}
  </style></head><body><h1>${title}</h1><p class="sub">${subtitle}</p>
  <div class="grid">${rows.map(r => `<figure><img src="${r.file}" alt="${r.name}"><figcaption><b>${r.label || r.name}</b>${[r.size, r.tab, r.query || "default", r.file].filter(Boolean).join(" · ")}</figcaption></figure>`).join("")}</div></body></html>`;
  return html;
}
(async () => {
  const b = await chromium.launch({ headless: true });
  const jobs = [];
  // tabs sheet: all 15 dense 1920
  jobs.push(["contact-tabs-1920", "CH65 · All 15 tabs · dense · 1920×1080", "Author-collected Playwright Chromium, default all-off. Internal comparison only.", caps.filter(c => c.name.startsWith("dense-1920x1080-")).map(c => ({ ...c, label: c.tab })), 3]);
  // states sheet: sparse + citizen 1440 (selected representative tabs? all 30 -> 2 sheets)
  jobs.push(["contact-states-sparse-1440", "CH65 · Sparse states · 1440×900", "Fresh office career, all 15 tabs, all overlays off.", caps.filter(c => c.name.startsWith("sparse-1440x900-")), 3]);
  jobs.push(["contact-states-citizen-1440", "CH65 · Citizen start · 1440×900", "Citizen start, all 15 tabs, all overlays off.", caps.filter(c => c.name.startsWith("citizen-1440x900-")), 3]);
  // variants 1: People + Office + Elections (11)
  jobs.push(["contact-variants-people-office-elections", "CH65 · People / Office / Elections variants · 1440×900", "CH57 A/B/C (+Compact), CH56 Office A/B/C and Elections A/B/C with CH61-R1 fixes. No automatic winner.", caps.filter(c => c.variant.startsWith("ch57-") || c.variant.startsWith("ch56-")), 3]);
  // variants 2: CH59/CH52/CH63 analytic and institutional
  jobs.push(["contact-variants-institutional", "CH65 · CH59 / CH52 / CH63 / CH58 variants · 1440×900", "CH59 A/B analytic layouts, CH52 institutional overlay, CH63 both and combined modes.", caps.filter(c => c.variant === "ch58" || c.variant.startsWith("ch59-") || c.variant.startsWith("ch52-") || c.variant.startsWith("ch63-") || c.variant.startsWith("combo-")), 3]);
  // sizes sheet: 1280/1440/1920/2560 for selected dense tabs
  const sel = ["People", "Elections", "Office", "Laws", "Justice", "Economy", "Energy", "Courts", "State"];
  jobs.push(["contact-sizes", "CH65 · Four desktop sizes · selected screens", "1280×800, 1440×900, 1920×1080, 2560×1600; dense; all overlays off.", caps.filter(c => c.variant === "default-off" && c.state === "dense" && sel.includes(c.tab)), 4]);
  const manifest = [];
  for (const [file, title, sub, rows, cols] of jobs) {
    if (!rows.length) continue;
    const tmp = path.join(OUT, `_${file}.html`); fs.writeFileSync(tmp, sheet(file, title, sub, rows, cols));
    const p = await b.newPage({ viewport: { width: 1900, height: 1000 } });
    await p.goto(pathToFileURL(tmp).href); await p.waitForLoadState("load"); await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(OUT, file + ".jpg"), type: "jpeg", quality: 84, fullPage: true, animations: "disabled" });
    await p.close(); fs.rmSync(tmp, { force: true });
    manifest.push({ sheet: file + ".jpg", panels: rows.length, bytes: fs.statSync(path.join(OUT, file + ".jpg")).size });
  }
  fs.writeFileSync(path.join(OUT, "shots.json"), JSON.stringify({ schema: "federalis-ch65-shots/1", generated: new Date().toISOString(), sheets: manifest, captures: caps.length }, null, 2) + "\n");
  await b.close();
  console.log(manifest.map(x => `${x.sheet} ${x.panels} panels ${x.bytes} bytes`).join("\n"));
})().catch(e => { console.error(e.stack || e); process.exit(1); });
