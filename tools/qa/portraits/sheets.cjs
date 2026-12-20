"use strict";
// Portrait review sheet generator: renders local WebP assets into labelled contact sheets and age strips.
// No network, no generation, no mutation of assets/catalog. Uses the local Playwright + installed Chrome.
// Usage:
//   node tools/qa/portraits/sheets.cjs catalog <outDir> [--stage c] [--per 20] [--size 152] [--idfilter a,b]
//   node tools/qa/portraits/sheets.cjs strips <outDir> <portraitsDir> <id,id,...> [--size 190]
//   node tools/qa/portraits/sheets.cjs factory <outDir> <factoryDir> <start> <count> [--stage 42] [--size 152]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "../../..");
const CHROME = process.env.CHROMIUM_EXECUTABLE || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const STAGES = ["a", "b", "c", "d", "e"];
const AGES = [28, 42, 57, 72, 85];
function args(argv) {
  const o = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith("--")) { const k = argv[i].slice(2); const v = (i + 1 < argv.length && !argv[i + 1].startsWith("--")) ? argv[++i] : true; o[k] = v; }
    else o._.push(argv[i]);
  }
  return o;
}
function readCatalog() {
  const s = fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8");
  return JSON.parse(s.match(/\[.*\]/s)[0]);
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function readFactory(factoryDir) {
  const ids = [];
  for (const b of fs.readdirSync(factoryDir).sort()) {
    const mf = path.join(factoryDir, b, "manifest.json");
    if (!fs.existsSync(mf)) continue;
    const m = JSON.parse(fs.readFileSync(mf, "utf8").replace(/^\uFEFF/, ""));
    for (const id of m.identities) {
      const imgs = m.images.filter(x => x.id === id.id);
      ids.push({ batch: b, id: id.id, face: id.face, hair: id.hair, color: id.color, clothing: id.clothing, expr: id.expression, glasses: !!id.glasses, flags: [...new Set(imgs.flatMap(x => x.flags || []))], dir: path.join(factoryDir, b, "framed") });
    }
  }
  return ids;
}
async function shoot(html, file, width) {
  const tmpDir = path.join(ROOT, "qa-report/portraits/tmp"); fs.mkdirSync(tmpDir, { recursive: true });
  const tmp = path.join(tmpDir, path.basename(file).replace(/\.(png|jpe?g)$/i, ".html"));
  fs.writeFileSync(tmp, html, "utf8");
  const b = await chromium.launch({ executablePath: CHROME, args: ["--disable-gpu", "--force-color-profile=srgb", "--font-render-hinting=none", "--allow-file-access-from-files", "--disable-web-security"] });
  try {
    const p = await b.newPage({ viewport: { width: width || 1280, height: 900 }, deviceScaleFactor: 1 });
    await p.goto(pathToFileURL(tmp).href);
    await p.waitForFunction(() => [...document.images].every(i => i.complete));
    await p.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode().catch(() => { }))); });
    await p.screenshot({ path: file, fullPage: true, ...(/\.jpe?g$/i.test(file) ? { type: "jpeg", quality: 86 } : {}) });
  } finally { await b.close(); }
}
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
  .meta{text-align:left}.meta b{color:#f1f4f8;font-size:13px}
  ${extraCss || ""}</style></head><body><h1>${esc(title)}</h1><div class="sub">${esc(new Date().toISOString())} · Republic portrait review sheet · synthetic painted identities</div>${body}</body></html>`;
}
async function catalog(o) {
  const out = path.resolve(o._[1]); fs.mkdirSync(out, { recursive: true });
  const lib = readCatalog(), dir = path.join(ROOT, "assets/portraits");
  const stage = o.stage || "c", size = +(o.size || 152), per = +(o.per || 20), cols = +(o.cols || 5), ext = o.format === "jpg" ? "jpg" : "png";
  const filter = o.idfilter ? new Set(String(o.idfilter).split(",")) : null;
  const items = lib.filter(e => !filter || filter.has(e.i));
  const chunks = [];
  if (stage === "strip") {
    for (let i = 0; i < items.length; i += 2) chunks.push(items.slice(i, i + 2));
    for (let ci = 0; ci < chunks.length; ci++) {
      const cards = chunks[ci].map(e => `<div class="strip"><div style="font-weight:600;margin-bottom:6px">${esc(e.i)} <span style="color:#8fa0b6;font-weight:400">g=${e.g} sk=[${e.sk}] hc=${e.hc} fh=${e.fh} gl=${e.gl}</span></div><div class="row"><div></div>${AGES.map(a => `<div class="lab">${a}</div>`).join("")}${AGES.map((a, k) => `<div><img src="${pathToFileURL(path.join(dir, e.i + STAGES[k] + ".webp")).href}"></div>`).join("")}</div></div>`).join("");
      const file = path.join(out, `strips-${String(ci + 1).padStart(2, "0")}.png`);
      await shoot(page(`Existing identities — five-stage age strips (${ci + 1}/${chunks.length})`, cards), file, 1500);
    }
  } else {
    for (let i = 0; i < items.length; i += per) chunks.push(items.slice(i, i + per));
    for (let ci = 0; ci < chunks.length; ci++) {
      const cards = chunks[ci].map(e => `<div class="card"><img src="${pathToFileURL(path.join(dir, e.i + stage + ".webp")).href}"><div class="name">${esc(e.i)}</div><div class="tag">g=${e.g} sk=[${e.sk}] hc=${e.hc} fh=${e.fh} gl=${e.gl}</div></div>`).join("");
      const file = path.join(out, `${o.name || `catalog-stage-${stage}-${String(ci + 1).padStart(2, "0")}`}.${ext}`);
      await shoot(page(`${o.title || "Existing catalog"} — stage ${stage} (${ci + 1}/${chunks.length})`, `<div class="grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr));max-width:${cols * (size + 18)}px">${cards}</div>`), file, cols * (size + 34) + 40);
    }
  }
  console.log("wrote", chunks.length, "sheet(s) to", out);
}
async function strips(o) {
  const out = path.resolve(o._[1]); fs.mkdirSync(out, { recursive: true });
  const dir = path.resolve(o._[2]), ids = o._[3].split(","), size = +(o.size || 150), per = +(o.per || ids.length);
  const stageAge = AGES;
  for (let ci = 0; ci < ids.length; ci += per) {
    const chunk = ids.slice(ci, ci + per);
    const cards = chunk.map(id => `<div class="strip"><div style="font-weight:600;margin-bottom:6px">${esc(id)} <span style="color:#8fa0b6;font-weight:400">${esc(o.note || "")}</span></div><div class="row">${STAGES.map((s, k) => `<div><img src="${pathToFileURL(path.join(dir, id + s + ".webp")).href}"><div class="lab">${id}${s} · age ${stageAge[k]}</div></div>`).join("")}</div></div>`).join("");
    const file = path.join(out, (o.name || "age-strip").replace(/(\.\w+)$/, "") + (ids.length > per ? "-" + String(ci / per + 1).padStart(2, "0") : "") + (o.name && /\.\w+$/.test(o.name) ? o.name.match(/\.\w+$/)[0] : ".jpg"));
    await shoot(page(o.title || "Portrait age strip", cards), file, Math.max(1180, 40 + 5 * (size + 10) + 40));
    console.log("wrote", file);
  }
}
async function factory(o) {
  const out = path.resolve(o._[1]), fdir = path.resolve(o._[2]); fs.mkdirSync(out, { recursive: true });
  const all = readFactory(fdir), start = +(o._[3] || 0), count = +(o._[4] || 24), age = String(o.stage || "42"), per = 12;
  const unused = all.filter(x => !readCatalog().some(e => e.i === x.id));
  const items = unused.slice(start, start + count);
  for (let i = 0; i < items.length; i += per) {
    const chunk = items.slice(i, i + per);
    const stageDir = path.join(ROOT, "qa-report/portraits/staged", path.basename(fdir)); fs.mkdirSync(stageDir, { recursive: true });
    const cards = chunk.map(x => {
      let img = path.join(x.dir, x.id + "-" + age + ".webp");
      if (!path.resolve(img).startsWith(ROOT)) { const dst = path.join(stageDir, x.id + "-" + age + ".webp"); if (!fs.existsSync(dst)) fs.copyFileSync(img, dst); img = dst; }
      return `<div class="card"><img src="${pathToFileURL(img).href}"><div class="name">${esc(x.id)} · ${esc(x.batch)}</div><div class="tag">${esc(x.face)}<br>${esc(x.hair)} · ${esc(x.color)} · ${esc(x.clothing)}<br>${x.flags.length ? "FLAGS: " + esc(x.flags.join("; ")) : "no automated flags"}</div></div>`;
    }).join("");
    const file = path.join(out, `candidates-${String(start + i).padStart(3, "0")}.jpg`);
    await shoot(page(`Unused factory candidates ${start + i + 1}-${start + i + chunk.length} (stage ${age})`, `<div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr));max-width:900px">${cards}</div>`), file, 960);
  }
  console.log("wrote", Math.ceil(items.length / per), "sheet(s); unused", unused.length);
}
(async () => {
  const o = args(process.argv);
  if (o._[0] === "catalog") await catalog(o);
  else if (o._[0] === "strips") await strips(o);
  else if (o._[0] === "factory") await factory(o);
  else { console.error("usage: sheets.cjs catalog|strips|factory ..."); process.exitCode = 2; }
})().catch(e => { console.error(e); process.exitCode = 1; });
