"use strict";
// CH61 labeled contact sheets from docs/ch61/captures.json (Playwright + Chromium, no image library needed).
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch61/sheets.cjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "docs", "ch61");
const data = JSON.parse(fs.readFileSync(path.join(OUT, "captures.json"), "utf8"));
const byName = Object.fromEntries(data.captures.map(c => [c.name, c]));
const pick = names => names.map(n => byName[n]).filter(Boolean);
const sheets = [
  {
    file: "contact-tabs-1440.jpg", title: "CH61 · Default-off desktop: every tab · dense governor · 1440×900",
    note: "Consolidated package at default settings (all comparison layers off). Compare visual composition and interchangeability across tabs. Author-captured; internal comparison, not an approved release.",
    panels: pick(["off-dense-office-1440x900", "off-dense-book-1440x900", "off-dense-people-1440x900", "off-dense-ballot-1440x900", "off-dense-chamber-1440x900", "off-dense-draft-1440x900", "off-dense-laws-1440x900", "off-dense-flag-1440x900", "off-dense-gavel-1440x900", "off-dense-shield-1440x900", "off-dense-map-1440x900", "off-dense-coin-1440x900", "off-dense-bolt-1440x900", "off-dense-news-1440x900", "off-dense-history-1440x900"])
  },
  {
    file: "contact-variants-1440.jpg", title: "CH61 · Explicit variant panels · dense governor · 1440×900",
    note: "People (CH57 off/A/B/C), Elections (V8.4.1 default vs CH56 A/B/C) and Office (V8.4.1 default vs CH56 A/B/C). Every variant is explicit and default off.",
    panels: pick(["off-dense-people-1440x900", "ch57-A-dense-people-1440x900", "ch57-B-dense-people-1440x900", "ch57-C-dense-people-1440x900", "off-dense-ballot-1440x900", "ch56elx-1-dense-ballot-1440x900", "ch56elx-2-dense-ballot-1440x900", "ch56elx-3-dense-ballot-1440x900", "off-dense-office-1440x900", "ch56ofx-1-dense-office-1440x900", "ch56ofx-2-dense-office-1440x900", "ch56ofx-3-dense-office-1440x900"])
  },
  {
    file: "contact-sizes.jpg", title: "CH61 · Four desktop sizes · key comparison boards",
    note: "1280×720, 1440×900, 1920×1080 and 2560×1600: People A, Elections A (CH56), Office A (CH56) and Press with CH58 on. Dense governor fixture.",
    panels: pick(["ch57-A-dense-people-1280x720", "ch57-A-dense-people-1440x900", "ch57-A-dense-people-1920x1080", "ch57-A-dense-people-2560x1600", "ch56elx-1-dense-ballot-1280x720", "ch56elx-1-dense-ballot-1440x900", "ch56elx-1-dense-ballot-1920x1080", "ch56elx-1-dense-ballot-2560x1600", "ch56ofx-1-dense-office-1280x720", "ch56ofx-1-dense-office-1440x900", "ch56ofx-1-dense-office-1920x1080", "ch56ofx-1-dense-office-2560x1600", "ch58on-dense-news-1280x720", "ch58on-dense-news-1440x900", "ch58on-dense-news-1920x1080", "ch58on-dense-news-2560x1600"])
  },
  {
    file: "contact-states-sparse-citizen.jpg", title: "CH61 · Sparse legislator and citizen states · 1440×900",
    note: "Sparse fresh legislator and citizen (no office) states at 1440×900. Includes CH57 People A/B/C + catalog v2 opt-in and CH56 Elections/Office behavior.",
    panels: pick(["off-sparse-people-1440x900", "ch57-A-sparse-people-1440x900", "ch57-B-citizen-people-1440x900", "ch57-C-sparse-people-1440x900", "ch57cat2-A-sparse-people-1440x900", "ch57cat2-B-sparse-people-1440x900", "off-sparse-ballot-1440x900", "ch56elx-1-sparse-ballot-1440x900", "ch56elx-2-citizen-ballot-1440x900", "off-sparse-office-1440x900", "ch56ofx-1-sparse-office-1440x900", "ch56ofx-1-citizen-office-1440x900"])
  },
  {
    file: "contact-ch58-creator.jpg", title: "CH61 · CH58 finish and creator at default / emulated 200%",
    note: "CH58 on vs off for Press, Executive, Drafting at 1440×900 and the creator. 200% is device-scale emulation (720×450 @2x), not real browser zoom.",
    panels: pick(["off-dense-news-1440x900", "ch58on-dense-news-1440x900", "off-dense-flag-1440x900", "ch58on-dense-flag-1440x900", "off-dense-draft-1440x900", "ch58on-dense-draft-1440x900", "creator-off-1440x900", "creator-on-1440x900", "creator-off-200pct-emulated-1440x900", "creator-on-200pct-emulated-1440x900"])
  }
];
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    for (const s of sheets) {
      if (!s.panels.length) { console.log("skip (no panels)", s.file); continue; }
      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${s.title}</title><style>
      body{margin:20px;background:#0f141c;color:#e9e4d8;font:14px/1.4 "Segoe UI",Arial,sans-serif}
      h1{font-size:22px;margin:0 0 4px}p.sub{margin:0 0 14px;color:#b9b2a2;max-width:1500px}
      .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
      .grid.four{grid-template-columns:repeat(4,minmax(0,1fr))}
      figure{margin:0;background:#171f2b;border:1px solid #2d3849;border-radius:6px;overflow:hidden}
      figure img{display:block;width:100%;height:auto;border-bottom:1px solid #2d3849}
      figcaption{padding:7px 9px 8px;font-size:11.5px;color:#d7cfbf}
      figcaption b{display:block;font-size:12px;color:#f4cd85;margin-bottom:2px}
      </style></head><body><h1>${s.title}</h1><p class="sub">${s.note}</p>
      <div class="grid${s.panels.length % 4 === 0 && s.panels.length > 12 ? " four" : ""}">${s.panels.map(c => `<figure><img src="shots/${path.basename(c.file)}" alt="${c.name}"><figcaption><b>${c.tab} · ${c.variant} · ${c.state} · ${c.size}</b>${c.label} — ${c.file}</figcaption></figure>`).join("")}</div></body></html>`;
      const tmp = path.join(OUT, "_sheet_" + s.file.replace(".jpg", ".html"));
      fs.writeFileSync(tmp, html);
      const p = await b.newPage({ viewport: { width: 1800, height: 1000 } });
      await p.goto(pathToFileURL(tmp).href); await p.waitForLoadState("load"); await p.waitForTimeout(700);
      const shot = path.join(OUT, s.file);
      await p.screenshot({ path: shot, type: "jpeg", quality: 86, fullPage: true, animations: "disabled" });
      await p.close(); fs.rmSync(tmp, { force: true });
      console.log(s.file, s.panels.length, "panels", fs.statSync(shot).size, "bytes");
    }
  } finally { await b.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
