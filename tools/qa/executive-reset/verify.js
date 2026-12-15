#!/usr/bin/env node
"use strict";
// Verifies the Executive reset previews (A Briefing, B Cabinet room) against the shipped screen in real Chromium.
// For gov / pres / legislator at four desktop sizes it checks: the painted hero and the one-plate rule (same rules as
// tools/qa/executive-design/browser-lock.js), no horizontal scroll, text floor 12 px, 4.5:1 contrast on flat backgrounds,
// controls >= 24 px, no page errors, and that rendering leaves G and the seeded rnd stream untouched. It then drives the
// real controls (sign/veto, replace, nominate, budget step, order, tabs by keyboard), checks a save round trip, and
// times render() and heap per mode. Usage: node tools/qa/executive-reset/verify.js [--out=dir] [--quick]
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const OUT = path.resolve(arg("out", path.join(root, "QA/screenshots/executive-reset")));
const QUICK = process.argv.includes("--quick");
const DPRS = QUICK ? [1] : [1, 2];
const SIZES = QUICK ? [[1440, 900]] : [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const SCEN = {
  gov: { seed: 5, ticks: 13, off: "gov" },
  pres: { seed: 21, ticks: 13, off: "pres" },
  leg: { seed: 21, ticks: 8, off: "leg" },
};
const SETUP = (s) => `(()=>{newGame({st:"OH",pt:"D",sd:${s.seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<${s.ticks};i++)tick(1);G.en=null;${s.off === "leg" ? "" : `G.off=${s.off === "pres" ? 2 : 1};syncSeat();setExec('${s.off}',G.me);`}tab='Executive';render()})()`;

const CHECK = (kind) => {
  const bad = [], v = document.querySelector("main.view"), xg = v.querySelector(".xg");
  if (!xg) return ["preview root missing"];
  const hero = v.querySelector(".xhero");
  if (!hero) bad.push("hero missing");
  else {
    const r = hero.getBoundingClientRect();
    if (r.height < 140) bad.push("hero only " + Math.round(r.height) + " px");
    if (!hero.querySelector("img.scene-paint")) bad.push("hero has no painted plate");
    if (!/At your desk|Ohio|Governor|President/.test(hero.textContent)) bad.push("hero text missing");
  }
  const plates = [...v.querySelectorAll("img.scene-paint")], src = (i) => (i.getAttribute("src") || "").split("/").pop();
  const banner = plates.filter((i) => i.closest("header.scene")).map(src), inHero = plates.filter((i) => i.closest(".xhero")).map(src);
  if (kind === "leg") { if (plates.length !== 2 || banner[0] === inHero[0]) bad.push("legislator needs two distinct plates, has " + plates.length); }
  else if (plates.length !== 1 || inHero.length !== 1 || banner.length) bad.push("exec screen needs exactly one plate in the hero, has " + plates.length);
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push("horizontal scroll");
  if (/undefined|NaN|\[object/.test(v.innerText)) bad.push("placeholder text on screen");
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const parse = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { c: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
  const small = new Set(), low = new Set(), tiny = new Set();
  const w = document.createTreeWalker(xg, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    if (!n.nodeValue.trim()) continue; const e = n.parentElement;
    if (e.closest(".xhero,.sr,[aria-hidden=true]") || e.offsetParent === null) continue;
    const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
    if (fs < 12) small.add(e.tagName + "." + (e.className || "") + " " + fs + "px: " + n.nodeValue.trim().slice(0, 24));
    let bg = null, grad = false;
    for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage !== "none") grad = true; const b = parse(s.backgroundColor); if (b.a > 0.9) { bg = b.c; break; } }
    if (!bg) bg = [13, 18, 26];
    const fg = parse(cs.color); if (fg.a < 1) continue;
    const L1 = lum(fg.c), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05), need = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
    if (ratio < need && !grad) low.add(ratio.toFixed(2) + " " + e.tagName + "." + e.className + ": " + n.nodeValue.trim().slice(0, 24));
  }
  if (small.size) bad.push("text under 12 px: " + [...small].slice(0, 3).join(" | "));
  if (low.size) bad.push("contrast < 4.5: " + [...low].slice(0, 3).join(" | "));
  for (const b of xg.querySelectorAll("button,summary,a[href]")) { if (b.offsetParent === null) continue; const r = b.getBoundingClientRect(); if (r.height < 24 || r.width < 24) tiny.add((b.textContent || "").trim().slice(0, 20) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }
  if (tiny.size) bad.push("controls under 24 px: " + [...tiny].slice(0, 3).join(" | "));
  return bad;
};
const SNAP = () => JSON.stringify({ g: JSON.stringify(G), r: String(R) });

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const fails = [], report = { sizes: SIZES, dprs: DPRS, shots: [], perf: {}, actions: [] };
  const open = async (w, h, scen, mode, dpr = 1) => {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }), errs = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 120)); });
    p.on("dialog", (d) => d.accept()); p.setDefaultTimeout(6000);
    await p.goto("file://" + path.join(root, "executive-preview.html") + "?exg=" + mode);
    await p.locator(".mn").first().waitFor();
    await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    await p.evaluate(SETUP(SCEN[scen]));
    await p.evaluate(() => Promise.all([...document.querySelectorAll("img")].map((i) => (i.decode ? i.decode().catch(() => {}) : 0))));
    await p.waitForTimeout(300);
    return { p, errs };
  };
  for (const dpr of DPRS) for (const scen of Object.keys(SCEN)) for (const [w, h] of SIZES) for (const mode of ["", "a", "b"]) {
    const { p, errs } = await open(w, h, scen, mode, dpr), tag = `${scen}-${w}x${h}${dpr > 1 ? "@2x" : ""}-${mode || "before"}`;
    let bad = [];
    if (mode) {
      bad = await p.evaluate(CHECK, scen === "leg" ? "leg" : "exec");
      // rendering must not change the game or draw from rnd(): same snapshot after three more renders
      const s0 = await p.evaluate(SNAP); await p.evaluate(() => { render(); render(); render(); }); const s1 = await p.evaluate(SNAP);
      if (s0 !== s1) bad.push("rendering changed game state or the random stream");
    }
    if (errs.length) bad.push("page errors: " + errs.slice(0, 2).join(" | "));
    await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll("*").forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); });
    const eff = await p.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
    if (eff[0] !== w || eff[1] !== h || eff[2] !== dpr) bad.push("effective viewport " + eff.join("x") + " differs from requested");
    if (dpr === 1 || scen === "gov") await p.screenshot({ path: path.join(OUT, tag + ".jpg"), type: "jpeg", quality: 78 });
    report.shots.push({ tag, viewport: [w, h], dpr, effective: eff, problems: bad });
    console.log(`${bad.length ? "FAIL" : "ok  "} ${tag}${bad.length ? "  " + bad.join("; ") : ""}`);
    if (bad.length) fails.push(tag);
    await p.close();
  }
  // ---- real controls
  const act = async (name, fn) => { let r; try { r = await fn(); } catch (e) { r = "threw: " + e.message; } const ok = r === true; report.actions.push({ name, ok, detail: ok ? "" : String(r) }); console.log(`${ok ? "ok  " : "FAIL"} action: ${name}${ok ? "" : "  " + r}`); if (!ok) fails.push("action:" + name); };
  for (const mode of ["a", "b"]) {
    let { p, errs } = await open(1440, 900, "gov", mode);
    await act(`${mode}: tabs/levers show the shipped builders`, async () => {
      if (mode === "b") { await p.locator("#xgt-orders").click(); await p.waitForSelector(".xg .ordc"); return (await p.locator(".xg .ordc button").count()) > 0 || "no order buttons"; }
      await p.locator("details.xg-acc summary", { hasText: "Executive orders" }).click(); await p.waitForSelector(".xg .ordc"); return (await p.locator(".xg .ordc button").count()) > 0 || "no order buttons";
    });
    await act(`${mode}: signing an order spends a slot and records the order`, async () => {
      const b = await p.evaluate(() => [G.cap, G.ex.ord.filter((o) => o.st === "active").length]);
      await p.locator(".xg .ordc button", { hasText: "Sign" }).first().click(); await p.waitForTimeout(200);
      const a = await p.evaluate(() => [G.cap, G.ex.ord.filter((o) => o.st === "active").length]);
      return (a[0] === b[0] - 1 && a[1] === b[1] + 1) || `slots ${b[0]}→${a[0]}, orders ${b[1]}→${a[1]}`;
    });
    await act(`${mode}: sign and veto are recorded for the bill on the desk`, async () => {
      if (mode === "b") await p.locator("#xgt-desk").click();
      const id = await p.evaluate(() => (G.bills.find((b) => b.st === "exec" && b.lvl === "S" && !b.req) || {}).id);
      if (!id) return "no bill awaiting signature in this scenario";
      await p.locator(".xg button", { hasText: /^Sign/ }).first().click(); await p.waitForTimeout(100);
      const s = await p.evaluate((id) => G.act["x" + id], id);
      await p.locator(".xg button", { hasText: /^Veto/ }).first().click(); await p.waitForTimeout(100);
      const v = await p.evaluate((id) => G.act["x" + id], id);
      return (s === 1 && v === 0) || `sign=${s} veto=${v}`;
    });
    await act(`${mode}: replacing a department head opens a vacancy`, async () => {
      if (mode === "b") await p.locator("#xgt-cabinet").click();
      const b = await p.evaluate(() => ags("S").filter((a) => !headOf(a)).length);
      await p.locator(".xg button", { hasText: /^Replace/ }).first().click(); await p.waitForTimeout(200);
      const a = await p.evaluate(() => ags("S").filter((x) => !headOf(x)).length);
      return a === b + 1 || `vacancies ${b}→${a}`;
    });
    await act(`${mode}: a nominee can be chosen from the screen`, async () => {
      await p.evaluate(() => { tick(1); render(); });
      const n0 = await p.evaluate(() => G.ex.nom.filter((n) => n.st === "pick").length);
      if (!n0) return "no nomination pending after one quarter";
      if (mode === "b") { await p.locator("#xgt-desk").click(); }
      const btn = p.locator(".xg button", { hasText: /^Nominate$/ }).first();
      if (!(await btn.count())) return "no Nominate button rendered";
      await btn.click(); await p.waitForTimeout(200);
      const n1 = await p.evaluate(() => G.ex.nom.filter((n) => n.st === "pick").length);
      return n1 === n0 - 1 || `pending ${n0}→${n1}`;
    });
    await act(`${mode}: budget step changes the real request`, async () => {
      const ok = await p.evaluate(() => { for (let i = 0; i < 6 && !(G.ex.bud && G.ex.bud.st && G.ex.bud.st !== "done"); i++) { tick(1); } render(); return !!(G.ex.bud && G.ex.bud.st && G.ex.bud.st !== "done"); });
      if (!ok) return "no budget open within six quarters";
      if (mode === "b") { await p.locator("#xgt-budget").click(); } else { await p.locator("details.xg-acc summary", { hasText: "Budget" }).click(); }
      await p.waitForSelector(".xg .stp button");
      const b = await p.evaluate(() => JSON.stringify(G.ex.bud.req)); await p.locator(".xg .stp button", { hasText: "+" }).first().click(); await p.waitForTimeout(150);
      const a = await p.evaluate(() => JSON.stringify(G.ex.bud.req)); return a !== b || "request unchanged";
    });
    if (mode === "b") await act("b: arrow keys move between tabs and keep focus on the tab", async () => {
      await p.locator("#xgt-desk").focus(); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(150);
      const f = await p.evaluate(() => document.activeElement && document.activeElement.id), sel = await p.evaluate(() => document.querySelector('[role=tab][aria-selected=true]').id);
      return (f === "xgt-cabinet" && sel === "xgt-cabinet") || `focus=${f} selected=${sel}`;
    });
    await act(`${mode}: save then load restores the same game and screen`, async () => {
      const r = await p.evaluate(() => { const t = typeof saveText === "function" ? saveText() : null; if (!t) return "no saveText"; const before = JSON.stringify(G); const ok = loadText(t); render(); return ok === false ? "load refused" : before === JSON.stringify(G) ? "same" : "differs"; });
      return r === "same" || r;
    });
    if (errs.length) { report.actions.push({ name: mode + ": page errors", ok: false, detail: errs.join("|") }); fails.push(mode + ":errors"); console.log("FAIL page errors", errs.slice(0, 2)); }
    await p.close();
  }
  // ---- lazy levers, visible errors, accessible fallback, determinism
  {
    const { p, errs } = await open(1440, 900, "gov", "a");
    await act("a: closed levers build nothing and call no shipped builder", async () => {
      await p.evaluate(() => { window.__calls = {}; for (const n of ["ordCatH", "budH", "progH", "ordsH", "probesH", "executiveBriefH", "cabH", "heroH"]) { const f = window[n]; window[n] = function () { window.__calls[n] = (window.__calls[n] || 0) + 1; return f.apply(this, arguments); }; } XGV.open = {}; render(); });
      const c = await p.evaluate(() => window.__calls), open = await p.locator("details.xg-acc[open]").count(), ordc = await p.locator(".xg .ordc").count();
      return (Object.keys(c).length === 0 && open === 0 && ordc === 0) || `calls ${JSON.stringify(c)}, open ${open}, order cards ${ordc}`;
    });
    await act("a: opening a lever builds exactly that body, once", async () => {
      await p.locator("details.xg-acc summary", { hasText: "Executive orders" }).click(); await p.waitForSelector(".xg .ordc");
      const c = await p.evaluate(() => window.__calls); return (c.ordCatH === 1 && Object.keys(c).length === 1) || JSON.stringify(c);
    });
    await act("a: a builder that throws is shown as an alert, counted and logged, and the rest of the screen stays", async () => {
      const logged = []; p.on("console", (m) => { if (m.type() === "error") logged.push(m.text()); });
      await p.evaluate(() => { window.__progH = window.progH; window.progH = () => { throw new Error("injected failure"); }; XGV.open = {}; render(); });
      await p.locator("details.xg-acc summary", { hasText: "Legislative program" }).click();
      await p.waitForSelector(".xg-err");
      const t = await p.locator(".xg-err").first().innerText(), st = await p.evaluate(() => XGVIEW.state()), still = await p.locator(".xg-tbl tbody tr").count();
      return (/could not be drawn/.test(t) && /injected failure/.test(t) && st.errors >= 1 && logged.some((x) => /could not be drawn/.test(x)) && still === 7) || `text=${t} state=${JSON.stringify(st)} logged=${logged.length} rows=${still}`;
    });
    await act("a: if the whole layout fails the shipped screen returns with a notice", async () => {
      await p.evaluate(() => { window.progH = window.__progH; window.xgCtx = () => { throw new Error("layout down"); }; render(); });
      const alert = await p.locator("[role=alert].xg-err").first().innerText(), brief = await p.locator("section.career-brief").count(), hero = await p.locator(".xhero").count();
      return (/original screen is shown/.test(alert) && brief === 1 && hero === 1) || `alert=${alert} brief=${brief} hero=${hero}`;
    });
    await p.close();
  }
  await act("preview on or off leaves the simulation identical over eight quarters of play with rendering", async () => {
    const out = [];
    for (const mode of ["", "a", "b"]) {
      const { p } = await open(1280, 720, "gov", mode);
      out.push(await p.evaluate(() => { for (let i = 0; i < 8; i++) { render(); tick(1); render(); } return JSON.stringify(G) + "|" + String(R); }));
      await p.close();
    }
    return (out[0] === out[1] && out[1] === out[2]) || "state differs between layouts";
  });
  // ---- timing and heap (indicative; headless, one machine)
  for (const mode of ["", "a", "b"]) {
    const { p } = await open(1440, 900, "gov", mode);
    const r = await p.evaluate(() => { const t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); render(); t.push(performance.now() - a); } t.sort((x, y) => x - y); const m = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null; return { median: t[20], p95: t[37], heapMB: m, nodes: document.querySelectorAll("main.view *").length }; });
    report.perf[mode || "before"] = r; console.log(`perf ${mode || "before"}: median ${r.median.toFixed(2)} ms, p95 ${r.p95.toFixed(2)} ms, heap ${r.heapMB && r.heapMB.toFixed(1)} MB, ${r.nodes} nodes in the view`);
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(report, null, 1));
  await browser.close();
  if (fails.length) { console.log("FAILED: " + fails.join(", ")); process.exit(1); }
  console.log("all checks passed");
})();
