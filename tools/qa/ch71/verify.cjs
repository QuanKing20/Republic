"use strict";
// CH71 combined CH70 integration verification (real Chromium, real controls).
// Usage: NODE_PATH=<playwright node_modules> node tools/qa/ch71/verify.cjs [out.json]
// Covers: 15 tabs default + provisional full play on dense/sparse lives, citizen role, default/off parity vs CH68 V847,
// state/RNG purity, CH70 Chamber/History visibility at four desktop sizes, keyboard traversal and shortcuts, practical
// zoom check, launcher link, real new game/quarter/save/load. CH67 law/story checks run separately (tools/qa/ch67/verify.cjs)
// and the full CH70 72-row layout/action-parity matrix runs separately (tools/qa/ch70/verify.cjs) with env overrides.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require(process.env.PW || "playwright");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "docs", "ch71"), SHOTS = path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
const ENTRY = path.join(ROOT, "dist", "ChamberV848", "Game", "index.html");
const BASE_ENTRY = path.join(ROOT, "dist", "ChamberV847", "Game", "index.html");
const URL848 = pathToFileURL(ENTRY).href, URL847 = pathToFileURL(BASE_ENTRY).href;
const LAUNCH = pathToFileURL(path.join(ROOT, "dist", "ChamberV848", "LAUNCH.html")).href;
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const FULL = "?ch70c=B&ch70h=A&ch67l=A&ch67s=B";
const FULLQ = { ch70c: "B", ch70h: "A", ch67l: "A", ch67s: "B" };
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const NEWG = (seed, start = "office") => `newGame({st:"OH",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${start}"});G.intro=0;G.inbox=[];`;
const DENSE = seed => NEWG(seed) + `for(let i=0;i<10;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const SPARSE = seed => NEWG(seed) + `MN.on=0;PRO=null;tab="Office";render();`;
const LEGIS = seed => NEWG(seed) + `for(let i=0;i<9;i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;tab="Office";render();`;
const EXEC = seed => NEWG(seed) + `for(let i=0;i<13;i++){tick(1);G.inbox=[]}G.en=null;G.off=1;syncSeat();G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const CITIZEN = seed => NEWG(seed, "citizen") + `MN.on=0;PRO=null;tab="Office";render();`;
const BAR = 56;

async function open(b, url, query, boot, opt = {}) {
  const w = opt.w || 1440, h = opt.h || 900;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, offline: true }), p = await ctx.newPage();
  p.errs = []; p.consoleErrs = [];
  p.on("pageerror", e => p.errs.push(String(e && e.message || e).split("\n")[0]));
  p.on("console", m => { if (m.type() === "error") p.consoleErrs.push(m.text()); });
  await p.goto(url + (query || ""), { waitUntil: "load" }); await p.waitForTimeout(250);
  if (boot) { await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot); await p.waitForTimeout(220); }
  return p;
}
const hashG = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R; });
const mainText = p => p.evaluate(() => document.getElementById("main-content").innerText.replace(/\s+/g, " ").trim());
const show = async (p, t) => { await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(260); };
const metrics = p => p.evaluate(BAR => {
  const vh = innerHeight, vw = innerWidth, m = document.getElementById("main-content"), lim = vh - BAR;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !e.closest("[hidden]"); };
  const inView = e => { const r = e.getBoundingClientRect(); return r.top >= 60 && r.bottom <= lim + 1 && r.left >= 0 && r.right <= vw + 1; };
  const ctl = [...m.querySelectorAll("button:not([disabled]), select, input, summary, a[href]")].filter(vis);
  const svg = m.querySelector(".lgx-plan svg"), sr = svg && svg.getBoundingClientRect();
  const seats = [...m.querySelectorAll(".lgx-plan .seat")].filter(vis), seatsIn = seats.filter(e => { const r = e.getBoundingClientRect(); return r.bottom <= lim && r.top >= 60; });
  const clipped = [...m.querySelectorAll("*")].filter(e => { if (!vis(e) || e.closest("svg")) return false; const cs = getComputedStyle(e); return (cs.overflow === "hidden" || cs.overflowX === "hidden") && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !/^(IMG|BUTTON|SELECT|INPUT)$/.test(e.tagName); }).map(e => e.className || e.tagName).slice(0, 6);
  const ev = [...m.querySelectorAll(".ch70-ev, .career-timeline li")].filter(vis), evIn = ev.filter(inView);
  const live = [...m.querySelectorAll(".lgx-sign button, .lgx-biz-row button, .lgx-own button, .lgx-meeting button")].filter(vis), liveIn = live.filter(inView);
  return { contentH: Math.round(m.getBoundingClientRect().height), controlsTotal: ctl.length, controlsInView: ctl.filter(inView).length,
    hemiFullInView: !!sr && sr.top >= 60 && sr.bottom <= lim, hemiBottom: sr ? Math.round(sr.bottom) : null, seats: seats.length, seatsInView: seatsIn.length,
    hOverflow: Math.max(0, document.documentElement.scrollWidth - vw, m.scrollWidth - m.clientWidth), clipped, liveControls: live.length, liveControlsInView: liveIn.length, recordRows: ev.length, recordRowsInView: evIn.length };
}, BAR);

(async () => {
  const b = await chromium.launch(), R = { schema: "federalis-ch71-verify/1", entry: "dist/ChamberV848/Game/index.html", entrySha256: sha(ENTRY), failures: [], captures: [], pageErrors: [], consoleErrors: [], parity: [], purity: [], sizes: [], citizen: {}, keyboard: {}, zoom: {}, save: {}, launcher: {} };
  const fail = (what, d) => { R.failures.push({ what, ...d }); };
  // ---- A. 15 tabs default + provisional full play, dense and sparse careers (all captured)
  for (const [stateName, boot] of [["dense", DENSE(11)], ["sparse", SPARSE(5)]]) for (const [modeName, query] of [["default", ""], ["full", FULL]]) {
    const p = await open(b, URL848, query, boot);
    for (const t of TABS) {
      const nb = p.locator("nav button.nv").filter({ hasText: t }).first();
      if (await nb.count()) await nb.click(); else await p.evaluate(t => { tab = t; render(); }, t);
      await p.waitForTimeout(200);
      const info = await p.evaluate(() => ({ screen: document.querySelector("main.view") && document.querySelector("main.view").dataset.screen, textLen: (document.getElementById("main-content") || {}).innerText ? document.getElementById("main-content").innerText.trim().length : 0 }));
      const sc = await p.evaluate(() => ({ docOverflow: document.documentElement.scrollWidth - window.innerWidth, bodyOverflow: document.body.scrollWidth - window.innerWidth }));
      const name = `${stateName}-${modeName}-${t}`, file = `shots/${name}.jpg`;
      await p.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 82, animations: "disabled" });
      R.captures.push({ name, state: stateName, mode: modeName, tab: t, screen: info.screen, textLen: info.textLen, shot: file, docOverflow: sc.docOverflow, bodyOverflow: sc.bodyOverflow });
      if (info.screen !== t) fail("tab did not render", { name, screen: info.screen, expected: t });
      if (info.textLen < 20) fail("empty tab", { name, textLen: info.textLen });
      if (sc.docOverflow > 1 || sc.bodyOverflow > 1) fail("horizontal overflow", { name, ...sc });
    }
    if (modeName === "full") {
      await show(p, "Legislature"); const ch = await p.evaluate(() => ({ board: !!document.querySelector(".ch70-board.ch70-b"), seats: document.querySelectorAll(".lgx-plan .seat").length }));
      await show(p, "History"); const hi = await p.evaluate(() => ({ hist: !!document.querySelector(".ch70-hist.ch70-a"), ledger: !!document.querySelector(".ch70-ledger") }));
      await show(p, "Laws"); const la = await p.evaluate(() => ({ la: !!document.querySelector(".ch67-la") }));
      await show(p, "Stories"); const st = await p.evaluate(() => ({ sb: !!document.querySelector(".ch67-sb") }));
      R.captures.push({ modeCheck: modeName, state: stateName, ch, hi, la, st });
      if (!ch.board || !ch.seats) fail("full-play Chamber B missing", { stateName, ch });
      if (!hi.hist || !hi.ledger) fail("full-play History A missing", { stateName, hi });
      if (!la.la) fail("full-play Laws A missing", { stateName, la });
      if (!st.sb) fail("full-play Stories B missing", { stateName, st });
    }
    R.pageErrors.push(...p.errs.map(e => ({ stateName, modeName, e }))); R.consoleErrors.push(...p.consoleErrs.map(e => ({ stateName, modeName, e })));
    if (p.errs.length || p.consoleErrs.length) fail("console or page errors", { stateName, modeName, errs: p.errs, consoleErrs: p.consoleErrs });
    await p.context().close();
  }
  // ---- B. citizen role: 15 tabs default, clean console/overflow, captures
  {
    const p = await open(b, URL848, "", CITIZEN(101));
    const cit = await p.evaluate(() => ({ run: G.run, off: G.off, cit: G.me.cit, hasConstituency: !!(G.me.dst && G.me.dst.nm), officeText: (document.getElementById("main-content") || {}).innerText.replace(/\s+/g, " ").slice(0, 300) }));
    R.citizen = cit;
    if (cit.off >= 0) fail("citizen unexpectedly holds office", cit);
    for (const t of TABS) {
      await show(p, t);
      const info = await p.evaluate(() => ({ screen: document.querySelector("main.view") && document.querySelector("main.view").dataset.screen, textLen: (document.getElementById("main-content") || {}).innerText.trim().length }));
      const sc = await p.evaluate(() => ({ docOverflow: document.documentElement.scrollWidth - window.innerWidth, bodyOverflow: document.body.scrollWidth - window.innerWidth }));
      const file = `shots/citizen-default-${t}.jpg`;
      await p.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 82, animations: "disabled" });
      R.captures.push({ name: `citizen-default-${t}`, state: "citizen", mode: "default", tab: t, screen: info.screen, textLen: info.textLen, shot: file, docOverflow: sc.docOverflow, bodyOverflow: sc.bodyOverflow });
      if (info.screen !== t || info.textLen < 20) fail("citizen tab render", { tab: t, info });
      if (sc.docOverflow > 1 || sc.bodyOverflow > 1) fail("citizen horizontal overflow", { tab: t, ...sc });
    }
    R.pageErrors.push(...p.errs.map(e => ({ stateName: "citizen", e }))); R.consoleErrors.push(...p.consoleErrs.map(e => ({ stateName: "citizen", e })));
    if (p.errs.length || p.consoleErrs.length) fail("citizen console/page errors", { errs: p.errs, consoleErrs: p.consoleErrs });
    await p.context().close();
  }
  // ---- C. default/off parity against CH68 V847 (no query, and CH71 switches turned off via API)
  {
    const cases = [["dense", DENSE(5)], ["sparse", SPARSE(5)], ["citizen", CITIZEN(5)], ["dense11", DENSE(11)], ["sparse11", SPARSE(11)], ["citizen11", CITIZEN(11)]];
    for (const [name, boot] of cases) {
      const a = await open(b, URL847, "", boot), c = await open(b, URL848, "", boot), d = await open(b, URL848, FULL, boot);
      for (const t of ["Legislature", "History"]) {
        await show(a, t); await show(c, t);
        const same = (await mainText(a)) === (await mainText(c));
        R.parity.push({ name, tab: t, against: "V847 default", equal: same }); if (!same) fail("default off parity", { name, tab: t });
        await d.evaluate(() => { CH70.setChamber(""); CH70.setHistory(""); CH67.setStories(""); CH67.setLaws(""); }); await show(d, t);
        const sameOff = (await mainText(a)) === (await mainText(d));
        R.parity.push({ name, tab: t, against: "full switched off", equal: sameOff }); if (!sameOff) fail("full switches off parity", { name, tab: t });
      }
      await a.context().close(); await c.context().close(); await d.context().close();
    }
  }
  // ---- D. state/RNG purity under CH67 + CH70 switch states
  for (const [name, boot] of [["dense", DENSE(5)], ["sparse", SPARSE(11)], ["citizen", CITIZEN(5)]]) {
    const p = await open(b, URL848, "", boot); await show(p, "Legislature"); const h0 = await hashG(p), seq = [];
    for (const [c, h, l, s] of [["A", "", "", ""], ["B", "", "A", "B"], ["", "A", "", ""], ["", "B", "A", "B"], ["A", "B", "A", "B"], ["", "", "", ""]]) {
      const ok = await p.evaluate(([c, h, l, s]) => { if (!window.CH70 || !window.CH67) return false; CH70.setChamber(c); CH70.setHistory(h); CH67.setLaws(l); CH67.setStories(s); return true; }, [c, h, l, s]);
      if (!ok) fail("switches API missing", { name });
      for (const t of ["Legislature", "History"]) { await show(p, t); seq.push(await hashG(p)); }
    }
    const pass = seq.every(x => x === h0); R.purity.push({ name, steps: seq.length, ok: pass }); if (!pass) fail("state/RNG purity", { name });
    await p.context().close();
  }
  // ---- E. four desktop sizes on populated legislator + executive in provisional full play
  for (const [career, boot] of [["legislator", LEGIS(5)], ["executive", EXEC(5)]]) for (const [w, h] of SIZES) {
    const p = await open(b, URL848, FULL, boot, { w, h });
    await show(p, "Legislature"); const cm = await metrics(p), cshot = `shots/${career}-full-ChamberB-${w}.jpg`;
    await p.screenshot({ path: path.join(OUT, cshot), type: "jpeg", quality: 78, animations: "disabled" });
    await show(p, "History"); const hm = await metrics(p), hshot = `shots/${career}-full-HistoryA-${w}.jpg`;
    await p.screenshot({ path: path.join(OUT, hshot), type: "jpeg", quality: 78, animations: "disabled" });
    const row = { career, w, h, chamber: cm, history: hm, shots: [cshot, hshot] };
    R.sizes.push(row);
    if (!cm.hemiFullInView) fail("full-play hemicycle not above fold", { career, w, h, bottom: cm.hemiBottom });
    if (cm.seatsInView !== cm.seats || cm.seats < 99) fail("full-play seats cut", { career, w, h, seats: cm.seats, in: cm.seatsInView });
    if (cm.clipped.length) fail("clipped text", { career, w, h, screen: "Chamber", clipped: cm.clipped });
    if (hm.clipped.length) fail("clipped text", { career, w, h, screen: "History", clipped: hm.clipped });
    if (cm.hOverflow > 0 || hm.hOverflow > 0) fail("horizontal overflow", { career, w, h, cm: cm.hOverflow, hm: hm.hOverflow });
    if (hm.recordRowsInView < 1) fail("History A record not visible", { career, w, h, rows: hm.recordRows, in: hm.recordRowsInView });
    R.pageErrors.push(...p.errs.map(e => ({ career, w, e }))); R.consoleErrors.push(...p.consoleErrs.map(e => ({ career, w, e })));
    if (p.errs.length || p.consoleErrs.length) fail("size page/console errors", { career, w, errs: p.errs, consoleErrs: p.consoleErrs });
    await p.context().close();
  }
  // ---- F. keyboard traversal + CH70 shortcuts + zoom approximation
  {
    const p = await open(b, URL848, FULL, LEGIS(5));
    await show(p, "Legislature");
    await p.evaluate(() => { document.body.focus(); if (document.activeElement) document.activeElement.blur(); });
    let presses = 0, finder = null, filter = null; const seen = [];
    for (let i = 0; i < 140; i++) {
      await p.keyboard.press("Tab"); presses++;
      const cur = await p.evaluate(() => { const e = document.activeElement, cs = e && getComputedStyle(e); return e ? { id: e.id || "", cls: String(e.className || "").slice(0, 40), tag: e.tagName, name: e.getAttribute("aria-label") || e.textContent || "", ring: cs && (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== "none") } : null; });
      if (cur) { seen.push(cur); if (cur.id === "lgx-member" && finder == null) finder = presses; if (cur.id === "lgx-filter" && filter == null) filter = presses; }
      if (finder != null && filter != null) break;
    }
    const unnamed = seen.filter(s => !String(s.name || "").trim()).length, noRing = seen.filter(s => !s.ring).length;
    await show(p, "History");
    await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
    let chip = null, hp = 0, chipSeen = 0;
    for (let i = 0; i < 80; i++) {
      await p.keyboard.press("Tab"); hp++;
      const hit = await p.evaluate(() => { const e = document.activeElement; return e ? { chip: /ch70-chip/.test(String(e.className || "")), name: (e.getAttribute("aria-label") || e.textContent || "").trim() } : null; });
      if (hit && hit.chip) { chipSeen++; if (chip == null) chip = hp; if (chipSeen >= 2) break; }
    }
    const before = await p.evaluate(() => ({ c: document.documentElement.getAttribute("data-ch70c"), h: document.documentElement.getAttribute("data-ch70h") }));
    await p.keyboard.press("Alt+Shift+Y"); const afterY = await p.evaluate(() => document.documentElement.getAttribute("data-ch70c"));
    await p.keyboard.press("Alt+Shift+Y"); const afterY2 = await p.evaluate(() => document.documentElement.getAttribute("data-ch70c"));
    await p.keyboard.press("Alt+Shift+Y"); await p.keyboard.press("Alt+Shift+Y"); // restore B (A -> B)
    await p.keyboard.press("Alt+Shift+U"); const afterU = await p.evaluate(() => document.documentElement.getAttribute("data-ch70h"));
    await p.keyboard.press("Alt+Shift+U"); await p.keyboard.press("Alt+Shift+U"); // restore A
    R.keyboard = { finderTabPresses: finder, filterTabPresses: filter, unnamedControls: unnamed, controlsWithoutFocusRing: noRing, historyChipTabPresses: chip, chipsReached: chipSeen, before, afterY, afterY2, afterU };
    if (finder == null || filter == null) fail("keyboard cannot reach Chamber finder/filter", R.keyboard);
    if (unnamed) fail("keyboard controls without names", { unnamed });
    if (noRing) fail("keyboard controls without focus ring", { noRing });
    if (chip == null) fail("keyboard cannot reach History chips", { chipSeen });
    if (!(before.c === "B" && before.h === "A" && (afterY === "" || afterY == null) && afterY2 === "A" && afterU === "B")) fail("CH70 keyboard shortcuts", R.keyboard);
    // practical zoom check: body zoom approximation (not native browser zoom)
    for (const z of ["1.25", "0.8"]) {
      await p.evaluate(z => { document.body.style.zoom = z; }, z); await show(p, "Legislature"); const cm = await metrics(p); await show(p, "History"); const hm = await metrics(p);
      R.zoom[z] = { chamberOverflow: cm.hOverflow, historyOverflow: hm.hOverflow, chamberClipped: cm.clipped.length, historyClipped: hm.clipped.length };
      if (cm.hOverflow > 1 || hm.hOverflow > 1 || cm.clipped.length || hm.clipped.length) fail("zoom layout", { z, ...R.zoom[z] });
      await p.evaluate(() => { document.body.style.zoom = ""; });
    }
    R.pageErrors.push(...p.errs.map(e => ({ stage: "keyboard/zoom", e }))); if (p.errs.length) fail("keyboard/zoom page errors", { errs: p.errs });
    await p.context().close();
  }
  // ---- G. new career, quarter advance, save/load round trip in provisional full play
  {
    const p = await open(b, URL848, FULL, "");
    const r = await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 303, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; G.en = null;
      const q0 = G.n.q; tick(1); if (G.en) G.en.seen = 1; const q1 = G.n.q;
      const saved = saveText(); return { q0, q1, saved, bytes: saved.length, who: G.me.nm, office: G.off };
    });
    const p2 = await open(b, URL848, FULL, "");
    const loaded = await p2.evaluate(raw => { try { return !!loadText(raw); } catch (e) { return false; } }, r.saved);
    const h1 = await hashG(p), h2 = await hashG(p2);
    R.save = { q0: r.q0, q1: r.q1, advanced: r.q1 === r.q0 + 1, exportedBytes: r.bytes, loaded, hashMatch: h1 === h2, office: r.office };
    if (!R.save.advanced || !loaded || h1 !== h2) fail("new career/quarter/save failed", R.save);
    await p.context().close(); await p2.context().close();
  }
  // ---- H. launcher: 26 modes, click provisional full-play opens combined switches
  {
    const p = await open(b, LAUNCH, "", null);
    const l = await p.evaluate(() => ({ links: [...document.querySelectorAll("a.mode")].map(a => a.dataset.mode), hrefs: [...document.querySelectorAll("a.mode")].map(a => a.getAttribute("href")) }));
    R.launcher.count = l.links.length; R.launcher.hasFull = l.links.includes("provisional-full"); R.launcher.defaultOff = l.hrefs[l.links.indexOf("default")] === "Game/index.html";
    if (l.links.length !== 26 || !R.launcher.hasFull || !R.launcher.defaultOff) fail("launcher modes", R.launcher);
    await p.screenshot({ path: path.join(OUT, "shots", "launcher.jpg"), type: "jpeg", quality: 82, animations: "disabled" });
    if (R.launcher.hasFull) {
      await Promise.all([p.waitForNavigation({ waitUntil: "load" }), p.locator('a.mode[data-mode="provisional-full"]').click()]);
      await p.waitForFunction(() => typeof newGame === "function" && typeof loadText === "function", null, { timeout: 30000 });
      const q = await p.evaluate(() => ({ c: document.documentElement.getAttribute("data-ch70c"), h: document.documentElement.getAttribute("data-ch70h") }));
      R.launcher.clicked = q; if (q.c !== "B" || q.h !== "A") fail("launcher full-play click", q);
    }
    await p.context().close();
  }
  R.summary = { captures: R.captures.filter(c => c.shot).length, tabs: TABS.length, pageErrors: R.pageErrors.length, consoleErrors: R.consoleErrors.length, parity: R.parity.length, parityFailures: R.parity.filter(x => !x.equal).length, purity: R.purity.length, purityFailures: R.purity.filter(x => !x.ok).length, sizes: R.sizes.length, failures: R.failures.length };
  fs.writeFileSync(path.join(OUT, "verify.json"), JSON.stringify(R, null, 2) + "\n");
  console.log(JSON.stringify(R.summary, null, 2)); if (R.failures.length) console.log(JSON.stringify(R.failures.slice(0, 12), null, 2));
  await b.close(); process.exit(R.failures.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
