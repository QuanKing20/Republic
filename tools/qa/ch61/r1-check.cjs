"use strict";
// CH61-R1 focused verification: contrast states under every existing theme, real clicks and keyboard,
// four desktop sizes across dense/sparse/citizen, header containment, compact People A, axe and save parity.
// Usage: NODE_PATH=<node_modules with playwright, axe-core> node tools/qa/ch61/r1-check.cjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const CAND = path.join(ROOT, "dist", "ChamberV84Consolidated", "Game");
const BASE = path.join(ROOT, "dist", "ChamberV842", "Game");
const OUT = path.join(ROOT, "docs", "ch61");
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const THEMES = [["original", "?theme=original"], ["foundation", "?theme=foundation"], ["chamber-a", "?theme=chamber-a"], ["chamber-b", "?theme=chamber-b"]];
const FIX = {
  dense: `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`,
  sparse: `newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.en=null;G.cap=3;MN.on=0;PRO=null;tab="Office";render();`,
  citizen: `newGame({st:"OH",pt:"D",sd:42,ix:0,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});G.intro=0;G.inbox=[];G.en=null;G.off=-1;G.me.held=0;G.me.cit=1;G.run="none";G.cap=0;G.camp=null;MN.on=0;PRO=null;tab="Office";render();`
};
const url = (root, q = "") => pathToFileURL(path.join(root, "index.html")).href + q;
const out = { schema: "federalis-ch61-r1-checks/1", startedAt: new Date().toISOString(), method: "Author-collected Playwright Chromium; computed contrast on target controls; axe WCAG A/AA tags; real key events and clicks; one Windows machine.", contrast: { rows: [], failures: [] }, axe: { rows: [], failures: [] }, geometry: { rows: [], failures: [] }, keyboard: {}, compact: {}, save: {}, failures: [] };
function fail(msg) { out.failures.push(msg); }

const pageFns = `
window.__c61 = (() => {
  const parse = s => { const m = String(s).match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(",").map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  function bgOf(el) {
    const layers = []; let e = el;
    while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= .999) break; } e = e.parentElement; }
    let b = { r: 13, g: 18, b: 26 };
    for (let i = layers.length - 1; i >= 0; i--) { const c = layers[i]; b = { r: c.r * c.a + b.r * (1 - c.a), g: c.g * c.a + b.g * (1 - c.a), b: c.b * c.a + b.b * (1 - c.a) }; }
    return b;
  }
  function measure(el) {
    const cs = getComputedStyle(el), bg = bgOf(el), fg0 = parse(cs.color);
    const op = Number(cs.opacity);
    const fg = { r: fg0.r * op + bg.r * (1 - op), g: fg0.g * op + bg.g * (1 - op), b: fg0.b * op + bg.b * (1 - op) };
    return {
      tag: el.tagName, cls: typeof el.className === "string" ? el.className : "", text: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 46),
      ratio: +ratio(fg, bg).toFixed(2), fg: cs.color, bg: "rgb(" + Math.round(bg.r) + "," + Math.round(bg.g) + "," + Math.round(bg.b) + ")",
      bgImage: cs.backgroundImage && cs.backgroundImage !== "none" ? "gradient-or-image" : "none",
      outline: cs.outlineStyle !== "none" ? cs.outlineWidth : "0px", opacity: op, disabled: !!el.disabled, pressed: el.getAttribute("aria-pressed")
    };
  }
  window.__m = el => measure(el);
  window.__mx = sel => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== "none" && c.visibility !== "hidden"; }).map(measure);
  window.__hero = () => {
    const h = document.querySelector('main.view[data-screen="People"] > header.scene'); if (!h) return null;
    const cap = h.querySelector(".cap"), p = h.querySelector(".scene-heading p"), h2 = h.querySelector(".scene-heading h2");
    const r = e => e ? e.getBoundingClientRect() : null; const hr = r(h), pr = r(p), cr = r(cap), tr = r(h2);
    return { heroH: hr && +hr.height.toFixed(1), capH: cr && +cr.height.toFixed(1), pBottom: pr && +pr.bottom.toFixed(1), heroBottom: hr && +hr.bottom.toFixed(1), h2Bottom: tr && +tr.bottom.toFixed(1), contained: !!(pr && hr && pr.bottom <= hr.bottom + 1 && pr.top >= hr.top - 1 && pr.height > 8), subtitle: p ? p.textContent.trim() : null, overflow: h.scrollHeight > h.clientHeight + 1 };
  };
  return { measure, mx: window.__mx, hero: window.__hero };
})();`;

async function open(browser, q = "", w = 1440, h = 900, root = CAND) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(url(root, q)); await p.waitForTimeout(280);
  await p.addScriptTag({ content: pageFns });
  return p;
}
async function fix(p, state = "dense") { await p.evaluate(src => (0, eval)("(function(){" + src + "})()"), FIX[state]); await p.waitForTimeout(200); }
async function goTab(p, t) { await p.evaluate(x => { tab = x; PRO = null; render(); }, t); await p.waitForTimeout(380); }
async function axeRun(p) {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ content: axeSrc });
  return await p.evaluate(async () => {
    const r = await window.axe.run(document.querySelector("main.view"), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
    return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ html: n.html.slice(0, 180), summary: n.failureSummary })) }));
  });
}
async function disabledMeasure(p, sel, idx = 0) {
  await p.evaluate(([s, i]) => { const el = document.querySelectorAll(s)[i]; if (el) el.disabled = true; }, [sel, idx]);
  await p.waitForTimeout(260);
  const m = await p.evaluate(([s, i]) => { const el = document.querySelectorAll(s)[i]; return el ? __m(el) : null; }, [sel, idx]);
  await p.evaluate(([s, i]) => { const el = document.querySelectorAll(s)[i]; if (el) el.disabled = false; }, [sel, idx]);
  await p.waitForTimeout(80);
  return m;
}
function checkContrast(row, label, m, min = 4.5) {
  row.states[label] = m;
  if (!m || m.ratio < min) out.contrast.failures.push(`${row.theme} ${row.variant} ${label}: contrast ${m && m.ratio} < ${min}`);
  if (m && m.bgImage !== "none") out.contrast.failures.push(`${row.theme} ${row.variant} ${label}: unexpected background image`);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    // ---------- A. axe + explicit contrast states under every existing theme ----------
    const VARIANTS = [
      ["ch57=A", "?ch57=A", "People"], ["ch57=B", "?ch57=B", "People"], ["ch57=C", "?ch57=C", "People"],
      ["elx=1", "?elx=1", "Elections"], ["elx=2", "?elx=2", "Elections"], ["elx=3", "?elx=3", "Elections"],
      ["ofx=1", "?ofx=1", "Office"], ["ofx=2", "?ofx=2", "Office"], ["ofx=3", "?ofx=3", "Office"]
    ];
    for (const [tname, tq] of THEMES) for (const [variant, vq, tabName] of VARIANTS) {
      const p = await open(browser, vq + "&" + tq.slice(1)); await fix(p, "dense"); await goTab(p, tabName);
      const theme = await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") || "original");
      const av = await axeRun(p);
      out.axe.rows.push({ theme: tname, variant, tab: tabName, violations: av });
      if (av.length) out.axe.failures.push(`${tname} ${variant}: ${av.map(v => v.id + "x" + v.nodes.length).join(",")}`);
      if (p.errs.length) fail(`pageerror ${tname} ${variant}: ${p.errs[0]}`);
      if (tabName === "Office" || tabName === "Elections" || tabName === "People") {
        const row = { theme: tname, activeTheme: theme, variant, tab: tabName, states: {}, focus: {}, pass: true };
        if (variant === "ofx=1") {
          const sw = await p.evaluate(() => __mx(".dk-switch button"));
          if (sw.length !== 4) fail(`Office A ${tname} switch count ${sw.length}`);
          const sel = sw.filter(x => x.pressed === "true"), unsel = sw.filter(x => x.pressed === "false");
          if (sel.length !== 1 || unsel.length !== 3) fail(`Office A ${tname} aria-pressed counts selected ${sel.length} unselected ${unsel.length}`);
          checkContrast({ ...row, states: row.states }, "selected", sel[0]); checkContrast(row, "unselected", unsel[0]);
          if (sel[0] && unsel[0] && sel[0].bg === unsel[0].bg) out.contrast.failures.push(`Office A ${tname}: selected/unselected same background ${sel[0].bg}`);
          const b = p.locator(".dk-switch button").nth(1); await b.hover(); await p.waitForTimeout(260);
          checkContrast(row, "hover-unselected", await b.evaluate(el => __m(el)));
          await p.mouse.move(2, 2);
          const q = await p.evaluate(() => ({ all: __mx(".dk-q"), on: __mx(".dk-q.on") }));
          checkContrast(row, "queue-unselected", q.all.find(x => x.pressed === "false") || q.all[0]);
          checkContrast(row, "queue-selected", q.on[0]);
          const qb = p.locator(".dk-q").nth(1); if (await qb.count()) { await qb.hover(); await p.waitForTimeout(260); checkContrast(row, "queue-hover", await qb.evaluate(el => __m(el))); await p.mouse.move(2, 2); }
          // disabled state on a real DOM button (temporary DOM-only check; state is not saved or changed)
          const dis = await disabledMeasure(p, ".dk-switch button", 1);
          checkContrast(row, "disabled", dis);
          row.focus = await p.evaluate(() => { const el = document.querySelector(".dk-switch button.on"); el.focus(); const m = __m(el); return { ...m, active: document.activeElement === el }; });
        }
        if (variant === "ofx=3" || variant === "ofx=2") {
          const pw = await p.evaluate(() => __mx(".dk-powers button"));
          pw.forEach((m, i) => { const label = `power-${i}-${m.cls.includes("s") ? "secondary" : "primary"}`; const target = label; row.states[target] = m; if (m.ratio < 4.5) out.contrast.failures.push(`${tname} ${variant} ${target}: contrast ${m.ratio}`); if (m.bgImage !== "none") out.contrast.failures.push(`${tname} ${variant} ${target}: unexpected bgImage`); });
          if (pw.length) {
            const first = p.locator(".dk-powers button").first(); await first.hover(); await p.waitForTimeout(260);
            checkContrast(row, "power-hover", await first.evaluate(el => __m(el))); await p.mouse.move(2, 2);
            const dis = await disabledMeasure(p, ".dk-powers button", 0);
            checkContrast(row, "power-disabled", dis);
          }
        }
        if (variant === "elx=2") {
          const h = await p.evaluate(() => { const el = document.querySelector(".rk-ballot h2"); return { ...__m(el), color: getComputedStyle(el).color, bg: getComputedStyle(el.closest(".rk-ballot")).backgroundColor }; });
          row.states["ballot-heading"] = h;
          if (h.ratio < 4.5) out.contrast.failures.push(`${tname} elx=2 ballot heading contrast ${h.ratio}`);
        }
        if (variant === "elx=1" || variant === "elx=2" || variant === "elx=3") {
          const sw = await p.evaluate(() => __mx(".rk-switch button"));
          if (sw.length !== 4) fail(`Elections ${variant} ${tname} switch count ${sw.length}`);
          const sel = sw.filter(x => x.pressed === "true"), unsel = sw.filter(x => x.pressed === "false");
          if (sel.length !== 1 || unsel.length !== 3) fail(`Elections ${variant} ${tname} aria-pressed counts selected ${sel.length} unselected ${unsel.length}`);
          checkContrast(row, "selected", sel[0]); checkContrast(row, "unselected", unsel[0]);
          if (sel[0] && unsel[0] && sel[0].bg === unsel[0].bg) out.contrast.failures.push(`Elections ${variant} ${tname}: selected/unselected same background`);
          const b = p.locator(".rk-switch button").nth(1); await b.hover(); await p.waitForTimeout(260); checkContrast(row, "hover-unselected", await b.evaluate(el => __m(el))); await p.mouse.move(2, 2);
          const dis = await disabledMeasure(p, ".rk-switch button", 1);
          checkContrast(row, "disabled", dis);
        }
        if (tabName === "People") {
          const hero = await p.evaluate(() => __hero());
          row.hero = hero;
          if (!hero || !hero.contained || hero.overflow) out.contrast.failures.push(`${tname} ${variant} People hero not contained: ${JSON.stringify(hero)}`);
        }
        row.pass = !out.contrast.failures.some(x => x.startsWith(tname + " " + variant));
        out.contrast.rows.push(row);
      }
      await p.context().close();
    }
    // default Nation map accessibility under every theme and state (three states, one theme each + all themes dense)
    for (const [tname, tq] of THEMES) {
      const p = await open(browser, tq); await fix(p, "dense"); await goTab(p, "State");
      const av = await axeRun(p);
      out.axe.rows.push({ theme: tname, variant: "default State/Nation", tab: "State", violations: av });
      if (av.length) out.axe.failures.push(`${tname} Nation default: ${av.map(v => v.id + "x" + v.nodes.length).join(",")}`);
      const labels = await p.evaluate(() => [...document.querySelectorAll(".nation-metric-grid button")].map(b => ({ label: b.getAttribute("aria-label"), text: b.textContent.trim().replace(/\s+/g, " "), pressed: b.getAttribute("aria-pressed") })));
      out.axe.rows[out.axe.rows.length - 1].nationMetrics = labels;
      if (labels.length < 2 || labels.some(x => x.label !== null || !x.pressed)) out.axe.failures.push(`${tname} Nation metrics missing natural name/aria-pressed: ${JSON.stringify(labels)}`);
      await p.context().close();
    }

    // ---------- B. keyboard navigation (real Tab / Enter / Shift+Tab) ----------
    {
      const kb = out.keyboard = { pass: true, rows: [] };
      for (const [variant, q, tabName, btnLabel] of [["office", "?ofx=1", "Office", "B · Day sheet"], ["elections", "?elx=1", "Elections", "B · Standings sheet"]]) {
        const p = await open(browser, q); await fix(p, "dense"); await goTab(p, tabName);
        const sel = p.locator(".dk-switch button.on, .rk-switch button.on").first();
        await sel.focus();
        await p.keyboard.press("Tab"); await p.waitForTimeout(100);
        const focused = await p.evaluate(() => ({ text: document.activeElement.textContent.trim(), pressed: document.activeElement.getAttribute("aria-pressed"), outline: getComputedStyle(document.activeElement).outlineStyle + " " + getComputedStyle(document.activeElement).outlineWidth }));
        const fBefore = await p.evaluate(() => document.querySelector(".dkv,.rkv").dataset.dk || document.querySelector(".dkv,.rkv").dataset.rk);
        await p.keyboard.press("Enter"); await p.waitForTimeout(380);
        const after = await p.evaluate(t => ({ st: { elx: ST.elx, ofx: ST.ofx }, root: document.querySelector(".dkv,.rkv") ? (document.querySelector(".dkv,.rkv").dataset.dk || document.querySelector(".dkv,.rkv").dataset.rk) : null, pressed: [...document.querySelectorAll(".dk-switch button, .rk-switch button")].map(b => ({ t: b.textContent.trim(), p: b.getAttribute("aria-pressed") })) }), tabName);
        const row = { variant, focused, variantBefore: fBefore, after, expectLabel: btnLabel, pass: focused.text === btnLabel && focused.pressed === "false" && /solid/.test(focused.outline) && after.root === "2" && (variant === "office" ? after.st.elx === 0 && after.st.ofx === 2 : after.st.elx === 2 && after.st.ofx === 0) && after.pressed.filter(x => x.p === "true").length === 1 };
        if (!row.pass) { kb.pass = false; out.failures.push(`keyboard ${variant}: ${JSON.stringify(row)}`); }
        kb.rows.push(row); await p.context().close();
      }
    }

    // ---------- C. People A compact paging, portrait stability, search/filter/dossier, save parity ----------
    {
      const c = out.compact = { pass: true };
      const p = await open(browser, "?ch57=A"); await fix(p, "dense"); await goTab(p, "People");
      const before = await p.evaluate(() => ({
        stats: CH61R1.stats(), range: document.querySelector(".ch61-r1-range").textContent,
        cards: document.querySelectorAll(".ch57-card").length, note: document.querySelector('[data-ch57-dyn="note"]').textContent,
        faces: [...document.querySelectorAll(".ch57-card")].map(x => ({ id: x.dataset.person, html: x.querySelector(".ch57-cardface").innerHTML.slice(0, 160) })),
        keys: Object.keys(localStorage).sort(), state: JSON.stringify([G, R, DR])
      }));
      c.showAll = { stats: before.stats, range: before.range, note: before.note };
      if (before.stats.visible !== before.cards || before.stats.compact !== false) { c.pass = false; out.failures.push("compact default not Show all"); }
      // real keyboard: focus toggle, Enter, Tab to Next, Enter
      await p.locator("[data-ch61-compact-toggle]").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(320);
      c.afterToggle = await p.evaluate(() => ({ stats: CH61R1.stats(), range: document.querySelector(".ch61-r1-range").textContent, pressed: document.querySelector("[data-ch61-compact-toggle]").getAttribute("aria-pressed"), visible: document.querySelectorAll(".ch57-card:not([hidden])").length, hidden: document.querySelectorAll(".ch57-card[hidden]").length, note: document.querySelector('[data-ch57-dyn="note"]').textContent, keys: Object.keys(localStorage).sort(), state: JSON.stringify([G, R, DR]) }));
      if (c.afterToggle.stats.visible !== 24 || c.afterToggle.stats.page !== 1 || c.afterToggle.pressed !== "true" || c.afterToggle.hidden !== 75) { c.pass = false; out.failures.push("compact toggle failed: " + JSON.stringify(c.afterToggle)); }
      if (c.afterToggle.note !== before.note) { c.pass = false; out.failures.push("compact hid/changed initials note"); }
      if (c.afterToggle.state !== before.state || JSON.stringify(c.afterToggle.keys) !== JSON.stringify(before.keys)) { c.pass = false; out.failures.push("compact mutated state or storage"); }
      await p.keyboard.press("Tab"); await p.waitForTimeout(100);
      const focusNext = await p.evaluate(() => ({ text: document.activeElement.textContent.trim(), isNext: document.activeElement.hasAttribute("data-ch61-next") }));
      c.focusNext = focusNext;
      await p.keyboard.press("Enter"); await p.waitForTimeout(300);
      c.page2 = await p.evaluate(() => ({ stats: CH61R1.stats(), range: document.querySelector(".ch61-r1-range").textContent, visible: [...document.querySelectorAll(".ch57-card:not([hidden])")].map(x => x.dataset.person), idsAll: [...document.querySelectorAll(".ch57-card")].map(x => x.dataset.person) }));
      if (focusNext.isNext !== true || c.page2.stats.page !== 2 || c.page2.stats.visible !== 24) { c.pass = false; out.failures.push("compact keyboard Next failed: " + JSON.stringify(c.page2)); }
      // search/filter reset to page 1; all people stay in DOM; stable faces
      await p.fill("#people-search", "Quigley"); await p.waitForTimeout(500);
      c.search = await p.evaluate(() => ({ stats: CH61R1.stats(), range: document.querySelector(".ch61-r1-range").textContent }));
      if (c.search.stats.total !== 2 || c.search.stats.page !== 1 || c.search.stats.visible !== 2) { c.pass = false; out.failures.push("compact search failed: " + JSON.stringify(c.search)); }
      await p.fill("#people-search", ""); await p.waitForTimeout(450);
      await p.locator("#people-party").selectOption("D"); await p.waitForTimeout(450);
      c.filterD = await p.evaluate(() => ({ stats: CH61R1.stats(), range: document.querySelector(".ch61-r1-range").textContent }));
      if (c.filterD.stats.total < 20 || c.filterD.stats.page !== 1 || c.filterD.stats.visible > 24) { c.pass = false; out.failures.push("compact filter D failed: " + JSON.stringify(c.filterD)); }
      await p.locator("#people-party").selectOption("all"); await p.waitForTimeout(450);
      // open dossier on page 2 (hidden-independent click) and verify real drawer/dossier evidence, page kept
      await p.locator("[data-ch61-next]").click(); await p.waitForTimeout(300);
      const card = p.locator(".ch57-card:not([hidden])").first(); const cardId = await card.getAttribute("data-person");
      await card.click(); await p.waitForTimeout(500);
      c.dossier = await p.evaluate(id => ({ drawer: !!document.querySelector("#app > .drawer, .ch57-dossierbody .drawer"), hasDossierBody: (document.querySelector(".ch57-dossierbody")?.textContent || "").trim().length > 50, page: CH61R1.stats().page, selected: PRO, cardId: id }), cardId);
      if (!c.dossier.drawer || !c.dossier.hasDossierBody || c.dossier.page !== 2) { c.pass = false; out.failures.push("compact dossier failed: " + JSON.stringify(c.dossier)); }
      const afterFaces = await p.evaluate(() => [...document.querySelectorAll(".ch57-card")].map(x => ({ id: x.dataset.person, html: x.querySelector(".ch57-cardface").innerHTML.slice(0, 160) })));
      c.facesStable = JSON.stringify(before.faces) === JSON.stringify(afterFaces);
      if (!c.facesStable) { c.pass = false; out.failures.push("portrait allocation changed after paging"); }
      const dup = await p.evaluate(() => { const s = [...document.querySelectorAll(".ch57-card .ch57-facebox img.pt")].map(i => i.getAttribute("src")).filter(Boolean); return s.length - new Set(s).size; });
      c.duplicatePortraits = dup; if (dup !== 0) { c.pass = false; out.failures.push("duplicate portraits in compact view: " + dup); }
      // save/load parity while compact and dossier selected
      const saved = await p.evaluate(() => saveText());
      const p2 = await open(browser, "?ch57=A"); const lr = await p2.evaluate(txt => { const ok = loadText(txt); return { ok, state: JSON.stringify([G, R, DR]), compact: window.CH61R1 ? CH61R1.stats() : null, pool: PFL.length }; }, saved);
      c.saveRoundtrip = { ok: lr.ok, stateEqual: lr.state === before.state, compactAfterLoad: lr.compact, pool: lr.pool };
      if (!lr.ok || lr.state !== before.state || lr.pool !== 100) { c.pass = false; out.failures.push("compact save/load parity failed"); }
      await p2.close(); await p.context().close();
      // old base save loads in candidate with variants on
      const pb = await open(browser, "", 1440, 900, BASE); await fix(pb, "dense"); await goTab(pb, "People");
      const baseSave = await pb.evaluate(() => saveText()), baseState = await pb.evaluate(() => JSON.stringify([G, R, DR])); await pb.context().close();
      const pc = await open(browser, "?ch57=A&elx=1&ofx=1"); await fix(pc, "dense");
      const candLoad = await pc.evaluate(txt => { const ok = loadText(txt); return { ok, state: JSON.stringify([G, R, DR]) }; }, baseSave);
      c.baseSaveLoadsInCandidate = { ok: candLoad.ok, exactState: candLoad.state === baseState };
      if (!candLoad.ok || candLoad.state !== baseState) { c.pass = false; out.failures.push("base V8.4.2 save failed in R1 candidate"); }
      await pc.context().close();
    }

    // ---------- D. four desktop sizes, dense/sparse/citizen geometry + header containment for affected screens ----------
    {
      const plan = [
        ["People-A", "?ch57=A", "People", true], ["People-B", "?ch57=B", "People", true], ["People-C", "?ch57=C", "People", true],
        ["Elections-B", "?elx=2", "Elections", false], ["Office-A", "?ofx=1", "Office", false], ["Office-C", "?ofx=3", "Office", false], ["Nation-default", "", "State", false]
      ];
      for (const [w, h] of SIZES) for (const state of ["dense", "sparse", "citizen"]) for (const [name, q, tabName, people] of plan) {
        const p = await open(browser, q, w, h); await fix(p, state); await goTab(p, tabName);
        const g = await p.evaluate(() => {
          const m = document.querySelector("main.view"); const clipped = [];
          if (m) for (const el of m.querySelectorAll("button,a[href],input,select,summary,textarea")) { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue; if (el.closest("details") && !el.closest("details").open) continue; if (r.right > innerWidth + 1 || r.left < -1) clipped.push((el.getAttribute("aria-label") || el.textContent || el.id || el.tagName).trim().slice(0, 40)); }
          return { screen: m && m.dataset.screen, docOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), mainOverflow: m ? Math.max(0, m.scrollWidth - m.clientWidth) : null, mainScrollHeight: m ? m.scrollHeight : null, clipped: clipped.length, clippedSample: clipped.slice(0, 3), hero: (typeof __hero === "function" && m && m.dataset.screen === "People") ? __hero() : null, compact: document.querySelector(".ch61-r1-compact") ? { stats: window.CH61R1 ? CH61R1.stats() : null, range: document.querySelector(".ch61-r1-range")?.textContent } : null };
        });
        const row = { size: `${w}x${h}`, state, name, query: q, ...g, errors: p.errs.length };
        if (g.docOverflow > 1 || g.mainOverflow > 1) out.geometry.failures.push(`${state} ${name} ${w}x${h}: overflow`);
        if (g.clipped) out.geometry.failures.push(`${state} ${name} ${w}x${h}: ${g.clipped} clipped controls`);
        if (row.errors) out.geometry.failures.push(`${state} ${name} ${w}x${h}: pageerror ${p.errs[0]}`);
        if (people && (!g.hero || !g.hero.contained || g.hero.overflow)) out.geometry.failures.push(`${state} ${name} ${w}x${h}: hero not contained ${JSON.stringify(g.hero)}`);
        out.geometry.rows.push(row);
        await p.context().close();
      }
    }
    if (out.contrast.failures.length) fail("contrast failures: " + out.contrast.failures.length);
    if (out.axe.failures.length) fail("axe failures: " + out.axe.failures.length);
    if (out.geometry.failures.length) fail("geometry failures: " + out.geometry.failures.length);
    out.pass = out.failures.length === 0;
    out.endedAt = new Date().toISOString();
    fs.writeFileSync(path.join(OUT, "r1-checks.json"), JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ pass: out.pass, contrastRows: out.contrast.rows.length, contrastFailures: out.contrast.failures.length, axeRows: out.axe.rows.length, axeFailures: out.axe.failures.length, geometryRows: out.geometry.rows.length, geometryFailures: out.geometry.failures.length, keyboard: out.keyboard.pass, compact: out.compact.pass, save: out.compact.baseSaveLoadsInCandidate, failures: out.failures.slice(0, 8) }, null, 2));
    if (!out.pass) process.exitCode = 1;
  } catch (e) { console.error(e.stack || e); process.exitCode = 1; }
  finally { await browser.close(); fs.writeFileSync(path.join(OUT, "r1-checks.json"), JSON.stringify(out, null, 2) + "\n"); }
})();
