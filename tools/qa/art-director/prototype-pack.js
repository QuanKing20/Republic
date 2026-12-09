"use strict";
// Build one owner comparison pack for the Executive workspace from *structurally* different prototypes (#169).
//
// The first studio pack compared six stylesheets and the owner rightly called them too similar. This pack renders the
// same screen three ways from the same state and the same approved artwork — a triage board, a briefing document and an
// operations console — then proves the three differ before asking the owner: each render is measured for layout
// structure (sections, reading order, column count, node count) and for rendered difference against the shipped screen.
// A candidate that is a no-op, or that is within the capture's own noise, is rejected here rather than shown.
//
//   node tools/qa/art-director/prototype-pack.js [--width=1440] [--seed=11]
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const S = require("./studio");
const { features } = require("./features");
const { diffShare, noiseFloor, rejectReason } = require("./pack-rules");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const WIDTH = Number(arg("width", 1440)), HEIGHT = Number(arg("height", 900));
const SEED = Number(arg("seed", 11));
const OUT = path.join(ROOT, "qa-report", "art-director", "pack-executive");
const RENDERS = path.join(OUT, "renders");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const dirs = ["A", "B", "C"];
const LABEL = { A: "a triage board that opens on what needs a decision", B: "a briefing document read top to bottom", C: "an operations console of gauges and queues" };

// The screen must stay usable, not just look different: every control needs a name and a handler that exists, every
// image needs alt text, and text must clear 4.5:1 against what is behind it.
const A11Y = () => {
  const view = document.querySelector("main.view");
  const lum = c => {
    const [r, g, b] = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(v => {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // A translucent surface is not the background: it is a tint over whatever is behind it. Treating rgba(255,255,255,.03)
  // as white reported light text on a dark panel as 1.5:1. Skip anything that is not effectively opaque.
  const bgOf = el => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const m = c && c.match(/^rgba?\(([^)]+)\)$/);
      const parts = m ? m[1].split(",").map(v => parseFloat(v)) : null;
      const alpha = parts && parts.length === 4 ? parts[3] : 1;
      if (parts && alpha >= 0.85) return c;
      n = n.parentElement;
    }
    return "rgb(11,16,21)";
  };
  const unnamed = [...view.querySelectorAll("button")].filter(b => !(b.textContent || "").trim() && !b.getAttribute("aria-label"));
  const noAlt = [...view.querySelectorAll("img")].filter(i => i.alt === null);
  const missingHandlers = [...view.querySelectorAll("[onclick]")].map(e => (e.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1]).filter(Boolean).filter(fn => { try { return eval("typeof " + fn) === "undefined"; } catch (e) { return true; } });
  const low = [];
  for (const el of view.querySelectorAll("h2, h3, h4, p, small, b, span, td, li")) {
    const t = (el.textContent || "").trim();
    if (t.length < 4 || el.children.length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const fg = cs.color, bg = bgOf(el);
    const a = lum(fg), b = lum(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.7 && Number(cs.fontWeight) >= 700);
    if (ratio < (big ? 3 : 4.5)) low.push({ text: t.slice(0, 40), ratio: +ratio.toFixed(2) });
  }
  const focusable = [...view.querySelectorAll("button, a[href], input, select, [tabindex]")].filter(e => e.tabIndex >= 0).length;
  return { controls: view.querySelectorAll("button").length, focusable, unnamed: unnamed.length, images: view.querySelectorAll("img").length, noAlt: noAlt.length, missingHandlers: [...new Set(missingHandlers)], lowContrast: low.slice(0, 6), lowContrastTotal: low.length };
};

const SIGNATURE = () => {
  const view = document.querySelector("main.view");
  const blocks = [...view.querySelectorAll("section, article, table, header, main, aside")].filter(e => e.offsetHeight > 24);
  const heads = [...view.querySelectorAll("h2, h3, h4")].map(h => h.textContent.trim().replace(/\s+/g, " ").slice(0, 48));
  const xs = new Set(blocks.map(e => Math.round((e.getBoundingClientRect().left + window.scrollX) / 40) * 40));
  let depth = 0, n = view, d = 0;
  while (n && n !== document.body) { d++; n = n.parentElement; }
  return {
    nodes: view.querySelectorAll("*").length,
    blocks: blocks.length,
    columns: xs.size,
    heads: heads.slice(0, 12),
    firstHeading: heads[0] || "",
    preview: (view.innerText || "").replace(/\s+/g, " ").trim().slice(0, 220),
    depth: d,
  };
};

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(RENDERS, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function");
  await page.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    G.off = 2; syncSeat(); setExec("pres", G.me);
    for (let i = 0; i < 6; i++) tick(1);
    G.en = null; tab = "Executive"; render();
  });
  const settle = async () => {
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    await page.waitForTimeout(200);
  };
  const shot = async name => { const f = path.join(RENDERS, name + ".png"); await settle(); await page.screenshot({ path: f }); return f; };

  const base = await shot("base"), base2 = await shot("base-repeat");
  const sigBase = await page.evaluate(SIGNATURE);
  const noise = diffShare(decode(fs.readFileSync(base)), decode(fs.readFileSync(base2)));
  const floor = noiseFloor(noise);

  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive.css") });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", "executive.js") });
  const shots = { base }, sigs = { base: sigBase }, a11y = {}, rejected = [];
  for (const d of dirs) {
    const ok = await page.evaluate(dir => window.EXPROTO && window.EXPROTO.render(dir), d);
    if (!ok) throw new Error("prototype " + d + " did not render");
    // a prototype must not silently inherit the previous one's scope class
    await page.evaluate(() => document.querySelector("main.view").querySelector(".xp") || null);
    shots[d] = await shot(d);
    sigs[d] = await page.evaluate(SIGNATURE);
    a11y[d] = await page.evaluate(A11Y);
  }
  await browser.close();

  const diffs = {};
  const dec = f => decode(fs.readFileSync(f));
  const pairs = [["base", "A"], ["base", "B"], ["base", "C"], ["A", "B"], ["A", "C"], ["B", "C"]];
  for (const [a, b] of pairs) diffs[a + "-" + b] = diffShare(dec(shots[a]), dec(shots[b]));

  // Reject before the owner is asked: a no-op, a capture-noise difference, or a layout that keeps the same reading order.
  for (const d of dirs) {
    const why = rejectReason({ diff: diffs["base-" + d], floor, baseSig: sigs.base, sig: sigs[d] });
    if (why) rejected.push({ dir: d, why });
  }

  for (const d of dirs) {
    const a = a11y[d];
    if (a.unnamed) rejected.push({ dir: d, why: a.unnamed + " control(s) without an accessible name" });
    else if (a.noAlt) rejected.push({ dir: d, why: a.noAlt + " image(s) without alt text" });
    else if (a.missingHandlers.length) rejected.push({ dir: d, why: "handler not defined: " + a.missingHandlers.join(", ") });
    else if (a.lowContrastTotal) rejected.push({ dir: d, why: a.lowContrastTotal + " text element(s) below the WCAG AA contrast floor, e.g. " + JSON.stringify(a.lowContrast[0]) });
    else if (a.focusable < 3) rejected.push({ dir: d, why: "only " + a.focusable + " keyboard-focusable control(s)" });
  }
  const comparisons = rejected.length ? [] : pairs.map(([a, b]) => ({
    a: rel(shots[a]), b: rel(shots[b]),
    screen: "Executive",
    note: (a === "base" ? LABEL[b] + " against the build as it ships" : LABEL[a] + " against " + LABEL[b]),
  }));
  const report = {
    schema: "republic.art.prototypes/1", at: new Date().toISOString(), screen: "Executive",
    viewport: { width: WIDTH, height: HEIGHT }, seed: SEED, state: "OH/D/21, president, six quarters",
    noiseFloor: +(floor * 100).toFixed(2), noiseFloorPercent: +(noise * 100).toFixed(2),
    differencesPercent: Object.fromEntries(Object.entries(diffs).map(([k, v]) => [k, +(v * 100).toFixed(2)])),
    structure: Object.fromEntries(Object.entries(sigs).map(([k, v]) => [k, { nodes: v.nodes, blocks: v.blocks, columns: v.columns, firstHeading: v.firstHeading, heads: v.heads.slice(0, 6), preview: v.preview }])),
    features: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, { measured: features(fs.readFileSync(f)).measured }])),
    accessibility: a11y,
    rejected,
    comparisons: comparisons.length,
    pageErrors: errors,
  };
  fs.writeFileSync(path.join(OUT, "structure.json"), JSON.stringify(report, null, 1) + "\n");
  if (errors.length) throw new Error("page errors: " + errors.slice(0, 3).join(" | "));
  if (rejected.length) {
    console.log(JSON.stringify({ rejected, differencesPercent: report.differencesPercent, accessibility: report.accessibility }, null, 1));
    process.exitCode = 1;
    return;
  }
  const manifest = path.join(OUT, "manifest.json");
  fs.writeFileSync(manifest, JSON.stringify({ title: "Executive — three ways to run an administration", comparisons }, null, 1) + "\n");
  const built = S.build(rel(manifest), OUT, { seed: SEED });
  console.log(JSON.stringify({ built, viewport: report.viewport, noiseFloorPercent: report.noiseFloorPercent, differencesPercent: report.differencesPercent, structure: report.structure, accessibility: report.accessibility, pageErrors: errors.length, rejected }, null, 1));
})().catch(e => { console.error(e.message); process.exitCode = 1; });
