#!/usr/bin/env node
"use strict";
// SVG label probe: resolves the strict audit's "text inside SVG" review items with pixels instead of guesses.
// It hides glyphs through `fill`/`stroke` (SVG text ignores the collector's `color:transparent`), samples the real
// background under every <text> box, and judges WCAG 2.2 1.4.3 as the main audit does for HTML text.
//   node tools/qa/probe-svg-labels.js [--scenarios=result,People,State] [--views=initial,zoom200,text200] [--json] [--out=DIR]
// Reports label collisions, the halo (paint-order/stroke) actually applied, the effective font size after the SVG
// viewBox scale, and a per-label verdict: pass / pass-edge / fail / unmeasurable (with the reason).
// No model, no network, no dependency beyond the Playwright already in use.
const fs = require("node:fs"), path = require("node:path"), PNG = require("./visual/png");
const ROOT = path.resolve(__dirname, "../..");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report", "visual-svg"));
const SCEN = require("./visual/scenarios");

const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return v.length >= 3 ? [v[0], v[1], v[2], v[3] == null ? 1 : v[3]] : null; };
const over = (fg, bg) => [0, 1, 2].map(i => fg[i] * fg[3] + bg[i] * (1 - fg[3]));

const INDEX = () => {
  const out = [];
  document.querySelectorAll("svg text").forEach((el, i) => {
    el.setAttribute("data-qasvg", String(i));
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el), svg = el.closest("svg");
    if (r.width < 1 || r.height < 1) return;
    if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return;
    if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return;
    const vb = svg && svg.viewBox && svg.viewBox.baseVal, sr = svg && svg.getBoundingClientRect();
    const scale = vb && vb.width && sr && sr.width ? sr.width / vb.width : 1;
    // A label under a covering surface (election overlay, drawer, fixed bar) is not read by anyone: it is occlusion, not contrast.
    const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
    const covered = !top || !(svg && svg.contains(top));
    out.push({ i, text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40), rect: { x: r.left, y: r.top, w: r.width, h: r.height },
      fill: cs.fill, fillOpacity: +cs.fillOpacity, stroke: cs.stroke, strokeWidth: parseFloat(cs.strokeWidth) || 0, paintOrder: cs.paintOrder,
      size: parseFloat(cs.fontSize) || 0, effectiveSize: Math.round((parseFloat(cs.fontSize) || 0) * scale * 10) / 10, scale: Math.round(scale * 100) / 100,
      weight: +cs.fontWeight || 400, opacity: +cs.opacity, map: !!el.closest(".usmap"), chart: !!el.closest(".chart"), hemi: !!el.closest(".hemi"),
      svgClass: svg ? svg.getAttribute("class") || "" : "", covered });
  });
  return out;
};
const FREEZE = () => { if (document.getElementById("__qa_svg_freeze")) return; const s = document.createElement("style"); s.id = "__qa_svg_freeze"; s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}"; document.head.appendChild(s); };
const HIDE = () => { const s = document.createElement("style"); s.id = "__qa_svg_hide"; s.textContent = "svg text{fill:transparent!important;stroke:transparent!important;text-shadow:none!important}"; document.head.appendChild(s); };
const SHOW = () => { const s = document.getElementById("__qa_svg_hide"); if (s) s.remove(); };

/** Background under one box: the median pixel luminance; a box that straddles a boundary also reports its darkest/lightest pixel. */
function behind(img, r, W, H) {
  const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y));
  const x1 = Math.min(W, Math.ceil(r.x + r.w)), y1 = Math.min(H, Math.ceil(r.y + r.h));
  const px = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * W + x) * 4; px.push([img.data[o], img.data[o + 1], img.data[o + 2]]); }
  if (!px.length) return null;
  const sorted = px.map(p => ({ p, l: lum(p) })).sort((a, b) => a.l - b.l);
  const pick = q => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))].p;
  return { median: pick(0.5), dark: pick(0.05), light: pick(0.95), spread: Math.round((sorted[sorted.length - 1].l - sorted[0].l) * 1000) / 1000, n: sorted.length };
}

const VIEWS = [
  { id: "initial", w: 1440, h: 900 },
  { id: "zoom200", w: 720, h: 450 },
  { id: "text200", w: 1440, h: 900, text: 2 },
];

async function run() {
  const { chromium } = require("playwright");
  const only = (arg("scenarios") || "").split(",").filter(Boolean);
  const list = only.length ? only : SCEN.SCENARIOS.map(s => s.id).concat(["Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]);
  const vids = (arg("views") || "").split(",").filter(Boolean), views = vids.length ? VIEWS.filter(v => vids.includes(v.id)) : VIEWS;
  const b = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  const runs = [], errors = [];
  fs.mkdirSync(path.join(OUT, "screens"), { recursive: true });
  for (const v of views) for (const id of list) {
    const s = SCEN.SCENARIOS.find(x => x.id === id);
    const page = await b.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1 });
    page.on("pageerror", e => errors.push(`${id}/${v.id}: ${e.message}`));
    try {
      await page.goto("file://" + path.join(ROOT, "index.html"));
      await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 15000 });
      if (s) { await page.evaluate(s.boot); await page.evaluate(s.setup, s.arg); }
      else { await page.evaluate(SCEN.BOOT); await page.evaluate(t => { G.inbox = []; tab = t; render(); }, id); }
      if (v.text) await page.evaluate(k => { const st = document.createElement("style"); st.textContent = `html{font-size:${100 * k}% !important}`; document.head.appendChild(st); }, v.text);
      await page.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
      await page.evaluate(FREEZE);
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.evaluate(() => scrollTo(0, 0));
      const labels = await page.evaluate(INDEX);
      await page.evaluate(HIDE);
      const img = PNG.decode(await page.screenshot({ type: "png" }));
      await page.evaluate(SHOW);
      const name = `${id}-${v.id}.png`;
      if (labels.length) fs.writeFileSync(path.join(OUT, "screens", name), PNG.encode(img));
      const rows = [];
      for (const l of labels) {
        if (l.covered) { rows.push({ ...l, verdict: "covered", reason: "another surface covers it" }); continue; }
        const bg = behind(img, l.rect, img.w, img.h);
        if (!bg) { rows.push({ ...l, verdict: "unmeasurable", reason: "no pixels inside the glyph box" }); continue; }
        const fg = rgb(l.fill);
        if (!fg) { rows.push({ ...l, verdict: "unmeasurable", reason: "fill is not a solid colour (" + l.fill + ")" }); continue; }
        const a = Math.max(0, Math.min(1, fg[3] * l.fillOpacity * l.opacity));
        if (a < 0.05) { rows.push({ ...l, verdict: "unmeasurable", reason: "glyphs are transparent" }); continue; }
        const ink = over([fg[0], fg[1], fg[2], a], bg.median);
        const c = ratio(ink, bg.median), large = l.effectiveSize >= 24 || (l.effectiveSize >= 18.66 && l.weight >= 700);
        const need = large ? 3 : 4.5, worst = Math.min(c, ratio(ink, bg.dark), ratio(ink, bg.light));
        const verdict = c >= need ? "pass" : worst >= need ? "pass-edge" : "fail";
        rows.push({ ...l, ink: ink.map(Math.round), bg: bg.median, bgSpread: bg.spread, contrast: Math.round(c * 100) / 100, worst: Math.round(worst * 100) / 100, need, verdict });
      }
      const cols = [];
      for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
        const A = labels[i].rect, B = labels[j].rect;
        const w = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), h = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
        if (w > 1 && h > 1 && w * h > 2) cols.push({ a: labels[i].text, b: labels[j].text, area: Math.round(w * h) });
      }
      runs.push({ scenario: id, view: v.id, screenshot: labels.length ? "screens/" + name : null, labels: rows.length, collisions: cols, rows });
    } catch (e) { errors.push(`${id}/${v.id}: ${String(e.message).split("\n")[0]}`); }
    await page.close();
  }
  await b.close();
  const flat = runs.flatMap(r => r.rows);
  const sum = { runs: runs.length, views: new Set(runs.map(r => r.scenario)).size, labels: flat.length, pass: flat.filter(r => r.verdict === "pass").length, passEdge: flat.filter(r => r.verdict === "pass-edge").length, fail: flat.filter(r => r.verdict === "fail").length, covered: flat.filter(r => r.verdict === "covered").length, unmeasurable: flat.filter(r => r.verdict === "unmeasurable").length, collisions: runs.reduce((n, r) => n + r.collisions.length, 0), errors };
  const doc = { schema: "federalis.visual.svg-labels/1", revision: (() => { try { return require("node:child_process").execSync("git rev-parse HEAD", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (e) { return null; } })(), thresholds: { text: 4.5, large: 3 }, summary: sum, runs };
  fs.writeFileSync(path.join(OUT, "svg-labels.json"), JSON.stringify(doc, null, 1) + "\n");
  if (arg("json")) console.log(JSON.stringify(doc.summary));
  else {
    console.log(`SVG labels · ${sum.views} screens × ${runs.length / Math.max(1, sum.views)} views · ${sum.labels} labels · pass ${sum.pass} · pass on an edge ${sum.passEdge} · FAIL ${sum.fail} · covered ${sum.covered} · unmeasurable ${sum.unmeasurable} · collisions ${sum.collisions}`);
    for (const r of runs) for (const x of r.rows.filter(y => y.verdict === "fail" || y.verdict === "unmeasurable")) console.log(`  [${x.verdict}] ${r.scenario}/${r.view} "${x.text}" ${x.contrast ? x.contrast + ":1" : ""} ${x.reason || ""} ${x.svgClass} ${x.effectiveSize}px`);
    for (const r of runs) for (const c of r.collisions) console.log(`  [collision] ${r.scenario}/${r.view} "${c.a}" over "${c.b}" ${c.area}px²`);
    if (errors.length) console.log("  errors: " + errors.join(" | "));
    console.log("written " + path.relative(ROOT, OUT));
  }
  process.exitCode = sum.fail || errors.length ? 1 : 0;
}
run().catch(e => { console.error(e && e.stack || e); process.exit(1); });
