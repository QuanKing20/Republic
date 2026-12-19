"use strict";
// CH80 verification in real Chromium. Usage: node tools/qa/ch80/verify.cjs [out.json] [shotsDir]
// Needs dist/V850-PEOPLE (node tools/qa/ch80/build.js) and dist/V849-PORTRAIT (the CH77 package it was built on).
const fs = require("fs"), path = require("path");
const L = require("./lib.cjs"), { chromium, ROOT, pkgUrl, NEWG, open, show, settle } = L;
const OUT = process.argv[2] || path.join(ROOT, "docs/ch80/verify.json"), SHOTS = process.argv[3] || "";
const NEW = pkgUrl("dist/V850-PEOPLE"), OLD = pkgUrl("dist/V849-PORTRAIT");
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const R = { schema: "republic-ch80-verify/1", failures: [], launcher: null, parity: {}, modes: {}, density: [], scenes: [], interaction: {}, keyboard: {}, saveLoad: null, starts: {}, coexist: {} };
const fail = (what, d) => { R.failures.push({ what, ...d }); console.log("FAIL", what, JSON.stringify(d)); };
const gHash = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h; });
const text = p => p.evaluate(() => document.getElementById("main-content").innerText.replace(/\s+/g, " ").trim());
const shot = async (p, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => { const a = document.activeElement; a && a.blur && a.blur(); window.scrollTo(0, 0); const m = document.getElementById("main-content"); if (m) m.scrollTop = 0; }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(SHOTS, name + ".jpg"), type: "jpeg", quality: 78 }); };
const boot = (seed, start, q) => NEWG(seed, start) + (q ? `for(let i=0;i<${q};i++)tick();` : "");
// rows whose bottom edge sits above the fixed bottom bar (60 px) = visible without scrolling
const density = p => p.evaluate(() => { const vh = innerHeight - 60, sel = [".r80-row", ".ch57-tr", ".ch57-card", ".ch57-mrow", ".person-card"]; const out = {}; for (const s of sel) { const n = [...document.querySelectorAll(s)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= vh; }).length; if (n) out[s] = n; } return out; });
const over = p => p.evaluate(() => { const d = document.documentElement; const bad = [...document.querySelectorAll(".r80-ws *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }).length; return { page: d.scrollWidth > innerWidth + 1, offscreen: bad }; });
const rowsInfo = p => p.evaluate(() => [...document.querySelectorAll(".r80-row")].map(r => { const c = r.getBoundingClientRect(); return { w: c.width, h: c.height, clipped: [...r.children].filter(k => k.scrollWidth > k.clientWidth + 2 && getComputedStyle(k).overflow !== "hidden").length }; }));
(async () => {
  const b = await chromium.launch();
  // A. launcher
  { const c = await b.newContext(), pg = await c.newPage(); await pg.goto(pkgUrl("dist/V850-PEOPLE").replace("Game/index.html", "LAUNCH.html"));
    const links = await pg.evaluate(() => [...document.querySelectorAll("a.mode")].map(a => [a.dataset.mode, a.getAttribute("href")])); R.launcher = { links: links.length, ids: links.map(l => l[0]) };
    const old = JSON.parse(fs.readFileSync(path.join(ROOT, "dist/V849-PORTRAIT/CH75-MANIFEST.json"), "utf8")).modes;
    if (links.length !== 31) fail("launcher link count", { n: links.length }); old.forEach((m, i) => { if (links[i][0] !== m.id || links[i][1] !== m.query) fail("launcher mode differs from CH77", { m: m.id }); });
    if (links[0][1] !== "Game/index.html") fail("default is not all-off", {}); await c.close(); }
  // B. all-off parity against the untouched CH77 package, plus: no overlay trace without the switch
  { const a = await open(b, NEW, "", boot(7, "office")), z = await open(b, OLD, "", boot(7, "office")); R.parity = { gSame: (await gHash(a)) === (await gHash(z)), tabs: {} };
    for (const t of ["Office", "Legislature", "People", "Elections", "Laws", "News", "Economy"]) { await show(a, t); await show(z, t); const same = (await text(a)) === (await text(z)); R.parity.tabs[t] = same; if (!same) fail("off parity text differs", { t }); }
    const trace = await a.evaluate(() => ({ attr: document.documentElement.hasAttribute("data-ch80"), nodes: document.querySelectorAll("[class*=r80-]").length, fn: typeof S80open })); R.parity.trace = trace; if (trace.attr || trace.nodes || trace.fn !== "undefined") fail("overlay trace with switch off", trace);
    if (!R.parity.gSame) fail("default game state differs from CH77", {}); await a.context().close(); await z.context().close(); }
  // C. every launcher mode loads without errors
  for (const q of ["", "pid75=1&ch80=1", "pid75=1&ch80=1&ch57cat=1", "pid75=1&ch80=1&ch70c=B&ch70h=A&ch67l=A&ch67s=B"]) { const p = await open(b, NEW, q, boot(7, "office")); await show(p, "People"); const n = await p.evaluate(() => document.querySelectorAll(".r80-row").length);
    R.modes[q || "default"] = { errs: p.errs.length, failedRequests: p.bad.length, rows: n }; if (p.errs.length || p.bad.length) fail("mode errors", { q, errs: p.errs.slice(0, 3) }); if (q.includes("ch80") && n < 10) fail("desk shows too few rows", { q, n }); await p.context().close(); }
  // D. before/after scenes at four sizes + density
  const SC = [["before-default", "pid75=1", OLD], ["before-ch57A", "pid75=1&ch57=A", OLD], ["before-ch57B", "pid75=1&ch57=B", OLD], ["before-ch57C", "pid75=1&ch57=C", OLD], ["before-compact", "pid75=full&ch70c=B&ch70h=A&ch67l=A&ch67s=B", OLD], ["after-desk", "pid75=1&ch80=1", NEW], ["after-desk-cat2", "pid75=1&ch80=1&ch57cat=1", NEW], ["after-desk-chamberB", "pid75=1&ch80=1&ch70c=B&ch70h=A&ch67l=A&ch67s=B", NEW]];
  for (const [name, q, url] of SC) for (const [w, h] of SIZES) {
    const p = await open(b, url, q, boot(7, "office"), w, h); await show(p, "People"); const d = await density(p), o = await over(p), row = { scene: name, size: w + "x" + h, density: d, ...o, errs: p.errs.length, failedRequests: p.bad.length };
    if (name.startsWith("after")) { const ri = await rowsInfo(p); row.rows = ri.length; row.rowClipped = ri.filter(r => r.clipped).length; row.rowHeight = ri[0] && Math.round(ri[0].h); if (o.page || o.offscreen) fail("overflow", row); if (row.rowClipped) fail("clipped row cell", row); }
    if (row.errs || row.failedRequests) fail("scene errors", row); R.scenes.push(row); if (w === 1440 || name === "after-desk") await shot(p, `${name}-${w}x${h}`); await p.context().close();
  }
  // E. interaction outcomes: click, keyboard, filters, empty states, group, sort, dossier action parity
  { const p = await open(b, NEW, "pid75=1&ch80=1", boot(7, "office"), 1440, 900), I = R.interaction; await show(p, "People");
    const info = () => p.evaluate(() => { const h = document.querySelector(".r80-doss .profile-identity h2"); const d = document.querySelector(".r80-doss .drawer"); return { name: h ? h.textContent.trim() : null, pro: PRO, glance: document.querySelector(".r80-glance") ? document.querySelector(".r80-glance").dataset.r80Glance : null, btns: d ? [...d.querySelectorAll("button")].map(x => x.innerText.trim()).filter(Boolean) : [], inert: !!document.querySelector("#app > .shell[inert]") }; });
    const g0 = await gHash(p);
    await p.click('[data-r80-row] >> nth=3'); await p.waitForTimeout(500); await settle(p); const click = await info(); I.click = { name: click.name, pro: click.pro, glanceMatches: String(click.pro) === click.glance, inert: click.inert, gStable: (await gHash(p)) === g0 };
    if (!click.name || String(click.pro) !== click.glance || click.inert) fail("click did not pin the dossier", I.click);
    if (!I.click.gStable) fail("opening a dossier changed saved state", I.click);
    // keyboard: focus first row, ArrowDown x3, Enter -> same person
    await p.evaluate(() => { PRO = null; closeDw && closeDw(); }); await p.waitForTimeout(400);
    await p.focus('[data-r80-row] >> nth=0'); for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowDown"); const focused = await p.evaluate(() => document.activeElement.dataset.r80Row); await p.keyboard.press("Enter"); await p.waitForTimeout(500); await settle(p);
    const kb = await info(); const afterFocus = await p.evaluate(() => document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.r80Row : null);
    I.keyboard = { focused, pro: kb.pro, sameAsClick: kb.pro === click.pro, name: kb.name, focusKept: String(afterFocus) === String(kb.pro), btns: kb.btns.length }; R.keyboard = I.keyboard;
    if (kb.pro !== click.pro || kb.name !== click.name) fail("keyboard and click open different people", I.keyboard); if (!I.keyboard.focusKept) fail("focus lost after Enter", I.keyboard);
    I.actionParity = { desk: click.btns, same: JSON.stringify(click.btns) === JSON.stringify(kb.btns) };
    // dossier action parity vs the production drawer (desk off)
    const z = await open(b, OLD, "pid75=1", boot(7, "office")); await show(z, "People"); await z.evaluate(id => openPro(id), click.pro); await z.waitForTimeout(500);
    const prod = await z.evaluate(() => [...document.querySelectorAll("#app > .drawer button")].map(x => x.innerText.trim()).filter(Boolean)); I.actionParity.production = prod; I.actionParity.equal = JSON.stringify(prod) === JSON.stringify(click.btns); if (!I.actionParity.equal) fail("dossier buttons differ from production", I.actionParity); await z.context().close();
    // filters and empty states
    const st = async () => p.evaluate(() => ({ s: S80snap(), rows: document.querySelectorAll(".r80-row").length, empty: (document.querySelector("[data-r80-empty]") || {}).dataset ? document.querySelector("[data-r80-empty]").dataset.r80Empty : null, status: document.getElementById("r80-status").textContent }));
    await p.evaluate(() => { closeDw && closeDw(); }); await p.waitForTimeout(300);
    await p.click('[data-r80-hist="rec"]'); await p.waitForTimeout(250); I.histRecord = await st(); if (I.histRecord.empty !== "norecord") fail("fresh career: 'On record' must show the no-record empty state", I.histRecord);
    await p.click('[data-r80-hist="rival"]'); await p.waitForTimeout(250); I.histRival = await st(); if (I.histRival.empty !== "rival") fail("rivals empty state", I.histRival);
    await p.click('[data-r80-hist="none"]'); await p.waitForTimeout(250); I.histNone = await st(); if (I.histNone.rows < 90) fail("'None yet' should list the colleagues without dealings", I.histNone);
    await p.click('[data-r80-hist="all"]'); await p.fill("#people-search", "zzzz-nobody"); await p.waitForTimeout(300); I.search = await st(); if (I.search.empty !== "filters" || I.search.rows !== 0) fail("search empty state", I.search);
    await p.click("[data-r80-clear]"); await p.waitForTimeout(500); await settle(p); I.cleared = await st(); if (I.cleared.rows < 90) fail("clear filters did not restore the roster", I.cleared);
    const gi = await p.evaluate(() => { const c = G.cm[PCH][0]; return { id: c.id, n: c.mem.filter(i => !who(i).P).length }; }); await p.click(`[data-r80-grp="cm"][data-gid="${gi.id}"]`); await p.waitForTimeout(300); I.committee = { expect: gi.n, ...(await st()) }; if (I.committee.rows !== gi.n) fail("committee filter count", I.committee);
    await p.click(`[data-r80-grp="cm"][data-gid="${gi.id}"]`); await p.waitForTimeout(300); I.committeeOff = await st(); if (I.committeeOff.rows < 90) fail("committee toggle off", I.committeeOff);
    await p.click('[data-r80-grp="lead"]'); await p.waitForTimeout(300); I.leaders = await st(); await p.click('[data-r80-grp="lead"]'); await p.waitForTimeout(200);
    const wing = await p.evaluate(() => document.querySelector('[data-r80-grp="fac"]').dataset.gid); await p.click(`[data-r80-grp="fac"][data-gid="${wing}"]`); await p.waitForTimeout(300); I.wing = await st(); if (!(I.wing.rows > 0 && I.wing.rows < 98)) fail("wing filter", I.wing); await p.click(`[data-r80-grp="fac"][data-gid="${wing}"]`); await p.waitForTimeout(200);
    await p.selectOption("#people-sort", "cool"); await p.waitForTimeout(300); I.sortCool = await st(); await p.selectOption("#people-sort", "name"); await p.waitForTimeout(300);
    I.sortName = await p.evaluate(() => [...document.querySelectorAll(".r80-who b")].slice(0, 5).map(e => e.textContent)); if (JSON.stringify(I.sortName) !== JSON.stringify(I.sortName.slice().sort((a, c) => a.localeCompare(c)))) fail("name sort order", I.sortName);
    await p.selectOption("#people-party", "D"); await p.waitForTimeout(300); I.party = await st(); if (!(I.party.rows > 0 && I.party.rows < 98)) fail("party filter", I.party);
    await p.evaluate(() => { PPF = "all"; PSORT = "role"; PQ = ""; render(); }); await p.waitForTimeout(400);
    // real relationship states: put memories through the production remember() so the row shows history; then check chips and filters
    const rel = await p.evaluate(() => { const ids = peopleResults().chamber.slice(0, 40).map(m => m.id); const a = who(ids[10]), c = who(ids[11]); remember(a, "Backed your committee amendment", 3); remember(c, "Voted against your bill", -3); a.rel = 40; c.rel = -35; c.rv = 1; render(); return [a.id, c.id]; }); await p.waitForTimeout(500);
    I.relationship = await p.evaluate(ids => ids.map(id => { const r = document.querySelector(`[data-r80-row="${id}"]`); return r ? { trust: r.dataset.trust, text: r.querySelector(".r80-rel").innerText.replace(/\s+/g, " ") } : null; }), rel);
    if (!I.relationship[0] || I.relationship[0].trust !== "friendly" || !I.relationship[1] || I.relationship[1].trust !== "rival") fail("relationship cell does not reflect real memory", I.relationship);
    await show(p, "People"); await p.click('[data-r80-hist="rec"]'); await p.waitForTimeout(300); I.histRecordAfter = await st(); if (I.histRecordAfter.rows !== 2) fail("'On record' must list exactly the two people with memories", I.histRecordAfter);
    await p.click('[data-r80-hist="rival"]'); await p.waitForTimeout(300); I.rivalAfter = await st(); if (I.rivalAfter.rows !== 1) fail("rival filter", I.rivalAfter);
    await p.click('[data-r80-hist="rec"]'); await p.waitForTimeout(200); await p.click('[data-r80-row] >> nth=0'); await p.waitForTimeout(500); await settle(p); await shot(p, "after-desk-relationships-1440x900");
    await p.context().close(); }
  // F. save/reload identity with the desk on (same portrait per person, same selected dossier)
  { const p = await open(b, NEW, "pid75=1&ch80=1", boot(7, "office", 3)); await show(p, "People"); const r = await p.evaluate(() => { const ids = pid75Roster().map(x => x[1]), f = () => ids.map(i => pfFile(who(i))); const a = f(), t = saveText(), ok = loadText(t); const z = f(); return { people: ids.length, ok, same: JSON.stringify(a) === JSON.stringify(z), err: P75.err }; });
    await show(p, "People"); r.rowsAfter = await p.evaluate(() => document.querySelectorAll(".r80-row").length); R.saveLoad = r; if (!r.ok || !r.same || r.err || r.rowsAfter < 10) fail("save/load", r); await p.context().close(); }
  // G. sparse / full / citizen starts
  for (const [k, bt] of [["sparse", boot(11, "office")], ["full", boot(11, "office", 10)], ["citizen", boot(11, "citizen")]]) { const p = await open(b, NEW, "pid75=1&ch80=1", bt, 1440, 900); await show(p, "People");
    const row = await p.evaluate(() => ({ rows: document.querySelectorAll(".r80-row").length, empty: (document.querySelector("[data-r80-empty]") || { dataset: {} }).dataset.r80Empty || null, status: (document.getElementById("r80-status") || {}).textContent, caucuses: (G.cau || []).length, rail: !!document.querySelector(".r80-rail .r80-bench") })); row.errs = p.errs.length; row.density = await density(p); R.starts[k] = row;
    if (row.errs || (row.rows < 10 && !row.empty)) fail("start problem " + k, row); await shot(p, `start-${k}-1440x900`); await p.context().close(); }
  // H. CH57 coexistence: layouts A/B unchanged with the new package (switch off), desk yields when a CH57 layout is requested
  for (const v of ["A", "B"]) { const a = await open(b, NEW, `pid75=1&ch57=${v}`, boot(7, "office")), z = await open(b, OLD, `pid75=1&ch57=${v}`, boot(7, "office")); await show(a, "People"); await show(z, "People"); const same = (await text(a)) === (await text(z)); R.coexist["ch57" + v + "_off_parity"] = same; if (!same) fail("CH57 layout changed", { v });
    const y = await open(b, NEW, `pid75=1&ch80=1&ch57=${v}`, boot(7, "office")); await show(y, "People"); const t = await y.evaluate(() => ({ yield: document.documentElement.dataset.ch80Yield, desk: document.querySelectorAll(".r80-ws").length, ch57: document.querySelectorAll(".ch57-ws").length })); R.coexist["ch57" + v + "_with_ch80"] = t; if (t.yield !== "ch57" || t.desk || !t.ch57 || y.errs.length) fail("desk must yield to an explicit CH57 layout", t); await a.context().close(); await z.context().close(); await y.context().close(); }
  // I. second catalog: desk with a new career using catalog v2 shows the v2 pool, no shared faces
  { const p = await open(b, NEW, "pid75=1&ch80=1&ch57cat=1", boot(7, "office")); await show(p, "People"); const t = await p.evaluate(() => { const S = pid75Stats(); delete S.gapIds; return { catV: G.catV, stats: S, drawn: document.querySelectorAll(".r80-drawn").length, painted: document.querySelectorAll('[data-r80-face="painted"]').length }; }); R.coexist.catalog2 = t; if (t.catV !== 2 || t.stats.sharedPeople) fail("second catalog", t); await p.context().close(); }
  await b.close(); fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(R, null, 2) + "\n");
  console.log(JSON.stringify({ failures: R.failures.length }, null, 1)); process.exit(R.failures.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
