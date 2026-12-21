"use strict";
// Review sheets for the staged portrait overlay. No network, no generation, no asset changes.
// Usage:
//   node tools/combined/portrait-overlay/sheets.cjs <outDir>
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const CHROME = process.env.CHROMIUM_EXECUTABLE || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const HERE = __dirname, ROOT = path.resolve(HERE, "..");
const OUT = path.resolve(process.argv[2] || path.join(HERE, "evidence"));
const ASSETS = path.join(HERE, "overlay/assets/portraits");
const CATALOG = JSON.parse(fs.readFileSync(path.join(HERE, "overlay/catalog.json"), "utf8"));
const STAGES = ["a", "b", "c", "d", "e"], AGES = [28, 42, 57, 72, 85];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function page(title, body, extraCss) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#10151d;color:#dbe3ee;font:12px/1.35 Segoe UI,Arial,sans-serif;padding:18px}
  h1{font-size:18px;margin:0 0 4px;font-weight:600;color:#f1f4f8}.sub{color:#8fa0b6;margin-bottom:14px}
  .grid{display:grid;gap:12px}.card{background:#19212d;border:1px solid #2a3546;border-radius:6px;padding:7px;text-align:center}
  .card img{display:block;width:100%;height:auto;border-radius:3px;background:#0b0f15}
  .name{font-weight:600;margin-top:5px;color:#eef2f7}.tag{color:#8fa0b6;font-size:10px;word-break:break-word}
  .strip{background:#19212d;border:1px solid #2a3546;border-radius:6px;padding:8px;margin-bottom:10px}
  .strip .row{display:grid;grid-template-columns:130px repeat(5,1fr);gap:8px;align-items:center}
  .strip img{display:block;width:100%;height:auto;border-radius:3px}
  .strip .lab{font-size:11px;color:#9fb0c6;text-align:center;margin-top:3px}
  ${extraCss || ""}</style></head><body><h1>${esc(title)}</h1><div class="sub">${esc(new Date().toISOString())} · Republic portrait overlay review sheet · staged 36 identities from 0fce9ba4</div>${body}</body></html>`;
}
async function shoot(browser, html, file, width) {
  const tmp = path.join(os.tmpdir(), "republic-portrait-overlay-" + process.pid + ".html");
  fs.writeFileSync(tmp, html, "utf8");
  try {
    const p = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await p.goto(pathToFileURL(tmp).href);
    await p.waitForFunction(() => [...document.images].every(i => i.complete));
    await p.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
    await p.screenshot({ path: file, fullPage: true, type: "jpeg", quality: 86 });
    await p.close();
  } finally { fs.rmSync(tmp, { force: true }); }
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--disable-gpu", "--force-color-profile=srgb", "--font-render-hinting=none", "--allow-file-access-from-files", "--disable-web-security"] });
  try {
    const cols = 6, cards = CATALOG.map(e => `<div class="card"><img src="${pathToFileURL(path.join(ASSETS, e.i + "c.webp")).href}"><div class="name">${esc(e.i)}</div><div class="tag">g=${e.g} sk=[${e.sk}] hc=${e.hc} fh=${e.fh} gl=${e.gl}</div></div>`).join("");
    const sheet = path.join(OUT, "contact-sheet-new-36.jpg");
    await shoot(browser, page("Portrait overlay — 36 reviewed identities (stage c, age 57)", `<div class="grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cards}</div>`), sheet, 1160);
    console.log("wrote", sheet);
    for (let i = 0, n = 1; i < CATALOG.length; i += 6, n++) {
      const chunk = CATALOG.slice(i, i + 6);
      const strips = chunk.map(e => `<div class="strip"><div style="font-weight:600;margin-bottom:6px">${esc(e.i)} <span style="color:#8fa0b6;font-weight:400">g=${e.g} sk=[${e.sk}] hc=${e.hc} fh=${e.fh} gl=${e.gl}</span></div><div class="row"><div></div>${AGES.map(a => `<div class="lab">${a}</div>`).join("")}${AGES.map((a, k) => `<div><img src="${pathToFileURL(path.join(ASSETS, e.i + STAGES[k] + ".webp")).href}"></div>`).join("")}</div></div>`).join("");
      const file = path.join(OUT, `age-strips-new-${String(n).padStart(2, "0")}.jpg`);
      await shoot(browser, page(`Portrait overlay — age strips ${n}/6 (28, 42, 57, 72, 85)`, strips), file, 1240);
      console.log("wrote", file);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
