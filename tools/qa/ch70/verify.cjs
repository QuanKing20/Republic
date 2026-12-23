"use strict";
// CH70 verification (real browser, real controls). Usage: [AXE=path/axe.min.js] [PW=path/to/playwright] node tools/qa/ch70/verify.cjs [out.json] [shotsDir]
// Needs dist/ChamberV845 (original, CH67) and dist/ChamberV846 (CH70). Careers: sparse legislator, populated legislator, populated executive. Four desktop sizes.
const fs = require("fs"), path = require("path");
const { chromium } = require(process.env.PW || "playwright");
const out = process.argv[2] || "docs/ch70/verify.json", shots = process.argv[3] || "";
const axeSrc = process.env.AXE ? fs.readFileSync(process.env.AXE, "utf8") : null;
const R45 = path.resolve(process.env.CH70_ORIG || "dist/ChamberV845/Game"), R46 = path.resolve(process.env.CH70_GAME || "dist/ChamberV846-CH70/Game");
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const NEW = (seed, st, pt, se, start) => `newGame({st:"${st}",pt:"${pt}",sd:${seed},ix:-40,se:"${se}",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${start}"});G.intro=0;G.inbox=[];`;
const CAREERS = {
  sparse: s => NEW(s, "OH", "D", "safe", "office") + `MN.on=0;PRO=null;tab="Office";render();`,
  legislator: s => NEW(s, "OH", "D", "safe", "office") + `for(let i=0;i<9;i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;tab="Office";render();`,
  executive: s => NEW(s, "OH", "D", "comp", "office") + `for(let i=0;i<13;i++){tick(1);G.inbox=[]}G.en=null;G.off=1;syncSeat();G.cap=4;MN.on=0;PRO=null;tab="Office";render();`,
};
const BAR = 56; // fixed quarter bar at the bottom of the window
const open = async (b, root, w, h, q, boot) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => { if (m.type() === "error") p.errs.push("console: " + m.text()); });
  await p.goto("file://" + root + "/index.html?look=dusk&theme=foundation&" + q); await p.waitForTimeout(250);
  await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot); await p.waitForTimeout(150); return p;
};
const settle = p => p.evaluate(async () => { const urls = [...document.querySelectorAll("*")].map(e => (getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1]).filter(Boolean);
  const imgs = [...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })), bgs = urls.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; }));
  await Promise.race([Promise.all([...imgs, ...bgs]), new Promise(r => setTimeout(r, 3000))]); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
const show = async (p, t) => { await p.evaluate(t => { tab = t; render(); }, t); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await settle(p); };
const setV = (p, c, h) => p.evaluate(([c, h]) => { if (window.CH70) { CH70.setChamber(c); CH70.setHistory(h); } }, [c, h]);
const hashG = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R; });
const text = p => p.evaluate(() => document.querySelector("#main-content").innerText.replace(/\s+/g, " ").trim());
const metrics = p => p.evaluate(BAR => {
  const vh = innerHeight, vw = innerWidth, m = document.querySelector("#main-content"), lim = vh - BAR;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !e.closest("[hidden]"); };
  const inView = e => { const r = e.getBoundingClientRect(); return r.top >= 60 && r.bottom <= lim + 1 && r.left >= 0 && r.right <= vw + 1; };
  const ctl = [...m.querySelectorAll("button:not([disabled]), select, input, summary, a[href]")].filter(e => vis(e));
  const svg = m.querySelector(".lgx-plan svg"), sr = svg && svg.getBoundingClientRect();
  const seats = [...m.querySelectorAll(".lgx-plan .seat")].filter(vis), seatsIn = seats.filter(e => { const r = e.getBoundingClientRect(); return r.bottom <= lim && r.top >= 60; });
  const mr = m.getBoundingClientRect();
  const clipped = [...m.querySelectorAll("*")].filter(e => { if (!vis(e) || e.closest("svg")) return false; const cs = getComputedStyle(e); return (cs.overflow === "hidden" || cs.overflowX === "hidden") && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !/^(IMG|BUTTON|SELECT|INPUT)$/.test(e.tagName); }).map(e => e.className || e.tagName).slice(0, 6);
  const ev = [...m.querySelectorAll(".ch70-ev, .career-timeline li")].filter(vis), evIn = ev.filter(inView);
  const live = [...m.querySelectorAll(".lgx-sign button, .lgx-biz-row button, .lgx-own button, .lgx-meeting button")].filter(vis), liveIn = live.filter(inView);
  const rows = [...m.querySelectorAll(".lgx-biz-row, .vr")].filter(vis), rowsIn = rows.filter(inView);
  return { contentH: Math.round(mr.height), contentTop: Math.round(mr.top), controlsTotal: ctl.length, controlsInView: ctl.filter(inView).length, hemiFullInView: !!sr && sr.top >= 60 && sr.bottom <= lim, hemiBottom: sr ? Math.round(sr.bottom) : null, hemiW: sr ? Math.round(sr.width) : null,
    seats: seats.length, seatsInView: seatsIn.length, hOverflow: Math.max(0, document.documentElement.scrollWidth - vw, m.scrollWidth - m.clientWidth), liveControls: live.length, liveControlsInView: liveIn.length, clipped, recordRows: ev.length, recordRowsInView: evIn.length, listRowsInView: rowsIn.length, vh };
}, BAR);
const axe = async p => { if (!axeSrc) return null; await p.evaluate(s => (0, eval)(s), axeSrc); return p.evaluate(async () => { const r = await axe.run("#main-content", { runOnly: ["wcag2a", "wcag2aa"] }); return r.violations.map(v => v.id + ":" + v.nodes.length); }); };
const R = { meta: { when: new Date().toISOString(), sizes: SIZES, careers: Object.keys(CAREERS), bar: BAR }, rows: [], parity: [], purity: [], off: [], actions: [], keyboard: [], axe: [], failures: [] };
const fail = (k, d) => { R.failures.push({ k, ...d }); console.log("FAIL", k, JSON.stringify(d)); };
(async () => {
  const b = await chromium.launch();
  // ---- A. layout metrics, screenshots, errors, per career x size x screen x variant
  for (const [career, boot] of Object.entries(CAREERS)) for (const [w, h] of SIZES) {
    const base = await open(b, R45, w, h, "", boot(5)), pg = await open(b, R46, w, h, "", boot(5));
    for (const [tabName, screen] of [["Legislature", "Chamber"], ["History", "History"]]) {
      await show(base, tabName); const m0 = await metrics(base); R.rows.push({ career, w, h, screen, variant: "original", ...m0 });
      if (shots) await base.screenshot({ path: `${shots}/${career}-${screen}-original-${w}.jpg`, type: "jpeg", quality: 62 });
      for (const v of ["A", "B"]) {
        await setV(pg, screen === "Chamber" ? v : "", screen === "History" ? v : ""); await show(pg, tabName);
        const m = await metrics(pg); R.rows.push({ career, w, h, screen, variant: v, ...m });
        if (shots) await pg.screenshot({ path: `${shots}/${career}-${screen}-${v}-${w}.jpg`, type: "jpeg", quality: 62 });
        if (m.hOverflow > 0) fail("horizontal-overflow", { career, w, h, screen, v, px: m.hOverflow });
        if (m.clipped.length) fail("clipped", { career, w, h, screen, v, clipped: m.clipped });
        if (screen === "Chamber" && !m.hemiFullInView) fail("hemicycle-not-above-fold", { career, w, h, v, bottom: m.hemiBottom, vh: m.vh });
        if (screen === "Chamber" && m.seatsInView !== m.seats) fail("seats-cut", { career, w, h, v, seats: m.seats, in: m.seatsInView });
      }
      await setV(pg, "", "");
    }
    for (const x of [base, pg]) if (x.errs.length) fail("page-errors", { career, w, errs: x.errs.slice(0, 3) });
    await base.context().close(); await pg.context().close();
  }
  // ---- B. default off parity: V8.4.6 with no switch has the same Chamber and History text as V8.4.5
  for (const [career, boot] of Object.entries(CAREERS)) for (const seed of [5, 11, 23]) {
    const a = await open(b, R45, 1440, 900, "", boot(seed)), c = await open(b, R46, 1440, 900, "", boot(seed));
    for (const t of ["Legislature", "History"]) { await show(a, t); await show(c, t); const ta = await text(a), tc = await text(c), same = ta === tc; R.off.push({ career, seed, tab: t, same }); if (!same) fail("off-parity", { career, seed, t }); }
    await a.context().close(); await c.context().close();
  }
  // ---- C. state / RNG purity: G hash and RNG state unchanged by switching, rendering, and toggling variants
  for (const [career, boot] of Object.entries(CAREERS)) for (const seed of [5, 11, 23]) {
    const p = await open(b, R46, 1440, 900, "", boot(seed)); await show(p, "Legislature"); const h0 = await hashG(p), seq = [];
    for (const [c, h] of [["A", ""], ["B", ""], ["", ""], ["", "A"], ["", "B"], ["A", "B"]]) for (const t of ["Legislature", "History"]) { await setV(p, c, h); await show(p, t); seq.push(await hashG(p)); }
    const ok = seq.every(x => x === h0); R.purity.push({ career, seed, steps: seq.length, ok }); if (!ok) fail("state-purity", { career, seed });
    await p.context().close();
  }
  // ---- D. action parity: the same production control clicked in original, A and B yields the same saved state
  for (const [career, boot] of Object.entries(CAREERS)) for (const seed of [5, 11]) {
    const res = {};
    for (const [name, root, c] of [["original", R45, ""], ["A", R46, "A"], ["B", R46, "B"]]) {
      const p = await open(b, root, 1440, 900, c ? "ch70c=" + c : "", boot(seed)); await show(p, "Legislature");
      const did = [];
      const biz = await p.$(".lgx-biz-row button"); if (biz) { await biz.click(); await p.waitForTimeout(300); did.push("project:" + await p.evaluate(() => HM)); }
      const sg = await p.$(".lgx-sign button:not(.s)"); if (sg) { await sg.click(); await p.waitForTimeout(300); did.push("sign"); }
      const tabs = await p.$$(".lgx-chambers button"); if (tabs.length > 1) { await tabs[1].click(); await p.waitForTimeout(300); did.push("chamber:" + await p.evaluate(() => CHV)); }
      res[name] = { did: did.join(","), h: await hashG(p) }; await p.context().close();
    }
    const same = res.original.h === res.A.h && res.A.h === res.B.h && res.original.did === res.A.did && res.A.did === res.B.did; R.actions.push({ career, seed, did: res.original.did, same });
    if (!same) fail("action-parity", { career, seed, res });
  }
  // ---- E. History: filters and searches reach the same records; chips filter in place without render()
  for (const [career, boot] of Object.entries(CAREERS)) {
    const outv = {};
    for (const [name, root, q] of [["original", R45, ""], ["A", R46, "ch70h=A"], ["B", R46, "ch70h=B"]]) {
      const p = await open(b, root, 1440, 900, q, boot(5)); await show(p, "History");
      const hasSearch = await p.$("#vq"); let vr = "";
      if (hasSearch) { await p.fill("#vq", "act"); await p.selectOption("#vt", "all"); await p.waitForTimeout(150); vr = await p.evaluate(() => document.getElementById("vrl").innerText.replace(/\s+/g, " ")); }
      let chip = null; const c = await p.$(".ch70-chip[data-k='ms']:not([disabled])");
      if (c) { const r0 = await p.evaluate(() => window.__r = (window.__r || 0)); await p.evaluate(() => { const o = window.render; window.__rc = 0; window.render = function () { window.__rc++; return o.apply(this, arguments); }; }); await c.click(); chip = await p.evaluate(() => ({ rc: window.__rc, shown: [...document.querySelectorAll(".ch70-ev")].filter(e => !e.hidden).map(e => e.dataset.kind) })); }
      outv[name] = { vr, chip, errs: p.errs.length }; await p.context().close();
    }
    const parityVotes = outv.original.vr === outv.A.vr && outv.A.vr === outv.B.vr;
    const chipsOk = ["A", "B"].every(k => !outv[k].chip || (outv[k].chip.rc === 0 && outv[k].chip.shown.length > 0 && outv[k].chip.shown.every(x => x === "ms")));
    R.parity.push({ career, parityVotes, chipsOk, chip: { A: outv.A.chip, B: outv.B.chip } }); if (!parityVotes) fail("vote-search-parity", { career }); if (!chipsOk) fail("chip-filter", { career, A: outv.A.chip, B: outv.B.chip });
  }
  // ---- F. keyboard: Tab reaches the seating controls and the first live control; ARIA names; axe on the main content
  for (const [career, boot] of [["executive", CAREERS.executive], ["legislator", CAREERS.legislator]]) for (const [tabName, key] of [["Legislature", "ch70c"], ["History", "ch70h"]]) for (const v of ["A", "B"]) {
    const p = await open(b, R46, 1440, 900, key + "=" + v, boot(5)); await show(p, tabName);
    await p.evaluate(() => { document.querySelector("#main-content").setAttribute("tabindex", "-1"); document.querySelector("#main-content").focus(); });
    const seen = []; const tabLimit = 220; for (let i = 0; i < 220; i++) { if (tabName === "Legislature" && seen.some(s => s && s.id === "lgx-member") && seen.some(s => s && s.id === "lgx-filter")) break; await p.keyboard.press("Tab"); seen.push(await p.evaluate(() => { const e = document.activeElement, cs = e && getComputedStyle(e), r = e && e.getBoundingClientRect(); return e ? { t: e.tagName, id: e.id || "", c: (e.className && e.className.baseVal === undefined ? e.className : "").toString().slice(0, 30), name: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30), ring: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== "none", vis: r.width > 0 && r.top >= 0 && r.top < innerHeight } : null; })); }
    const named = seen.filter(s => s && s.t !== "BODY"), unnamed = named.filter(s => !s.name && s.t !== "SELECT" && s.t !== "INPUT");
    const hit = tabName === "Legislature" ? { finder: seen.some(s => s && s.id === "lgx-member"), filter: seen.some(s => s && s.id === "lgx-filter"), seat: seen.some(s => s && /seat/.test(s.c)) } : { chip: seen.some(s => s && /ch70-chip/.test(s.c)), goButton: seen.some(s => s && /ch70-go|ch70-chip|^$/.test(s.c)) };
    const ringBad = named.filter(s => !s.ring).length;
    const row = { career, tab: tabName, v, tabbed: named.length, unnamed: unnamed.length, noFocusRing: ringBad, ...hit }; R.keyboard.push(row);
    if (unnamed.length) fail("unnamed-control", { career, tabName, v, unnamed: unnamed.slice(0, 3) });
    if (tabName === "Legislature" && !(hit.finder && hit.filter)) fail("keyboard-unreachable", { career, tabName, v, hit });
    const ax = await axe(p); if (ax) { R.axe.push({ career, tab: tabName, v, violations: ax }); }
    await p.context().close();
  }
  await b.close(); R.summary = { failures: R.failures.length, rows: R.rows.length }; fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log("failures", R.failures.length, "rows", R.rows.length);
})();
