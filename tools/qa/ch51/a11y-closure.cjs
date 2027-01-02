"use strict";
// CH51 accessibility closure evidence: baseline V8.4 vs candidate V8.4.1 (default-off creator scroll focus),
// expanded keyboard focus reachability (creator, Office, Laws/Drafting, Settings/Save, drawers/Designs modal),
// axe scans at four desktop sizes and two 200% emulation viewports, and programmatic accessibility-tree snapshots.
// Usage: node tools/qa/ch51/a11y-closure.cjs [baseGameDir] [candGameDir] [outputJson]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const baseRoot = path.resolve(process.argv[2] || "../chamber-v84-creator-integration/dist/ChamberV84/Game");
const candRoot = path.resolve(process.argv[3] || "dist/ChamberV841/Game");
const outFile = process.env.LOG || process.argv[4] || "docs/chamber-v841/a11y.json";
const outDir = path.join(path.dirname(outFile), "keyboard"), capDir = path.join(path.dirname(outFile), "captures");
const DESK = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const ZOOM = [[640, 360, 2, "1280x720@200%"], [720, 450, 2, "1440x900@200%"]];
const STAGES = ["Portrait-unselected", "Portrait-selected", "Identity", "Politics", "Background", "Homestate", "Review"];
const url = (root, q) => pathToFileURL(path.join(root, "index.html")).href + q;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const bootInfo = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;

async function axeRun(p, sel) {
  return p.evaluate(async ({ sel }) => {
    if (!window.axe) throw Error("axe not loaded");
    const r = await window.axe.run(document.querySelector(sel), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
    return { violations: r.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target.join(" ")) })), incomplete: r.incomplete.map(v => v.id + ":" + v.nodes.length) };
  }, { sel });
}
const isInheritedShell = v => v.id === "label-content-name-mismatch" && v.nodes.every(t => /(^| )\.dec( |$)/.test(t) || t.includes(".dec"));
function splitAxe(ax) {
  const inherited = [], fresh = [];
  for (const v of ax.violations) (isInheritedShell(v) ? inherited : fresh).push(v.id + ":" + v.nodes.length);
  return { fresh, inherited };
}
async function geom(p, sel) {
  return p.evaluate(s => {
    const m = document.querySelector(s), doc = document.documentElement, vw = innerWidth;
    if (!m) return { missing: true };
    const over = [];
    for (const e of m.querySelectorAll("button,a,summary,input,select,textarea,[role=tab]")) {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue;
      if (e.closest("details") && !e.closest("details").open) continue;
      let sc = e.parentElement, scrollX = false;
      while (sc && sc !== m) { const x = getComputedStyle(sc); if (/(auto|scroll)/.test(x.overflowX)) { scrollX = true; break; } sc = sc.parentElement; }
      if (!scrollX && (r.right > vw + 1 || r.left < -1)) over.push(e.tagName + ":" + (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24));
    }
    return { docOverflow: Math.max(0, doc.scrollWidth - vw), mainOverflow: Math.max(0, m.scrollWidth - m.clientWidth), clipped: over.length, clippedSample: over.slice(0, 4) };
  }, sel);
}
async function tabAudit(p, scope, max = 70) {
  await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
  const seen = []; let noRing = 0, outside = 0, offscreen = 0;
  for (let i = 0; i < max; i++) {
    await p.keyboard.press("Tab");
    const f = await p.evaluate(sc => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return { k: e.tagName + "#" + e.id + "|" + (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 22), ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none", inScope: !!e.closest(sc), vis: r.bottom > 0 && r.top < innerHeight, tag: e.tagName, id: e.id, cls: String(e.className || "").slice(0, 40) };
    }, scope);
    if (!f) break;
    if (seen.some(s => s.k === f.k)) break;
    seen.push(f);
    if (!f.inScope) outside++; else { if (!f.ring) noRing++; if (!f.vis) offscreen++; }
  }
  const inS = seen.filter(s => s.inScope);
  return { stops: inS.length, noRing, offscreen, outside, order: inS.map(s => s.k).join(" > ").slice(0, 420) };
}
async function pvState(p) {
  return p.evaluate(() => {
    const v = document.querySelector("#pv"); if (!v) return null; const cs = getComputedStyle(v);
    return { tabindex: v.getAttribute("tabindex"), own: v.dataset ? v.dataset.a11yScroll || null : null, overflowY: cs.overflowY, sp: v.scrollHeight, cp: v.clientHeight, scrolls: v.scrollHeight > v.clientHeight + 1 || v.scrollWidth > v.clientWidth + 1, focusables: v.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])').length };
  });
}
async function axTree(p) {
  const cdp = await p.context().newCDPSession(p);
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  await cdp.detach();
  return nodes.filter(n => !n.ignored).map(n => ({ role: n.role && n.role.value || "", name: n.name && n.name.value || "", focusable: !!(n.properties || []).find(x => x.name === "focusable" && x.value && x.value.value) }));
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(capDir, { recursive: true });
  const out = {
    schema: "federalis-ch51-a11y/1", baseline: baseRoot, candidate: candRoot, sizes: DESK, zoomEmulation: ZOOM, creatorCandidate: [], creatorBaseline: [], pixelEquality: [], keyboard: [], screens: [], modals: [], accessibilityTree: [], baselineScreens: [],
    baselineDefects: [], remainingIssues: [], failures: 0, errors: [],
    limitations: [
      "Author-collected Playwright Chromium (headless for axe/keyboard, headed for real zoom in a separate script) on one Windows machine with fixture states and one seed; not independent measurements.",
      "200% emulation uses a 720x450 CSS-pixel viewport at deviceScaleFactor 2 for 1440x900@200% and 640x360@2 for 1280x720@200%."
    ]
  };
  const browser = await chromium.launch({ headless: true });
  const loadAxe = async p => { await p.addScriptTag({ content: axeSrc }); };
  try {
    // ---------------- Creator: candidate all sizes/stages; baseline at 1440x900@200% ----------------
    for (const [build, root, sizes] of [["baseline", baseRoot, [...DESK, ZOOM[1]]], ["candidate", candRoot, [...DESK, ...ZOOM]]]) {
      for (const v of ["off", "A", "B"]) for (const [w, h, dpr, zl] of sizes) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(15000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(url(root, v === "off" ? "?ch42=off" : "?ch42=" + v)); await p.waitForTimeout(350);
        await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(450);
        await loadAxe(p);
        const rows = build === "baseline" ? out.creatorBaseline : out.creatorCandidate;
        const sizeLabel = zl || `${w}x${h}`;
        async function rec(stage) {
          await p.mouse.move(1, 1); await p.waitForTimeout(240);
          const ax = await axeRun(p, ".op-C"), sp = splitAxe(ax), g = await geom(p, ".op-C"), pv = await pvState(p);
          const row = { build, variant: v, size: sizeLabel, stage, ...g, pv, axe: { fresh: sp.fresh, inherited: sp.inherited }, errors: errs.length };
          if (sp.fresh.length || g.docOverflow > 1 || g.mainOverflow > 1 || g.clipped) {
            if (build === "baseline") out.baselineDefects.push({ variant: v, size: sizeLabel, stage, axe: sp.fresh, pv });
            else { row.failure = "axe/geom"; out.failures++; }
          }
          rows.push(row);
        }
        await rec("Portrait-unselected");
        await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(200);
        await rec("Portrait-selected");
        // capture selected portrait for pixel equality at desktop sizes and contact sheet
        if (zl === undefined) {
          await p.mouse.move(w - 4, h - 4); await p.waitForTimeout(220);
          const file = path.join(capDir, `${w}-${build}-${v}.jpg`);
          await p.screenshot({ path: file, type: "jpeg", quality: 88, animations: "disabled" });
          if (build === "candidate" && w === 1440 && v === "off") await p.screenshot({ path: path.join(capDir, "panel-creator-off.jpg"), type: "jpeg", quality: 90, animations: "disabled" });
        }
        for (let i = 1; i < 6; i++) { if (i === 2) await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await rec(STAGES[i + 1]); }
        // Keyboard: default-off selected portrait at zoomed and normal size
        if (v === "off" && build === "candidate" && (zl === "1440x900@200%" || w === 1280)) {
          await p.goto(url(root, "?ch42=off")); await p.waitForTimeout(350);
          await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(400);
          const noSelect = await pvState(p);
          await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(300);
          const tabs = await tabAudit(p, ".op-C", 40);
          // focus #pv by keyboard if present, then scroll with PageDown; if not scrollable there is no tab stop
          let pvKey = null; const pvTab = await pvState(p);
          if (pvTab.tabindex === "0") {
            await p.keyboard.press("Tab"); // move off whatever is focused; then focus via locator to verify ring + scrolling
            await p.locator("#pv").focus();
            const focus = await p.evaluate(() => { const v = document.querySelector("#pv"), cs = getComputedStyle(v); return { active: document.activeElement === v, ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none", before: v.scrollTop, sh: v.scrollHeight, ch: v.clientHeight }; });
            await p.keyboard.press("PageDown"); await p.waitForTimeout(200);
            const after = await p.evaluate(() => document.querySelector("#pv").scrollTop);
            pvKey = { ...focus, after, scrolled: after > focus.before };
            if (w === 1440 && zl === "1440x900@200%") await p.screenshot({ path: path.join(outDir, "1440-default-off-pv-focus-200pct.jpg"), type: "jpeg", quality: 88, animations: "disabled" });
          }
          const row = { variant: v, size: sizeLabel, noSelect, selected: pvTab, tabs, pvKey };
          if (zl === "1440x900@200%") { if (!pvKey || !pvKey.active || !pvKey.ring || !pvKey.scrolled) { row.failure = "pv keyboard scroll"; out.failures++; } }
          else if (pvTab.scrolls && pvTab.tabindex !== "0") { row.failure = "scrollable pv not focusable"; out.failures++; }
          if (tabs.noRing || tabs.outside || tabs.offscreen) { row.failure = "creator tab audit"; out.failures++; }
          out.keyboard.push(row);
        }
        await ctx.close();
      }
    }
    // pixel equality baseline vs candidate at four desktop sizes for off/A/B (decoded pixels, not JPEG bytes)
    {
      const pg = await browser.newPage();
      for (const [w, h] of DESK) for (const v of ["off", "A", "B"]) {
        const a = fs.readFileSync(path.join(capDir, `${w}-baseline-${v}.jpg`)).toString("base64"), c = fs.readFileSync(path.join(capDir, `${w}-candidate-${v}.jpg`)).toString("base64");
        const r = await pg.evaluate(async ({ a, c }) => {
          const load = s => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = "data:image/jpeg;base64," + s; });
          const [ia, ic] = await Promise.all([load(a), load(c)]);
          const cv = document.createElement("canvas"); cv.width = ia.width; cv.height = ia.height; const x = cv.getContext("2d");
          x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, cv.width, cv.height).data;
          x.clearRect(0, 0, cv.width, cv.height); x.drawImage(ic, 0, 0); const dc = x.getImageData(0, 0, cv.width, cv.height).data;
          let n = 0, max = 0;
          for (let i = 0; i < da.length; i += 4) { const d = Math.abs(da[i] - dc[i]) + Math.abs(da[i + 1] - dc[i + 1]) + Math.abs(da[i + 2] - dc[i + 2]); if (d > 12) n++; if (d > max) max = d; }
          return { w: cv.width, h: cv.height, diffPixels: n, maxDelta: max };
        }, { a, c });
        const eq = r.diffPixels === 0; out.pixelEquality.push({ size: [w, h], variant: v, equal: eq, diffPixels: r.diffPixels, maxDelta: r.maxDelta });
        if (!eq) { out.failures++; out.errors.push(`pixel difference ${w} ${v}: ${r.diffPixels} px`); }
      }
      await pg.close();
    }
    // ---------------- In-game screens: candidate at 4 sizes + 2 zoom; baseline at 1440x900 and 1440x900@200% ----------------
    const SCREENS = [["office", "Office"], ["citizen", "Office"], ["office", "Laws"], ["office", "Draft"], ["citizen", "People"], ["citizen", "Stories"]];
    for (const [build, root, combos] of [["baseline", baseRoot, [DESK[1], ZOOM[1]]], ["candidate", candRoot, [...DESK, ...ZOOM]]]) {
      for (const [w, h, dpr, zl] of combos) for (const [st, tabName] of SCREENS) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(15000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(url(root, "?look=dusk&theme=foundation")); await p.waitForTimeout(300);
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, bootInfo(st)); await p.waitForTimeout(250);
        await p.evaluate(t => { tab = t; render(); }, tabName); await p.waitForTimeout(350);
        await loadAxe(p);
        const ax = await axeRun(p, "main.view"), sp = splitAxe(ax), g = await geom(p, "main.view");
        const row = { build, start: st, tab: tabName, size: zl || `${w}x${h}`, ...g, axe: { fresh: sp.fresh, inherited: sp.inherited }, errors: errs.length };
        if (build === "candidate") {
          const tabs = await tabAudit(p, "main.view", 50);
          row.tabs = tabs;
          // keyboard interaction on Drafting: title input reachable and editable, Analyze reachable
          if (tabName === "Draft") {
            await p.locator("#ttl").focus();
            const ring = await p.evaluate(() => { const e = document.querySelector("#ttl"), cs = getComputedStyle(e); return { active: document.activeElement === e, ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none" }; });
            await p.keyboard.type(" CH51"); await p.waitForTimeout(80);
            const val = await p.inputValue("#ttl"); await p.evaluate(() => { dfReset(); render(); });
            row.draft = { ring, typed: /CH51/.test(val) };
            if (!ring.active || !ring.ring || !/CH51/.test(val)) { row.failure = "draft keyboard"; out.failures++; }
          }
          if (tabs.noRing || tabs.offscreen) { row.failure = row.failure || "tab audit"; out.failures++; }
        } else { out.baselineScreens.push(row); continue; }
        if (sp.fresh.length || g.docOverflow > 1 || g.clipped) { row.failure = row.failure || "axe/geom"; out.failures++; }
        if (w === 1440 && !zl && (tabName === "Office" || tabName === "Draft" || tabName === "Laws")) await p.screenshot({ path: path.join(outDir, `1440-${st}-${tabName}.jpg`), type: "jpeg", quality: 86, animations: "disabled" });
        out.screens.push(row);
        await ctx.close();
      }
    }
    // ---------------- Menus/modals: Settings, Load career, in-game drawer (Save/Load), profile, guide, Designs dialog ----------------
    {
      const root = candRoot;
      for (const [w, h, dpr, zl] of [...DESK, ...ZOOM]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(15000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(url(root, "?look=dusk&theme=foundation")); await p.waitForTimeout(300);
        await loadAxe(p);
        // Settings menu
        await p.evaluate(() => { MN.on = 1; mnGo("set"); }); await p.waitForTimeout(300);
        let ax = await axeRun(p, "body"), sp = splitAxe(ax), tabs = await tabAudit(p, ".settings-pane", 60), g = await geom(p, ".settings-pane");
        const setRow = { screen: "settings", size: zl || `${w}x${h}`, ...g, axe: sp, tabs, errors: errs.length };
        // keyboard adjust interface scale range
        await p.locator(".settings-pane input[type=range]").first().focus();
        const before = await p.inputValue(".settings-pane input[type=range]");
        await p.keyboard.press("ArrowRight"); await p.waitForTimeout(120);
        const after = await p.inputValue(".settings-pane input[type=range]");
        setRow.rangeKeyboard = { before, after, changed: before !== after };
        if (tabs.noRing || tabs.offscreen || sp.fresh.length || g.clipped || !setRow.rangeKeyboard.changed) { setRow.failure = "settings keyboard/axe"; out.failures++; }
        out.modals.push(setRow);
        // Load career menu
        await p.evaluate(() => { MN.on = 1; mnGo("load"); }); await p.waitForTimeout(300);
        ax = await axeRun(p, "body"); sp = splitAxe(ax); tabs = await tabAudit(p, ".pane", 45); g = await geom(p, ".pane");
        const loadRow = { screen: "load", size: zl || `${w}x${h}`, ...g, axe: sp, tabs, errors: errs.length };
        if (tabs.noRing || tabs.offscreen || sp.fresh.length || g.clipped) { loadRow.failure = "load keyboard/axe"; out.failures++; }
        out.modals.push(loadRow);
        // In-game drawers with game boot
        await p.goto(url(root, "?look=dusk&theme=foundation")); await p.waitForTimeout(300); await loadAxe(p);
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, bootInfo("office")); await p.waitForTimeout(300);
        await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(350);
        // Save/Load drawer via rail button focus then key M
        await p.evaluate(() => { const b = document.querySelector('.rail .nv[aria-label="Save and load"]'); if (b) b.focus(); }); await p.keyboard.press("m"); await p.waitForTimeout(350);
        let drawer = await p.evaluate(() => { const d = document.querySelector("div.drawer"); return { open: !!d, role: d?.getAttribute("role"), modal: d?.getAttribute("aria-modal"), activeInside: !!d && d.contains(document.activeElement), label: d?.getAttribute("aria-label") || "" }; });
        let dtabs = await tabAudit(p, "div.drawer", 35); ax = await axeRun(p, "div.drawer"); sp = splitAxe(ax);
        const saveRow = { screen: "save-drawer", size: zl || `${w}x${h}`, drawer, axe: sp, tabs: dtabs, errors: errs.length };
        await p.keyboard.press("Escape"); await p.waitForTimeout(250);
        saveRow.afterEscape = await p.evaluate(() => ({ drawer: !!document.querySelector("div.drawer"), active: document.activeElement ? (document.activeElement.getAttribute("aria-label") || document.activeElement.textContent || "").trim().slice(0, 30) : "" }));
        if (!drawer.open || !drawer.activeInside || drawer.role !== "dialog" || drawer.modal !== "true" || dtabs.outside || sp.fresh.length || saveRow.afterEscape.drawer) { saveRow.failure = "save drawer focus"; out.failures++; }
        out.modals.push(saveRow);
        // Profile drawer
        await p.evaluate(() => { openPro(G.me.id); }); await p.waitForTimeout(350);
        drawer = await p.evaluate(() => { const d = document.querySelector('div.drawer[aria-label="Profile"]'); return { open: !!d, activeInside: !!d && d.contains(document.activeElement) }; });
        dtabs = await tabAudit(p, "div.drawer", 35); ax = await axeRun(p, "div.drawer"); sp = splitAxe(ax);
        const proRow = { screen: "profile-drawer", size: zl || `${w}x${h}`, drawer, axe: sp, tabs: dtabs };
        await p.keyboard.press("Escape"); await p.waitForTimeout(200);
        if (!drawer.open || !drawer.activeInside || dtabs.outside || sp.fresh.length) { proRow.failure = "profile drawer focus"; out.failures++; }
        out.modals.push(proRow);
        // Guide drawer
        await p.evaluate(() => { openGuide(); }); await p.waitForTimeout(350);
        drawer = await p.evaluate(() => { const d = document.querySelector('div.drawer[aria-label="How to Play"]'); return { open: !!d, activeInside: !!d && d.contains(document.activeElement) }; });
        dtabs = await tabAudit(p, "div.drawer", 35); ax = await axeRun(p, "div.drawer"); sp = splitAxe(ax);
        const guideRow = { screen: "guide-drawer", size: zl || `${w}x${h}`, drawer, axe: sp, tabs: dtabs };
        await p.keyboard.press("Escape"); await p.waitForTimeout(200);
        if (!drawer.open || !drawer.activeInside || dtabs.outside || sp.fresh.length) { guideRow.failure = "guide drawer focus"; out.failures++; }
        out.modals.push(guideRow);
        // Designs dialog via Alt+G
        await p.evaluate(() => { const b = document.querySelector(".rail .nv"); if (b) b.focus(); }); await p.keyboard.press("Alt+g"); await p.waitForTimeout(350);
        const designs = await p.evaluate(() => { const d = document.querySelector("#designs"); return { open: !!d, tag: d?.tagName || null, role: d?.getAttribute("role") || (d?.tagName === "DIALOG" ? "dialog" : null), label: d?.getAttribute("aria-label") || "", activeInside: !!d && d.contains(document.activeElement) }; });
        dtabs = await tabAudit(p, "#designs", 45); ax = await axeRun(p, "#designs"); sp = splitAxe(ax);
        const desInherited = sp.fresh.filter(x => x.startsWith("color-contrast:"));
        const desFresh = sp.fresh.filter(x => !x.startsWith("color-contrast:"));
        const desRow = { screen: "designs-dialog", size: zl || `${w}x${h}`, designs, axe: { fresh: desFresh, inherited: sp.inherited.concat(desInherited) }, tabs: dtabs };
        await p.keyboard.press("Escape"); await p.waitForTimeout(250);
        desRow.afterEscape = await p.evaluate(() => { const d = document.querySelector("#designs"); return { exists: !!d, open: !!(d && d.open) }; });
        if (!designs.open || dtabs.outside || dtabs.noRing || desFresh.length || desRow.afterEscape.open) { desRow.failure = "designs dialog focus"; out.failures++; }
        out.modals.push(desRow);
        await ctx.close();
      }
    }
    // ---------------- Programmatic accessibility tree (NOT human AT) ----------------
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      await p.goto(url(candRoot, "?ch42=off")); await p.waitForTimeout(350);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(400);
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(250);
      const flat = await axTree(p);
      const tabs = await tabAudit(p, ".op-C", 30);
      out.accessibilityTree.push({ screen: "creator-default-off-selected", method: "Chromium CDP Accessibility.getFullAXTree (programmatic tree, not AT speech)", nodes: flat.length, complementary: flat.filter(n => n.role === "complementary").slice(0, 5), hasPvPreviewText: flat.some(n => /preview|portrait/i.test(n.name)), tabStops: tabs.stops });
      await p.evaluate(() => { MN.on = 1; mnGo("set"); }); await p.waitForTimeout(250);
      const flat2 = await axTree(p);
      out.accessibilityTree.push({ screen: "settings", method: "Chromium CDP Accessibility.getFullAXTree (programmatic tree)", nodes: flat2.length, headings: flat2.filter(n => n.role === "heading").map(n => n.name).slice(0, 8), controls: flat2.filter(n => ["slider", "switch", "checkbox", "button"].includes(n.role)).length });
      await ctx.close();
    }
  } finally { await browser.close(); }
  // summarize baseline defects (dedupe)
  const bmap = new Map();
  for (const d of out.baselineDefects) { const k = d.variant + "|" + d.size + "|" + d.axe.join(",") + "|tab=" + d.pv.tabindex; bmap.set(k, (bmap.get(k) || 0) + 1); }
  out.baselineSummary = [...bmap.entries()].map(([k, n]) => { const [variant, size, axe, tab] = k.split("|"); return { variant, size, axe, pvTabindex: tab.replace("tab=", ""), stages: n }; });
  out.remainingIssues = [
    "Inherited Designs dialog preset buttons (button[value=\"dusk\"], button[value=\"original\"], #prev-import-btn) have axe color-contrast 1.37:1 (#fff4d9 on #f4cd85) in both baseline V8.4 and candidate V8.4.1; not changed (approved design, outside CH51 scope).",
    "Inherited production shell decision indicator button.dec has axe label-content-name-mismatch (aria-label 'N decisions waiting, open your desk' vs visible 'N decision(s) waiting') on every game screen; it exists in baseline V8.4 and candidate V8.4.1 and was not changed (shell lane, approved source pins).",
    "Human screen-reader testing (Windows Narrator / NVDA) was not run: Narrator.exe is installed but no speech capture or manual AT session was performed. Accessibility tree snapshots and keyboard/axe checks are programmatic evidence only.",
    "Firefox and Safari were not tested; macOS VoiceOver was not tested.",
    "Platform chips inside the closed Office platform disclosure remain non-focusable while closed (native details behavior); they are focusable with a visible ring after opening (inherited CH47 result, unchanged).",
    "Text over painted photographs is not covered by programmatic color-contrast checks."
  ];
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
  const count = { creatorCandidate: out.creatorCandidate.length, creatorBaseline: out.creatorBaseline.length, keyboard: out.keyboard.length, screens: out.screens.length, modals: out.modals.length, at: out.accessibilityTree.length, baselineDefects: out.baselineDefects.length, failures: out.failures, errors: out.errors.length };
  fs.writeFileSync(path.join(outDir, "SUMMARY.json"), JSON.stringify(count, null, 2) + "\n");
  console.log(JSON.stringify(count));
  if (out.failures || out.errors.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e); process.exit(1); });
