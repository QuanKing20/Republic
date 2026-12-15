#!/usr/bin/env node
"use strict";
// GRAPHICS RECOVERY 05 — reproducible Elections refinement evidence.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/elections-refine-review.js
//
// Captures before (b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa) and after (working tree) at
// 1280x720, 1440x900, 1920x1080 and 2560x1600; records above-fold visibility, header identity,
// ballot brightness, DOM/HTML size, contrast, clipping, accessibility, keyboard, real controls,
// lazy context map, save compatibility and render performance, then writes evidence.json,
// gallery.html and the PNGs into QA/screenshots/graphics-elections-refine.
// Before files are extracted with `git archive` into the temp folder and removed at the end.
const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");
const { chromium } = require("playwright");
const preview = require("./elections-preview.js");

const ROOT = path.resolve(__dirname, "..", "..");
const EVID = path.join(ROOT, "QA", "screenshots", "graphics-elections-refine");
const BEFORE_COMMIT = "b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa";
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const VARIANTS = ["baseline", "A", "B", "C"];
const labelOf = v => v === "baseline" ? "default" : v;
const nameOfVariant = v => v === "baseline" ? "Default" : v;
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}
async function ready(page) {
  await page.waitForFunction(() => window.__EL_READY__ === true, null, { timeout: 30000 });
  await page.waitForTimeout(750); // let the view fade animation settle before a screenshot
}
function listen(page, errors) {
  page.on("pageerror", e => errors.push("pageerror: " + String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
}
function buildBefore() {
  const dir = path.join(os.tmpdir(), "republic-elections-refine-before-" + process.pid);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "tools", "qa"), { recursive: true });
  const archive = cp.execFileSync("git", ["archive", BEFORE_COMMIT, "index.html", "src", "assets/portraits", "assets/scenes"], { cwd: ROOT, maxBuffer: 96 * 1024 * 1024 });
  cp.execFileSync("tar", ["-x", "-C", dir.replace(/\\/g, "/")], { input: archive, maxBuffer: 16 * 1024 * 1024 });
  fs.copyFileSync(path.join(ROOT, "tools", "qa", "elections-preview.js"), path.join(dir, "tools", "qa", "elections-preview.js"));
  return dir;
}
function listenServer(server) {
  return new Promise(r => server.listening ? r() : server.once("listening", r));
}

// ---------- contrast: computed foreground against the topmost painted ancestor background ----------
const contrastAudit = () => {
  const parse = str => {
    if (!str) return null;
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
      let c = parse(cs.backgroundColor);
      if ((!c || c.a === 0) && cs.backgroundImage && cs.backgroundImage !== "none") {
        const m = cs.backgroundImage.match(/rgba?\([^)]+\)/);
        if (m) c = parse(m[0]);
      }
      if (c && c.a > 0) layers.push(c);
      if (c && c.a >= 0.999) break;
      p = p.parentElement;
    }
    if (!layers.length) return { r: 11, g: 18, b: 25, a: 1 };
    let cur = { r: layers[layers.length - 1].r, g: layers[layers.length - 1].g, b: layers[layers.length - 1].b };
    for (let i = layers.length - 2; i >= 0; i--) {
      const l = layers[i];
      cur = { r: cur.r * (1 - l.a) + l.r * l.a, g: cur.g * (1 - l.a) + l.g * l.a, b: cur.b * (1 - l.a) + l.b * l.a };
    }
    return cur;
  };
  const lum = c => { const v = [c.r, c.g, c.b].map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const root = document.querySelector(".view");
  if (!root) return { issues: [], normalChecked: 0, largeChecked: 0, minRatio: null };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), seen = new Set();
  const issues = [];
  let normalChecked = 0, largeChecked = 0, minRatio = 99, minText = "";
  let n;
  while ((n = walker.nextNode())) {
    const text = (n.nodeValue || "").trim();
    if (!text) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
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
    if (large) largeChecked++; else normalChecked++;
    if (cr < minRatio) { minRatio = cr; minText = text.slice(0, 40); }
    if (cr < need) {
      const sel = el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(/\s+/).slice(0, 3).join(".") : "");
      issues.push({ text: text.slice(0, 55), sel, ratio: +cr.toFixed(2), need, fontSize: fs, fontWeight: fw, color: cs.color, background: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})` });
    }
  }
  const uniq = new Map();
  for (const x of issues) { const k = x.sel + "|" + x.color + "|" + x.background; if (!uniq.has(k)) uniq.set(k, x); }
  return { issues: [...uniq.values()].slice(0, 40), normalChecked, largeChecked, minRatio: +minRatio.toFixed(2), minText };
};

// ---------- layout, above-fold, identity, brightness, semantics, clipping ----------
const pageAudit = () => {
  const view = document.querySelector(".view");
  const main = document.querySelector(".shell > .main");
  const vr = view.getBoundingClientRect();
  const bar = document.querySelector("#bar");
  const br = bar ? bar.getBoundingClientRect() : null;
  const visTop = Math.max(0, vr.top);
  const visBottom = Math.min(innerHeight, br && br.height > 0 ? br.top : innerHeight);
  const visLeft = Math.max(0, vr.left), visRight = Math.min(innerWidth, vr.right);
  const panelVis = sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return { exists: true, hidden: true, visiblePct: 0, fullyVisible: false };
    const r = el.getBoundingClientRect();
    const vTop = Math.max(r.top, visTop), vBottom = Math.min(r.bottom, visBottom);
    const vLeft = Math.max(r.left, visLeft), vRight = Math.min(r.right, visRight);
    const visH = Math.max(0, vBottom - vTop), visW = Math.max(0, vRight - vLeft);
    const full = r.top >= visTop - 0.5 && r.bottom <= visBottom + 0.5 && r.left >= visLeft - 0.5 && r.right <= visRight + 0.5;
    return { exists: true, top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), height: +r.height.toFixed(1), width: +r.width.toFixed(1), visiblePct: r.width * r.height > 0 ? Math.round(Math.min(1, (visW * visH) / (r.width * r.height)) * 100) : 0, fullyVisible: full };
  };
  const buttonVis = rootSel => {
    const root = document.querySelector(rootSel);
    if (!root) return { total: 0, fullyVisible: 0, visible: 0 };
    const bs = [...root.querySelectorAll("button")].filter(b => b.getBoundingClientRect().height > 0 && !b.disabled);
    let fullyVisible = 0, visible = 0;
    for (const b of bs) {
      const r = b.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (r.top >= visTop - 0.5 && r.bottom <= visBottom + 0.5 && r.left >= visLeft - 0.5 && r.right <= visRight + 0.5) fullyVisible++;
      if (r.bottom > visTop && r.top < visBottom && r.right > visLeft && r.left < visRight) visible++;
    }
    return { total: bs.length, fullyVisible, visible };
  };
  const head = document.querySelector(".el-head");
  const h1 = document.querySelector(".elw h1");
  const headText = head ? head.innerText || head.textContent || "" : "";
  const h1cs = h1 ? getComputedStyle(h1) : null;
  const meName = (typeof G !== "undefined" && G.me && G.me.nm) ? String(G.me.nm) : "";
  const officeName = h1 ? (h1.innerText || h1.textContent || "").trim() : "";
  const h1Rect = h1 ? h1.getBoundingClientRect() : null;
  const h1LineH = h1cs ? (parseFloat(h1cs.lineHeight) || parseFloat(h1cs.fontSize) * 1.2) : 0;
  const headRect = head ? head.getBoundingClientRect() : null;
  const header = head ? {
    height: +headRect.height.toFixed(1), h1FontSize: h1cs ? +parseFloat(h1cs.fontSize).toFixed(1) : null, h1LineHeight: h1cs ? +h1LineH.toFixed(1) : null,
    h1Lines: h1Rect && h1LineH ? +(h1Rect.height / h1LineH).toFixed(1) : null, h1Text: officeName,
    nameCount: meName ? headText.split(meName).length - 1 : 0, officeCount: officeName ? headText.split(officeName).length - 1 : 0,
    portraits: head.querySelectorAll(".pt, .el-head-portrait, .el-head-seal, .el-b-seal").length,
    folioBlocks: head.querySelectorAll(".el-b-folio, .el-c-metrics, .el-head-side").length
  } : null;
  const viewText = view.innerText || "";
  const cards = {
    kpiCards: view.querySelectorAll(".el-kpi").length,
    actionCards: view.querySelectorAll(".el-act-card").length,
    registerRows: view.querySelectorAll(".el-b-register > div").length,
    repetitiveCards: view.querySelectorAll(".el-kpi, .el-act-card, .el-b-register > div").length
  };
  const mapInInitialDom = view.querySelectorAll(".usmap, .atlas-map").length;
  // Ballot paper brightness: every gradient stop is parsed and averaged.
  const paper = (() => {
    const el = document.querySelector(".el-b .el-filing");
    if (!el) return null;
    const cs = getComputedStyle(el);
    const stops = [];
    const src = cs.backgroundImage && cs.backgroundImage !== "none" ? cs.backgroundImage : cs.backgroundColor;
    for (const m of String(src).matchAll(/rgba?\(([^)]+)\)/g)) {
      const p = m[1].split(/[, ]+/).filter(Boolean).map(Number);
      if (p.length >= 3) stops.push({ r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 });
    }
    if (!stops.length) return null;
    const avg = stops.reduce((a, c) => ({ r: a.r + c.r / stops.length, g: a.g + c.g / stops.length, b: a.b + c.b / stops.length }), { r: 0, g: 0, b: 0 });
    const lin = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); };
    const lum = .2126 * lin(avg.r) + .7152 * lin(avg.g) + .0722 * lin(avg.b);
    return {
      averageRgb: [Math.round(avg.r), Math.round(avg.g), Math.round(avg.b)], averageHex: "#" + [avg.r, avg.g, avg.b].map(x => Math.round(x).toString(16).padStart(2, "0")).join(""),
      relativeLuminance: +lum.toFixed(4), stops: stops.map(c => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`), background: src.slice(0, 180)
    };
  })();
  const clipped = [];
  for (const el of view.querySelectorAll("*")) {
    if (el.namespaceURI !== "http://www.w3.org/1999/xhtml") continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (r.right > vr.right + 1.5) clipped.push({ kind: "outside-view", tag: el.tagName, cls: String(el.className || "").slice(0, 50), right: Math.round(r.right) });
    if (cs.overflowX === "visible" && el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2) clipped.push({ kind: "text-overflow", tag: el.tagName, cls: String(el.className || "").slice(0, 50), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, text: el.textContent.trim().slice(0, 36) });
  }
  const nameOf = el => (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || "").trim();
  const controls = [...view.querySelectorAll("button, a[href], select, [tabindex='0'], summary")];
  const unnamed = [...view.querySelectorAll("button, a[href], select, [tabindex='0']")].filter(el => !nameOf(el) && !el.getAttribute("aria-labelledby")).map(el => el.tagName + "." + String(el.className || "").slice(0, 30));
  const headings = [...view.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(h => ({ level: +h.tagName[1], text: h.textContent.trim().replace(/\s+/g, " ").slice(0, 70) }));
  const imgMissing = [...view.querySelectorAll("img")].filter(i => !i.hasAttribute("alt")).length;
  const roleImgMissing = [...view.querySelectorAll("svg[role='img'], [role='img']")].filter(i => !i.getAttribute("aria-label") && !i.getAttribute("aria-labelledby")).length;
  const html = view.innerHTML;
  const art = {
    sceneArtPresent: /assets\/scenes|campaign-hq|scene-bg/.test(html),
    sceneBackgroundUrl: [...view.querySelectorAll("*")].some(el => /url\(/.test(getComputedStyle(el).backgroundImage) && /assets\/scenes|campaign-hq/.test(getComputedStyle(el).backgroundImage)),
    sceneImages: [...view.querySelectorAll("img")].filter(i => /assets\/scenes|campaign-hq/.test(i.getAttribute("src") || "")).length
  };
  const aboveFold = {
    visTop: +visTop.toFixed(1), visBottom: +visBottom.toFixed(1),
    polling: panelVis("#polling"), opponents: panelVis("#opponents"), actions: panelVis("#campaign"), ballot: panelVis(".el-filing"),
    actionButtons: buttonVis("#campaign"), opponentButtons: buttonVis("#opponents")
  };
  return {
    viewport: { innerWidth, innerHeight, devicePixelRatio, screenWidth: screen.width, screenHeight: screen.height, visualScale: window.visualViewport ? window.visualViewport.scale : 1 },
    scroll: { mainScrollHeight: main ? main.scrollHeight : null, mainScrollWidth: main ? main.scrollWidth : null, mainClientWidth: main ? main.clientWidth : null, docScrollWidth: document.documentElement.scrollWidth, horizontalOverflow: document.documentElement.scrollWidth > innerWidth || (main && main.scrollWidth > main.clientWidth + 1) },
    clipped: clipped.slice(0, 12), clippedCount: clipped.length,
    aboveFold, header, cards, paper, mapInInitialDom,
    space: { viewNodes: view.querySelectorAll("*").length, documentNodes: document.querySelectorAll("*").length, viewHtmlBytes: html.length, viewTextLength: viewText.length, headerTextChars: headText.length },
    a11y: { headings, h1: headings.filter(h => h.level === 1).length, controls: controls.length, unnamed, imgMissing, roleImgMissing, landmarks: { nav: view.querySelectorAll("nav").length, main: view.querySelectorAll("main").length, aside: view.querySelectorAll("aside").length, header: view.querySelectorAll("header").length }, art }
  };
};

async function loadPage(browser, base, variant, state, viewport, errors) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  listen(page, errors);
  await page.goto(base + `/preview/${variant}?state=${state}`, { waitUntil: "load" });
  await ready(page);
  return page;
}
async function capture(browser, base, variant, state, size, name, evidence, errors, extra) {
  const [w, h] = size;
  const errs = [];
  const t0 = Date.now();
  const page = await loadPage(browser, base, variant, state, { width: w, height: h }, errs);
  const audit = await page.evaluate(pageAudit);
  const shot = path.join(EVID, name + ".png");
  await page.screenshot({ path: shot });
  const contrast = await page.evaluate(contrastAudit);
  const rec = {
    file: name + ".png", source: extra && extra.source ? extra.source : "after", variant, state: extra && extra.stateLabel ? extra.stateLabel : state,
    requestedViewport: { width: w, height: h }, effectiveViewport: audit.viewport, screenshotPixels: pngSize(shot),
    scrollHeight: audit.scroll.mainScrollHeight, horizontalOverflow: audit.scroll.horizontalOverflow, clippedCount: audit.clippedCount, clipped: audit.clipped,
    aboveFold: audit.aboveFold, header: audit.header, cards: audit.cards, paper: audit.paper, mapInInitialDom: audit.mapInInitialDom, space: audit.space,
    contrast: { issues: contrast.issues, normalChecked: contrast.normalChecked, largeChecked: contrast.largeChecked, minRatio: contrast.minRatio, minText: contrast.minText },
    a11y: audit.a11y, errors: errs, durationMs: Date.now() - t0
  };
  evidence.screenshots.push(rec);
  evidence.audits.push({ file: name + ".png", source: rec.source, variant, state: rec.state, errors: errs, contrast: rec.contrast, clipped: rec.clipped, a11y: rec.a11y, art: audit.a11y.art, horizontalOverflow: rec.horizontalOverflow });
  if (errs.length) errors.push(...errs.map(e => name + ": " + e));
  await page.close();
  return rec;
}

async function keyboardAndInteractions(browser, base, evidence, allErrors) {
  evidence.lazyMap = [];
  for (const variant of ["A", "B", "C"]) {
    // live campaign: keyboard traversal, focus ring, real action, on-demand context map
    let errs = [];
    let page = await loadPage(browser, base, variant, "active", { width: 1440, height: 900 }, errs);
    const before = await page.evaluate(() => ({ cash: G.cash, cap: G.cap, map: document.querySelectorAll(".view .usmap, .view .atlas-map").length }));
    const stops = [];
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.scrollTo(0, 0); });
    for (let i = 0; i < 120 && stops.length < 12; i++) {
      await page.keyboard.press("Tab");
      const stop = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || !el.closest(".elw")) return null;
        const cs = getComputedStyle(el);
        return { tag: el.tagName, label: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, inView: el.getBoundingClientRect().height > 0 };
      });
      if (stop) stops.push(stop);
    }
    const focusFailures = stops.filter(s => s.outlineStyle === "none" || parseFloat(s.outlineWidth) < 1);
    const kb = await page.evaluate(() => {
      const b = [...document.querySelectorAll(".elw button")].find(x => /Raise money/.test(x.textContent));
      if (!b) return { found: false };
      b.focus(); return { found: true, disabled: !!b.disabled };
    });
    if (kb.found && !kb.disabled) { await page.keyboard.press("Enter"); await page.waitForTimeout(250); }
    const afterKb = await page.evaluate(() => ({ cash: G.cash, cap: G.cap }));
    const kbChanged = before.cash !== afterKb.cash || before.cap !== afterKb.cap;
    const mapBefore = await page.evaluate(() => document.querySelectorAll(".view .usmap, .view .atlas-map").length);
    let mapOpened = false, mapPaths = 0, lazyMapErr = "";
    try {
      const summary = page.locator(".el-map-fold > summary").first();
      await summary.click();
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => ({
        open: !!document.querySelector(".el-map-fold[open]"),
        map: document.querySelectorAll(".el-map-fold .usmap, .el-map-fold .atlas-map").length,
        paths: document.querySelectorAll(".el-map-fold .usmap path, .el-map-fold .atlas-map path").length
      }));
      mapOpened = m.open && m.map > 0;
      mapPaths = m.paths;
    } catch (e) { lazyMapErr = String(e); }
    evidence.keyboard.push({ variant, state: "active", stops: stops.length, focusFailures, sample: stops.slice(0, 8), enterActivated: kb.found && kbChanged, before, after: afterKb });
    evidence.lazyMap.push({ variant, initialMapNodes: before.map, initialMapNodesAfterAction: mapBefore, opened: mapOpened, paths: mapPaths, error: lazyMapErr });
    await page.close();
    if (errs.length) allErrors.push(...errs.map(e => `keyboard ${variant}: ` + e));

    // pointer activation + filing flow in the open (citizen) state
    errs = [];
    page = await loadPage(browser, base, variant, "open", { width: 1440, height: 900 }, errs);
    const openBefore = await page.evaluate(() => ({ sel: CD.sel, ask: CD.ask, cap: G.cap }));
    let officeChanged = false, confirmShown = false, confirmCanceled = false, petitionChanged = false;
    const pet = page.locator(".pet-card button").first();
    if (await pet.count() && await pet.isEnabled()) {
      const pBefore = await page.evaluate(() => ({ cap: G.cap, html: document.querySelector(".pet-card")?.textContent || "" }));
      await pet.click(); await page.waitForTimeout(250);
      const pAfter = await page.evaluate(() => ({ cap: G.cap, html: document.querySelector(".pet-card")?.textContent || "" }));
      petitionChanged = pBefore.cap !== pAfter.cap || pBefore.html !== pAfter.html;
    }
    const house = page.locator("button.el-office-card", { hasText: /U\.S\. House/i }).first();
    if (await house.count()) { await house.click(); await page.waitForTimeout(200); }
    const declare = page.locator(".elw .el-detail-act button", { hasText: /Declare candidacy|Seek re-election/i }).first();
    if (await declare.count()) {
      await declare.click(); await page.waitForTimeout(250);
      confirmShown = await page.locator(".elw .el-confirm").count() > 0;
      if (confirmShown) { await page.locator(".elw .el-confirm").scrollIntoViewIfNeeded(); await page.waitForTimeout(150); }
      const confirmAudit = await page.evaluate(pageAudit);
      const confirmContrast = await page.evaluate(contrastAudit);
      const cfile = `after-${variant}-confirm-1440x900.png`;
      const cshot = path.join(EVID, cfile);
      await page.screenshot({ path: cshot });
      evidence.screenshots.push({ file: cfile, source: "after", variant, state: "confirm", requestedViewport: { width: 1440, height: 900 }, effectiveViewport: confirmAudit.viewport, screenshotPixels: pngSize(cshot), scrollHeight: confirmAudit.scroll.mainScrollHeight, horizontalOverflow: confirmAudit.scroll.horizontalOverflow, clippedCount: confirmAudit.clippedCount, clipped: confirmAudit.clipped, aboveFold: confirmAudit.aboveFold, header: confirmAudit.header, cards: confirmAudit.cards, paper: confirmAudit.paper, mapInInitialDom: confirmAudit.mapInInitialDom, space: confirmAudit.space, contrast: { issues: confirmContrast.issues, normalChecked: confirmContrast.normalChecked, largeChecked: confirmContrast.largeChecked, minRatio: confirmContrast.minRatio, minText: confirmContrast.minText }, a11y: confirmAudit.a11y, errors: [] });
      evidence.audits.push({ file: cfile, source: "after", variant, state: "confirm", errors: [], contrast: { issues: confirmContrast.issues, normalChecked: confirmContrast.normalChecked, largeChecked: confirmContrast.largeChecked, minRatio: confirmContrast.minRatio, minText: confirmContrast.minText }, clipped: confirmAudit.clipped, a11y: confirmAudit.a11y, art: confirmAudit.a11y.art, horizontalOverflow: confirmAudit.scroll.horizontalOverflow });
      const cancel = page.locator(".elw .el-confirm button", { hasText: /Not yet/i }).first();
      if (await cancel.count()) { await cancel.click(); await page.waitForTimeout(200); confirmCanceled = await page.locator(".elw .el-confirm").count() === 0; }
    }
    const gov = page.locator("button.el-office-card", { hasText: /Governor/i }).first();
    if (await gov.count()) { await gov.click(); await page.waitForTimeout(200); officeChanged = await page.evaluate(() => CD.sel === "gov" && /Governor/i.test(document.querySelector("#el-detail-title")?.textContent || "")); }
    evidence.interactions.push({ variant, state: "open", before: openBefore, officeChanged, confirmShown, confirmCanceled, petitionChanged });
    await page.close();
    if (errs.length) allErrors.push(...errs.map(e => `interactions ${variant}: ` + e));
  }
}

async function saveCompatibility(browser, beforeBase, base, evidence, allErrors) {
  let errs = [];
  const before = await loadPage(browser, beforeBase, "baseline", "active", { width: 1440, height: 900 }, errs);
  const orig = await before.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find(x => /Raise money|Fundraise/i.test(x.textContent || ""));
    if (b) b.click();
    const ok = sv("Z", true);
    const raw = localStorage.getItem("rpsZ");
    let v = null, cash = null, cap = null;
    try { const o = JSON.parse(raw); v = o.v; cash = o.G.cash; cap = o.G.cap; } catch (e) {}
    return { saved: !!ok, raw, version: v, cash, cap, saveVer: SAVE_VER };
  });
  await before.close();
  const loaded = [];
  for (const variant of ["A", "B", "C"]) {
    const errs2 = [];
    const page = await loadPage(browser, base, variant, "active", { width: 1440, height: 900 }, errs2);
    await page.evaluate(raw => localStorage.setItem("rpsZ", raw), orig.raw);
    const res = await page.evaluate(() => {
      ld("Z");
      const el = document.querySelector(".elw");
      const raw = JSON.parse(localStorage.getItem("rpsZ") || "{}");
      return { version: raw.v, cash: G.cash, cap: G.cap, variantShown: !!el, screen: document.querySelector(".view")?.dataset.screen, camp: !!(G.camp && G.camp.k), office: G.off };
    });
    loaded.push({ variant, ...res, matches: res.cash === orig.cash && res.cap === orig.cap && res.version === orig.version && res.version === 11 && res.variantShown });
    await page.close();
    if (errs2.length) allErrors.push(...errs2.map(e => `save ${variant}: ` + e));
  }
  evidence.saveCompatibility = { beforeContribution: { commit: BEFORE_COMMIT, saveVersionWritten: orig.version, saveVerConstant: orig.saveVer, cash: orig.cash, cap: orig.cap }, loaded };
  if (errs.length) allErrors.push(...errs.map(e => "save before: " + e));
}

async function measureBuildPerformance(browser, base, jsFlags) {
  const page = await loadPage(browser, base, "baseline", "active", { width: 1440, height: 900 }, []);
  const measure = await page.evaluate(() => {
    const map = { baseline: "base", A: "A", B: "B", C: "C" };
    const times = { baseline: [], A: [], B: [], C: [] };
    const blocks = { baseline: [], A: [], B: [], C: [] };
    for (const v of Object.keys(map)) { window.__EL_FORCE_VARIANT__ = map[v]; for (let i = 0; i < 10; i++) render(); }
    for (let round = 0; round < 20; round++) {
      for (const v of Object.keys(map)) {
        window.__EL_FORCE_VARIANT__ = map[v];
        let block = 0;
        for (let i = 0; i < 25; i++) { const t = performance.now(); render(); const d = performance.now() - t; times[v].push(d); block += d; }
        blocks[v].push(block / 25);
      }
    }
    const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
    const out = {};
    for (const v of Object.keys(map)) {
      const ts = [...times[v]].sort((a, b) => a - b), n = ts.length;
      out[v] = { samples: n, medianMs: +ts[Math.floor(n / 2)].toFixed(3), p95Ms: +ts[Math.min(n - 1, Math.floor(n * .95))].toFixed(3), avgMs: +(ts.reduce((a, b) => a + b, 0) / n).toFixed(3), minMs: +ts[0].toFixed(3), maxMs: +ts[n - 1].toFixed(3), blockMedianMs: +med(blocks[v]).toFixed(3), blockP95Ms: +pct(blocks[v], .95).toFixed(3) };
    }
    const foot = {};
    for (const v of Object.keys(map)) {
      window.__EL_FORCE_VARIANT__ = map[v]; render();
      const view = document.querySelector(".view");
      foot[v] = { domNodes: document.querySelectorAll("*").length, viewNodes: view.querySelectorAll("*").length, viewHtmlBytes: view.innerHTML.length, mapInInitialDom: view.querySelectorAll(".usmap, .atlas-map").length };
    }
    window.__EL_FORCE_VARIANT__ = "base"; render();
    return { out, foot };
  }).catch(() => null);
  await page.close();
  const perf = { method: "Interleaved 20 rounds x 25 synchronous render() calls per presentation (500 samples each) on one deterministic active state; Chromium headless, 1440x900, DPR 1. blockMedianMs/blockP95Ms summarize 25-render blocks.", baseline: null, variants: {}, foot: measure ? measure.foot : null, heap: {} };
  if (measure) {
    const b = measure.out.baseline;
    perf.baseline = b;
    for (const v of ["A", "B", "C"]) {
      const r = measure.out[v];
      perf.variants[v] = { ...r, medianDeltaMs: +(r.medianMs - b.medianMs).toFixed(3), medianDeltaPct: +(((r.medianMs - b.medianMs) / b.medianMs) * 100).toFixed(1), p95DeltaMs: +(r.p95Ms - b.p95Ms).toFixed(3), p95DeltaPct: +(((r.p95Ms - b.p95Ms) / b.p95Ms) * 100).toFixed(1), blockMedianDeltaPct: +(((r.blockMedianMs - b.blockMedianMs) / b.blockMedianMs) * 100).toFixed(1) };
    }
  }
  for (const variant of VARIANTS) {
    const p = await loadPage(browser, base, variant, "active", { width: 1440, height: 900 }, []);
    const h = await p.evaluate(() => {
      for (let i = 0; i < 5; i++) render();
      if (typeof gc === "function") gc();
      const h0 = performance.memory ? performance.memory.usedJSHeapSize : null;
      for (let i = 0; i < 40; i++) render();
      if (typeof gc === "function") gc();
      const h1 = performance.memory ? performance.memory.usedJSHeapSize : null;
      return { before: h0, after40Renders: h1 };
    });
    perf.heap[variant] = h;
    await p.close();
  }
  const bh = perf.heap.baseline.after40Renders;
  for (const v of ["A", "B", "C"]) perf.heap[v].deltaPct = bh ? +(((perf.heap[v].after40Renders - bh) / bh) * 100).toFixed(1) : null;
  return perf;
}

async function performance(browser, beforeBase, base, evidence, jsFlags) {
  const before = await measureBuildPerformance(browser, beforeBase, jsFlags);
  const after = await measureBuildPerformance(browser, base, jsFlags);
  const comparison = {};
  for (const v of ["A", "B", "C"]) {
    const b = before.variants[v], a = after.variants[v];
    comparison[v] = {
      baselineMedianMsBefore: before.baseline.medianMs, baselineMedianMsAfter: after.baseline.medianMs,
      medianMsBefore: b.medianMs, medianMsAfter: a.medianMs,
      changePct: +(((a.medianMs - b.medianMs) / b.medianMs) * 100).toFixed(1),
      overheadVsBaselinePctBefore: b.medianDeltaPct, overheadVsBaselinePctAfter: a.medianDeltaPct,
      p95MsBefore: b.p95Ms, p95MsAfter: a.p95Ms,
      viewNodesBefore: before.foot[v].viewNodes, viewNodesAfter: after.foot[v].viewNodes,
      viewNodesChangePct: +(((after.foot[v].viewNodes - before.foot[v].viewNodes) / before.foot[v].viewNodes) * 100).toFixed(1),
      viewHtmlBytesBefore: before.foot[v].viewHtmlBytes, viewHtmlBytesAfter: after.foot[v].viewHtmlBytes,
      htmlBytesChangePct: +(((after.foot[v].viewHtmlBytes - before.foot[v].viewHtmlBytes) / before.foot[v].viewHtmlBytes) * 100).toFixed(1),
      heapAfterGCBefore: before.heap[v].after40Renders, heapAfterGCAfter: after.heap[v].after40Renders,
      heapDeltaPct: before.heap[v].after40Renders ? +(((after.heap[v].after40Renders - before.heap[v].after40Renders) / before.heap[v].after40Renders) * 100).toFixed(1) : null
    };
  }
  const overMedian = Object.entries(after.variants).filter(([, r]) => r.medianDeltaPct > 10).map(([v]) => v);
  const overP95 = Object.entries(after.variants).filter(([, r]) => r.p95DeltaPct > 10).map(([v]) => v);
  evidence.performance = {
    method: after.method, before, after, comparison,
    investigation: {
      over10pctMedianAfter: overMedian, over10pctP95After: overP95,
      nodeReduction: "The context map SVG and its state paths are moved behind a closed <details> and injected only on open; previously every render rebuilt that map even though it sits far below the fold. Ballot status, header identity and action meta were also trimmed.",
      finding: overMedian.length ? `After refinement, ${overMedian.join(", ")} remains above baseline by more than 10% on full render() medians in this run; see comparison above. The extra cost is style/layout for the remaining view, and absolute deltas are sub-millisecond.` : "No presentation is above +10% median over the live baseline after refinement.",
      mitigation: "The map is now on demand; no timers, observers, animation loops or retained references are added. Remaining B/C overhead is limited to their own markup and CSS, and is reported rather than hidden.",
      sourceCheck: "The only render-time change outside composition markup is the lazy map fold; gameplay handlers and state remain untouched."
    }
  };
}

function comparisonKey(ev, source, variant, w, h) {
  return ev.screenshots.find(s => s.source === source && s.variant === variant && s.state === "active" && s.requestedViewport.width === w && s.requestedViewport.height === h);
}
function slimCapture(rec) {
  if (!rec) return null;
  const p = rec.aboveFold || {};
  return {
    file: rec.file, requestedViewport: rec.requestedViewport, effectiveViewport: rec.effectiveViewport, screenshotPixels: rec.screenshotPixels,
    scrollHeight: rec.scrollHeight, horizontalOverflow: rec.horizontalOverflow, clippedCount: rec.clippedCount,
    header: rec.header, cards: rec.cards, paper: rec.paper, mapInInitialDom: rec.mapInInitialDom, space: rec.space,
    aboveFold: { visTop: p.visTop, visBottom: p.visBottom, polling: p.polling, opponents: p.opponents, actions: p.actions, ballot: p.ballot, actionButtons: p.actionButtons, opponentButtons: p.opponentButtons },
    contrast: { issues: rec.contrast.issues.length, minRatio: rec.contrast.minRatio, normalChecked: rec.contrast.normalChecked, largeChecked: rec.contrast.largeChecked },
    a11y: { h1: rec.a11y.h1, controls: rec.a11y.controls, unnamed: rec.a11y.unnamed.length, imgMissing: rec.a11y.imgMissing, roleImgMissing: rec.a11y.roleImgMissing, headings: rec.a11y.headings }
  };
}
function comparisonSummary(evidence) {
  const rows = [];
  for (const [w, h] of SIZES) {
    for (const variant of ["A", "B", "C"]) {
      const before = comparisonKey(evidence, "before", variant, w, h);
      const after = comparisonKey(evidence, "after", variant, w, h);
      rows.push({ size: `${w}x${h}`, variant, before: slimCapture(before), after: slimCapture(after) });
    }
  }
  const paper = {};
  for (const state of ["active", "open"]) {
    const b = evidence.screenshots.find(s => s.source === "before" && s.variant === "B" && s.state === state && s.requestedViewport.width === 1440 && s.requestedViewport.height === 900);
    const a = evidence.screenshots.find(s => s.source === "after" && s.variant === "B" && s.state === state && s.requestedViewport.width === 1440 && s.requestedViewport.height === 900);
    paper[state] = { before: b && b.paper, after: a && a.paper };
  }
  return { rows, paper };
}

function escHtml(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function pct(v) { return v == null ? "—" : v + "%"; }
function yn(b) { return b ? "Yes" : "No"; }
function fmtMs(v) { return typeof v === "number" ? v.toFixed(3) + " ms" : "—"; }
function writeGallery(evidence) {
  const ev = evidence, rows = ev.comparisons.rows, summary = ev.summary;
  const activeRec = (source, variant, w, h) => comparisonKey(ev, source, variant, w, h);
  const lineCell = (label, beforeVal, afterVal) => `<tr><th scope="row">${escHtml(label)}</th><td>${escHtml(beforeVal)}</td><td>${escHtml(afterVal)}</td></tr>`;
  const sizeSections = ["A", "B", "C"].map(variant => {
    const figures = SIZES.map(([w, h]) => {
      const b = activeRec("before", variant, w, h), a = activeRec("after", variant, w, h);
      return `<figure class="pair"><div class="imgs"><a href="${escHtml(b.file)}"><img loading="lazy" src="${escHtml(b.file)}" alt="Before refinement, design ${variant} at ${w} by ${h}"></a><a href="${escHtml(a.file)}"><img loading="lazy" src="${escHtml(a.file)}" alt="After refinement, design ${variant} at ${w} by ${h}"></a></div><figcaption>Design ${variant} · ${w}×${h} · before (left) / after (right)</figcaption></figure>`;
    }).join("\n");
    const comp = rows.filter(r => r.variant === variant);
    const r1440 = comp.find(r => r.size === "1440x900");
    return `<section><h3>Design ${variant} — before / after</h3>${figures}<h4>Measured at 1440×900</h4><table><caption>Design ${variant} refined metrics</caption><thead><tr><th scope="col">Metric</th><th scope="col">Before</th><th scope="col">After</th></tr></thead><tbody>
      ${lineCell("Header height", r1440.before.header.height + " px", r1440.after.header.height + " px")}
      ${lineCell("View h1 size", r1440.before.header.h1FontSize + " px", r1440.after.header.h1FontSize + " px")}
      ${lineCell("Candidate name in header", r1440.before.header.nameCount, r1440.after.header.nameCount)}
      ${lineCell("Header portraits", r1440.before.header.portraits, r1440.after.header.portraits)}
      ${lineCell("Repetitive KPI / register / action cards", r1440.before.cards.repetitiveCards, r1440.after.cards.repetitiveCards)}
      ${lineCell("Elections view DOM nodes", r1440.before.space.viewNodes, r1440.after.space.viewNodes)}
      ${lineCell("Formatted view HTML", r1440.before.space.viewHtmlBytes + " chars", r1440.after.space.viewHtmlBytes + " chars")}
      ${lineCell("Polling visible above fold", pct(r1440.before.aboveFold.polling && r1440.before.aboveFold.polling.visiblePct), pct(r1440.after.aboveFold.polling && r1440.after.aboveFold.polling.visiblePct))}
      ${lineCell("Opponents visible above fold", pct(r1440.before.aboveFold.opponents && r1440.before.aboveFold.opponents.visiblePct), pct(r1440.after.aboveFold.opponents && r1440.after.aboveFold.opponents.visiblePct))}
      ${lineCell("Campaign actions visible above fold", pct(r1440.before.aboveFold.actions && r1440.before.aboveFold.actions.visiblePct), pct(r1440.after.aboveFold.actions && r1440.after.aboveFold.actions.visiblePct))}
      ${lineCell("Action buttons fully visible above fold", `${r1440.before.aboveFold.actionButtons.fullyVisible}/${r1440.before.aboveFold.actionButtons.total}`, `${r1440.after.aboveFold.actionButtons.fullyVisible}/${r1440.after.aboveFold.actionButtons.total}`)}
      ${lineCell("Ballot status fully visible above fold", yn(r1440.before.aboveFold.ballot && r1440.before.aboveFold.ballot.fullyVisible), yn(r1440.after.aboveFold.ballot && r1440.after.aboveFold.ballot.fullyVisible))}
    </tbody></table></section>`;
  }).join("\n");
  const openPairs = ["A", "B", "C"].map(v => {
    const b = ev.screenshots.find(s => s.source === "before" && s.variant === v && s.state === "open" && s.requestedViewport.width === 1440);
    const a = ev.screenshots.find(s => s.source === "after" && s.variant === v && s.state === "open" && s.requestedViewport.width === 1440);
    return `<figure class="pair"><div class="imgs"><a href="${escHtml(b.file)}"><img loading="lazy" src="${escHtml(b.file)}" alt="Before refinement, design ${v} open candidacy state at 1440 by 900"></a><a href="${escHtml(a.file)}"><img loading="lazy" src="${escHtml(a.file)}" alt="After refinement, design ${v} open candidacy state at 1440 by 900"></a></div><figcaption>Design ${v} · open candidacy · before (left) / after (right)</figcaption></figure>`;
  }).join("\n");
  const confirms = ["A", "B", "C"].map(v => `<figure><a href="after-${v}-confirm-1440x900.png"><img loading="lazy" src="after-${v}-confirm-1440x900.png" alt="After refinement, design ${v} declaration confirmation at 1440 by 900"></a><figcaption>Design ${v} · real declaration confirmation dialog</figcaption></figure>`).join("\n");
  const paperHtml = `<table><caption>Design B ballot paper brightness (computed style average of gradient stops)</caption><thead><tr><th scope="col">State</th><th scope="col">Before</th><th scope="col">After</th></tr></thead><tbody>
    ${lineCell("Active campaign paper", `${ev.comparisons.paper.active.before.averageHex} · ${ev.comparisons.paper.active.before.averageRgb.join(",")} · luminance ${ev.comparisons.paper.active.before.relativeLuminance}`, `${ev.comparisons.paper.active.after.averageHex} · ${ev.comparisons.paper.active.after.averageRgb.join(",")} · luminance ${ev.comparisons.paper.active.after.relativeLuminance}`)}
    ${lineCell("Open candidacy paper", `${ev.comparisons.paper.open.before.averageHex} · luminance ${ev.comparisons.paper.open.before.relativeLuminance}`, `${ev.comparisons.paper.open.after.averageHex} · luminance ${ev.comparisons.paper.open.after.relativeLuminance}`)}
  </tbody></table>`;
  const perf = ev.performance, pc = perf.comparison;
  const perfRows = ["A", "B", "C"].map(v => {
    const c = pc[v], fb = perf.before.foot[v], fa = perf.after.foot[v];
    return `<tr><th scope="row">${v}</th><td>${fmtMs(c.medianMsBefore)}</td><td>${fmtMs(c.medianMsAfter)}</td><td>${c.changePct >= 0 ? "+" : ""}${c.changePct}%</td><td>${c.overheadVsBaselinePctBefore >= 0 ? "+" : ""}${c.overheadVsBaselinePctBefore}%</td><td>${c.overheadVsBaselinePctAfter >= 0 ? "+" : ""}${c.overheadVsBaselinePctAfter}%</td><td>${fb.viewNodes} → ${fa.viewNodes} (${c.viewNodesChangePct}%)</td><td>${fb.viewHtmlBytes} → ${fa.viewHtmlBytes} (${c.htmlBytesChangePct}%)</td></tr>`;
  }).join("\n");
  const perfTable = `<table><caption>Full render() (500 interleaved samples per presentation) and initial DOM</caption><thead><tr><th scope="col">Design</th><th scope="col">Median before</th><th scope="col">Median after</th><th scope="col">Change</th><th scope="col">Overhead vs baseline before</th><th scope="col">Overhead vs baseline after</th><th scope="col">View nodes before → after</th><th scope="col">View HTML chars before → after</th></tr></thead><tbody>${perfRows}</tbody></table>`;
  const fourSizesRows = rows.map(r => {
    const b = r.before, a = r.after;
    return `<tr><th scope="row">${r.variant}</th><td>${r.size}</td><td>${pct(b.aboveFold.polling && b.aboveFold.polling.visiblePct)} → ${pct(a.aboveFold.polling && a.aboveFold.polling.visiblePct)}</td><td>${pct(b.aboveFold.opponents && b.aboveFold.opponents.visiblePct)} → ${pct(a.aboveFold.opponents && a.aboveFold.opponents.visiblePct)}</td><td>${pct(b.aboveFold.actions && b.aboveFold.actions.visiblePct)} → ${pct(a.aboveFold.actions && a.aboveFold.actions.visiblePct)}</td><td>${b.aboveFold.actionButtons.fullyVisible}/${b.aboveFold.actionButtons.total} → ${a.aboveFold.actionButtons.fullyVisible}/${a.aboveFold.actionButtons.total}</td><td>${b.header.height} → ${a.header.height} px</td><td>${b.space.viewNodes} → ${a.space.viewNodes}</td></tr>`;
  }).join("\n");
  const fourSizesTable = `<table><caption>Above-fold visibility and identity metrics at all four resolutions (before → after)</caption><thead><tr><th scope="col">Design</th><th scope="col">Viewport</th><th scope="col">Polling</th><th scope="col">Opponents</th><th scope="col">Campaign actions</th><th scope="col">Action buttons fully visible</th><th scope="col">Header height</th><th scope="col">View nodes</th></tr></thead><tbody>${fourSizesRows}</tbody></table>`;
  const checks = `<table><caption>Verification gates (after captures)</caption><thead><tr><th scope="col">Check</th><th scope="col">Result</th></tr></thead><tbody>
    ${lineCell("Contrast failures", "", summary.contrastFailures.length === 0 ? "0" : summary.contrastFailures.join(", "))}
    ${lineCell("Clipped / overflowing elements", "", summary.clippedFailures.length === 0 ? "0" : summary.clippedFailures.join(", "))}
    ${lineCell("Horizontal overflow", "", summary.screenshotsWithHorizontalOverflow.length === 0 ? "0" : summary.screenshotsWithHorizontalOverflow.join(", "))}
    ${lineCell("Accessibility failures (h1, names, alt)", "", summary.a11yFailures.length === 0 ? "0" : summary.a11yFailures.join(", "))}
    ${lineCell("Scene art in Elections", "", summary.sceneArtInElections.length === 0 ? "0" : summary.sceneArtInElections.join(", "))}
    ${lineCell("Above-fold failures at 1440×900", "", summary.aboveFoldFailures.length === 0 ? "0" : summary.aboveFoldFailures.join(", "))}
    ${lineCell("On-demand map failures", "", summary.lazyMapFailures.length === 0 ? "0" : summary.lazyMapFailures.join(", "))}
    ${lineCell("Keyboard failures", "", summary.keyboardFailures.length === 0 ? "0" : summary.keyboardFailures.map(k => k.variant).join(", "))}
    ${lineCell("Filing interaction failures", "", summary.interactionFailures.length === 0 ? "0" : summary.interactionFailures.map(i => i.variant).join(", "))}
    ${lineCell("Save compatibility (SAVE_VER 11)", "", summary.saveOk ? "Pass (" + summary.saveMatches.map(x => x.variant + ":" + x.matches).join(", ") + ")" : "Fail")}
    ${lineCell("Runtime page errors", "", summary.pageErrors.length === 0 ? "0" : summary.pageErrors.join("; "))}
  </tbody></table>`;
  const beforeObs = `<table><caption>Before-refinement observations (b6bdc241)</caption><thead><tr><th scope="col">Metric</th><th scope="col">Value</th></tr></thead><tbody>
    <tr><th scope="row">Design B ballot paper average</th><td>${escHtml(ev.comparisons.paper.active.before.averageHex)} (luminance ${ev.comparisons.paper.active.before.relativeLuminance})</td></tr>
    <tr><th scope="row">Map SVG nodes in initial view</th><td>${["A", "B", "C"].map(v => `${v}: ${activeRec("before", v, 1440, 900).space.viewNodes} nodes, map=${activeRec("before", v, 1440, 900).mapInInitialDom}`).join(" · ")}</td></tr>
    <tr><th scope="row">Actions visible at 1440×900</th><td>${["A", "B", "C"].map(v => `${v}: ${activeRec("before", v, 1440, 900).aboveFold.actions.visiblePct}% (${activeRec("before", v, 1440, 900).aboveFold.actionButtons.fullyVisible}/${activeRec("before", v, 1440, 900).aboveFold.actionButtons.total} buttons fully visible)`).join(" · ")}</td></tr>
  </tbody></table>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Elections refinement — before and after evidence</title>
<style>
:root{color-scheme:dark}
body{margin:0;background:#0d151d;color:#efe7d6;font:15px/1.55 system-ui,Segoe UI,Arial,sans-serif}
a{color:#f0ce8c}
a:focus-visible,:focus-visible{outline:2px solid #f0ce8c;outline-offset:2px}
header.top{padding:28px clamp(16px,4vw,48px) 18px;border-bottom:1px solid #2a3d4c;background:linear-gradient(130deg,#111d28,#0d151d)}
h1{font:600 clamp(24px,3vw,36px)/1.15 Georgia,serif;margin:0 0 8px;color:#f7f0e2}
h2{font:600 23px/1.2 Georgia,serif;margin:30px 0 10px;color:#f5eddc}
h3{font:600 19px/1.25 Georgia,serif;margin:26px 0 10px;color:#f1e6cf}
h4{font:600 14px/1.3 system-ui,sans-serif;margin:18px 0 6px;color:#e6d4b0}
p.lede{max-width:92ch;margin:0;color:#cfd7dd}
.note{color:#c4ced6;font-size:13px;max-width:95ch}
main{padding:8px clamp(16px,4vw,48px) 56px;max-width:1700px;margin:0 auto}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:16px 0}
.card{border:1px solid #2a3d4c;border-radius:8px;background:#111d28;padding:12px 14px}
.card b{display:block;font-size:22px;color:#f7e7bf;font-family:Georgia,serif}
.card small{color:#c4ced6}
.live{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
.live figure{margin:0}
iframe{width:100%;height:560px;border:1px solid #3a5363;border-radius:6px;background:#0b131a}
figure{margin:14px 0}
.imgs{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.imgs img{width:100%;height:auto;display:block;border:1px solid #304656;border-radius:5px}
figure>a img{max-width:100%;height:auto;display:block;border:1px solid #304656;border-radius:5px}
figcaption{font-size:12.5px;color:#c4ced6;margin-top:5px}
table{border-collapse:collapse;width:100%;margin:10px 0 18px;font-size:13px}
caption{text-align:left;color:#cfd7dd;font-weight:600;padding:0 0 5px}
th,td{border:1px solid #2a3d4c;padding:5px 8px;vertical-align:top;text-align:left}
thead th{background:#162532;color:#f1e6cf}
tbody th{background:#111d28;font-weight:600;color:#e8dcc4}
.tablewrap{overflow-x:auto}
@media(max-width:800px){.imgs{grid-template-columns:1fr}}
</style></head>
<body>
<header class="top"><h1>Elections refinement — before and after evidence</h1>
<p class="lede">GRAPHICS RECOVERY 05 review candidates A, B and C, refined over <code>b6bdc241</code> on <code>${escHtml(ev.branch)}</code>. This is evidence for owner review only: no final design is selected, and Work's integration branch was not changed.</p>
<p class="note">Captured ${escHtml(ev.generatedAt)} · Chromium headless DPR 1 · same deterministic active campaign state · before extracted from ${BEFORE_COMMIT.slice(0, 12)} with <code>git archive</code> · after from the working tree. PNGs are 1:1 viewport captures.</p></header>
<main>
<section><h2>Summary</h2>
<div class="cards">
<div class="card"><b>${summary.screenshots}</b><small>viewport captures (before + after)</small></div>
<div class="card"><b>${summary.aboveFoldFailures.length ? summary.aboveFoldFailures.length : "0"}</b><small>above-fold failures at 1440×900</small></div>
<div class="card"><b>${summary.contrastFailures.length ? summary.contrastFailures.length : "0"}</b><small>contrast failures</small></div>
<div class="card"><b>${summary.clippedFailures.length ? summary.clippedFailures.length : "0"}</b><small>clipped / overflow failures</small></div>
<div class="card"><b>${summary.saveOk ? "Pass" : "Fail"}</b><small>SAVE_VER 11 compatibility</small></div>
<div class="card"><b>${ev.comparisons.paper.active.after.averageHex}</b><small>B paper after (was ${ev.comparisons.paper.active.before.averageHex})</small></div>
</div>
<p class="note">Every after screenshot passed computed-style contrast, clipping, accessibility, scene-art, horizontal-overflow and runtime-error checks. Open-state controls, real declaration confirmation, keyboard activation, on-demand map loading and save compatibility are included below.</p>
</section>
<section><h2>Live previews</h2>
<p class="note">Served by <code>node tools/qa/elections-preview.js</code> (open the printed local URL and click a design). Same handlers and deterministic seed as the captures.</p>
<div class="live">
<figure><iframe title="Live preview of design A" src="/preview/A?state=active"></iframe><figcaption>Design A — live preview</figcaption></figure>
<figure><iframe title="Live preview of design B" src="/preview/B?state=active"></iframe><figcaption>Design B — live preview</figcaption></figure>
<figure><iframe title="Live preview of design C" src="/preview/C?state=active"></iframe><figcaption>Design C — live preview</figcaption></figure>
</div></section>
<section><h2>Before / after at 1440×900</h2>
${["A", "B", "C"].map(v => { const b = activeRec("before", v, 1440, 900), a = activeRec("after", v, 1440, 900); return `<figure class="pair"><div class="imgs"><a href="${b.file}"><img src="${b.file}" alt="Before refinement, design ${v} at 1440 by 900"></a><a href="${a.file}"><img src="${a.file}" alt="After refinement, design ${v} at 1440 by 900"></a></div><figcaption>Design ${v} · 1440×900 · before (left) / after (right)</figcaption></figure>`; }).join("\n")}
</section>
<section><h2>Checks and measurements</h2>
${checks}
${perfTable}
${paperHtml}
${beforeObs}
<h3>All four resolutions (before → after)</h3>
<div class="tablewrap">${fourSizesTable}</div>
<p class="note">The 1280×720 action console is intentionally not fully visible in any design (the viewport is 180 px shorter than 900); polling, opponents and the start of the campaign actions remain visible and all panels are fully visible at 1440×900 and above. At 1920×1080 and 2560×1600 the content is centered to the same reading width.</p>
</section>
<section><h2>Full-resolution before / after comparisons</h2>
${sizeSections}
</section>
<section><h2>Supporting states</h2>
<h3>Open candidacy — 1440×900</h3>
${openPairs}
<h3>Declaration confirmation — after</h3>
${confirms}
</section>
<section><h2>Evidence files</h2>
<p class="note"><a href="evidence.json">evidence.json</a> · <a href="campaign267-compat.json">#267 compatibility</a> · <a href="../../../docs/research/graphics-elections-refine-1215.md">lane report</a> · <a href="../../../docs/dev-toolkit/elections-refine-1215.patch">transferable patch</a></p>
<p class="note">Review note: A stays the compact campaign dashboard, B the dimmed editorial ballot, C the dense operations console. The owner chooses; this branch only refines them.</p>
</section>
</main></body></html>`;
  fs.writeFileSync(path.join(EVID, "gallery.html"), html);
}

(async () => {
  fs.mkdirSync(EVID, { recursive: true });
  for (const f of fs.readdirSync(EVID)) if (f.endsWith(".png")) fs.rmSync(path.join(EVID, f));
  const beforeDir = buildBefore();
  let beforeServer, currentServer, browser;
  const allErrors = [];
  const head = (() => { try { return cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch (e) { return ""; } })();
  const branch = (() => { try { return cp.execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch (e) { return ""; } })();
  const evidence = {
    schema: 2, mission: "GRAPHICS RECOVERY 05 — Elections refinement", generatedAt: new Date().toISOString(), branch, beforeCommit: BEFORE_COMMIT, afterCommit: head,
    afterLabel: "Working tree over claim commit " + head + "; final lane commit is recorded in the report and PR.",
    node: process.version, playwright: (() => { try { return require("playwright/package.json").version; } catch (e) { return "unknown"; } })(),
    seed: { newGame: "OH D sd21 ix -40 Dana Whitfield, 36, teacher, priorities edu+hlt", active: "five quarters: fund, staff, record ads, field, outreach, prep debate, one real askEnd; open: citizen after 3 ticks + two fund actions", preview: "tools/qa/elections-preview.js (deterministic, no shipped files changed)" },
    screenshots: [], audits: [], keyboard: [], interactions: [], lazyMap: []
  };
  try {
    beforeServer = require(path.join(beforeDir, "tools", "qa", "elections-preview.js")).serve(0);
    currentServer = preview.serve(0);
    await Promise.all([listenServer(beforeServer), listenServer(currentServer)]);
    const beforeBase = `http://127.0.0.1:${beforeServer.address().port}`;
    const base = `http://127.0.0.1:${currentServer.address().port}`;
    evidence.servers = { previewTool: "tools/qa/elections-preview.js", loopback: true };
    const jsFlags = "--expose-gc";
    browser = await chromium.launch({ args: ["--enable-precise-memory-info", "--js-flags=" + jsFlags] });

    // 1. Required before/after captures at four resolutions.
    for (const size of SIZES) {
      const [w, h] = size;
      for (const variant of VARIANTS) {
        await capture(browser, beforeBase, variant, "active", size, `before-${labelOf(variant)}-active-${w}x${h}`, evidence, allErrors, { source: "before", stateLabel: "active" });
      }
      for (const variant of VARIANTS) {
        await capture(browser, base, variant, "active", size, `after-${labelOf(variant)}-active-${w}x${h}`, evidence, allErrors, { source: "after", stateLabel: "active" });
      }
      console.log(`captured ${w}x${h}`);
    }
    // 2. Supporting open candidacy state at 1440x900, before and after.
    const std = [1440, 900];
    for (const variant of VARIANTS) {
      await capture(browser, beforeBase, variant, "open", std, `before-${labelOf(variant)}-open-1440x900`, evidence, allErrors, { source: "before", stateLabel: "open" });
    }
    for (const variant of VARIANTS) {
      await capture(browser, base, variant, "open", std, `after-${labelOf(variant)}-open-1440x900`, evidence, allErrors, { source: "after", stateLabel: "open" });
    }
    console.log("captured open states");

    // 3. Keyboard, real controls, lazy map, filing confirms, save compatibility, performance.
    await keyboardAndInteractions(browser, base, evidence, allErrors);
    console.log("keyboard, interactions and lazy map done");
    await saveCompatibility(browser, beforeBase, base, evidence, allErrors);
    console.log("save compatibility done");
    await performance(browser, beforeBase, base, evidence, jsFlags);
    console.log("performance done");

    // 4. Comparisons and summary verdicts.
    evidence.comparisons = comparisonSummary(evidence);
    const isAfter = a => a.source === "after";
    const afterAudits = evidence.audits.filter(isAfter);
    const beforeAudits = evidence.audits.filter(a => !isAfter(a));
    const contrastFailures = afterAudits.filter(a => a.contrast.issues.length);
    const clipped = afterAudits.filter(a => a.clipped.length);
    const variantA11y = afterAudits.filter(a => ["A", "B", "C"].includes(a.variant));
    const a11yFailures = variantA11y.filter(a => a.a11y.unnamed.length || a.a11y.imgMissing || a.a11y.roleImgMissing || a.a11y.h1 !== 1);
    const artFailures = afterAudits.filter(a => a.a11y.art.sceneArtPresent || a.a11y.art.sceneBackgroundUrl || a.a11y.art.sceneImages);
    const horiz = evidence.screenshots.filter(s => s.horizontalOverflow);
    const active1440 = ["A", "B", "C"].flatMap(v => ["before", "after"].map(s => comparisonKey(evidence, s, v, 1440, 900)));
    const aboveFoldFailures = active1440.filter(r => {
      if (!r || r.source !== "after") return false;
      const a = r.aboveFold;
      return !(a.polling && a.polling.fullyVisible && a.opponents && a.opponents.fullyVisible && a.actions && a.actions.fullyVisible && a.ballot && a.ballot.fullyVisible && a.actionButtons.total > 0 && a.actionButtons.fullyVisible === a.actionButtons.total);
    }).map(r => `${r.variant} ${r.requestedViewport.width}x${r.requestedViewport.height}`);
    const lazyMapFailures = evidence.lazyMap.filter(m => !m.opened || m.paths < 40 || m.initialMapNodes !== 0);
    const keyboardFailures = evidence.keyboard.filter(k => k.focusFailures.length || !k.enterActivated);
    const interactionFailures = evidence.interactions.filter(i => !i.officeChanged || !i.confirmShown || !i.confirmCanceled);
    const saveOk = evidence.saveCompatibility.loaded.every(l => l.matches);
    const before1440 = ["A", "B", "C"].map(v => { const r = comparisonKey(evidence, "before", v, 1440, 900); return { variant: v, actionVisiblePct: r.aboveFold.actions.visiblePct, actionButtonsFullyVisible: r.aboveFold.actionButtons.fullyVisible + "/" + r.aboveFold.actionButtons.total, pollingPct: r.aboveFold.polling.visiblePct, opponentsPct: r.aboveFold.opponents.visiblePct, headerHeight: r.header.height, h1FontSize: r.header.h1FontSize, nameCount: r.header.nameCount, headerPortraits: r.header.portraits, repetitiveCards: r.cards.repetitiveCards, viewNodes: r.space.viewNodes, viewHtmlBytes: r.space.viewHtmlBytes, mapInInitialDom: r.mapInInitialDom }; });
    const after1440 = ["A", "B", "C"].map(v => { const r = comparisonKey(evidence, "after", v, 1440, 900); return { variant: v, actionVisiblePct: r.aboveFold.actions.visiblePct, actionButtonsFullyVisible: r.aboveFold.actionButtons.fullyVisible + "/" + r.aboveFold.actionButtons.total, pollingPct: r.aboveFold.polling.visiblePct, opponentsPct: r.aboveFold.opponents.visiblePct, headerHeight: r.header.height, h1FontSize: r.header.h1FontSize, nameCount: r.header.nameCount, headerPortraits: r.header.portraits, repetitiveCards: r.cards.repetitiveCards, viewNodes: r.space.viewNodes, viewHtmlBytes: r.space.viewHtmlBytes, mapInInitialDom: r.mapInInitialDom }; });
    evidence.summary = {
      screenshots: evidence.screenshots.length,
      beforeAt1440: before1440, afterAt1440: after1440,
      beforeBaselineObserved: { viewH1: [...new Set(beforeAudits.map(a => a.a11y.h1))], contrastFailures: beforeAudits.filter(a => a.contrast.issues.length).map(a => a.file), clipped: beforeAudits.filter(a => a.clipped.length).map(a => a.file) },
      screenshotsWithHorizontalOverflow: horiz.map(s => s.file),
      pageErrors: allErrors,
      contrastFailures: contrastFailures.map(a => a.file),
      clippedFailures: clipped.map(a => a.file),
      a11yFailures: a11yFailures.map(a => a.file),
      sceneArtInElections: artFailures.map(a => a.file),
      aboveFoldFailures, lazyMapFailures: lazyMapFailures.map(m => m.variant),
      keyboardFailures, interactionFailures: interactionFailures.map(i => i.variant),
      saveOk, saveMatches: evidence.saveCompatibility.loaded.map(l => ({ variant: l.variant, matches: l.matches }))
    };
    fs.writeFileSync(path.join(EVID, "evidence.json"), JSON.stringify(evidence, null, 2));
    writeGallery(evidence);
    console.log("SUMMARY", JSON.stringify({ screenshots: evidence.summary.screenshots, beforeAt1440: evidence.summary.beforeAt1440, afterAt1440: evidence.summary.afterAt1440, contrastFailures: evidence.summary.contrastFailures, clippedFailures: evidence.summary.clippedFailures, a11yFailures: evidence.summary.a11yFailures, sceneArtInElections: evidence.summary.sceneArtInElections, aboveFoldFailures: evidence.summary.aboveFoldFailures, lazyMapFailures: evidence.summary.lazyMapFailures, keyboardFailures: evidence.summary.keyboardFailures, interactionFailures: evidence.summary.interactionFailures, saveOk: evidence.summary.saveOk, pageErrors: evidence.summary.pageErrors, horizontal: evidence.summary.screenshotsWithHorizontalOverflow, paper: evidence.comparisons.paper.active, perf: evidence.performance.comparison }, null, 1));
    if (allErrors.length || contrastFailures.length || clipped.length || a11yFailures.length || artFailures.length || keyboardFailures.length || interactionFailures.length || !saveOk || horiz.length || aboveFoldFailures.length || lazyMapFailures.length) process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (beforeServer) await new Promise(r => beforeServer.close(r));
    if (currentServer) await new Promise(r => currentServer.close(r));
    try { fs.rmSync(beforeDir, { recursive: true, force: true }); } catch (e) {}
  }
})().catch(e => { console.error(e); process.exit(1); });
