"use strict";
// DESKTOP VISUAL POLISH — the before/after table and the owner gallery.
//
// This lane changes the game, so the evidence is the game's own screens, not a gallery of paintings.
//
//   node tools/qa/art-director/desktop-polish.js --measure=before
//   node tools/qa/art-director/desktop-polish.js --measure=after
//   node tools/qa/art-director/desktop-polish.js --gallery
//
// `--measure` opens each screen through the studio's `/scene/<id>` page (the same page the review gallery shows), so the
// screen measured is the screen reviewed. It records, per screen:
//
//   * the picture's own box and the scale it is drawn at (1 is native; >1 is the browser enlarging it);
//   * the cost of the game's own `render()` — median of five calls — and the layout, style and task time the browser
//     reports for the last one (CDP performance metrics);
//   * the JS heap after the frame (CDP runtime heap usage);
//   * the decoded size of the images on the screen, which is the memory the browser holds for them;
//   * an estimate of the heading's contrast, read from the rendered pixels (p90 ink over p10 background).
//
// `--gallery` compares the two records and the two sets of region captures and writes one compact page for the owner:
// before and after side by side, the numbers that moved, and the faults the studio's own detectors report. Nothing is
// written outside QA/screenshots/art-desktop-polish/.
const fs = require("fs");
const path = require("path");
const { decode } = require("../visual/png.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "QA", "screenshots", "art-desktop-polish");
const SCREENS = [
  { id: "executive", name: "Executive", focus: "the room hero" },
  { id: "office", name: "Office", focus: "the office head" },
  { id: "people", name: "People", focus: "the portrait column" },
  { id: "elections", name: "Elections", focus: "the candidate portrait" },
  { id: "press", name: "Press", focus: "the lead portrait" },
];
const arg = (n, d = "") => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=").slice(1).join("=");
// The same art region the studio captures (tools/qa/art-director/ingame-art.js, ART), so the two records describe one
// picture per screen: the picture first, then the card it sits in.
const PICK = {
  executive: ["header.scene>img.scene-paint", ".xhero>img.scene-paint", ".xhero"],
  office: [".office-head>img.scene-paint", ".office-head", ".editorial-hero"],
  people: ["img.pt.pf", "img.pt"],
  elections: ["img.pt.pf", "img.pt"],
  press: [".press-lead-portrait img.pt", "img.pt"],
};

const lum = (r, g, b) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const pct = (list, p) => {
  if (!list.length) return 0;
  const s = list.slice().sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))];
};

/** Sharpness of a rendered region: mean neighbour difference, and the share of edges above a noise floor. */
function sharpness(img) {
  const { w, h, data } = img;
  if (w < 4 || h < 4) return null;
  let sum = 0, n = 0, edges = 0;
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = (y * w + x) * 4, j = (y * w + x + 1) * 4, k = ((y + 1) * w + x) * 4;
      const a = data[i], b = data[i + 1], c = data[i + 2];
      const gx = Math.abs(a - data[j]) + Math.abs(b - data[j + 1]) + Math.abs(c - data[j + 2]);
      const gy = Math.abs(a - data[k]) + Math.abs(b - data[k + 1]) + Math.abs(c - data[k + 2]);
      const g = (gx + gy) / 6;
      sum += g; n++;
      if (g > 6) edges++;
    }
  }
  return { gradient: +(sum / n).toFixed(3), edgeShare: +(edges / n).toFixed(4) };
}

/** Heading contrast, estimated from the rendered pixels: p90 ink over p10 background. */
function contrastOf(img) {
  const { w, h, data } = img;
  const L = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    L.push(lum(data[i], data[i + 1], data[i + 2]));
  }
  const ink = pct(L, 0.97), bg = pct(L, 0.5);
  return { ink: +ink.toFixed(3), background: +bg.toFixed(3), ratio: +((ink + 0.05) / (bg + 0.05)).toFixed(2) };
}

async function measure(label) {
  const { chromium } = require("playwright");
  const VS = require("./visual-studio.js");
  const GALLERY = require("./artwork-lab-gallery.js");
  const served = fs.mkdtempSync(path.join(require("os").tmpdir(), "desktop-polish-"));
  const server = GALLERY.serve(served, 0);
  await new Promise((r) => (server.listening ? r() : server.once("listening", r)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const out = { schema: "federalis.art.desktop-polish/1", label, at: new Date().toISOString(),
    viewport: [1440, 900], dpr: 1, head: process.env.POLISH_HEAD || null, rows: [] };
  for (const s of SCREENS) {
    await page.goto(base + "/scene/" + s.id);
    await page.waitForFunction(() => document.documentElement.dataset.studioScene || document.documentElement.dataset.studioError, null, { timeout: 30000 }).catch(() => { });
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => { }))));
    const before = await cdp.send("Performance.getMetrics");
    const timing = await page.evaluate((pick) => {
      const t = [];
      for (let n = 0; n < 11; n++) { const a = performance.now(); render(); t.push(performance.now() - a); }
      t.sort((x, y) => x - y);
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null; };
      const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height; };
      let img = null;
      for (const q of pick) {
        const list = [...document.querySelectorAll(q)].filter((e) => e.tagName === "IMG" && e.naturalWidth > 0 && area(e) > 64);
        if (list.length) { img = list.sort((a, b) => area(b) - area(a))[0]; break; }
      }
      if (!img) img = [...document.querySelectorAll("img.scene-paint, img.pt.pf")].filter((e) => e.naturalWidth > 0)
        .sort((a, b) => area(b) - area(a))[0] || null;
      const heading = [...document.querySelectorAll("main.view h1, main.view .office-head h1, main.view .ht h2, main.view .cap h2, main.view .scene-heading h2")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 12; })[0] || null;
      const st = img ? getComputedStyle(img) : null;
      const r = img ? img.getBoundingClientRect() : null;
      return {
        renderMedianMs: +t[5].toFixed(2), renderMaxMs: +t[10].toFixed(2),
        art: img && st && r ? { src: img.getAttribute("src"), natural: [img.naturalWidth, img.naturalHeight],
          box: box(img), fit: st.objectFit, mask: st.maskImage !== "none",
          scale: +Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight).toFixed(3),
          shown: st.objectFit === "cover" ? +Math.min(1, (r.width * r.height) / (img.naturalWidth * Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight) * img.naturalHeight * Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight))).toFixed(3) : 1 } : null,
        // The memory the decoded pictures occupy, in decimal megabytes: w*h*4 bytes each.
        decodedMB: +([...document.images].filter((i) => i.naturalWidth > 0)
          .reduce((a, i) => a + i.naturalWidth * i.naturalHeight * 4, 0) / 1e6).toFixed(2),
        pictureCount: document.querySelectorAll("img.scene-paint, img.pt.pf").length,
        heading: box(heading),
      };
    }, PICK[s.id] || []);
    const after = await cdp.send("Performance.getMetrics");
    const heap = await cdp.send("Runtime.getHeapUsage").catch(() => null);
    const m = (list, k) => { const a = list.metrics.find((x) => x.name === k); return a ? a.value : 0; };
    const delta = (k) => +(m(after, k) - m(before, k)).toFixed(4);
    // The heading crop is taken from a fresh full frame, so the contrast is read off the screen the player sees.
    let contrast = null, box = null;
    if (timing.heading) {
      box = timing.heading;
      const png = path.join(DIR, `heading-${label}-${s.id}.png`);
      await page.screenshot({ path: png, clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.max(2, box.w), height: Math.max(2, box.h) } });
      contrast = contrastOf(decode(fs.readFileSync(png)));
    }
    let sharp = null;
    const shot = path.join(DIR, label, s.id + ".png");
    if (fs.existsSync(shot)) sharp = sharpness(decode(fs.readFileSync(shot)));
    out.rows.push({ screen: s.id, name: s.name, focus: s.focus, ...timing,
      layoutMs: +(delta("LayoutDuration") * 1000).toFixed(2), styleMs: +(delta("RecalcStyleDuration") * 1000).toFixed(2),
      taskMs: +(delta("TaskDuration") * 1000).toFixed(2), layoutCount: delta("LayoutCount"),
      heapMB: heap ? +(heap.usedSize / 1e6).toFixed(2) : null, contrast, sharpness: sharp });
    console.log(JSON.stringify({ screen: s.id, render: timing.renderMedianMs, scale: timing.art && timing.art.scale,
      shown: timing.art && timing.art.shown, contrast: contrast && contrast.ratio, heapMB: heap ? +(heap.usedSize / 1e6).toFixed(2) : null }));
  }
  await browser.close();
  server.close();
  fs.rmSync(served, { recursive: true, force: true });
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, `metrics-${label}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ wrote: `metrics-${label}.json`, screens: out.rows.length }));
}

function gallery() {
  const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);
  const before = read(path.join(DIR, "before", "ingame-faults.json"));
  const after = read(path.join(DIR, "after", "ingame-faults.json"));
  const mb = read(path.join(DIR, "metrics-before.json"));
  const ma = read(path.join(DIR, "metrics-after.json"));
  const rowOf = (rec, id) => (rec ? rec.rows.find((r) => r.screen === id) : null);
  const faultsOf = (rec, id) => {
    const inv = (rec && rec.summary && rec.summary.inventory) || [];
    const e = inv.find((x) => x.screen === id);
    return e ? (e.faults || []) : [];
  };
  const mOf = (rec, id) => (rec ? rec.rows.find((r) => r.screen === id) : null);
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const img = (rel, alt) => `<figure><img src="${rel}" alt="${esc(alt)}" loading="lazy"><figcaption>${esc(alt)}</figcaption></figure>`;
  const rows = SCREENS.map((s) => {
    const b = rowOf(before, s.id), a = rowOf(after, s.id);
    const mB = mOf(mb, s.id), mA = mOf(ma, s.id);
    const eB = b && b.element, eA = a && a.element;
    const side = (e) => (e ? `${e.displayed[0]}&times;${e.displayed[1]} from ${e.natural[0]}&times;${e.natural[1]} &middot; &times;${e.scale}` : "no picture");
    const sharp = (x, y) => (x && y && x.gradient ? `${y.gradient} vs ${x.gradient} (${y.gradient >= x.gradient ? "+" : ""}${Math.round(((y.gradient - x.gradient) / x.gradient) * 100)}%)` : "");
    const con = (x, y) => (x && y ? `${x.ratio} : 1 &rarr; ${y.ratio} : 1` : "");
    const delta = (x, y, unit) => (x != null && y != null ? `${y}${unit} <small>(${y - x >= 0 ? "+" : ""}${(y - x).toFixed(2)}${unit})</small>` : "");
    return `<tr><th scope="row">${esc(s.name)}<small>${esc(s.focus)}</small></th>
<td>${side(eB)}<br><small>${b ? faultsOf(before, s.id).join(", ") || "no fault" : ""}</small></td>
<td>${side(eA)}<br><small>${a ? faultsOf(after, s.id).join(", ") || "no fault" : ""}</small></td>
<td>${sharp(mB && mB.sharpness, mA && mA.sharpness)}</td>
<td>${con(mB && mB.contrast, mA && mA.contrast)}</td>
<td>${delta(mB && mB.renderMedianMs, mA && mA.renderMedianMs, " ms")}</td>
<td>${delta(mB && mB.heapMB, mA && mA.heapMB, " MB")}</td></tr>`;
  }).join("\n");
  const cards = SCREENS.map((s) => `<section>
<h2>${esc(s.name)} <small>${esc(s.focus)}</small></h2>
<div class="pair">
${img(`before/${s.id}.png`, `${s.name} before`)}
${img(`after/${s.id}.png`, `${s.name} after`)}
</div>
<div class="pair wide">
${img(`before/${s.id}-full.png`, `${s.name} screen before`)}
${img(`after/${s.id}-full.png`, `${s.name} screen after`)}
</div></section>`).join("\n");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Desktop visual polish — before and after</title>
<style>body{margin:0;padding:28px;background:#0d121a;color:#dde2e8;font:15px/1.5 "Segoe UI",system-ui,sans-serif}main{max-width:1180px;margin:0 auto}
h1{font:600 28px/1.15 Georgia,serif;color:#f3ead2;margin:0 0 6px}h2{font:600 19px/1.2 Georgia,serif;color:#e6c878;margin:26px 0 10px}h2 small{font:400 13px "Segoe UI",sans-serif;color:#8a96a8}
p.lead{color:#b9c5d2;margin:0 0 18px}table{border-collapse:collapse;width:100%;font-size:13px}th,td{border-bottom:1px solid #2a3647;padding:8px 10px;text-align:left;vertical-align:top}thead th{color:#e6c878;font:600 11px "Segoe UI",sans-serif;letter-spacing:.12em;text-transform:uppercase}
th small{display:block;font:400 11px "Segoe UI",sans-serif;color:#8a96a8}td small{color:#8a96a8}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
figure{margin:0}figure img{width:100%;display:block;border:1px solid #2a3647;border-radius:6px;background:#0b1018}figcaption{font-size:12px;color:#8a96a8;margin-top:4px}
.pair.wide img{max-height:520px;object-fit:cover;object-position:top}</style></head><body><main>
<h1>Desktop visual polish</h1>
<p class="lead">The same five screens, before and after a game-side change. Left is the revision this lane started from; right is the change. All captures are the studio's own <code>/scene/&lt;id&gt;</code> page at 1440&times;900, device ratio 1, art regions at their own size. Every figure is read from the rendered screen, not from a stylesheet.</p>
<table><thead><tr><th>Screen</th><th>Before</th><th>After</th><th>Rendered sharpness<br><small>mean neighbour difference</small></th><th>Heading contrast<br><small>estimate from pixels</small></th><th>Render<br><small>median of five</small></th><th>JS heap</th></tr></thead><tbody>
${rows}
</tbody></table>
${cards}
</main></body></html>`;
  const out = path.join(DIR, "index.html");
  fs.writeFileSync(out, html);
  console.log(JSON.stringify({ wrote: path.relative(ROOT, out), screens: SCREENS.length }));
}

(async () => {
  const mode = arg("measure", "");
  if (mode) return measure(mode);
  if (process.argv.includes("--gallery")) return gallery();
  console.error("use --measure=before|after or --gallery");
  process.exit(2);
})().catch((e) => { console.error(e); process.exit(2); });
