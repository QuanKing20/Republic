"use strict";
// Graphical QA with Playwright (Chromium). Free, offline (file:// URL), deterministic seeds.
// It inspects what a person would meet: console errors, broken images, clipped or overflowing text, controls without names, mouse-only controls,
// keyboard order and focus visibility, tooltips, dialogs (focus, Escape, stacking), responsive layouts, and numbers on screen that contradict the game state.
// Every finding keeps a screenshot with the offending element outlined, and steps to reproduce.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../../..");
const URL = "file://" + path.join(ROOT, "index.html");
const VIEWS = { quick: [[1280, 800], [420, 860]], full: [[1440, 900], [1024, 768], [768, 1024], [420, 860]], long: [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [420, 860], [360, 640]] };
const CFG = { st: "OH", pt: "D", sd: 42, nm: "GUI Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"] };
const BAD = /\bundefined\b|\bNaN\b|\[object|\bInfinity\b|\{\{|\bnull\b|\bYes\b vote|vote yes\b|vote no\b/;

// ---------------------------------------------------------------------------------------------- in-page audit (runs in the browser)
const PAGE_AUDIT = `(() => {
  const out = [], W = innerWidth, H = innerHeight, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 };
  const sel = e => { if (e.id) return "#" + e.id; let s = e.tagName.toLowerCase(); const c = (typeof e.className === "string" ? e.className : "").trim().split(/\\s+/).filter(x => x && !/^(on|fx|sel|nw)$/.test(x)).slice(0, 2); if (c.length) s += "." + c.join("."); const p = e.parentElement; if (p && p !== document.body) { const pc = (typeof p.className === "string" ? p.className : "").trim().split(/\\s+/)[0]; s = (pc ? p.tagName.toLowerCase() + "." + pc : p.tagName.toLowerCase()) + " > " + s } return s };
  const txt = e => (e.innerText || e.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 60);
  const add = (check, e, msg, sev) => out.push({ check, sel: sel(e), text: txt(e), msg, sev: sev || "medium" });
  const inScroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true } return false };
  // 1. broken images
  document.querySelectorAll("img").forEach(i => { if (vis(i) && (!i.complete || i.naturalWidth === 0)) add("gui.image", i, "image failed to load: " + (i.getAttribute("src") || "").slice(0, 80), "high") });
  // 2. horizontal overflow of the page and elements beyond the right edge
  if (document.documentElement.scrollWidth > W + 3) { const bad = []; document.querySelectorAll("main *, #app *").forEach(e => { if (bad.length > 3 || e.closest("svg") || !vis(e)) return; const r = e.getBoundingClientRect(); if (r.right > W + 3 && !inScroller(e)) bad.push(e) }); (bad.length ? bad : [document.body]).slice(0, 3).forEach(e => add("gui.overflow-x", e, "page is wider than the window (" + document.documentElement.scrollWidth + " > " + W + ")", "high")) }
  // 3. clipped text and content hidden by overflow
  document.querySelectorAll("#app *").forEach(e => { if (!vis(e) || e.closest("svg") || e.closest("[aria-hidden=true]")) return; const s = getComputedStyle(e); if (!e.childElementCount && !(e.innerText || "").trim()) return; const hid = /(hidden|clip)/.test(s.overflowX) || /(hidden|clip)/.test(s.overflowY);
    if (hid && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 20 && !/ellipsis/.test(s.textOverflow) && (e.innerText || "").trim().length > 3) add("gui.clipped", e, "text is cut off horizontally (" + e.scrollWidth + " > " + e.clientWidth + " px)", "medium");
    if (hid && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 12 && s.display !== "inline" && !/^(HTML|BODY|MAIN)$/.test(e.tagName) && (e.innerText || "").trim().length > 3 && !e.matches(".shell,.main,.view,#app,.rail,.drawer,.gb,.gl,.scroll")) add("gui.clipped", e, "content is cut off vertically (" + e.scrollHeight + " > " + e.clientHeight + " px)", "medium");
    if (/ellipsis/.test(s.textOverflow) && e.scrollWidth > e.clientWidth + 2 && !e.getAttribute("title") && !e.getAttribute("data-t") && !e.closest("[title],[data-t]")) add("gui.truncated", e, "text is shortened with an ellipsis and nothing reveals the full text", "low") });
  // 4. controls: accessible names, mouse-only controls, small targets
  const name = e => (e.getAttribute("aria-label") || e.getAttribute("title") || (e.getAttribute("aria-labelledby") && (document.getElementById(e.getAttribute("aria-labelledby")) || {}).textContent) || e.innerText || e.value || (e.querySelector("img[alt]") || {}).alt || (e.id && (document.querySelector('label[for="' + e.id + '"]') || {}).textContent) || (e.closest("label") || {}).textContent || e.getAttribute("placeholder") || "").trim();
  document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=radio], [role=checkbox]").forEach(e => { if (vis(e) && !name(e) && !e.closest("svg")) add("gui.no-name", e, "control has no accessible name (screen readers read nothing)", "medium") });
  document.querySelectorAll("[onclick]").forEach(e => { if (!vis(e) || /^(BUTTON|A|INPUT|SELECT|SUMMARY|TEXTAREA|LABEL)$/.test(e.tagName) || e.hasAttribute("tabindex") || /button|link|tab|radio|checkbox|menuitem/.test(e.getAttribute("role") || "") || e.closest("button,a,[tabindex]") || e.classList.contains("scrim")) return; add("gui.mouse-only", e, "clickable element cannot be reached or used with the keyboard (no tabindex or role)", "medium") });
  if (W <= 500) { let n = 0; document.querySelectorAll("button, a[href], select, input:not([type=hidden])").forEach(e => { if (!vis(e) || n > 2) return; const r = e.getBoundingClientRect(); if ((r.height < 28 || r.width < 28) && txt(e).length < 2 && !e.closest("svg")) { n++; add("gui.small-target", e, "touch target is " + Math.round(r.width) + "x" + Math.round(r.height) + " px (aim for 32 or more)", "low") } }) }
  // 5. duplicate ids, document basics
  const ids = {}; document.querySelectorAll("[id]").forEach(e => { (ids[e.id] = ids[e.id] || []).push(e) }); let svgDup = 0, svgEx = null; Object.keys(ids).forEach(k => { const l = ids[k]; if (l.length < 2) return; if (l.every(e => e.closest("svg"))) { svgDup++; svgEx = svgEx || l[0]; return } add("gui.duplicate-id", l[0], "id \\"" + k + "\\" is used " + l.length + " times (breaks labels and scripts)", "medium") });
  if (svgDup) add("gui.duplicate-id", svgEx.closest("svg") || svgEx, svgDup + " gradient/clip ids inside portrait or chart SVGs appear more than once on this screen (the same person drawn twice shares ids)", "low");
  if (!document.documentElement.lang) add("gui.document", document.documentElement, "<html> has no lang attribute", "low"); if (!document.title) add("gui.document", document.documentElement, "page has no title", "low");
  // 6. placeholder text and misleading numbers
  const main = document.getElementById("app"); if (main) { const lines = (main.innerText || "").split("\\n"); for (const l of lines) { const m = l.match(BAD_RE); if (m) { add("gui.placeholder-text", main, "visible text contains a placeholder: \\"" + l.trim().slice(0, 100) + "\\"", "high"); break } } }
  // 7. tiny text
  let tiny = 0; document.querySelectorAll("#app p, #app li, #app td, #app span, #app small, #app button").forEach(e => { if (tiny > 1 || !vis(e) || !(e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 6))) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 10.5) { tiny++; add("gui.tiny-text", e, "font size is " + fs + " px", "low") } });
  return out })()`.replace("BAD_RE", BAD.toString());

const STATE_AUDIT = `(() => { const o = []; if (typeof G === "undefined" || !G || !document.querySelector(".chips")) return o; try { const T = (document.querySelector(".chips") || {}).innerText || ""; const num = re => { const m = T.replace(/\\s+/g, " ").match(re); return m ? +m[1] : null };
  const funds = num(/Campaign Funds \\$(-?\\d+)k/), bud = num(/Office Budget \\$(-?\\d+)k/), stf = num(/Staff (\\d+)/), slots = num(/(\\d+) of \\d+ open/);
  if (funds !== null && Math.abs(funds - Math.round(G.cash)) > 1) o.push("top bar says funds $" + funds + "k but the game has " + G.cash.toFixed(1)); if (bud !== null && Math.abs(bud - Math.round(G.bud || 0)) > 1) o.push("top bar says budget $" + bud + "k but the game has " + (G.bud || 0).toFixed(1)); if (stf !== null && stf !== (G.stf || 0)) o.push("top bar says " + stf + " staff but the game has " + G.stf); if (slots !== null && slots !== G.cap) o.push("top bar says " + slots + " open slots but the game has " + G.cap);
  const bar = (document.getElementById("bar") || {}).innerText || "", d = bar.match(/Q([1-4]) (20\\d\\d)/), want = "Q" + (G.n.q % 4 + 1) + " " + (2027 + Math.floor(G.n.q / 4)); if (d && d[0] !== want) o.push("bottom bar says " + d[0] + " but the game is in " + want);
  const sub = (document.querySelector(".who .sub") || {}).innerText || ""; const offName = (typeof OFF === "function" ? OFF() : ""); if (offName && sub && !sub.includes(offName)) o.push("header says '" + sub.split("·")[0].trim() + "' but the player's office is " + offName);
  const nb = (document.querySelector(".nv .nb") || {}).textContent; if (nb && +nb !== openI().length) o.push("Office badge says " + nb + " open items but the inbox has " + openI().length) } catch (e) { o.push("state audit threw: " + e.message) } return o })()`;

// ---------------------------------------------------------------------------------------------- runner
async function run({ mode = "quick", outDir, quiet, only, width, sd, headed } = {}) {
  const { chromium } = require("playwright");
  const shots = path.join(outDir, "screens"); fs.mkdirSync(shots, { recursive: true });
  const F = new Map(), cov = [], limits = [], log = (...a) => { if (!quiet) console.log("  gui:", ...a); };
  let shotN = 0;
  const views = width ? [[width, 900]] : VIEWS[mode] || VIEWS.quick;
  const browser = await chromium.launch({ headless: !headed, args: ["--no-sandbox"] });
  const cfg = { ...CFG, sd: sd || CFG.sd };
  const repro = (tab, w, extra) => `Open index.html at ${w}px wide. Start a career (State: Ohio, party: Democrat, seed ${cfg.sd}; console shortcut: newGame(${JSON.stringify({ st: cfg.st, pt: cfg.pt, sd: cfg.sd, nm: cfg.nm, ix: cfg.ix, start: cfg.start, se: cfg.se })})). ${tab ? `Open the "${tab}" tab. ` : ""}${extra || ""}Or run: node tools/qa/qa.js gui --tab="${tab || ""}" --width=${w} --sd=${cfg.sd} --headed`;
  async function record(page, check, d, ctx) {
    const GLOBAL = /^gui\.(no-name|mouse-only|tiny-text|small-target|duplicate-id|document|focus-ring|image|truncated)$/, key = check + "|" + (d.sel || "") + "|" + (check === "gui.focus-ring" ? "" : GLOBAL.test(check) ? (d.text || "").slice(0, 30) : ctx.tab); let f = F.get(key);
    if (f) { f.views.add(ctx.w); f.count++; return; }
    let shot = ""; if (shotN < 60) { try { shot = `screens/${String(++shotN).padStart(2, "0")}-${check.replace(/\W+/g, "-")}-${ctx.w}-${(ctx.tab || "x").replace(/\W+/g, "")}.png`; if (d.sel) await page.evaluate(([s]) => { try { const e = document.querySelector(s.includes(" > ") ? s.split(" > ").pop() : s); if (e) { e.scrollIntoView({ block: "center" }); e.style.outline = "3px solid #ff2d55"; e.style.outlineOffset = "2px" } } catch (x) { } }, [d.sel]).catch(() => { }); await page.screenshot({ path: path.join(outDir, shot) }); } catch (e) { shot = ""; } }
    F.set(key, { check, key: check + ":" + (d.sel || d.text || "").slice(0, 70) + ":" + (ctx.tab || ""), system: "interface", sev: d.sev || "medium", title: TITLES[check] || check, expect: EXPECT[check] || "", actual: `[${ctx.tab || "screen"} @ ${ctx.w}px] ${d.msg}${d.text ? ` — "${d.text.slice(0, 50)}"` : ""}${d.sel ? ` (${d.sel})` : ""}`, src: [], fix: FIX[check] || "", cfg: null, q: null, label: "gui", screenshot: shot, repro: repro(ctx.tab, ctx.w, ctx.extra), views: new Set([ctx.w]), count: 1, extra: null });
  }
  const addSimple = (check, sev, msg, ctx, sel) => ({ check, d: { sev, msg, sel }, ctx });

  for (const [w, h] of views) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(); page.setDefaultTimeout(4000);
    const errs = [];
    page.on("pageerror", e => errs.push("page error: " + e.message + " @ " + String(e.stack || "").split("\n")[1]));
    page.on("console", m => { if (m.type() === "error") errs.push("console error: " + m.text().slice(0, 200)); });
    page.on("requestfailed", r => { const u = r.url(); if (!/^data:/.test(u)) errs.push("request failed: " + u.slice(-80)); });
    page.on("response", r => { if (r.status() >= 400) errs.push("HTTP " + r.status() + " " + r.url().slice(-80)); });
    const flush = async (tab, extra) => { while (errs.length) { const m = errs.shift(); await record(page, "gui.console", { sev: /page error/.test(m) ? "high" : "medium", msg: m, text: "" }, { w, tab, extra }); } };
    const audit = async (tab, extra) => { for (const d of await page.evaluate(PAGE_AUDIT).catch(e => [{ check: "gui.runner", sev: "info", msg: "audit failed: " + e.message, sel: "" }])) await record(page, d.check, d, { w, tab, extra }); for (const m of await page.evaluate(STATE_AUDIT).catch(() => [])) await record(page, "gui.misleading", { sev: "high", msg: m, sel: ".chips" }, { w, tab, extra }); await flush(tab, extra); };
    try {
      await page.goto(URL); await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" }); await page.waitForTimeout(350); await flush("menu"); await audit("Main menu");
      // the real new-career wizard once per size (what a first-time player does)
      if (w === views[0][0] || w <= 500) { try { await page.click("text=New career"); await page.waitForTimeout(150); await audit("Wizard step 1"); await page.fill("#ng-nm", "GUI Tester"); for (let i = 0; i < 2; i++) await page.click("#wnext"); await audit("Wizard step 3"); await page.click('[data-g="pa"][data-v="D"]'); await page.click("#wnext"); await page.click('[data-g="bg"]').catch(() => { }); for (let i = 0; i < 3; i++) await page.click("#wnext"); await page.waitForTimeout(300); await page.click("text=Got it").catch(() => { }); await flush("Wizard"); cov.push(`new-career wizard walked through at ${w}px`); } catch (e) { await record(page, "gui.wizard", { sev: "high", msg: "the new-career wizard could not be completed by clicking: " + String(e.message).split("\n")[0], sel: "#wnext" }, { w, tab: "Wizard" }); } }
      await page.evaluate(c => { newGame(c); tick(3); tab = "Office"; render(); }, cfg); await page.waitForTimeout(300); await page.click("text=Got it").catch(() => { }); await flush("start");
      const tabs = await page.evaluate(() => TABS.map(t => [t[0], t[2]]));
      for (const [id, label] of tabs) {
        if (only && only !== id && only !== label) continue;
        await page.evaluate(i => { tab = i; PRO = null; HLP = 0; MNU = 0; render(); }, id).catch(() => { }); await page.waitForTimeout(120); await audit(label);
        // tooltips: hover the first few elements that carry one
        const tips = await page.$$("[data-t]"); let tn = 0;
        for (const el of tips) { if (tn >= 3) break; if (!(await el.isVisible().catch(() => false))) continue; tn++; try { await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(60); await el.hover({ timeout: 1500 }); await page.waitForTimeout(120); const box = await el.boundingBox(); if (box) { await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height / 2 + 1); await page.waitForTimeout(100); } const t = await page.evaluate(() => { const e = document.getElementById("tip"); if (!e) return null; const r = e.getBoundingClientRect(); return { on: e.classList.contains("on"), text: e.textContent, l: r.left, t: r.top, r: r.right, b: r.bottom, vw: innerWidth, vh: innerHeight } });
          if (!t || !t.on || !t.text) { const why = await el.evaluate(e => { const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), s = e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""); return { sel: s, text: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 40), covered: top && !e.contains(top) && !top.contains(e) ? top.tagName.toLowerCase() + (typeof top.className === "string" && top.className ? "." + top.className.trim().split(/\s+/)[0] : "") : "", y: Math.round(r.top) } }).catch(() => ({ sel: "[data-t]", text: "", covered: "" })); await record(page, "gui.tooltip", { sev: "medium", msg: why.covered ? "the element with a tooltip is covered by " + why.covered + ", so hover shows nothing" : "hovering an element with a tooltip showed nothing", sel: why.sel, text: why.text }, { w, tab: label }); } else if (t.l < -1 || t.t < -1 || t.r > t.vw + 1 || t.b > t.vh + 1) await record(page, "gui.tooltip", { sev: "medium", msg: `tooltip leaves the window (${Math.round(t.l)},${Math.round(t.t)} to ${Math.round(t.r)},${Math.round(t.b)})`, sel: "#tip", text: t.text }, { w, tab: label }); } catch (e) { } }
        if (w === views[0][0] || w <= 500) await keyboard(page, label, w, record);
      }
      cov.push(`${tabs.length} tabs audited at ${w}px (images, overflow, clipping, names, keyboard reach, duplicate ids, placeholders, top-bar-versus-state, tooltips)`);
      await dialogs(page, w, record, flush, cov);
      await page.evaluate(() => { tab = "Office"; render(); });
      await flush("end");
    } catch (e) { await record(page, "gui.runner", { sev: "high", msg: "graphical run aborted: " + String(e.message).split("\n")[0], sel: "" }, { w, tab: "run" }); }
    await ctx.close(); log(`${w}x${h} done`);
  }
  await browser.close();
  const findings = [...F.values()].map(f => { const v = [...f.views].sort((a, b) => a - b); return { ...f, actual: f.actual + (v.length > 1 ? `  [also at ${v.filter(x => x !== f.views.values().next().value).join(", ")}px]` : ""), count: f.count, views: undefined }; });
  limits.push("Contrast is not measured here (use tools/contrast.js); screenshots are not judged for beauty, only for mechanical faults.", "Only the first 3 tooltips per tab are hovered; keyboard checks run at the first and the narrowest size.");
  return { findings, coverage: cov, limits };
}

async function keyboard(page, tab, w, record) {
  // Tab through the page: every stop should be visible, show a focus indicator, and the interactive controls should all be reachable.
  const res = await page.evaluate(async () => {
    const sig = e => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform].join("|") };
    const want = [...document.querySelectorAll("#app button:not([disabled]), #app a[href], #app input:not([type=hidden]):not([disabled]), #app select, #app textarea, #app [tabindex]:not([tabindex='-1'])")].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && !e.closest("svg") && !e.closest("[aria-hidden=true]") });
    document.activeElement && document.activeElement.blur(); const seen = new Set(), noRing = [], order = []; let prev = null, loops = 0;
    for (let i = 0; i < 260; i++) { const ev = new KeyboardEvent("keydown", { key: "Tab", bubbles: true }); document.dispatchEvent(ev); /* real focus movement is done by Playwright below */ break }
    return { want: want.length, selectors: want.slice(0, 600).map(e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""))), sigHelp: sig(document.body) };
  }).catch(() => ({ want: 0 }));
  if (!res.want) return;
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  const reached = new Set(), noRing = []; let last = null, stuck = 0;
  for (let i = 0; i < Math.min(res.want + 20, 220); i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s0 = el => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform, s.filter].join("|") }; const f = s0(e); e.blur(); const b = s0(e); e.focus({ preventScroll: true }); const rc = e.getBoundingClientRect(); const id = e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""); const inApp = !!e.closest("#app"); return { id, ring: f !== b, shown: rc.width > 0 && rc.height > 0 && rc.bottom > 0 && rc.top < innerHeight && rc.right > 0 && rc.left < innerWidth, text: (e.getAttribute("aria-label") || e.innerText || e.title || "").trim().slice(0, 40), inApp, key: id + "|" + Math.round(rc.top + scrollY) + "|" + Math.round(rc.left) } }).catch(() => null);
    if (!r) { stuck++; if (stuck > 6) break; continue; } if (r.key === last) { stuck++; if (stuck > 3) break; } else stuck = 0; last = r.key;
    if (reached.has(r.key) && reached.size > 5) break; reached.add(r.key);
    if (r.inApp && !r.ring && noRing.length < 3) noRing.push(r);
  }
  for (const r of noRing) await record(page, "gui.focus-ring", { sev: "medium", msg: "keyboard focus lands here but nothing changes visually (no focus indicator)", sel: r.id, text: r.text }, { w, tab });
  if (reached.size < Math.min(res.want, 6)) await record(page, "gui.keyboard", { sev: "high", msg: `only ${reached.size} of ${res.want} controls can be reached with the Tab key`, sel: "#app" }, { w, tab });
}

async function dialogs(page, w, record, flush, cov) {
  const open = async (name, code, closer) => {
    await page.evaluate(code).catch(e => null); await page.waitForTimeout(150);
    const d = await page.evaluate(() => { const a = document.querySelector("aside.drawer"), s = document.querySelector(".scrim"); if (!a) return null; const r = a.getBoundingClientRect(); const ae = document.activeElement; return { role: a.getAttribute("role"), label: a.getAttribute("aria-label") || a.querySelector("h2,h3") && a.querySelector("h2,h3").textContent, scrim: !!s, scrims: document.querySelectorAll(".scrim").length, inside: !!(ae && a.contains(ae)), w: r.width, vw: innerWidth, l: r.left, r: r.right, close: !!a.querySelector(".x,[aria-label=Close]") } });
    if (!d) { await record(page, "gui.dialog", { sev: "high", msg: `"${name}" did not open`, sel: "aside.drawer" }, { w, tab: name }); return; }
    if (!d.role) await record(page, "gui.dialog", { sev: "medium", msg: "dialog has no role=dialog (assistive technology does not announce it)", sel: "aside.drawer" }, { w, tab: name });
    if (!d.label || !String(d.label).trim()) await record(page, "gui.dialog", { sev: "low", msg: "dialog has no accessible name", sel: "aside.drawer" }, { w, tab: name });
    if (d.scrims > 1) await record(page, "gui.dialog", { sev: "medium", msg: d.scrims + " overlays are stacked at once (nested dialogs fight for the screen)", sel: ".scrim" }, { w, tab: name });
    if (d.r > d.vw + 2 || d.l < -2) await record(page, "gui.dialog", { sev: "high", msg: "dialog extends outside the window", sel: "aside.drawer" }, { w, tab: name });
    if (!d.close) await record(page, "gui.dialog", { sev: "medium", msg: "dialog has no visible close button", sel: "aside.drawer" }, { w, tab: name });
    if (!d.inside) await record(page, "gui.dialog-focus", { sev: "medium", msg: "keyboard focus stays behind the dialog when it opens (keyboard and screen-reader users are left on the page underneath)", sel: "aside.drawer" }, { w, tab: name });
    // is focus trapped? press Tab 40 times; focus must not land on the page behind the scrim
    let escaped = 0; for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); const out = await page.evaluate(() => { const a = document.querySelector("aside.drawer"), e = document.activeElement; return !!(a && e && e !== document.body && !a.contains(e)) }); if (out) escaped++; }
    if (escaped > 3) await record(page, "gui.dialog-focus", { sev: "medium", msg: `Tab moves focus out of the open dialog to the page behind it (${escaped} of 40 presses)`, sel: "aside.drawer" }, { w, tab: name });
    await audit(page, name, w, record);
    await page.keyboard.press("Escape"); await page.waitForTimeout(120);
    const still = await page.evaluate(() => !!document.querySelector("aside.drawer"));
    if (still) { await record(page, "gui.dialog", { sev: "high", msg: "Escape does not close the dialog", sel: "aside.drawer" }, { w, tab: name }); await page.evaluate(() => closeDw()).catch(() => { }); }
    await flush(name);
  };
  const audit = async (page, tab, w, record) => { for (const d of await page.evaluate(PAGE_AUDIT).catch(() => [])) if (!["gui.clipped", "gui.truncated"].includes(d.check)) await record(page, d.check, d, { w, tab }); };
  await page.evaluate(() => { tab = "Office"; PRO = null; HLP = 0; MNU = 0; render(); }); 
  await open("Guide dialog", "openGuide()");
  await open("Save and load dialog", "MNU=1;PRO=null;HLP=0;render()");
  await open("Person dossier dialog", "(()=>{const m=members(pch()||'SH').find(x=>!x.P);PRO=m?m.id:null;HLP=0;MNU=0;render()})()");
  // nested: open a dossier, then the guide on top of it; exactly one should be on screen and one Escape should leave a clean page
  await page.evaluate(() => { const m = members(pch() || "SH").find(x => !x.P); PRO = m.id; render(); openGuide(); }).catch(() => { }); await page.waitForTimeout(150);
  const n = await page.evaluate(() => ({ drawers: document.querySelectorAll("aside.drawer").length, scrims: document.querySelectorAll(".scrim").length }));
  if (n.drawers > 1 || n.scrims > 1) await record(page, "gui.dialog", { sev: "medium", msg: `opening a dialog from another dialog leaves ${n.drawers} drawers and ${n.scrims} overlays on screen`, sel: "aside.drawer" }, { w, tab: "Nested dialogs" });
  await page.keyboard.press("Escape"); await page.waitForTimeout(100); const left = await page.evaluate(() => !!document.querySelector("aside.drawer"));
  if (left) { await record(page, "gui.dialog", { sev: "medium", msg: "after opening a dossier and then the guide, one Escape does not return to the page (a hidden dialog remains)", sel: "aside.drawer" }, { w, tab: "Nested dialogs" }); await page.evaluate(() => closeDw()).catch(() => { }); }
  // keyboard help shortcut
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); closeDw(); }).catch(() => { }); await page.keyboard.press("h"); await page.waitForTimeout(150);
  if (!(await page.evaluate(() => !!document.querySelector("aside.drawer")))) await record(page, "gui.shortcut", { sev: "low", msg: "the H key does not open the help drawer although the interface says it does", sel: "" }, { w, tab: "Office" }); else await page.evaluate(() => closeDw()).catch(() => { });
  // election night overlay and achievement overlay
  const ev = await page.evaluate(() => { for (let i = 0; i < 12 && !(G.en && !G.en.seen); i++) { try { tick(1) } catch (e) { return "tick failed: " + e.message } } if (G.en && !G.en.seen) { tab = "Elections"; render(); return "night"; } return "none" }).catch(() => "none");
  if (ev === "night") { await page.waitForTimeout(150); const ov = await page.evaluate(() => { const n = document.querySelector(".night,.nightv,[class*=night]"); if (!n) return null; const r = n.getBoundingClientRect(); return { w: r.width, vw: innerWidth, r: r.right, btn: !!document.querySelector("button[onclick='enSkip()'],button[onclick='enClose()']") } }); if (ov) { if (ov.r > ov.vw + 3) await record(page, "gui.dialog", { sev: "high", msg: "election night overlay is wider than the window", sel: ".night" }, { w, tab: "Election night" }); if (!ov.btn) await record(page, "gui.dialog", { sev: "high", msg: "election night has no Skip or Close button: the player could be trapped", sel: ".night" }, { w, tab: "Election night" }); await audit(page, "Election night", w, record); } await page.evaluate(() => { try { enSkip(); enClose() } catch (e) { } }).catch(() => { }); cov.push(`election night overlay inspected at ${w}px`); }
  else if (String(ev).startsWith("tick failed")) await record(page, "gui.console", { sev: "high", msg: ev, sel: "" }, { w, tab: "Advance time" });
  cov.push(`dialogs at ${w}px: guide, save/load, person dossier, nested dialogs, Escape, focus entry and trap, H shortcut`);
}

const TITLES = { "gui.console": "Browser console error or uncaught exception", "gui.image": "Broken image", "gui.overflow-x": "Page scrolls sideways", "gui.clipped": "Text or content is cut off", "gui.truncated": "Text shortened with no way to read it", "gui.no-name": "Control without an accessible name", "gui.mouse-only": "Control that works only with a mouse", "gui.small-target": "Touch target too small", "gui.duplicate-id": "Duplicate element id", "gui.document": "Document basics missing", "gui.placeholder-text": "Placeholder text visible to the player", "gui.tiny-text": "Text too small to read", "gui.misleading": "Interface contradicts the game state", "gui.tooltip": "Tooltip fault", "gui.focus-ring": "Keyboard focus is invisible", "gui.keyboard": "Controls unreachable by keyboard", "gui.dialog": "Dialog fault", "gui.dialog-focus": "Dialog does not manage keyboard focus", "gui.shortcut": "Keyboard shortcut missing", "gui.wizard": "New-career wizard cannot be completed", "gui.runner": "Graphical run problem" };
const EXPECT = { "gui.console": "No console errors or uncaught exceptions while using the game.", "gui.image": "Every visible image loads.", "gui.overflow-x": "No horizontal scrolling at any supported window width.", "gui.clipped": "Visible text is fully readable.", "gui.no-name": "Every button, link and field has a name a screen reader can speak.", "gui.mouse-only": "Everything clickable is also reachable and operable by keyboard.", "gui.misleading": "Numbers on screen equal the game state.", "gui.tooltip": "Tooltips appear on hover and focus and stay inside the window.", "gui.focus-ring": "Keyboard focus is always visible.", "gui.dialog": "Dialogs have a role and a name, fit the window, close with Escape, and do not stack.", "gui.dialog-focus": "Focus moves into a dialog when it opens and stays there until it closes.", "gui.placeholder-text": "No undefined, NaN, [object Object] or similar on screen." };
const FIX = { "gui.console": "Open the browser developer console at the stated step; fix the failing call and add a regression test.", "gui.clipped": "Allow wrapping (min-width:0; overflow-wrap:anywhere) or give the container room; check the narrow layout in src/ui3.css.", "gui.no-name": "Add aria-label to icon-only controls.", "gui.mouse-only": "Use <button> or add tabindex=0, role=button and a keydown handler for Enter and Space.", "gui.focus-ring": "Add a :focus-visible outline in src/ui3.css (the player cannot see where the keyboard is).", "gui.dialog-focus": "On open: focus the dialog's close button or heading; trap Tab inside; on close: return focus to the opener.", "gui.dialog": "Give the drawer role=dialog and aria-modal=true, an aria-label, and close the previous overlay before opening a new one." };
module.exports = { run, VIEWS };
