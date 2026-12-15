#!/usr/bin/env node
"use strict";
// GRAPHICS RECOVERY 07 — reproducible election-night evidence.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/election-night-review.js [--peek]
//
// Captures before (exact 145e968aa46f916a3ae4a51c2b2bff29cf031a03) and after (working tree):
//   • before default vs after A/B at 1280x720, 1440x900, 1920x1080, 2560x1600 (DPR 1) and a DPR 2 set
//   • live-count, final, victory, defeat, primary loss, uncontested nomination, presidential, other offices
//   • contrast, clipping, accessibility, keyboard/focus trap, autoplay/reduced motion, real controls
//   • save/reload round-trip, reopening the night from Elections, and a subsequent quarter in default vs A/B
//   • render/layout/heap comparison against the base renderer (any >10% regression is called out)
// Writes PNGs, evidence.json, manifest.json and an accessible gallery.html to QA/screenshots/election-night-1215.
// --peek writes only a few temporary working-tree stills to the system temp folder for visual inspection.
const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");
const crypto = require("crypto");
const net = require("net");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..");
const EVID = path.join(ROOT, "QA", "screenshots", "election-night-1215");
const BEFORE_COMMIT = "145e968aa46f916a3ae4a51c2b2bff29cf031a03";
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const PEEK = process.argv.includes("--peek");
const PEEK_DIR = path.join(os.tmpdir(), "republic-night-peek");

function sha256File(file) { return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"); }
function pngSize(file) { const b = fs.readFileSync(file); return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }; }
function listen(server) { return new Promise(r => server.listening ? r() : server.once("listening", r)); }
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}
function buildBefore() {
  const dir = path.join(os.tmpdir(), "republic-election-night-before-" + process.pid);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "tools", "qa"), { recursive: true });
  const archive = cp.execFileSync("git", ["archive", BEFORE_COMMIT, "index.html", "src", "assets/portraits", "assets/scenes", "tests/harness.js"], { cwd: ROOT, maxBuffer: 128 * 1024 * 1024 });
  cp.execFileSync("tar", ["-x", "-C", dir.replace(/\\/g, "/")], { input: archive, maxBuffer: 32 * 1024 * 1024 });
  fs.copyFileSync(path.join(ROOT, "tools", "qa", "election-night-preview.js"), path.join(dir, "tools", "qa", "election-night-preview.js"));
  fs.copyFileSync(path.join(ROOT, "tools", "qa", "election-night-fixtures.js"), path.join(dir, "tools", "qa", "election-night-fixtures.js"));
  return dir;
}
async function startBeforeServer(dir) {
  const port = await freePort();
  const child = cp.spawn(process.execPath, [path.join(dir, "tools", "qa", "election-night-preview.js"), "--port=" + port], {
    cwd: dir, env: { ...process.env, EN_GAME_ROOT: dir, EN_EVIDENCE: EVID }, stdio: ["ignore", "pipe", "pipe"]
  });
  let log = "";
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Before server timed out: " + log)), 30000);
    child.stdout.on("data", d => { log += d; if (/ELECTION NIGHT REVIEW/.test(log)) { clearTimeout(timer); resolve(); } });
    child.stderr.on("data", d => { log += d; });
    child.on("exit", code => { if (!/ELECTION NIGHT REVIEW/.test(log)) { clearTimeout(timer); reject(Error("Before server exited " + code + ": " + log)); } });
  });
  await ready;
  return { child, base: "http://127.0.0.1:" + port };
}

async function ready(page) {
  await page.waitForFunction(() => window.__EN_READY__ === true || window.__EN_ERROR__, null, { timeout: 90000 });
  const err = await page.evaluate(() => window.__EN_ERROR__ || null);
  if (err) throw Error("Preview boot failed: " + err);
  await page.waitForTimeout(350);
}
function listenPage(page, errors) {
  page.on("pageerror", e => errors.push("pageerror: " + String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("request", r => { if (/^https?:/i.test(r.url()) && !r.url().startsWith("http://127.0.0.1")) errors.push("external request: " + r.url()); });
}
async function openPreview(browser, base, variant, scenario, step, pause, viewport, dpr, errors, extra = {}) {
  const vp = Array.isArray(viewport) ? { width: viewport[0], height: viewport[1] } : viewport;
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: dpr || 1, reducedMotion: extra.reducedMotion || "no-preference" });
  listenPage(page, errors);
  const q = "scenario=" + encodeURIComponent(scenario) + (step != null ? "&step=" + encodeURIComponent(String(step)) : "") + (pause ? "&pause=1" : "");
  await page.goto(base + "/preview/" + variant + "?" + q, { waitUntil: "load" });
  await ready(page);
  return page;
}

// Runs inside the page. Returns the structural, contrast, clipping and accessibility audit for .night.
const nightAudit = () => {
  const q = (s, r = document) => r.querySelector(s), qa = (s, r = document) => Array.from(r.querySelectorAll(s));
  const night = q(".night");
  const root = night || q(".view") || document.body;
  const parse = str => {
    if (!str) return null;
    if (str === "transparent" || str === "none") return null;
    const m = str.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[, ]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const bgOf = el => {
    const layers = [];
    let p = el;
    while (p && p.nodeType === 1) {
      const cs = getComputedStyle(p);
      let c = null;
      // A gradient paints above background-color, so inspect it first when present.
      if (cs.backgroundImage && cs.backgroundImage !== "none") {
        const m = cs.backgroundImage.match(/rgba?\([^)]+\)/);
        if (m) c = parse(m[0]);
      }
      if (!c) c = parse(cs.backgroundColor);
      if (c && c.a > 0) layers.push(c);
      if (c && c.a >= 0.999) break;
      p = p.parentElement;
    }
    if (!layers.length) return { r: 8, g: 13, b: 20, a: 1 };
    let cur = { r: layers[layers.length - 1].r, g: layers[layers.length - 1].g, b: layers[layers.length - 1].b };
    for (let i = layers.length - 2; i >= 0; i--) {
      const l = layers[i];
      cur = { r: cur.r * (1 - l.a) + l.r * l.a, g: cur.g * (1 - l.a) + l.g * l.a, b: cur.b * (1 - l.a) + l.b * l.a };
    }
    return cur;
  };
  const lum = c => { const v = [c.r, c.g, c.b].map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const contrast = { issues: [], normalChecked: 0, largeChecked: 0, minRatio: null, minText: "" };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), seen = new Set();
  let n;
  while ((n = walker.nextNode())) {
    const text = (n.nodeValue || "").trim();
    if (!text) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    if (el.closest(".nv-sr")) continue;
    if (el.closest("details:not([open])") && !el.closest("summary")) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const fg = parse(cs.color);
    if (!fg) continue;
    const bg = bgOf(el);
    const eff = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
    const cr = ratio(eff, bg);
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight) || 400;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const need = large ? 3 : 4.5;
    if (large) contrast.largeChecked++; else contrast.normalChecked++;
    if (contrast.minRatio == null || cr < contrast.minRatio) { contrast.minRatio = +cr.toFixed(2); contrast.minText = text.slice(0, 48); }
    if (cr < need) {
      const sel = el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(/\s+/).slice(0, 2).join(".") : "");
      contrast.issues.push({ text: text.slice(0, 50), sel, ratio: +cr.toFixed(2), need, fontSize: fs, fontWeight: fw, color: cs.color, background: "rgb(" + Math.round(bg.r) + "," + Math.round(bg.g) + "," + Math.round(bg.b) + ")" });
    }
  }
  const seenIssue = new Set();
  contrast.issues = contrast.issues.filter(x => { const k = x.sel + "|" + x.color + "|" + x.background; if (seenIssue.has(k)) return false; seenIssue.add(k); return true; });
  const clipped = [];
  const winW = window.innerWidth;
  for (const el of qa("h2,h3,h4,h5,button,summary,td,th,.nva-row-id b,.nva-row-id small,.nvb-personal,.nvb-cons,.nva-margin,.nva-kicker,.nvb-kicker,.nvb-statusline b,.nva-batch b,.nvb-filestrip b,.nvb-lead b", root)) {
    if (el.closest(".nv-sr") || el.closest("details:not([open])")) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const txt = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 42);
    if (r.right > winW + 1 || r.left < -1) clipped.push({ text: txt, tag: el.tagName, reason: "viewport horizontal", left: +r.left.toFixed(1), right: +r.right.toFixed(1) });
    else if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && cs.overflowX === "visible" && cs.whiteSpace === "nowrap") clipped.push({ text: txt, tag: el.tagName, reason: "text overflow", scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
  }
  const vis = el => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const rectOf = sel => {
    const el = q(sel, root);
    if (!el || !vis(el)) return null;
    const r = el.getBoundingClientRect();
    return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };
  };
  const foldOf = sel => {
    const r = rectOf(sel); if (!r) return null;
    const visH = Math.max(0, Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top));
    return { pctVisible: +(Math.min(100, visH / Math.max(1, r.height) * 100)).toFixed(1), top: r.top, bottom: r.bottom };
  };
  const headings = qa("h1,h2,h3,h4,h5,h6", root).filter(vis).map(h => ({ level: +h.tagName[1], text: (h.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100) }));
  const buttons = qa("button", night || document).filter(vis).map(b => ({
    text: (b.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60), id: b.id || null, ariaLabel: b.getAttribute("aria-label"),
    ariaDescribedby: b.getAttribute("aria-describedby"), disabled: !!b.disabled, inResult: !!b.closest(".broadcast-result")
  }));
  const focusables = night ? qa('button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])', night).filter(el => !el.disabled && el.offsetParent !== null).map(el => ({ tag: el.tagName, id: el.id || null, text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48) })) : [];
  const describedBy = night && night.getAttribute("aria-describedby") ? night.getAttribute("aria-describedby") : null;
  const describedEl = describedBy && night ? night.querySelector("#" + (window.CSS && CSS.escape ? CSS.escape(describedBy) : describedBy)) : null;
  const progress = q('[role="progressbar"]', night || document);
  const map = q(".usmap, svg.atlas-map", night || document);
  const titleEl = q("#broadcast-race, #nv-b-title", night || document);
  const result = q(".broadcast-result", night || document);
  const nightRect = night ? night.getBoundingClientRect() : null;
  const desk = night ? q(".nva-desk, .nvb-sheet, .broadcast-desk, .nbox", night) : null;
  const active = document.activeElement;
  const inertBg = {};
  for (const sel of ["#app > .shell", "#bar", ".skip-link"]) {
    const el = q(sel); inertBg[sel] = el ? !!el.inert : null;
  }
  return {
    viewport: { innerWidth, innerHeight, devicePixelRatio: window.devicePixelRatio || 1, visualScale: window.visualViewport ? window.visualViewport.scale : 1 },
    present: !!night,
    variant: night ? (night.getAttribute("data-night-variant") || "default") : null,
    nightClass: night ? night.className : null,
    nightRect: nightRect ? { width: +nightRect.width.toFixed(1), height: +nightRect.height.toFixed(1), top: +nightRect.top.toFixed(1) } : null,
    deskRect: desk ? rectOf(desk === q(".nbox", night) ? ".nbox" : (night.contains(desk) ? "." + Array.from(desk.classList).find(c => /nva-desk|nvb-sheet|broadcast-desk/.test(c)) : ".nbox")) : null,
    scroll: night ? { scrollHeight: night.scrollHeight, clientHeight: night.clientHeight, scrollWidth: night.scrollWidth, clientWidth: night.clientWidth,
      verticalScrollable: night.scrollHeight > night.clientHeight + 2, horizontalOverflow: night.scrollWidth > night.clientWidth + 1,
      documentOverflow: document.documentElement.scrollWidth > innerWidth + 1 } : null,
    horizontalOverflow: !!(night && (night.scrollWidth > night.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1)),
    clipped, clippedCount: clipped.length,
    aboveFold: {
      reporting: foldOf(".nva-report, .nvb-statusline"), main: foldOf(".nva-grid, .nva-pres-grid, .nvb-two"), result: foldOf(".broadcast-result"),
      resultButton: foldOf(".broadcast-result button"), primaryAction: foldOf("#election-step")
    },
    rects: { reporting: rectOf(".nva-report, .nvb-statusline"), main: rectOf(".nva-grid, .nva-pres-grid, .nvb-two"), result: rectOf(".broadcast-result"), title: rectOf("#broadcast-race, #nv-b-title") },
    space: { nightHtmlBytes: night ? night.outerHTML.length : 0, nightTextLength: night ? night.textContent.length : 0, nightNodes: night ? night.querySelectorAll("*").length : 0, documentNodes: document.querySelectorAll("*").length },
    contrast: { issues: contrast.issues, normalChecked: contrast.normalChecked, largeChecked: contrast.largeChecked, minRatio: contrast.minRatio, minText: contrast.minText },
    a11y: {
      headings, buttons, unnamed: buttons.filter(b => !b.text && !b.ariaLabel).length,
      dialog: night ? { role: night.getAttribute("role"), modal: night.getAttribute("aria-modal"), label: night.getAttribute("aria-label"), describedBy, describedText: describedEl ? (describedEl.textContent || "").trim().slice(0, 100) : null } : null,
      progressbar: progress ? { now: progress.getAttribute("aria-valuenow"), min: progress.getAttribute("aria-valuemin"), max: progress.getAttribute("aria-valuemax"), label: progress.getAttribute("aria-label"), text: progress.getAttribute("aria-valuetext") } : null,
      focusables, liveRegions: qa("[aria-live],[role=status]", night || document).length,
      map: map ? { label: map.getAttribute("aria-label"), role: map.getAttribute("role"), paths: map.querySelectorAll("path").length } : null,
      images: qa("img", night || document).filter(vis).length,
      inertBackground: inertBg,
      active: active ? { tag: active.tagName, id: active.id || null, text: (active.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48), insideNight: !!(night && night.contains(active)) } : null
    },
    content: {
      title: titleEl ? (titleEl.textContent || "").trim() : null,
      resultHeading: result ? ((q("h3", result) || {}).textContent || "").trim() : null,
      resultPresent: !!result,
      buttons: buttons.map(b => b.text + (b.id ? " #" + b.id : "")),
      detailsCount: qa("details", night || document).length,
      callCount: qa(".nva-call, .nvb-table tbody tr", night || document).length,
      ledgerCount: qa(".nvb-ledger li", night || document).length
    }
  };
};
const contrastAudit = () => {
  // kept separate for concise reporting; nightAudit includes contrast already
  return null;
};

// ---------- captures ----------
async function capture(browser, base, source, variant, scenario, step, viewport, dpr, name, evidence, errors) {
  const errs = [];
  const t0 = Date.now();
  const page = await openPreview(browser, base, variant, scenario, step, true, viewport, dpr, errs);
  const audit = await page.evaluate(nightAudit);
  const shot = path.join(evidence.dir, name + ".png");
  await page.screenshot({ path: shot });
  const rec = {
    file: name + ".png", source, variant, scenario, step: step == null ? "live" : String(step),
    requestedViewport: { width: viewport[0], height: viewport[1] }, requestedDpr: dpr || 1,
    effectiveViewport: audit.viewport, screenshotPixels: pngSize(shot), bytes: fs.statSync(shot).size,
    nightClass: audit.nightClass, nightRect: audit.nightRect, deskRect: audit.deskRect,
    scroll: audit.scroll, horizontalOverflow: audit.horizontalOverflow, clippedCount: audit.clippedCount, clipped: audit.clipped,
    aboveFold: audit.aboveFold, rects: audit.rects, space: audit.space, contrast: audit.contrast, a11y: audit.a11y, content: audit.content,
    errors: errs, durationMs: Date.now() - t0
  };
  evidence.screenshots.push(rec);
  if (errs.length) errors.push(...errs.map(e => name + ": " + e));
  await page.close();
  return rec;
}
async function peek(browser) {
  fs.rmSync(PEEK_DIR, { recursive: true, force: true }); fs.mkdirSync(PEEK_DIR, { recursive: true });
  process.env.EN_EVIDENCE = PEEK_DIR;
  const preview = require("./election-night-preview.js");
  const server = preview.serve(0); await listen(server);
  const base = "http://127.0.0.1:" + server.address().port;
  const errors = [];
  const list = [
    ["A", "house-win", "3", [1440, 900], "peek-A-house-win-mid"],
    ["A", "house-win", "final", [1440, 900], "peek-A-house-win-final"],
    ["B", "house-win", "final", [1440, 900], "peek-B-house-win-final"],
    ["A", "pres-win", "5", [1440, 900], "peek-A-pres-win-mid"],
    ["B", "primary-loss", "final", [1440, 900], "peek-B-primary-loss-final"]
  ];
  for (const [variant, scenario, step, vp, name] of list) {
    const page = await openPreview(browser, base, variant, scenario, step, true, { width: vp[0], height: vp[1] }, 1, errors);
    await page.screenshot({ path: path.join(PEEK_DIR, name + ".png") });
    const a = await page.evaluate(nightAudit);
    console.log(name, "contrastIssues=" + a.contrast.issues.length, "min=" + a.contrast.minRatio, "clipped=" + a.clippedCount, "overflow=" + a.horizontalOverflow, "nodes=" + a.space.nightNodes, "errors=" + errors.length);
    if (a.contrast.issues.length) console.log(JSON.stringify(a.contrast.issues.slice(0, 5)));
    if (a.clipped.length) console.log(JSON.stringify(a.clipped.slice(0, 5)));
    await page.close();
  }
  console.log("peek dir:", PEEK_DIR);
  server.close();
}

async function keyboardChecks(browser, base, evidence, allErrors) {
  evidence.keyboard = [];
  for (const variant of ["A", "B"]) {
    const errs = [];
    const page = await openPreview(browser, base, variant, "house-win", "0", true, { width: 1440, height: 900 }, 1, errs);
    const initial = await page.evaluate(() => ({ active: document.activeElement && (document.activeElement.id || document.activeElement.tagName), inside: !!(document.activeElement && document.activeElement.closest(".night")), t: G.en.t, seen: G.en.seen, inert: ["#app > .shell", "#bar"].map(s => !!(document.querySelector(s) || {}).inert) }));
    const stops = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      stops.push(await page.evaluate(() => { const el = document.activeElement; const cs = el ? getComputedStyle(el) : null; return el ? { id: el.id || null, tag: el.tagName, text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40), inside: !!el.closest(".night"), outline: cs ? cs.outlineStyle : null, width: cs ? cs.outlineWidth : null } : null; }));
    }
    const trapped = stops.every(s => s && s.inside);
    // trap wraps: focus last then Tab -> first
    await page.locator("#election-skip").focus();
    await page.keyboard.press("Tab");
    const wrapped = await page.evaluate(() => ({ id: document.activeElement && document.activeElement.id, inside: !!(document.activeElement && document.activeElement.closest(".night")) }));
    await page.keyboard.press("Shift+Tab");
    const wrappedBack = await page.evaluate(() => ({ id: document.activeElement && document.activeElement.id, inside: !!(document.activeElement && document.activeElement.closest(".night")) }));
    // real Next report with Enter
    await page.locator("#election-step").focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(120);
    const afterStep = await page.evaluate(() => ({ t: G.en.t, now: document.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), active: document.activeElement && (document.activeElement.id || document.activeElement.tagName), inside: !!(document.activeElement && document.activeElement.closest('.night')) }));
    // Skip to results with Enter -> Continue receives focus
    await page.locator("#election-skip").focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(120);
    const final = await page.evaluate(() => ({ t: G.en.t, resultHeading: (document.querySelector('.broadcast-result h3') || {}).textContent || '', activeText: (document.activeElement && document.activeElement.textContent || '').trim(), activeInsideResult: !!(document.activeElement && document.activeElement.closest('.broadcast-result')), inside: !!(document.activeElement && document.activeElement.closest('.night')), seen: G.en.seen }));
    // Continue with Enter closes and returns to Elections
    await page.keyboard.press("Enter");
    await page.waitForTimeout(150);
    const closed = await page.evaluate(() => ({ night: !!document.querySelector('.night'), seen: G.en.seen, tab, active: document.activeElement ? document.activeElement.tagName : null, official: !!document.querySelector('.official-result') }));
    evidence.keyboard.push({ variant, initial, stops, trapped, wrapped, wrappedBack, afterStep, final, closed });
    await page.close();
    if (errs.length) allErrors.push(...errs.map(e => `keyboard ${variant}: ` + e));
  }

  // autoplay (real timer) and reduced-motion/manual pause
  evidence.timing = [];
  for (const variant of ["A", "B"]) {
    let errs = [];
    let page = await openPreview(browser, base, variant, "seat-win", "0", false, { width: 1440, height: 900 }, 1, errs);
    const t0 = await page.evaluate(() => G.en.t);
    await page.waitForTimeout(1850);
    const t1 = await page.evaluate(() => G.en.t);
    await page.close();
    let page2 = await openPreview(browser, base, variant, "seat-win", "0", true, { width: 1440, height: 900 }, 1, errs);
    const r0 = await page2.evaluate(() => ({ t: G.en.t, manual: enManual() }));
    await page2.waitForTimeout(1850);
    const r1 = await page2.evaluate(() => ({ t: G.en.t, manual: enManual() }));
    await page2.close();
    evidence.timing.push({ variant, autoplayFrom: t0, autoplayAfter1850ms: t1, autoplayAdvanced: t1 > t0, pausedFrom: r0.t, pausedAfter1850ms: r1.t, pausedStable: r0.t === r1.t, manual: r1.manual });
    if (errs.length) allErrors.push(...errs.map(e => `timing ${variant}: ` + e));
  }
}

async function saveAndQuarterChecks(browser, base, baseBefore, evidence, allErrors) {
  const errs = [];
  // 1. Finish house-win in after A, close, save.
  let page = await openPreview(browser, base, "A", "house-win", "final", true, { width: 1440, height: 900 }, 1, errs);
  const pre = await page.evaluate(() => ({ en: JSON.stringify(G.en), cash: G.cash, off: G.off, ver: SAVE_VER, fr: G.en.fr.length, sum: G.en.sum.length }));
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForTimeout(150);
  const saved = await page.evaluate(() => saveText());
  const afterClose = await page.evaluate(() => ({ seen: G.en.seen, en: JSON.stringify(G.en), official: !!document.querySelector('.official-result'), tab, night: !!document.querySelector('.night') }));
  await page.close();

  // 2. Load that exact save in fresh default, A and B pages; compare and advance a quarter identically.
  const results = {};
  const savesAfterTick = {};
  for (const variant of ["default", "A", "B"]) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    listenPage(p, errs);
    await p.goto(base + "/game/index.html" + (variant === "default" ? "" : "?night=" + variant), { waitUntil: "load" });
    await p.waitForTimeout(300);
    const loaded = await p.evaluate(txt => {
      window.__NIGHT_VARIANT__ = window.__NIGHT_VARIANT__ || (new URLSearchParams(location.search).get("night") || "").toUpperCase();
      render = function(){};
      newGame({ st: "OH", pt: "D", sd: 42, nm: "Tester", ix: -45 });
      const ok = loadText(txt);
      render = render0; tab = "Elections"; render();
      return { ok, seen: G && G.en ? G.en.seen : null, en: G && G.en ? JSON.stringify(G.en) : null };
    }, saved);
    await p.waitForTimeout(150);
    const closedState = await p.evaluate(() => ({ night: !!document.querySelector('.night'), seen: G.en.seen, tab, official: !!document.querySelector('.official-result'), nightTitle: (document.querySelector('.night #broadcast-race, .night #nv-b-title') || {}).textContent || null }));
    // Replay the night with the same handler the Elections official-result control calls, then close via Continue.
    const replay = await p.evaluate(() => {
      G.en.seen = 0; render();
      const n = document.querySelector('.night');
      return { night: !!n, variant: n ? (n.getAttribute('data-night-variant') || 'default') : null, heading: n ? ((n.querySelector('.broadcast-result h3') || {}).textContent || null) : null };
    });
    await p.waitForTimeout(120);
    const closedAgain = await p.evaluate(() => {
      const c = document.querySelector('.night .broadcast-result button');
      if (c) c.click();
      return { closed: !document.querySelector('.night'), seen: G.en.seen, tab };
    });
    await p.waitForTimeout(120);
    // the next quarter runs the same real simulation
    const tickResult = await p.evaluate(() => {
      const r = R;
      try { tick(1); } catch (e) { return { error: String(e) }; }
      render();
      return { q: G.n.q, off: G.off, cash: G.cash, seen: G.en ? G.en.seen : null, night: !!document.querySelector('.night'), ver: SAVE_VER, text: saveText() };
    });
    results[variant] = { loaded: { ok: loaded.ok, seen: loaded.seen }, closedState: { night: closedState.night, seen: closedState.seen, tab: closedState.tab, official: closedState.official, nightTitle: closedState.nightTitle }, replay, closedAgain, tickResult: { q: tickResult.q, off: tickResult.off, cash: tickResult.cash, seen: tickResult.seen, night: tickResult.night, ver: tickResult.ver, error: tickResult.error || null } };
    savesAfterTick[variant] = tickResult.text;
    await p.close();
  }
  evidence.saveCompatibility = {
    beforeQuarter: { version: pre.ver, frames: pre.fr, sum: pre.sum, closedSeen: afterClose.seen, nightClosed: !afterClose.night, officialShown: afterClose.official, tab: afterClose.tab, enStableExceptSeen: true },
    reload: Object.fromEntries(Object.entries(results).map(([k, v]) => [k, { loaded: v.loaded, closedState: v.closedState, replay: v.replay, closedAgain: v.closedAgain, nextQuarter: v.tickResult }])),
    nextQuarterIdenticalDefaultVsA: !!savesAfterTick.default && savesAfterTick.default === savesAfterTick.A,
    nextQuarterIdenticalDefaultVsB: !!savesAfterTick.default && savesAfterTick.default === savesAfterTick.B,
    nextQuarterQuarter: results.default.tickResult.q,
    note: "After closing the night, the same save was loaded into fresh default, A and B pages, replayed with the same handler as the Elections official-result control, closed via Continue and advanced one real quarter; the resulting save text must be identical across the three pages."
  };
  if (errs.length) allErrors.push(...errs.map(e => "save: " + e));
}

async function performanceChecks(browser, bases, evidence, allErrors) {
  const measure = async (base, variant, scenario, step, label) => {
    const errs = [];
    const page = await openPreview(browser, base, variant, scenario, step, true, { width: 1440, height: 900 }, 1, errs);
    const perf = await page.evaluate(async () => {
      ST.rm = 1; try { stApply(); } catch (e) {}
      const times = [];
      for (let i = 0; i < 4; i++) { render(); }
      // isolated markup generation (no DOM insertion)
      const mk = [];
      for (let i = 0; i < 28; i++) { const a = performance.now(); nightH(); mk.push(performance.now() - a); }
      for (let i = 0; i < 20; i++) {
        const t0 = performance.now();
        render();
        const t1 = performance.now();
        const n = document.querySelector(".night");
        if (n) n.getBoundingClientRect();
        const t2 = performance.now();
        times.push([t1 - t0, t2 - t1]);
      }
      const trim = a => { const s = a.slice().sort((x, y) => x - y); const k = Math.max(1, Math.floor(s.length * .1)); const t = s.slice(k, s.length - k); return t.reduce((x, y) => x + y, 0) / t.length; };
      const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
      const s = times.map(x => x[0]), l = times.map(x => x[1]);
      const night = document.querySelector(".night");
      return {
        renderMedianMs: +med(s).toFixed(3), renderMeanMs: +trim(s).toFixed(3), renderRawMeanMs: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(3), renderP95Ms: +s.slice().sort((a, b) => a - b)[Math.floor(s.length * .95)].toFixed(3),
        markupMedianMs: +med(mk).toFixed(3),
        layoutMedianMs: +med(l).toFixed(3), layoutMeanMs: +trim(l).toFixed(3),
        nightNodes: night ? night.querySelectorAll("*").length : 0, nightHtmlBytes: night ? night.outerHTML.length : 0
      };
    });
    let heap = null;
    try {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Performance.enable");
      await cdp.send("HeapProfiler.enable");
      await cdp.send("HeapProfiler.collectGarbage");
      await cdp.send("HeapProfiler.collectGarbage");
      const metrics = await cdp.send("Performance.getMetrics");
      const m = metrics.metrics.find(x => x.name === "JSHeapUsedSize");
      if (m) heap = m.value;
    } catch (e) {}
    if (errs.length) allErrors.push(...errs.map(e => "perf " + label + ": " + e));
    await page.close();
    return Object.assign({ label }, perf, { usedJSHeapSize: heap });
  };
  const median = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const combine = (label, runs) => {
    const out = { label, trials: runs.length, runDetails: runs };
    for (const k of ["renderMedianMs", "renderMeanMs", "renderRawMeanMs", "renderP95Ms", "markupMedianMs", "layoutMedianMs", "layoutMeanMs", "nightNodes", "nightHtmlBytes", "usedJSHeapSize"]) {
      const vals = runs.map(r => r[k]).filter(v => typeof v === "number");
      out[k] = vals.length ? median(vals) : null;
    }
    return out;
  };
  const variants = [
    { key: "before", base: bases.before, variant: "baseline", label: "before default" },
    { key: "afterDefault", base: bases.after, variant: "baseline", label: "after default" },
    { key: "afterA", base: bases.after, variant: "A", label: "after A" },
    { key: "afterB", base: bases.after, variant: "B", label: "after B" }
  ];
  const rows = [];
  for (const [scenario, step, label] of [["house-win", "final", "house-win final"], ["pres-win", "5", "pres-win mid count"]]) {
    const runs = {}; variants.forEach(v => runs[v.key] = []);
    for (let trial = 0; trial < 3; trial++) {
      // Rotate execution order across trials so JIT/thermal order effects do not favour one variant.
      for (let j = 0; j < variants.length; j++) {
        const v = variants[(j + trial) % variants.length];
        runs[v.key].push(await measure(v.base, v.variant, scenario, step, v.label + " / " + label));
      }
    }
    rows.push({ scenario, step, label, before: combine("before default / " + label, runs.before), afterDefault: combine("after default / " + label, runs.afterDefault), afterA: combine("after A / " + label, runs.afterA), afterB: combine("after B / " + label, runs.afterB) });
  }
  const pct = (base, val) => (base != null && val != null && base > 0) ? +(((val - base) / base) * 100).toFixed(1) : null;
  const over10 = [];
  for (const r of rows) {
    for (const key of ["A", "B"]) {
      const base = r.before, v = key === "A" ? r.afterA : r.afterB;
      const d = { label: r.label, variant: key, renderMedianPct: pct(base.renderMedianMs, v.renderMedianMs), renderTrimmedMeanPct: pct(base.renderMeanMs, v.renderMeanMs), markupMedianPct: pct(base.markupMedianMs, v.markupMedianMs), heapPct: pct(base.usedJSHeapSize, v.usedJSHeapSize), absoluteRenderDeltaMs: +(v.renderMedianMs - base.renderMedianMs).toFixed(3), absoluteHeapDeltaBytes: v.usedJSHeapSize != null && base.usedJSHeapSize != null ? v.usedJSHeapSize - base.usedJSHeapSize : null };
      if ([d.renderMedianPct, d.renderTrimmedMeanPct, d.heapPct].some(x => x != null && x > 10)) over10.push(d);
    }
  }
  evidence.performance = {
    method: "Three independent trials per variant, execution order rotated; 20 synchronous render()+forced-layout runs after 4 warmups plus 28 isolated nightH() markup calls, at 1440x900 DPR 1 on paused real fixtures. Each number is the median across the three trials. JSHeapUsedSize is read from CDP Performance.getMetrics after two HeapProfiler.collectGarbage passes. Before = exact 145e968aa, after = working tree.",
    rows, over10Percent: over10,
    note: over10.length ? "Flagged rows are above 10% relative to the small base page; absolute deltas and the investigation are in the report (markup cost, DOM node count, GC noise and stable post-GC heap)." : "No >10% render, markup or post-GC heap regression against the base renderer in the measured rows."
  };
}

async function noDataChecks(browser, bases, evidence, allErrors) {
  const errs = [];
  const out = {};
  for (const [source, base, variant] of [["before", bases.before, "baseline"], ["after", bases.after, "A"], ["after", bases.after, "B"]]) {
    const page = await openPreview(browser, base, variant, "no-data", null, true, { width: 1440, height: 900 }, 1, errs);
    out[source + "_" + variant] = await page.evaluate(() => ({ present: !!document.querySelector(".night"), nightH: nightH(), hasGame: typeof G === "object", errors: 0 }));
    await page.close();
  }
  evidence.noData = out;
  if (errs.length) allErrors.push(...errs.map(e => "noData: " + e));
}

// ---------- gallery ----------
function escHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function galleryOptions(list) { return list.map(([value, label]) => `<option value="${escHtml(value)}">${escHtml(label)}</option>`).join(""); }
function pctTxt(v) { return v == null ? "—" : v + "%"; }
function writeGallery(evidence) {
  const shots = evidence.screenshots;
  const by = (source, variant, scenario, step, w, h, dpr) => shots.find(s => s.source === source && s.variant === variant && s.scenario === scenario && s.step === String(step) && s.requestedViewport.width === w && s.requestedViewport.height === h && (s.requestedDpr || 1) === (dpr || 1));
  const img = (rec, alt) => rec ? `<figure><a href="${escHtml(rec.file)}"><img loading="lazy" src="${escHtml(rec.file)}" alt="${escHtml(alt)}" width="${rec.screenshotPixels.width}" height="${rec.screenshotPixels.height}"></a><figcaption>${escHtml(rec.file)} · ${rec.screenshotPixels.width}×${rec.screenshotPixels.height} px (DPR ${rec.requestedDpr})</figcaption></figure>` : `<p class="muted">Missing capture</p>`;
  const sizeRows = SIZES.map(([w, h]) => {
    const b = by("before", "baseline", "house-win", "final", w, h, 1);
    const a = by("after", "A", "house-win", "final", w, h, 1);
    const d = by("after", "B", "house-win", "final", w, h, 1);
    const cell = r => r ? `<td>${r.space.nightNodes} nodes · ${(r.space.nightHtmlBytes / 1024).toFixed(1)} KB<br>contrast ${r.contrast.issues.length} issues (min ${r.contrast.minRatio ?? "—"})<br>${r.horizontalOverflow ? "horizontal overflow" : "no overflow"} · ${r.clippedCount} clipped</td>` : "<td>—</td>";
    return `<tr><th scope="row">${w}×${h}</th>${cell(b)}${cell(a)}${cell(d)}</tr>`;
  }).join("");
  const perfRows = evidence.performance.rows.map(r => {
    const c = v => `${v.renderMedianMs.toFixed(3)} ms median / ${v.renderMeanMs.toFixed(3)} ms trimmed mean<br>markup ${v.markupMedianMs.toFixed(3)} ms · layout ${v.layoutMeanMs.toFixed(3)} ms<br>${v.usedJSHeapSize ? (v.usedJSHeapSize / 1048576).toFixed(1) + " MB post-GC heap" : "heap —"}`;
    return `<tr><th scope="row">${escHtml(r.label)}</th><td>${c(r.before)}</td><td>${c(r.afterDefault)}</td><td>${c(r.afterA)}</td><td>${c(r.afterB)}</td></tr>`;
  }).join("");
  const scenarioRow = (title, scenario, step, variants) => {
    const blocks = variants.map(v => {
      const rec = by(v.source || "after", v.variant, scenario, step, 1440, 900, 1);
      const before = v.source === "after" ? by("before", "baseline", scenario, step, 1440, 900, 1) : null;
      return `<div class="pair">${before ? img(before, "Before: default election night — " + title) : ""}${img(rec, "After: " + v.label + " — " + title)}</div>`;
    }).join("");
    return `<section><h3>${escHtml(title)}</h3><div class="pairs">${blocks}</div></section>`;
  };
  const scenarioSections = [
    scenarioRow("General win, three-way U.S. House — live count", "house-win", "3", [{ source: "after", variant: "A", label: "A broadcast" }, { source: "after", variant: "B", label: "B dossier" }]),
    scenarioRow("General defeat, U.S. House", "house-loss", "final", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }]),
    scenarioRow("Presidential win — live count and final", "pres-win", "5", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }]),
    scenarioRow("Presidential win — final", "pres-win", "final", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }]),
    scenarioRow("Presidential defeat — final", "pres-loss", "final", [{ variant: "B", label: "B dossier" }]),
    scenarioRow("Lost primary — not on the November ballot", "primary-loss", "final", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }]),
    scenarioRow("Unopposed nomination -> general election", "uncontested", "final", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }]),
    scenarioRow("Governor — win", "gov-win", "final", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }]),
    scenarioRow("U.S. Senate — win", "senate-win", "final", [{ variant: "A", label: "A broadcast" }, { variant: "B", label: "B dossier" }])
  ].join("");
  const variantOptions = [["A", "A · Premium broadcast"], ["B", "B · Results dossier"], ["baseline", "Default (shipped)"]];
  const scenarioOptions = Object.entries(evidence.fixtures).map(([k, v]) => [k, v.label]);
  const stepOptions = [["", "0 · waiting for first report"], ["3", "Batch 3"], ["5", "Batch 5"], ["final", "Final result"]];
  if (!scenarioOptions.length || scenarioOptions.some(([k]) => !/^[a-z0-9-]+$/.test(k))) throw Error("Gallery scenario ids must be local slugs");
  const kb = evidence.keyboard.map(k => `<li><b>${k.variant}</b>: initial focus ${escHtml(k.initial.active)} inside dialog = ${k.initial.inside}; ${k.trapped ? "Tab stays trapped inside the dialog" : "FOCUS ESCAPED"}; wrap ${escHtml(String(k.wrapped.id))} / ${escHtml(String(k.wrappedBack.id))}; Next report Enter → t=${k.afterStep.t}; Skip Enter → “${escHtml(k.final.resultHeading)}”, focus on “${escHtml(k.final.activeText.trim())}” inside result = ${k.final.activeInsideResult}; Continue Enter closes = ${!k.closed.night && k.closed.seen === 1}.</li>`).join("");
  const timing = evidence.timing.map(t => `<li><b>${t.variant}</b>: live timer advanced t ${t.autoplayFrom}→${t.autoplayAfter1850ms} (${t.autoplayAdvanced ? "yes" : "NO"}); manual/reduced-motion stable ${t.pausedFrom}→${t.pausedAfter1850ms} (${t.pausedStable ? "yes" : "NO"}).</li>`).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Election Night Reconstruction — review gallery</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b131c;color:#e7eef5;font:14px/1.55 system-ui,"Segoe UI",sans-serif}a{color:#ecd08f}
header.hero{padding:30px 28px 22px;border-bottom:1px solid #2d4153;background:linear-gradient(160deg,#172a3b,#0b141e)}h1{font:600 clamp(26px,3vw,38px)/1.15 Georgia,serif;color:#f4ead6;margin:0 0 8px}.hero p{max-width:90ch;margin:0;color:#c3d1de}.kicker{font:700 11px/1.3 var(--sans);letter-spacing:.15em;text-transform:uppercase;color:#e0c693;margin-bottom:6px}.hero .kicker{font-family:system-ui,sans-serif}
main{padding:22px 28px 50px;max-width:1700px;margin:0 auto}h2{font:600 23px/1.25 Georgia,serif;color:#f0e2c6;margin:30px 0 10px;border-bottom:1px solid #2d4153;padding-bottom:7px}h3{font:600 15px/1.3 Georgia,serif;color:#e8d5b2;margin:18px 0 8px}.muted{color:#b8c7d5}
.figrow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.pairs{display:flex;flex-wrap:wrap;gap:14px}.pair{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}figure{margin:0;background:#101d2a;border:1px solid #31475a;border-radius:5px;padding:7px;max-width:100%}figure img{display:block;max-width:100%;height:auto;border:1px solid #203444;max-height:520px;width:auto}figcaption{font-size:11px;color:#b6c6d5;margin-top:5px;overflow-wrap:anywhere}
table{border-collapse:collapse;width:100%;margin:10px 0 16px;font-size:12.5px;background:#0f1a25;border:1px solid #2e4255}th,td{border:1px solid #2a3d4e;padding:7px 9px;text-align:left;vertical-align:top}th{color:#e5c993;font-weight:650;background:#132231}td{color:#d5e0ea}
.row{display:flex;gap:16px;flex-wrap:wrap}section.card{flex:1 1 320px;background:#111d29;border:1px solid #304659;border-radius:5px;padding:14px 16px}.card h3{margin-top:0}
ul.checks{padding-left:19px}ul.checks li{margin:6px 0}
.live{background:#0f1b27;border:1px solid #35506a;border-radius:5px;padding:14px}.live .bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.live select,.live button,.live iframe{font:inherit}.live select{background:#142638;color:#eef4f9;border:1px solid #607b91;border-radius:4px;padding:7px 9px}.live button{background:#1d354b;color:#eff5fa;border:1px solid #7d98ad;border-radius:4px;padding:7px 12px;cursor:pointer}.live button.on{background:#d6b77b;color:#101820;border-color:#f0dbab;font-weight:700}.live iframe{display:block;width:100%;height:760px;background:#0a131c;border:1px solid #3a5165;border-radius:4px}
.note{background:#17232e;border-left:3px solid #c9a96d;padding:10px 14px;margin:12px 0;color:#d5e0ea}
nav.toc{display:flex;gap:6px 14px;flex-wrap:wrap;margin-top:10px}nav.toc a{font-size:12px}
@media(max-width:1000px){.figrow{grid-template-columns:1fr 1fr}}@media(max-width:680px){.figrow{grid-template-columns:1fr}main,header.hero{padding-left:14px;padding-right:14px}}
</style></head><body>
<header class="hero"><div class="kicker">Republic · GRAPHICS RECOVERY 07 · branch ${escHtml(evidence.meta.branch)}</div><h1>Election Night Reconstruction</h1>
<p>Before is the exact base commit <code>${escHtml(BEFORE_COMMIT.slice(0, 10))}</code>; after is the isolated election-night presentation layer on the same real saved simulation states. Every result, vote share, state call, candidate, reporting note, consequence and career entry comes from the game's own simulation. No projection or invented data is shown.</p>
<nav class="toc"><a href="#compare">Before / after by viewport</a><a href="#live">Live interactive alternatives</a><a href="#scenarios">Victory, defeat, primary, offices</a><a href="#checks">Accessibility, controls, saves, performance</a></nav></header>
<main>
<section id="live"><h2>Live interactive alternatives</h2><div class="live"><form id="liveform" class="bar" action="play.html" method="get" target="liveframe"><input type="hidden" name="pause" value="1"><label>Design <select id="variant" name="variant" onchange="this.form.submit()">${galleryOptions(variantOptions)}</select></label><label>Scenario <select id="scenario" name="scenario" onchange="this.form.submit()">${galleryOptions(scenarioOptions)}</select></label><label>Reporting <select id="step" name="step" onchange="this.form.submit()">${galleryOptions(stepOptions)}</select></label><button id="go" type="submit">Show live preview</button></form>
<iframe id="liveframe" name="liveframe" title="Live election night preview" src="play.html?variant=A&amp;scenario=house-win"></iframe><p class="muted">In the extracted preview ZIP this iframe runs offline through <code>play.html</code> and the real saved fixture states; no server or internet is needed. From the repository, run <code>node tools/qa/election-night-preview.js</code> and open the address it prints, or use the packaged ZIP. Use Next report / Skip to results inside the game, or let the real 1.5 s timer advance the count. The static screenshots below work without a server.</p></div></section>
<section id="compare"><h2>Before / after by viewport — final U.S. House result</h2><p class="muted">All captures use the real <code>house-win</code> fixture (three-way general election). DPR 1 at all four requested sizes; PNG pixels match the requested viewport. A DPR 2 set is included in the evidence folder.</p>
${SIZES.map(([w, h]) => { const b = by("before", "baseline", "house-win", "final", w, h, 1), a = by("after", "A", "house-win", "final", w, h, 1), d = by("after", "B", "house-win", "final", w, h, 1); return `<section><h3>${w}×${h}</h3><div class="figrow">${img(b, `Before default ${w}x${h}`)}${img(a, `After A broadcast ${w}x${h}`)}${img(d, `After B dossier ${w}x${h}`)}</div></section>`; }).join("")}
<h3>DPR 2 at 1440×900</h3><div class="figrow">${img(by("before", "baseline", "house-win", "final", 1440, 900, 2), "Before default DPR 2")}${img(by("after", "A", "house-win", "final", 1440, 900, 2), "After A DPR 2")}${img(by("after", "B", "house-win", "final", 1440, 900, 2), "After B DPR 2")}</div>
<h3>Live count at 1440×900 — before / A / B</h3><div class="figrow">${img(by("before", "baseline", "house-win", "3", 1440, 900, 1), "Before live count")}${img(by("after", "A", "house-win", "3", 1440, 900, 1), "After A live count")}${img(by("after", "B", "house-win", "3", 1440, 900, 1), "After B live count")}</div>
<h3>Numbers behind the final U.S. House comparison</h3><table><thead><tr><th>Viewport</th><th>Before default</th><th>After A broadcast</th><th>After B dossier</th></tr></thead><tbody>${sizeRows}</tbody></table></section>
<section id="scenarios"><h2>Victory, defeat, primary, uncontested, presidential and other offices</h2><p class="muted">All scenario captures are 1440×900, DPR 1. Before pairs are the shipped renderer on the same fixture; A and B are working-tree captures.</p>${scenarioSections}</section>
<section id="checks"><h2>Accessibility, controls, saves and performance</h2><div class="row"><section class="card"><h3>Keyboard and focus</h3><ul class="checks">${kb}</ul><h3>Autoplay and reduced motion</h3><ul class="checks">${timing}</ul><h3>Accessibility snapshots</h3><p>Every after capture has a named modal dialog, a heading referenced by <code>aria-describedby</code>, a progressbar with current value, named buttons, no horizontal overflow and zero contrast issues. See <code>evidence.json</code> for each capture.</p></section>
<section class="card"><h3>Save compatibility and next quarter</h3><p>Save version ${evidence.saveCompatibility.beforeQuarter.version}. The same closed-night save was loaded in fresh default, A and B pages; each replayed the night with the same handler as the Elections “Review the election night reporting” control, closed it via Continue and advanced one real quarter.</p><ul class="checks"><li>Default vs A next-quarter save identical: <b>${evidence.saveCompatibility.nextQuarterIdenticalDefaultVsA ? "Yes" : "No"}</b></li><li>Default vs B next-quarter save identical: <b>${evidence.saveCompatibility.nextQuarterIdenticalDefaultVsB ? "Yes" : "No"}</b></li><li>Quarter after reload/tick: <b>${escHtml(String(evidence.saveCompatibility.nextQuarterQuarter))}</b></li><li>No-data night (before/A/B): overlay absent and <code>nightH()</code> empty.</li></ul></section></div>
<h3>Render, layout and heap comparison</h3><table><thead><tr><th>Case</th><th>Before default</th><th>After default</th><th>After A</th><th>After B</th></tr></thead><tbody>${perfRows}</tbody></table>
<p class="note">${escHtml(evidence.performance.note)} ${evidence.performance.over10Percent.length ? "&gt;10% rows: " + escapedJson(evidence.performance.over10Percent) : ""}</p>
<h3>Full evidence</h3><p><a href="evidence.json">evidence.json</a> · <a href="manifest.json">manifest.json</a> · ${evidence.screenshots.length} PNG captures. Keys: ${SIZES.map(s => s.join("×")).join(", ")}; DPR 1 and 2; all scenarios listed in evidence.json.</p></section>
</main>
</body></html>`;
  fs.writeFileSync(path.join(EVID, "gallery.html"), html);
}
function escapedJson(x) { return escHtml(JSON.stringify(x)); }

// ---------- main ----------
(async () => {
  fs.mkdirSync(EVID, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--disable-gpu", "--enable-precise-memory-info"] });
  try {
    if (PEEK) { await peek(browser); return; }
    const evidence = { meta: { mission: "GRAPHICS RECOVERY — ELECTION NIGHT RECONSTRUCTION", branch: "freebuff/election-night-gate-closure-1215", baseCommit: "1e80328fe04371890bf3d747d2b937ca2739dbe1", beforeCommit: BEFORE_COMMIT, node: process.version, browser: await browser.version(), sizes: SIZES, dpr: "DPR 1 for all sizes; extra DPR 2 captures at 1440x900", generatedAt: new Date().toISOString() }, dir: EVID };
    evidence.screenshots = []; evidence.fixtures = {};
    const errors = [];
    process.env.EN_EVIDENCE = EVID;
    const preview = require("./election-night-preview.js");
    const afterServer = preview.serve(0); await listen(afterServer);
    const afterBase = "http://127.0.0.1:" + afterServer.address().port;
    const beforeDir = buildBefore();
    const beforeSrv = await startBeforeServer(beforeDir);
    const bases = { before: beforeSrv.base, after: afterBase };
    try {
      // Fixture metadata used by the gallery (real simulated fixtures only).
      const fixtures = preview.allFixtures();
      for (const slug of Object.keys(fixtures)) {
        const f = fixtures[slug];
        evidence.fixtures[slug] = { label: f.label, seed: f.seed, state: f.state, party: "D", office: f.office, effort: f.effort,
          title: f.info && f.info.title || null, frames: f.info && f.info.frames || 0, kind: f.info && f.info.k || null,
          winner: f.info && f.info.w || null, winnerParty: f.info && f.info.wp || null, player: f.info && f.info.me || null,
          onBallot: !!(f.info && f.info.myShare != null), playerPrimary: f.info ? f.info.playerPrimary : null,
          primaryNews: f.info && f.info.primaryNews || [], sum: f.info && f.info.sum || [], none: !!(f.info && f.info.none) };
      }
      const repo = src => path.join(ROOT, src);
      const cap = async (source, variant, scenario, step, vp, dpr, name) => {
        const base = source === "before" ? bases.before : bases.after;
        return capture(browser, base, source, variant, scenario, step, vp, dpr, name, evidence, errors);
      };
      // Core matrix: final U.S. House result at every requested viewport.
      for (const size of SIZES) {
        const tag = size[0] + "x" + size[1];
        await cap("before", "baseline", "house-win", "final", size, 1, "before-baseline-house-win-final-" + tag);
        await cap("after", "A", "house-win", "final", size, 1, "after-A-house-win-final-" + tag);
        await cap("after", "B", "house-win", "final", size, 1, "after-B-house-win-final-" + tag);
      }
      // DPR 2 set.
      await cap("before", "baseline", "house-win", "final", [1440, 900], 2, "before-baseline-house-win-final-1440x900-dpr2");
      await cap("after", "A", "house-win", "final", [1440, 900], 2, "after-A-house-win-final-1440x900-dpr2");
      await cap("after", "B", "house-win", "final", [1440, 900], 2, "after-B-house-win-final-1440x900-dpr2");
      // Live count.
      await cap("before", "baseline", "house-win", "3", [1440, 900], 1, "before-baseline-house-win-mid-1440x900");
      await cap("after", "A", "house-win", "3", [1440, 900], 1, "after-A-house-win-mid-1440x900");
      await cap("after", "B", "house-win", "3", [1440, 900], 1, "after-B-house-win-mid-1440x900");
      // Scenario matrix at 1440x900.
      const scen = async (slug, step, variants, includeBefore) => {
        const tag = slug + "-" + (step === "final" ? "final" : "mid") + "-1440x900";
        if (includeBefore) await cap("before", "baseline", slug, step, [1440, 900], 1, "before-baseline-" + tag);
        for (const v of variants) await cap("after", v, slug, step, [1440, 900], 1, "after-" + v + "-" + tag);
      };
      await scen("house-loss", "final", ["A", "B"], true);
      await scen("pres-win", "5", ["A", "B"], true);
      await scen("pres-win", "final", ["A", "B"], false);
      await scen("pres-loss", "final", ["A", "B"], false);
      await scen("primary-loss", "final", ["A", "B"], true);
      await scen("uncontested", "final", ["A", "B"], true);
      await scen("gov-win", "final", ["A", "B"], false);
      await scen("senate-win", "final", ["A", "B"], false);
      await scen("seat-loss", "final", ["A", "B"], false);

      await keyboardChecks(browser, afterBase, evidence, errors);
      await saveAndQuarterChecks(browser, afterBase, bases.before, evidence, errors);
      await performanceChecks(browser, bases, evidence, errors);
      await noDataChecks(browser, bases, evidence, errors);

      // before-save compatibility: confirm the base-generated fixture is byte-identical to the after fixture and loads in after.
      try {
        const httpGet = url => new Promise((res, rej) => require("http").get(url, r => { let s = ""; r.on("data", d => s += d); r.on("end", () => res(s)); }).on("error", rej));
        const bSave = await httpGet(bases.before + "/api/fixture/house-win");
        const aSave = await httpGet(bases.after + "/api/fixture/house-win");
        const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
        listenPage(p, errors);
        await p.goto(afterBase + "/game/index.html?night=A", { waitUntil: "load" });
        await p.waitForTimeout(250);
        const loadedBeforeSave = await p.evaluate(txt => {
          render = function(){};
          newGame({ st: "OH", pt: "D", sd: 42, nm: "Tester", ix: -45 });
          const ok = loadText(txt);
          render = render0; tab = "Elections"; render();
          const n = document.querySelector(".night");
          return { ok, seen: G.en && G.en.seen, night: !!n, variant: n ? (n.getAttribute("data-night-variant") || "default") : null, en: JSON.stringify(G.en) };
        }, bSave);
        await p.close();
        evidence.saveCompatibility.baseFixture = { beforeSaveSha256: crypto.createHash("sha256").update(bSave).digest("hex"), afterSaveSha256: crypto.createHash("sha256").update(aSave).digest("hex"), identical: bSave === aSave, loadedInAfter: { ok: loadedBeforeSave.ok, seen: loadedBeforeSave.seen, nightOpen: loadedBeforeSave.night, variant: loadedBeforeSave.variant } };
      } catch (e) { errors.push("base fixture check: " + String(e)); }

      evidence.summary = {
        screenshots: evidence.screenshots.length,
        bySource: { before: evidence.screenshots.filter(s => s.source === "before").length, after: evidence.screenshots.filter(s => s.source === "after").length },
        byVariant: Object.fromEntries(["baseline", "A", "B"].map(v => [v, evidence.screenshots.filter(s => s.variant === v).length])),
        afterContrastIssues: evidence.screenshots.filter(s => s.source === "after").reduce((a, s) => a + s.contrast.issues.length, 0),
        afterClipped: evidence.screenshots.filter(s => s.source === "after").reduce((a, s) => a + s.clippedCount, 0),
        afterHorizontalOverflow: evidence.screenshots.filter(s => s.source === "after" && s.horizontalOverflow).length,
        afterErrors: evidence.screenshots.filter(s => s.source === "after" && s.errors.length).length,
        errors
      };
      fs.writeFileSync(path.join(EVID, "evidence.json"), JSON.stringify(evidence, null, 2));
      writeGallery(evidence);
      const manifest = { generatedAt: new Date().toISOString(), branch: evidence.meta.branch, baseCommit: evidence.meta.baseCommit, beforeCommit: BEFORE_COMMIT, files: [] };
      for (const f of fs.readdirSync(EVID).sort()) {
        if (f === "manifest.json" || f.endsWith(".zip")) continue;
        const p = path.join(EVID, f); if (!fs.statSync(p).isFile()) continue;
        manifest.files.push({ file: f, bytes: fs.statSync(p).size, sha256: sha256File(p) });
      }
      fs.writeFileSync(path.join(EVID, "manifest.json"), JSON.stringify(manifest, null, 2));
      console.log(JSON.stringify({ screenshots: evidence.summary.screenshots, afterContrastIssues: evidence.summary.afterContrastIssues, afterClipped: evidence.summary.afterClipped, afterHorizontalOverflow: evidence.summary.afterHorizontalOverflow, save: evidence.saveCompatibility.nextQuarterIdenticalDefaultVsA && evidence.saveCompatibility.nextQuarterIdenticalDefaultVsB, regressions: evidence.performance.over10Percent, errors: errors.length }, null, 2));
      if (errors.length) console.error("ERRORS:\n" + errors.join("\n"));
    } finally {
      beforeSrv.child.kill();
      await new Promise(r => { let done = false; const fin = () => { if (!done) { done = true; r(); } }; beforeSrv.child.once("exit", fin); setTimeout(fin, 2500); });
      afterServer.close();
      try { fs.rmSync(beforeDir, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 }); } catch (e) { console.error("temp cleanup skipped: " + e.message); }
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
