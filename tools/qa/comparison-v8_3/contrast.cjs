"use strict";
// Actual pixel contrast audit for the V8 consolidated preview: screenshots with real glyphs, then hides text and
// compares each painted glyph pixel with the background pixel beneath it. Adds the transferred People/Courts,
// Stories/Laws/Drafting lanes and refined/classic Legislature and Executive to the V5 screen set.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { chromium } = require("playwright"), { PNG } = require("pngjs");
const { runToNight } = require("./election-night-fixtures.js");
const root = path.resolve(process.argv[2] || "dist/ChamberV83/Game"), OLog = process.env.LOG || "docs/chamber-v83/contrast.json";
const lum = (r, g, b) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const l1 = lum(a[0], a[1], a[2]), l2 = lum(b[0], b[1], b[2]); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const parseColor = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
function elFixture() {
 newGame({ st: "OH", pt: "D", sd: 21, nm: "Dana Whitfield", ix: -40, start: "citizen", pri: ["edu", "hlt"], se: "comp" });
 G.intro = 0; MN.on = 0; G.plat = ["edu", "hlt"]; G.me.gr.sig = grSigNeed() + 50; G.cash = 60; setRun("seat"); G.cap = 4; tab = "Elections";
}
function exFixture() {
 newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
 G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; tab = "Executive";
}
function pressFixture() {
 newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
 G.intro = 0; G.inbox = []; for (let i = 0; i < 8; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "News";
}
function officeFixture() {
 newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(42, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
 G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Office";
}
function legFixture() {
 newGame({ st: "PA", pt: "D", sd: 417, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(417, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
 G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = []; MN.on = 0; PRO = null; G.cash = 120; G.bud = 120;
 const ch = pch(), others = members(ch).filter(m => !m.P), o1 = others[0], o2 = others[1];
 let b = mkB("Rural Broadband Act", [{ t: "sp", k: "inf", d: 60, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "committee";
 b = mkB("Clean Schools Bond Act", [{ t: "sp", k: "edu", d: 48, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "calendar";
 b = mkB("Water Systems Bond Act", [{ t: "sp", k: "inf", d: 70, o: 1 }], { id: o1.id, p: o1.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "calendar"; chamberVote(b, ch, b.ver[ch] || b.p, "passage");
 b = mkB("Small Business Relief Act", [{ t: "sp", k: "tax", d: 55, o: 0 }], { id: o2.id, p: o2.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "committee";
 const counts = {}; members(ch).forEach(m => { if (!m.P && m.cat) (counts[m.cat] = counts[m.cat] || []).push(m); });
 const k = Object.keys(counts).sort((x, y) => counts[y].length - counts[x].length || (x < y ? -1 : 1))[0];
 if (k) { const set = counts[k].slice().sort((x, y) => (y.yrs + 3 * y.amb) - (x.yrs + 3 * x.amb) || x.id - y.id); const lead = set.find(m => m.p === G.me.p) || set[0]; const mem = [lead.id].concat(set.filter(m => m !== lead).slice(0, 6).map(m => m.id), [0]); const c = { id: 1, k, nm: (CATS[k][0].toUpperCase() + CATS[k].slice(1)) + " Caucus", lead: lead.id, mem, q: G.n.q, bip: new Set(mem.map(id => (id === 0 ? G.me : who(id))).filter(Boolean).map(m => m.p)).size > 1 }; G.cid = 1; G.cau = [c]; try { cauEval(ch); } catch (e) {} }
 tab = "Legislature"; CHV = ch; HM = "party";
}
async function auditRoot(p, size, spec, opts) {
 await p.mouse.move(1, 1);
 const rootSel = opts.rootSel, scrollSel = opts.scrollSel, night = !!opts.night;
 await p.evaluate(sel => { const m = document.querySelector(sel); if (m) m.scrollTop = 0; }, scrollSel);
 await p.waitForTimeout(650);
 const seen = new Map(), failures = []; let samples = 0, achieved = 0;
 const step = Math.max(360, Math.floor(720 * 0.62));
 let y = 0, lastMax = 0;
 for (let pass = 0; pass < 50; pass++) {
  const info = await p.evaluate(({ y, scrollSel }) => { const m = document.querySelector(scrollSel); if (!m) return null; m.scrollTop = y; return { max: Math.max(0, m.scrollHeight - m.clientHeight), top: m.scrollTop }; }, { y, scrollSel });
  if (!info) break;
  await p.waitForTimeout(180);
  const items = await p.evaluate(({ rootSel, night }) => {
   const root = document.querySelector(rootSel); if (!root) return [];
   const bar = document.getElementById("bar")?.getBoundingClientRect();
   const mr = root.getBoundingClientRect(), visTop = night ? 0 : Math.max(0, mr.top), visBottom = night ? innerHeight : Math.min(innerHeight, bar ? bar.top : innerHeight);
   const out = []; const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, idx = 0;
   while (n = walk.nextNode()) {
    idx++; if (!n.nodeValue.trim()) continue; const e = n.parentElement;
    if (!e || e.closest('.sr,.nv-sr,[aria-hidden="true"]') || e.closest('svg')) continue;
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].map(r => ({ x0: Math.max(0, Math.floor(r.left)), y0: Math.max(0, Math.floor(r.top)), x1: Math.min(innerWidth, Math.ceil(r.right)), y1: Math.min(innerHeight, Math.ceil(r.bottom)) })).filter(r => r.x1 > r.x0 && r.y1 > r.y0 && r.y1 > visTop && r.y0 < visBottom).map(r => ({ x0: r.x0, x1: r.x1, y0: Math.max(r.y0, Math.floor(visTop)), y1: Math.min(r.y1, Math.ceil(visBottom)) })).filter(r => r.y1 > r.y0);
    if (!rects.length) continue;
    const r0 = rects[0], hit = document.elementFromPoint((r0.x0 + r0.x1) / 2, (r0.y0 + r0.y1) / 2);
    if (hit && !e.contains(hit) && !hit.contains(e)) continue;
    let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) { const co = parseFloat(getComputedStyle(q).opacity); if (Number.isFinite(co)) op *= co; }
    out.push({ idx, tag: e.tagName, cls: String(e.className).slice(0, 50), txt: n.nodeValue.trim().slice(0, 48), rects, color: cs.color, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, op });
   }
   return out;
  }, { rootSel, night });
  if (items.length) {
   const normal = PNG.sync.read(await p.screenshot({ animations: "disabled" }));
   const style = await p.addStyleTag({ content: "*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}" });
   const back = PNG.sync.read(await p.screenshot({ animations: "disabled" }));
   await style.evaluate(e => e.remove());
   for (const it of items) {
    const c = parseColor(it.color); if (!c) continue; let worst = 99, minpx = null, g = 0;
    for (const rc of it.rects) for (let py = rc.y0; py < rc.y1; py++) for (let px = rc.x0; px < rc.x1; px++) {
     const i = (py * normal.width + px) * 4;
     const d = Math.max(Math.abs(normal.data[i] - back.data[i]), Math.abs(normal.data[i + 1] - back.data[i + 1]), Math.abs(normal.data[i + 2] - back.data[i + 2]));
     if (d < 35) continue; g++;
     const bg = [back.data[i], back.data[i + 1], back.data[i + 2]], a = c[3] * it.op, fg = [c[0] * a + bg[0] * (1 - a), c[1] * a + bg[1] * (1 - a), c[2] * a + bg[2] * (1 - a)];
     const r = ratio(fg, bg); if (r < worst) { worst = r; minpx = { x: px, y: py, bg, fg: fg.map(Math.round), diff: d }; }
    }
    if (!g) continue; samples += g; const need = it.fs >= 24 || (it.fs >= 18.66 && it.fw >= 700) ? 3 : 4.5;
    const prev = seen.get(it.idx);
    if (!prev || worst < prev.worst) seen.set(it.idx, { tag: it.tag, cls: it.cls, txt: it.txt, fs: +it.fs.toFixed(1), fw: it.fw, worst: +worst.toFixed(2), need, minpx, glyphPx: g, scrollTop: info.top });
    if (worst + 1e-9 < need) failures.push({ tag: it.tag, cls: it.cls, txt: it.txt, fs: +it.fs.toFixed(1), fw: it.fw, worst: +worst.toFixed(2), need, minpx, scrollTop: info.top });
   }
  }
  lastMax = info.max;
  if (y >= lastMax) break;
  y = Math.min(lastMax, y + step);
 }
 const list = [...seen.values()].sort((a, b) => a.worst - b.worst);
 if (list.length) achieved = list[0].worst;
 return { screen: spec.screen, size, checkedTextNodes: list.length, glyphSamples: samples, minRatio: achieved, failures: failures.length ? failures : [] };
}
async function auditScreen(p, size, spec) {
 return auditRoot(p, size, spec, { rootSel: "main.view", scrollSel: ".main", night: false });
}
async function setupNight(p, txt, mode, step) {
 await p.evaluate(({ txt, mode, step }) => {
  const r0 = render; render = function () {};
  try { if (!loadText(txt)) throw Error("night fixture"); G.en.seen = 0; G.en.t = step === "final" ? 99 : Number(step); tab = "Elections"; PRO = null; HLP = 0; MNU = 0; MN.on = 0; Preview.night = mode; Preview.theme = "foundation"; }
  finally { render = r0; }
  render(); if (typeof ENT !== "undefined" && ENT) { clearInterval(ENT); ENT = null; }
 }, { txt, mode, step });
}
(async () => {
 const houseWin = runToNight(1, "OH", "D", "ush", "strong"), presWin = runToNight(1, "OH", "D", "pres", "strong");
 if (!houseWin || !presWin) throw Error("night fixtures unavailable");
 const browser = await chromium.launch({ args: ["--disable-gpu"] });
 const out = { schema: "federalis-comparison-contrast-v8", viewportSizes: [[1280, 720], [1440, 900]], screens: [], failures: 0, errors: [] };
 try {
  for (const [w, h] of out.viewportSizes) {
   const p = await browser.newPage({ viewport: { width: w, height: h }, offline: true });
   p.setDefaultTimeout(15000);
   p.on("pageerror", e => out.errors.push(e.message));
   p.on("console", m => { if (m.type() === "error") out.errors.push(m.text().slice(0, 180)); });
   p.on("request", r => { if (/^https?:/.test(r.url())) out.errors.push(r.url()); });
   await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=dusk");
   const setup = (fn, mode, field) => p.evaluate(({ fn, mode, field }) => { const run = (0, eval)("(" + fn + ")"); run(); Preview[field] = mode; Preview.theme = "foundation"; render(); }, { fn, mode, field });
   const setupTheme = (fn, theme) => p.evaluate(({ fn, theme }) => { const run = (0, eval)("(" + fn + ")"); run(); Preview.theme = theme; render(); }, { fn, theme });
   const setupLane = (fn, field, mode, tabName, theme) => p.evaluate(({ fn, field, mode, tabName, theme }) => { const run = (0, eval)("(" + fn + ")"); run(); if (field) Preview[field] = mode; Preview.theme = theme; tab = tabName; render(); }, { fn, field, mode, tabName, theme });
   const setRefine = r => p.evaluate(r => { Preview.refine = r; render(); }, r);
   for (const mode of ["original", "A", "B", "C", "D", "E"]) {
    await setup(elFixture.toString(), mode, "elections");
    const r = await auditScreen(p, [w, h], { screen: "elections-" + mode, mode }); out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
   }
   for (const mode of ["original", "a", "b"]) {
    await setup(exFixture.toString(), mode, "executive");
    const r = await auditScreen(p, [w, h], { screen: "executive-" + mode, mode }); out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
   }
   await setup(exFixture.toString(), "a", "executive"); await setRefine("classic");
   { const r = await auditScreen(p, [w, h], { screen: "executive-a-classic", mode: "a" }); out.screens.push(r); out.failures += r.failures.length; console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length); }
   await setRefine("on");
   for (const mode of ["A", "B"]) {
    await setup(legFixture.toString(), mode, "legislature");
    const r = await auditScreen(p, [w, h], { screen: "legislature-" + mode, mode }); out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
   }
   await setup(legFixture.toString(), "A", "legislature"); await setRefine("classic");
   { const r = await auditScreen(p, [w, h], { screen: "legislature-A-classic", mode: "A" }); out.screens.push(r); out.failures += r.failures.length; console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length); }
   await setRefine("on");
   for (const mode of ["original", "A", "B", "C", "D"]) {
    await setup(pressFixture.toString(), mode, "press");
    const r = await auditScreen(p, [w, h], { screen: "press-" + mode, mode }); out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
    if (mode === "C" || mode === "D") {
     await p.locator('[data-ca="poll"]').first().click(); await p.waitForTimeout(180);
     const rp = await auditScreen(p, [w, h], { screen: "poll-" + mode, mode }); out.screens.push(rp); out.failures += rp.failures.length;
     console.log(w, rp.screen, rp.checkedTextNodes, rp.minRatio, rp.failures.length);
    }
   }
   for (const theme of ["foundation", "chamber-a", "chamber-b"]) {
    await setupTheme(officeFixture.toString(), theme);
    const r = await auditScreen(p, [w, h], { screen: "office-" + theme, theme }); out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
   }
   // Transferred V7 lanes: People/Courts/Stories/Laws/Draft under foundation; B variants also under Original at 1280.
   for (const [field, tabName, modes] of [["people", "People", ["A", "B"]], ["courts", "Courts", ["A", "B"]], ["stories", "Stories", ["A", "B"]], ["laws", "Laws", ["A", "B"]], ["laws", "Drafting", ["A", "B"]]]) {
    for (const mode of modes) {
     const theme = w === 1280 && mode === "B" ? "original" : "foundation";
     await setupLane(exFixture.toString(), field, mode, tabName, theme);
     const label = (tabName === "Drafting" ? "draft" : field) + "-" + mode + (theme === "original" ? "-original" : "");
     const r = await auditScreen(p, [w, h], { screen: label, mode, theme }); out.screens.push(r); out.failures += r.failures.length;
     console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
    }
   }
   // CH19 national screens (A across all five screens; B for Nation) under the Foundation theme.
   for (const [tabName, label] of [["State", "nation"], ["Economy", "economy"], ["Energy", "energy"], ["Justice", "justice"], ["History", "history"]]) {
    await setupLane(exFixture.toString(), "national", "A", tabName, "foundation");
    const r = await auditScreen(p, [w, h], { screen: "national-A-" + label, mode: "A", theme: "foundation" }); out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
   }
   await setupLane(exFixture.toString(), "national", "B", "State", "foundation");
   { const r = await auditScreen(p, [w, h], { screen: "national-B-nation", mode: "B", theme: "foundation" }); out.screens.push(r); out.failures += r.failures.length; console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length); }
   for (const spec of [["original", "house-final", houseWin.save], ["A", "house-final", houseWin.save], ["B", "house-final", houseWin.save], ["A", "pres-final", presWin.save], ["B", "pres-final", presWin.save]]) {
    const [mode, label, txt] = spec;
    await setupNight(p, txt, mode, "final");
    const r = await auditRoot(p, [w, h], { screen: "night-" + mode + "-" + label, mode }, { rootSel: ".night", scrollSel: ".night", night: true });
    out.screens.push(r); out.failures += r.failures.length;
    console.log(w, r.screen, r.checkedTextNodes, r.minRatio, r.failures.length);
   }
   await p.close();
  }
  fs.mkdirSync(path.dirname(OLog), { recursive: true }); fs.writeFileSync(OLog, JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify({ screens: out.screens.length, failures: out.failures, errors: out.errors.length }));
  if (out.failures || out.errors.length) process.exitCode = 1;
 } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
