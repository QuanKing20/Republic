"use strict";
// CH76 qualified combined verification (real Chromium, real controls).
// Usage: NODE_PATH=<playwright node_modules> node tools/qa/ch76/verify.cjs [out.json] [shotsDir]
// Covers: 26 launcher modes/default off, default text parity vs rebuilt CH73 V849, Chamber seating/live-action metrics at four
// desktop sizes for original/CH70 A/CH70 B, real Tab navigation counts, roving seat focus with arrows/Home/End,
// Enter/Space/click seat action parity, keyboard reach and action parity for all six live controls, zoom, screenshots.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require(process.env.PW || "playwright");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "docs", "ch76"), SHOTS = process.argv[3] || path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
const ENTRY = path.join(ROOT, "dist", "ChamberV850", "Game", "index.html");
const BASE_ENTRY = path.join(ROOT, "dist", "ChamberV849", "Game", "index.html");
const URL850 = pathToFileURL(ENTRY).href, URL849 = pathToFileURL(BASE_ENTRY).href;
const LAUNCH = pathToFileURL(path.join(ROOT, "dist", "ChamberV850", "LAUNCH.html")).href;
const OUTJSON = process.argv[2] || path.join(OUT, "verify.json");
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const BAR = 56, FULL = "?ch70c=B&ch70h=A&ch67l=A&ch67s=B";
const LEGIS = s => `newGame({st:"OH",pt:"D",sd:${s},ix:-40,se:"safe",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});for(let i=0;i<9;i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;tab="Office";render();tab="Legislature";render();`;
const DENSE = s => `newGame({st:"OH",pt:"D",sd:${s},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});for(let i=0;i<10;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();tab="Legislature";render();`;
const SPARSE = s => `newGame({st:"OH",pt:"D",sd:${s},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});MN.on=0;PRO=null;tab="Office";render();tab="Legislature";render();`;
const CITIZEN = s => `newGame({st:"OH",pt:"D",sd:${s},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});MN.on=0;PRO=null;tab="Office";render();tab="Legislature";render();`;

async function open(b, url, query, boot, opt = {}) {
  const w = opt.w || 1440, h = opt.h || 900;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, offline: true }), p = await ctx.newPage();
  p.errs = []; p.consoleErrs = [];
  p.on("pageerror", e => p.errs.push(String(e && e.message || e).split("\n")[0]));
  p.on("console", m => { if (m.type() === "error") p.consoleErrs.push(m.text()); });
  await p.goto(url + (query || ""), { waitUntil: "load" }); await p.waitForTimeout(200);
  if (boot) { await p.evaluate(s => (0, eval)("(function(){" + s + "})()"), boot); await p.waitForTimeout(220); }
  return p;
}
const show = async (p, t) => { await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(220); };
const hashG = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R; });
const mainText = p => p.evaluate(() => document.getElementById("main-content").innerText.replace(/\s+/g, " ").trim());
const blur = p => p.evaluate(() => { document.body.focus(); if (document.activeElement) document.activeElement.blur(); });
const activeInfo = p => p.evaluate(() => { const e = document.activeElement, cs = e && getComputedStyle(e), r = e && e.getBoundingClientRect(); return e ? { tag: e.tagName, id: e.id || "", cls: (e.getAttribute && e.getAttribute("class") || "").toString(), label: (e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim(), tab: e.getAttribute("tabindex"), ring: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== "none", vis: r.width > 0 && r.height > 0 } : null; });
const metrics = p => p.evaluate(BAR => {
  const vh = innerHeight, vw = innerWidth, m = document.getElementById("main-content"), lim = vh - BAR;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !e.closest("[hidden]"); };
  const inView = e => { const r = e.getBoundingClientRect(); return r.top >= 60 && r.bottom <= lim + 1 && r.left >= 0 && r.right <= vw + 1; };
  const seats = [...m.querySelectorAll(".lgx-plan .seat")].filter(vis), seatsIn = seats.filter(inView);
  const svg = m.querySelector(".lgx-plan svg"), sr = svg && svg.getBoundingClientRect();
  const live = [...m.querySelectorAll(".lgx-sign button, .lgx-biz-row button, .lgx-own button, .lgx-meeting button")].filter(vis), liveIn = live.filter(inView);
  const clipped = [...m.querySelectorAll("*")].filter(e => { if (!vis(e) || e.closest("svg")) return false; const cs = getComputedStyle(e); return (cs.overflow === "hidden" || cs.overflowX === "hidden") && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !/^(IMG|BUTTON|SELECT|INPUT)$/.test(e.tagName); }).map(e => e.className || e.tagName).slice(0, 6);
  const allVis = [...m.querySelectorAll("button,select,input,a[href],[tabindex]")].filter(e => vis(e) && !e.disabled && e.tabIndex >= 0);
  const tab0Seats = [...m.querySelectorAll(".lgx-plan .seat")].filter(s => s.getAttribute("tabindex") === "0").length;
  const negSeats = [...m.querySelectorAll(".lgx-plan .seat")].filter(s => s.getAttribute("tabindex") === "-1").length;
  return { seats: seats.length, seatsInView: seatsIn.length, hemiFullInView: !!sr && sr.top >= 60 && sr.bottom <= lim + 1, liveControls: live.length, liveControlsInView: liveIn.length, clipped, tabbables: allVis.length, tab0Seats, negSeats, hOverflow: Math.max(0, document.documentElement.scrollWidth - vw, m.scrollWidth - m.clientWidth), kbd: document.documentElement.getAttribute("data-ch73kbd") };
}, BAR);

const R = { schema: "federalis-ch76-verify/1", entry: "dist/ChamberV850/Game/index.html", entrySha256: crypto.createHash("sha256").update(fs.readFileSync(ENTRY)).digest("hex"), oldFinderTabPresses: 135, failures: [], rows: [], keyboard: [], live: [], parity: [], zoom: {}, launcher: {}, shots: [], pageErrors: [], consoleErrors: [] };
const fail = (what, d) => { R.failures.push({ what, ...d }); console.log("FAIL", what, JSON.stringify(d)); };

(async () => {
  const b = await chromium.launch();
  // A. Launcher: 26 modes preserved, default off, provisional full opens CH70 switches, CH73 keyboard overlay and corrected runtime.
  {
    const p = await open(b, LAUNCH, "", null);
    const l = await p.evaluate(() => ({ count: document.querySelectorAll("a.mode").length, ids: [...document.querySelectorAll("a.mode")].map(a => a.dataset.mode), hrefs: [...document.querySelectorAll("a.mode")].map(a => a.getAttribute("href")) }));
    R.launcher = { count: l.count, defaultOff: l.hrefs[l.ids.indexOf("default")] === "Game/index.html", hasFull: l.ids.includes("provisional-full"), hasAllCh70: ["chamber-a", "chamber-b", "history-a", "history-b"].every(x => l.ids.includes(x)), defaultQuery: l.hrefs[l.ids.indexOf("default")] };
    if (R.launcher.count !== 26 || !R.launcher.defaultOff || !R.launcher.hasFull || !R.launcher.hasAllCh70) fail("launcher modes/default", R.launcher);
    await p.screenshot({ path: path.join(SHOTS, "launcher.jpg"), type: "jpeg", quality: 80 });
    R.shots.push("shots/launcher.jpg");
    await Promise.all([p.waitForNavigation({ waitUntil: "load" }), p.locator('a.mode[data-mode="provisional-full"]').click()]);
    await p.waitForFunction(() => typeof newGame === "function" && typeof loadText === "function", null, { timeout: 30000 });
    const q = await p.evaluate(() => ({ c: document.documentElement.getAttribute("data-ch70c"), h: document.documentElement.getAttribute("data-ch70h"), k73: typeof window.CH73 === "object", rt: typeof rPower === "function" && typeof rPickTop === "function" && typeof rShuffle === "function", rp: typeof rPower === "function" ? rPower(.96, 10) : null }));
    R.launcher.clicked = q; R.runtime = { correctedFunctions: q.rt, rPowerSample: q.rp };
    if (q.c !== "B" || q.h !== "A" || !q.k73 || !q.rt) fail("launcher full-play click/runtime", q);
    await p.context().close();
  }
  // B. Default/off text parity vs rebuilt CH73 V849 (Legislature/History; dense/sparse/citizen, two seeds).
  for (const [name, boot] of [["dense", DENSE], ["sparse", SPARSE], ["citizen", CITIZEN]]) for (const seed of [5, 11]) {
    const a = await open(b, URL849, "", boot(seed)), c = await open(b, URL850, "", boot(seed));
    for (const t of ["Legislature", "History"]) { await show(a, t); await show(c, t); const same = (await mainText(a)) === (await mainText(c)); R.parity.push({ name, seed, tab: t, same }); if (!same) fail("default text parity", { name, seed, tab: t }); }
    if (a.errs.length || c.errs.length) fail("parity page errors", { name, seed, a: a.errs, c: c.errs });
    await a.context().close(); await c.context().close();
  }
  // C. Metrics and screenshots at four desktop sizes for original, CH70 A, CH70 B.
  for (const [w, h] of SIZES) for (const [variant, q] of [["original", ""], ["A", "?ch70c=A"], ["B", "?ch70c=B"]]) {
    const p = await open(b, URL850, q, LEGIS(5), { w, h });
    const m = await metrics(p);
    R.rows.push({ variant, w, h, ...m });
    const f = `chamber-${variant}-${w}x${h}.jpg`; await p.screenshot({ path: path.join(SHOTS, f), type: "jpeg", quality: 80 }); R.shots.push("shots/" + f);
    if (m.hOverflow > 0) fail("horizontal overflow", { variant, w, h, px: m.hOverflow });
    if (m.clipped.length) fail("clipped", { variant, w, h, clipped: m.clipped });
    if (m.tab0Seats !== 1 || m.negSeats !== m.seats - 1) fail("roving tabindex invariant", { variant, w, h, tab0: m.tab0Seats, neg: m.negSeats, seats: m.seats });
    if (m.kbd !== "1") fail("keyboard overlay marker", { variant, w, h, kbd: m.kbd });
    if (variant !== "original") {
      if (!m.hemiFullInView) fail("hemicycle not fully in view", { variant, w, h });
      if (m.seatsInView !== m.seats) fail("seating cut", { variant, w, h, seats: m.seats, inView: m.seatsInView });
      if (m.liveControlsInView !== m.liveControls) fail("live actions cut in A/B", { variant, w, h, total: m.liveControls, inView: m.liveControlsInView });
    } else {
      if (m.seats !== 99 || m.liveControls !== 6) fail("original seating/action total changed", { w, h, seats: m.seats, live: m.liveControls });
    }
    if (p.errs.length || p.consoleErrs.length) { fail("page errors", { variant, w, h, errs: p.errs, consoleErrs: p.consoleErrs }); R.pageErrors.push({ variant, w, h, errs: p.errs }); }
    await p.context().close();
  }
  // D. Real keyboard traversal, roving seat arrows, Enter/Space/click action parity, all 6 live controls reached.
  for (const [variant, q] of [["original", ""], ["A", "?ch70c=A"], ["B", "?ch70c=B"]]) for (const [w, h] of [[1280, 720], [1440, 900]]) {
    const p = await open(b, URL850, q, LEGIS(5), { w, h });
    await blur(p);
    const seen = []; let finder = null, filter = null, seat = null, firstSeatLabel = "";
    await p.evaluate(() => { window.__live = [...document.querySelectorAll(".lgx-sign button, .lgx-biz-row button, .lgx-own button, .lgx-meeting button")].filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && !e.closest("[hidden]"); }); });
    const liveTotal = await p.evaluate(() => window.__live.length);
    let presses = 0; const liveHit = new Set();
    while (presses < 160) {
      await p.keyboard.press("Tab"); presses++; const a = await activeInfo(p); seen.push(a);
      if (a.id === "lgx-member" && finder == null) finder = presses;
      if (a.id === "lgx-filter" && filter == null) filter = presses;
      if (/seat/.test(a.cls) && seat == null) { seat = presses; firstSeatLabel = a.label; }
      const hit = await p.evaluate(() => { const i = window.__live ? window.__live.indexOf(document.activeElement) : -1; return i; });
      if (hit >= 0) liveHit.add(hit);
      if (liveHit.size === liveTotal && finder && filter && seat) break;
    }
    // Seat focus: start again from the top and reach the roving seat by real Tab presses.
    await blur(p);
    for (let i = 0; i < 80 && !(await p.evaluate(() => /seat/.test((document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("class")) || ""))); i++) await p.keyboard.press("Tab");
    const seatBefore = await activeInfo(p);
    const seatStats = await p.evaluate(() => ({ zero: document.querySelectorAll(".lgx-plan .seat[tabindex='0']").length, neg: document.querySelectorAll(".lgx-plan .seat[tabindex='-1']").length }));
    await p.keyboard.press("ArrowRight"); const afterRight = await activeInfo(p);
    await p.keyboard.press("ArrowLeft"); const afterLeft = await activeInfo(p);
    await p.keyboard.press("End"); const afterEnd = await activeInfo(p);
    await p.keyboard.press("Home"); const afterHome = await activeInfo(p);
    const endpoints = await p.evaluate(() => { const s = [...document.querySelectorAll(".lgx-plan .seat")]; const lab = e => (e && (e.getAttribute("aria-label") || "")).trim(); return { first: lab(s[0]), last: lab(s[s.length - 1]) }; });
    const firstLabel = seatBefore.label;
    let enterPro = false, spacePro = false, clickPro = false;
    if (/seat/.test(seatBefore.cls)) {
      await p.keyboard.press("Enter"); await p.waitForTimeout(180); enterPro = await p.evaluate(() => PRO != null);
      await p.evaluate(() => { PRO = null; render(); }); await p.waitForTimeout(120);
      // Re-focus the same seat by accessible name, then press Space.
      await p.evaluate(l => { const s = [...document.querySelectorAll(".lgx-plan .seat")].find(x => (x.getAttribute("aria-label") || "").trim() === l); if (s) s.focus(); }, firstLabel);
      await p.keyboard.press("Space"); await p.waitForTimeout(180); spacePro = await p.evaluate(() => PRO != null);
      await p.evaluate(() => { PRO = null; render(); }); await p.waitForTimeout(120);
      await p.evaluate(l => { const s = [...document.querySelectorAll(".lgx-plan .seat")].find(x => (x.getAttribute("aria-label") || "").trim() === l); if (s) s.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, firstLabel);
      await p.waitForTimeout(180); clickPro = await p.evaluate(() => PRO != null);
      await p.evaluate(() => { PRO = null; render(); }); await p.waitForTimeout(80);
    }
    if (variant === "A" && w === 1440) { // screenshot focused seat ring
      await p.evaluate(() => { const s = document.querySelector(".lgx-plan .seat[tabindex='0']"); if (s) s.focus(); }); await p.waitForTimeout(120);
      await p.screenshot({ path: path.join(SHOTS, "keyboard-seat-focus-A-1440x900.jpg"), type: "jpeg", quality: 80 }); R.shots.push("shots/keyboard-seat-focus-A-1440x900.jpg");
    }
    const unnamed = seen.filter(a => a && a.tag !== "BODY" && !a.label && !/^(SELECT|INPUT)$/.test(a.tag)).length;
    const noRing = seen.filter(a => a && a.tag !== "BODY" && /^(BUTTON|A|SELECT|INPUT)$/.test(a.tag) && !a.ring).length;
    // Keyboard action parity: fresh page, Tab to the first chamber-business button, press Enter, compare HM/G across variants.
    {
      const q2 = await open(b, URL850, q, LEGIS(5), { w, h }); await blur(q2);
      const targetIdx = await q2.evaluate(() => { const live = [...document.querySelectorAll(".lgx-sign button, .lgx-biz-row button, .lgx-own button, .lgx-meeting button")].filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && !e.closest("[hidden]"); }); window.__live2 = live; return live.findIndex(x => x.matches(".lgx-biz-row button")); });
      let action = null;
      for (let i = 0; i < 160; i++) {
        await q2.keyboard.press("Tab");
        if (await q2.evaluate(idx => idx >= 0 && document.activeElement === window.__live2[idx], targetIdx)) {
          const before = await activeInfo(q2); await q2.keyboard.press("Enter"); await q2.waitForTimeout(180);
          action = await q2.evaluate(() => ({ hm: HM, h: (() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R; })(), label: document.querySelector(".lgx-plan .seat") ? "rendered" : "stale" })); action.labelBefore = before.label.slice(0, 30);
          break;
        }
      }
      await q2.context().close();
      const row = { variant, w, h, tabPressesToFinder: finder, tabPressesToFilter: filter, tabPressesToSeat: seat, oldFinderTabPresses: 135, liveTotal, liveReached: liveHit.size, seatFocus: seatBefore, afterRight: afterRight.label, afterLeft: afterLeft.label, afterEnd: afterEnd.label, afterHome: afterHome.label, endpoints, rovingZero: seatStats.zero, rovingNeg: seatStats.neg, enterPro, spacePro, clickPro, action, unnamed, noRing };
    R.keyboard.push(row);
    if (finder == null || finder > 45) fail("finder tab count not fixed", { variant, w, h, finder });
    if (filter == null || seat == null) fail("filter/seat keyboard unreachable", { variant, w, h, filter, seat });
    if (!(afterRight.label !== seatBefore.label && afterLeft.label === seatBefore.label && afterEnd.label === endpoints.last && afterHome.label === endpoints.first && endpoints.first !== endpoints.last)) fail("arrow roving seat focus", { variant, w, h, before: seatBefore.label, right: afterRight.label, left: afterLeft.label, end: afterEnd.label, home: afterHome.label, endpoints });
    if (seatStats.zero !== 1 || seatStats.neg !== 98) fail("roving tabindex count", { variant, w, h, seatStats });
    if (!(enterPro && spacePro && clickPro)) fail("seat action parity Enter/Space/click", { variant, w, h, enterPro, spacePro, clickPro });
    if (liveHit.size !== liveTotal || liveTotal !== 6) fail("keyboard did not reach all live actions", { variant, w, h, liveTotal, reached: liveHit.size });
      if (!action) fail("keyboard live action not activated", { variant, w, h });
      if (unnamed || noRing) fail("keyboard names/focus rings", { variant, w, h, unnamed, noRing });
      R.live.push({ variant, w, h, liveTotal, liveReached: liveHit.size, action });
    }
    if (p.errs.length || p.consoleErrs.length) { fail("keyboard page errors", { variant, w, h, errs: p.errs, consoleErrs: p.consoleErrs }); R.pageErrors.push({ variant, w, h, errs: p.errs }); }
    await p.context().close();
  }
  // Keyboard action parity across original/A/B: same HM and state hash after the same real keyboard action.
  {
    const keys = new Set(R.live.map(x => x.action && (x.action.hm + "|" + x.action.h)));
    R.actionParity = { keys: [...keys], same: keys.size === 1 && !keys.has("null|null") };
    if (!R.actionParity.same) fail("keyboard action parity across variants", R.actionParity);
  }
  // E. Zoom approximation and overlay only on Chamber.
  {
    const p = await open(b, URL850, "?ch70c=B", LEGIS(5), { w: 1440, h: 900 });
    for (const z of ["1.25", "0.8"]) {
      await p.evaluate(z => { document.body.style.zoom = z; }, z); await p.waitForTimeout(100);
      const cm = await metrics(p);
      R.zoom[z] = { overflow: cm.hOverflow, clipped: cm.clipped.length, seatsInView: cm.seatsInView, seats: cm.seats };
      if (cm.hOverflow > 1 || cm.clipped.length) fail("zoom layout", { z, ...R.zoom[z] });
      await p.evaluate(() => { document.body.style.zoom = ""; });
    }
    await show(p, "Office"); const offMarker = await p.evaluate(() => document.documentElement.getAttribute("data-ch73kbd"));
    if (offMarker !== null) fail("keyboard overlay outside Chamber", { offMarker });
    if (p.errs.length || p.consoleErrs.length) { fail("zoom page errors", { errs: p.errs, consoleErrs: p.consoleErrs }); R.pageErrors.push({ errs: p.errs }); }
    await p.context().close();
  }
  await b.close();
  R.summary = { failures: R.failures.length, rows: R.rows.length, keyboardRows: R.keyboard.length, parity: R.parity.filter(x => x.same).length + "/" + R.parity.length, liveParity: R.live.length, actionParity: R.actionParity && R.actionParity.same, shots: R.shots.length, maxFinderTabPresses: Math.max(...R.keyboard.map(x => x.tabPressesToFinder || 999)), oldFinderTabPresses: 135 };
  fs.writeFileSync(OUTJSON, JSON.stringify(R, null, 2) + "\n");
  console.log(JSON.stringify(R.summary, null, 2)); if (R.failures.length) console.log(JSON.stringify(R.failures.slice(0, 12), null, 2));
  process.exit(R.failures.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
