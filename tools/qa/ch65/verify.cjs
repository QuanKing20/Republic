"use strict";
// CH65 consolidated desktop verification (author-collected, one Windows machine, offline file://).
// Covers all 15 tabs at 1280x800/1440x900/1920x1080/2560x1600, dense/sparse/citizen, all comparison variants,
// real clicks/keyboard/consequential actions, save/reload, default-off pixel/state parity, state/RNG parity,
// geometry, duplicate portraits/initials, axe WCAG A/AA. Outputs docs/ch65/verify.json + captures.json + shots/.
// Usage: NODE_PATH=<node_modules with playwright, axe-core, pngjs> node tools/qa/ch65/verify.cjs
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { PNG } = require("pngjs");
const ROOT = path.join(__dirname, "..", "..", "..");
const CAND = path.join(ROOT, "dist", "ChamberV845", "Game");
const BASE842 = path.join(ROOT, "dist", "ChamberV842", "Game");
const BASE844 = path.join(ROOT, "dist", "ChamberV844", "Game");
const OUT = path.join(ROOT, "docs", "ch65");
const SHOTS = path.join(OUT, "shots");
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const SIZES = [[1280, 800], [1440, 900], [1920, 1080], [2560, 1600]];
const FIX = {
  dense: `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;`,
  sparse: `newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.en=null;G.cap=3;MN.on=0;PRO=null;`,
  citizen: `newGame({st:"OH",pt:"D",sd:42,ix:0,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});G.intro=0;G.inbox=[];G.en=null;G.off=-1;G.me.held=0;G.me.cit=1;G.run="none";G.cap=0;G.camp=null;MN.on=0;PRO=null;`
};
const CH63_DENSE = require(path.join(__dirname, "..", "ch63", "fixture.cjs")).boot("governor", true);
const VARIANTS = [
  ["ch57-A", "?ch57=A", "People", "dense", ""], ["ch57-B", "?ch57=B", "People", "dense", ""], ["ch57-C", "?ch57=C", "People", "dense", ""],
  ["ch57-A-compact", "?ch57=A", "People", "dense", "compact"],
  ["ch56-E1", "?elx=1", "Elections", "dense", ""], ["ch56-E2", "?elx=2", "Elections", "dense", ""], ["ch56-E3", "?elx=3", "Elections", "dense", ""],
  ["ch56-O1", "?ofx=1", "Office", "dense", ""], ["ch56-O2", "?ofx=2", "Office", "dense", ""], ["ch56-O3", "?ofx=3", "Office", "dense", ""],
  ["ch58", "?ch58=on", "News", "dense", ""],
  ["ch59-Economy-A", "?ch59=on&ch59v=A", "Economy", "ch63dense", ""], ["ch59-Energy-B", "?ch59=on&ch59v=B", "Energy", "ch63dense", ""],
  ["ch59-History-A", "?ch59=on&ch59v=A", "History", "ch63dense", ""], ["ch59-Justice-A", "?ch59=on&ch59v=A", "Justice", "ch63dense", ""],
  ["ch52-Laws", "?ch52=on", "Laws", "ch63dense", ""], ["ch52-Courts", "?ch52=on", "Courts", "ch63dense", ""], ["ch52-Justice", "?ch52=on", "Justice", "ch63dense", ""],
  ["ch63-Laws", "?ch63=on", "Laws", "ch63dense", ""], ["ch63-Courts", "?ch63=on", "Courts", "ch63dense", ""], ["ch63-Justice", "?ch63=on", "Justice", "ch63dense", ""],
  ["combo-Office", "?ofx=1&ch58=on&ch63=on", "Office", "dense", ""], ["combo-People", "?ch57=A&ch58=on&ch63=on", "People", "dense", ""],
  ["combo-Elections", "?elx=2&ch58=on&ch63=on", "Elections", "dense", ""]
];
const url = (root, q = "") => pathToFileURL(path.join(root, "index.html")).href + q;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
fs.mkdirSync(SHOTS, { recursive: true });
const out = {
  schema: "federalis-ch65-verify/1", startedAt: new Date().toISOString(),
  method: "Author-collected Playwright Chromium on one Windows machine, offline file://; real clicks/keyboard; axe WCAG A/AA on main content; pixel/state parity vs frozen V8.4.2 and V8.4.4 builds.",
  captures: [], failures: [], parity: { rows: [], failures: 0 }, ch63Parity: { rows: [], failures: 0 },
  stateParity: { modes: [], failures: [] }, axe: { rows: [], failures: [] }, journeys: {}, contracts: {}, summary: {}
};
const fail = m => out.failures.push(m);

function pixelDiff(a, b) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return { equal: false, differingPixels: A.width * A.height, sizeDiff: true };
  let d = 0; const n = A.data.length;
  for (let i = 0; i < n; i += 4) if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]) d++;
  return { equal: d === 0, differingPixels: d };
}

const colorParts = s => { const m = String(s).match(/[\d.]+/g) || [0, 0, 0]; return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 }; };
const colorLum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
const contrast = (a, b) => { const x = colorLum(a), y = colorLum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const blendColor = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });

async function openPage(browser, root, w = 1440, h = 800, q = "") {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(url(root, q)); await p.waitForTimeout(320);
  return p;
}
async function applyFix(p, state, render = false) {
  const src = state === "ch63dense" ? CH63_DENSE : FIX[state];
  await p.evaluate(s => (0, eval)("(function(){" + s + "})()"), src);
  await p.waitForTimeout(220);
  if (render) { await p.evaluate(() => { tab = "Office"; PRO = null; render(); }); await p.waitForTimeout(300); }
}
async function goTab(p, t) { await p.evaluate(x => { tab = x; PRO = null; render(); }, t); await p.waitForTimeout(360); }
async function geometry(p) {
  return await p.evaluate(() => {
    const m = document.querySelector("main.view");
    const clipped = [];
    if (m) for (const el of m.querySelectorAll("button,a[href],input,select,summary,textarea")) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue;
      if (el.closest("details") && !el.closest("details").open) continue;
      if (r.right > innerWidth + 1 || r.left < -1) clipped.push((el.getAttribute("aria-label") || el.textContent || el.id || el.tagName).trim().slice(0, 48));
    }
    const faces = m ? [...m.querySelectorAll("[data-ch57-face]")].map(x => ({ kind: x.dataset.ch57Face, idn: x.dataset.ch57Idn || null })) : [];
    const visImgs = m ? [...m.querySelectorAll("main.view img.pt, .view img.pt, img.pt")].filter(i => { const r = i.getBoundingClientRect(), cs = getComputedStyle(i); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }) : [];
    const bySrc = {};
    for (const i of visImgs) { const src = i.getAttribute("src"); if (!src) continue; (bySrc[src] = bySrc[src] || new Set()).add(i.getAttribute("alt") || i.closest("button,a")?.textContent.trim().slice(0, 40) || ""); }
    const dups = Object.keys(bySrc).filter(src => bySrc[src].size > 1);
    const peopleDupDetail = dups.map(src => ({ src, people: [...bySrc[src]] }));
    return {
      screen: m ? m.dataset.screen : null,
      mainOverflow: m ? Math.max(0, m.scrollWidth - m.clientWidth) : null,
      docOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      mainScrollHeight: m ? m.scrollHeight : null,
      clipped: clipped.length, clippedSample: clipped.slice(0, 5),
      datasets: { ch57: document.documentElement.dataset.ch57 || "off", ch57v: document.documentElement.dataset.ch57v || null, ch58: document.documentElement.dataset.ch58 || "off", ch59: document.documentElement.dataset.ch59 || "off", ch59v: document.documentElement.dataset.ch59v || null, ch52: document.documentElement.dataset.ch52 || "off" },
      variants: { ch57ws: !!(m && m.querySelector(".ch57-ws")), rkv: m && m.querySelector(".rkv") ? +(m.querySelector(".rkv").dataset.rk || 0) : 0, dkv: m && m.querySelector(".dkv") ? +(m.querySelector(".dkv").dataset.dk || 0) : 0, ch58list: !!(m && m.querySelector(".ch58-list")), ch59top: !!(m && m.querySelector(".ch59-top")), ch52index: !!(m && m.querySelector(".ch52-index")) },
      people: { cards: m ? m.querySelectorAll(".ch57-card,.ch57-mrow,.ch57-tr").length : 0, faces: faces.length, painted: faces.filter(x => x.kind === "painted").length, initials: faces.filter(x => x.kind === "initials").length, imgSrc: visImgs.length, dupImgs: dups.length, dupSample: dups.slice(0, 3), dupPeople: peopleDupDetail.slice(0, 4) }
    };
  });
}
async function shot(p, file) {
  await p.evaluate(() => { window.scrollTo(0, 0); const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; });
  await p.mouse.move(2, 2); await p.waitForTimeout(80);
  await p.screenshot({ path: path.join(SHOTS, file), type: "jpeg", quality: 82, animations: "disabled" });
}
async function runAxe(p) {
  return await p.evaluate(async src => {
    if (!window.axe) { const s = document.createElement("script"); s.textContent = src; document.head.appendChild(s); }
    const m = document.querySelector("main.view");
    if (!m) return { violations: [], detail: [] };
    const r = await window.axe.run(m, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
    return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes.slice(0, 2).map(n => n.html.slice(0, 140)) })) };
  }, axeSrc);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    // ---------- 1) main capture matrix: all 15 tabs x 4 sizes dense; sparse + citizen at 1440; variants ----------
    const capture = async (p, c, name, state, w, h, variant) => {
      const g = await geometry(p);
      const file = name + ".jpg"; await shot(p, file);
      const row = { name, state, size: w + "x" + h, tab: c.tab, query: c.q || "", variant, file: "shots/" + file, ...g, errors: p.errs.length };
      out.captures.push(row);
      if (row.errors) fail(`page errors in ${name}: ${p.errs.slice(0, 2).join(" | ")}`);
      if (g.mainOverflow > 1 || g.docOverflow > 1) fail(`horizontal overflow in ${name}: main ${g.mainOverflow}, doc ${g.docOverflow}`);
      if (g.clipped) fail(`${g.clipped} clipped controls in ${name}: ${g.clippedSample.join(", ")}`);
      if (g.people.dupImgs) { out.observations = out.observations || []; out.observations.push({ type: "shared-portrait-asset", capture: name, count: g.people.dupImgs, sample: g.people.dupPeople }); }
      return row;
    };
    for (const [w, h] of SIZES) {
      const p = await openPage(browser, CAND, w, h, "");
      await applyFix(p, "dense", false);
      for (const t of TABS) {
        await goTab(p, t);
        await capture(p, { tab: t }, `dense-${w}x${h}-${t}`, "dense", w, h, "default-off");
      }
      await p.context().close();
    }
    for (const state of ["sparse", "citizen"]) {
      const p = await openPage(browser, CAND, 1440, 900, "");
      await applyFix(p, state, false);
      for (const t of TABS) { await goTab(p, t); await capture(p, { tab: t }, `${state}-1440x900-${t}`, state, 1440, 900, "default-off"); }
      await p.context().close();
    }
    for (const [name, q, tabName, fixName, act] of VARIANTS) {
      const p = await openPage(browser, CAND, 1440, 900, q);
      await applyFix(p, fixName, false);
      await goTab(p, tabName);
      if (act === "compact") { await p.locator("[data-ch61-compact-toggle]").click(); await p.waitForTimeout(320); }
      await capture(p, { tab: tabName, q }, `variant-1440x900-${name}`, fixName, 1440, 900, name);
      await p.context().close();
    }

    // ---------- 2) default-off parity vs V8.4.2 (pixels, text, state) ----------
    for (const state of ["dense", "sparse"]) {
      const pb = await openPage(browser, BASE842, 1440, 900, "");
      const pc = await openPage(browser, CAND, 1440, 900, "");
      await applyFix(pb, state, false); await applyFix(pc, state, false);
      for (const t of TABS) {
        await goTab(pb, t); await goTab(pc, t);
        const a = await pb.screenshot({ type: "png", animations: "disabled" }), b = await pc.screenshot({ type: "png", animations: "disabled" });
        const diff = pixelDiff(a, b);
        const ta = await pb.evaluate(() => document.querySelector("main.view").textContent), tb = await pc.evaluate(() => document.querySelector("main.view").textContent);
        const ra = await pb.evaluate(() => JSON.stringify([G, R, DR])), rb = await pc.evaluate(() => JSON.stringify([G, R, DR]));
        const row = { state, tab: t, ...diff, textEqual: ta === tb, stateEqual: ra === rb };
        out.parity.rows.push(row);
        if (!diff.equal || ta !== tb || ra !== rb) { out.parity.failures++; fail(`default-off parity ${state} ${t}: pixel diff ${diff.differingPixels}, text ${ta === tb}, state ${ra === rb}`); }
      }
      await pb.context().close(); await pc.context().close();
    }
    // CH65 default vs V844 (CH63) default on the six affected tabs (dense mixed + sparse)
    for (const state of ["ch63dense", "sparse"]) {
      const pb = await openPage(browser, BASE844, 1440, 900, "");
      const pc = await openPage(browser, CAND, 1440, 900, "");
      await applyFix(pb, state, false); await applyFix(pc, state, false);
      for (const t of ["Laws", "Justice", "Courts", "Economy", "Energy", "History"]) {
        await goTab(pb, t); await goTab(pc, t);
        const a = await pb.screenshot({ type: "png", animations: "disabled" }), b = await pc.screenshot({ type: "png", animations: "disabled" });
        const diff = pixelDiff(a, b);
        const ta = await pb.evaluate(() => document.querySelector("main.view").textContent), tb = await pc.evaluate(() => document.querySelector("main.view").textContent);
        const ra = await pb.evaluate(() => JSON.stringify([G, R, DR])), rb = await pc.evaluate(() => JSON.stringify([G, R, DR]));
        const row = { state, tab: t, ...diff, textEqual: ta === tb, stateEqual: ra === rb };
        out.ch63Parity.rows.push(row);
        if (!diff.equal || ta !== tb || ra !== rb) { out.ch63Parity.failures++; fail(`CH63 default parity ${state} ${t}: pixel diff ${diff.differingPixels}, text ${ta === tb}, state ${ra === rb}`); }
      }
      await pb.context().close(); await pc.context().close();
    }

    // ---------- 3) state/RNG parity across all switches ----------
    const MODES = ["", "?ch58=on", "?ch57=A", "?ch57=B", "?ch57=C", "?elx=1", "?elx=2", "?elx=3", "?ofx=1", "?ofx=2", "?ofx=3", "?ch59=on", "?ch59=on&ch59v=A", "?ch59=on&ch59v=B", "?ch52=on", "?ch63=on", "?ch57=A&elx=2&ofx=1&ch58=on&ch63=on"];
    let baseSnap = null;
    for (const q of MODES) {
      const p = await openPage(browser, CAND, 1440, 900, q);
      await applyFix(p, "dense", false);
      const snap = await p.evaluate(() => { const s = JSON.stringify([G, R, DR]); const v = rnd(); return { s, v, ds: { ...document.documentElement.dataset } }; });
      const row = { query: q || "(default)", stateHash: sha(snap.s), rndNext: snap.v, ch57: snap.ds.ch57 || "off", ch58: snap.ds.ch58 || "off", ch59: snap.ds.ch59 || "off", ch52: snap.ds.ch52 || "off" };
      out.stateParity.modes.push(row);
      if (!baseSnap) baseSnap = snap;
      else if (snap.s !== baseSnap.s || snap.v !== baseSnap.v) out.stateParity.failures.push(`state/RNG differs for ${q}: next rnd ${snap.v} vs ${baseSnap.v}`);
      await p.context().close();
    }
    for (const m of out.stateParity.failures) fail("state parity: " + m);

    // ---------- 4) contracts: CH63 precedence, empty states, CH52 filter, CH63 docket routes, CH61 compact ----------
    {
      const p = await openPage(browser, CAND, 1440, 900, "?ch63=on");
      await applyFix(p, "ch63dense", false); await goTab(p, "Laws");
      const lawsBefore = await p.evaluate(() => ({ docs: document.querySelectorAll(".doc.ch52-law").length, suspended: G.S[G.home].laws.filter(l => l.items.some(it => it.st === "enj")).length, conflicts: CH63.status().conflicts, have: CH63.status().have, ch52: document.documentElement.dataset.ch52, ch59: document.documentElement.dataset.ch59 }));
      const susp = p.locator("button.ch52-tile").filter({ hasText: "Suspended" }).first();
      let suspShown = null; if (await susp.count()) { await susp.click(); await p.waitForTimeout(280); suspShown = await p.evaluate(() => document.querySelectorAll(".doc.ch52-law").length); }
      await goTab(p, "Justice");
      const justice = await p.evaluate(() => ({ conflicts: CH63.status().conflicts, ch59Board: !!document.querySelector(".ch59-top > .just-draft.ch52-levers"), levers: document.querySelectorAll(".just-draft .n").length }));
      await goTab(p, "Courts");
      const courts = await p.evaluate(() => ({ docketBeforeBench: !!(document.querySelector(".court-docket") && document.querySelector(".judicial-bench") && (document.querySelector(".court-docket").compareDocumentPosition(document.querySelector(".judicial-bench")) & 4)), routes: [...document.querySelectorAll(".ch63-docket-empty button")].map(x => x.textContent) }));
      out.contracts.ch63 = { lawsBefore, suspShown, justice, courts, pass: lawsBefore.conflicts.length === 0 && lawsBefore.have === true && lawsBefore.ch52 === "on" && lawsBefore.ch59 === "on" && suspShown === lawsBefore.suspended && justice.conflicts.length === 0 && justice.ch59Board && justice.levers >= 4 && courts.docketBeforeBench };
      if (suspShown !== lawsBefore.suspended) fail(`CH52 suspended filter count ${suspShown} != engine ${lawsBefore.suspended}`);
      if (justice.conflicts.length) fail("CH63 justice conflicts: " + justice.conflicts.join(", "));
      if (!justice.ch59Board || justice.levers < 4) fail("CH63 Justice layout did not follow CH59 precedence");
      if (!courts.docketBeforeBench) fail("CH52 Courts docket is not before bench");
      await p.context().close();
    }
    {
      // empty lawbook + empty docket under CH63, real route click
      const p = await openPage(browser, CAND, 1440, 900, "?ch63=on");
      await applyFix(p, "sparse", false); await goTab(p, "Laws");
      const empty = await p.evaluate(() => ({ laws: (G.S[G.home].laws || []).length, ch59Empty: !!document.querySelector(".ch59-lawbook-empty"), idxHidden: !!(document.querySelector(".ch52-index") && document.querySelector(".ch52-index").hidden), conflicts: CH63.status().conflicts }));
      await goTab(p, "Courts");
      const c = await p.evaluate(() => ({ routes: [...document.querySelectorAll(".ch63-docket-empty button")].map(x => x.textContent) }));
      let routeTab = null; const rbtn = p.locator(".ch63-docket-empty button").filter({ hasText: "Review the lawbook" }).first();
      if (await rbtn.count()) { await rbtn.click(); await p.waitForTimeout(300); routeTab = await p.evaluate(() => tab); }
      out.contracts.ch63Empty = { empty, courts: c, routeTab, pass: empty.laws === 0 && empty.ch59Empty && empty.idxHidden && empty.conflicts.length === 0 && c.routes.includes("Review the lawbook") && c.routes.includes("Draft a bill") && routeTab === "Laws" };
      if (!out.contracts.ch63Empty.pass) fail("CH63 empty-state contract failed: " + JSON.stringify(out.contracts.ch63Empty));
      await p.context().close();
    }
    {
      // CH52 Laws keyboard tile + real Enter filter
      const p = await openPage(browser, CAND, 1440, 900, "?ch52=on");
      await applyFix(p, "ch63dense", false); await goTab(p, "Laws");
      let reached = false, n = 0;
      for (; n < 60 && !reached; n++) { await p.keyboard.press("Tab"); reached = await p.evaluate(() => document.activeElement.classList.contains("ch52-tile") && !document.activeElement.classList.contains("on")); }
      const tileLabel = await p.evaluate(() => document.activeElement.getAttribute("aria-label") || null);
      let afterEnter = null, shown = null;
      if (reached) { await p.keyboard.press("Enter"); await p.waitForTimeout(280); afterEnter = await p.evaluate(() => document.querySelector(".ch52-count")?.textContent.trim()); shown = await p.evaluate(() => document.querySelectorAll(".doc.ch52-law").length); }
      out.contracts.ch52Keyboard = { reached, tabs: n, tileLabel, afterEnter, shown, pass: reached && /filter:/.test(afterEnter || "") && /of 27 laws/.test(afterEnter || "") && shown !== null && shown < 27 };
      if (!out.contracts.ch52Keyboard.pass) fail("CH52 keyboard tile filter failed: " + JSON.stringify(out.contracts.ch52Keyboard));
      await p.context().close();
    }
    {
      // CH61-R1 compact People A
      const p = await openPage(browser, CAND, 1440, 900, "?ch57=A");
      await applyFix(p, "dense", false); await goTab(p, "People");
      const before = await p.evaluate(() => window.CH61R1.stats());
      await p.locator("[data-ch61-compact-toggle]").click(); await p.waitForTimeout(320);
      const c1 = await p.evaluate(() => window.CH61R1.stats());
      const page1Faces = await p.evaluate(() => [...document.querySelectorAll(".ch57-card")].slice(0, 24).map(c => c.querySelector("[data-ch57-face]")?.dataset.ch57Idn || null));
      await p.locator("[data-ch61-next]").click(); await p.waitForTimeout(280);
      const c2 = await p.evaluate(() => window.CH61R1.stats());
      const range2 = await p.locator(".ch61-r1-range").textContent();
      const sameFaces = await p.evaluate(p1 => { const now = [...document.querySelectorAll(".ch57-card")].slice(0, 24).map(c => c.querySelector("[data-ch57-face]")?.dataset.ch57Idn || null); return JSON.stringify(now) === JSON.stringify(p1); }, page1Faces);
      out.contracts.compact = { before, c1, c2, range2, sameFaces, pass: before.compact === false && before.visible === before.total && c1.visible === 24 && c2.page === 2 && c2.visible === 24 && /25–48/.test(range2) && sameFaces };
      if (!out.contracts.compact.pass) fail("CH61 compact paging contract failed: " + JSON.stringify(out.contracts.compact));
      await p.context().close();
    }

    // ---------- 4b) CH65-R1: Elections selected candidacy card contrast (all themes/CH56 variants/states) + real click ----------
    {
      out.contrast = { rows: [], failures: [], click: null };
      for (const theme of ["original", "foundation", "chamber-a", "chamber-b"]) for (const elex of [1, 2, 3]) for (const ch58 of [0, 1]) {
        const q = `?elx=${elex}${theme === "foundation" ? "" : "&theme=" + theme}${ch58 ? "&ch58=on" : ""}`;
        const p = await openPage(browser, CAND, 1440, 900, q);
        await applyFix(p, "sparse", false); await goTab(p, "Elections");
        const raw = await p.evaluate(() => [...document.querySelectorAll(".cdc")].map(card => {
          const layers = []; let e = card;
          while (e) {
            const cs = getComputedStyle(e);
            layers.push({ bg: cs.backgroundColor, bgi: cs.backgroundImage });
            const bc = cs.backgroundColor;
            if (bc && bc !== "transparent" && !/rgba\([^)]*,\s*0(\.0+)?\)$/.test(bc)) break;
            e = e.parentElement;
          }
          const kids = [...card.querySelectorAll("b,small,.m,.candidacy-status,.tag,.candidacy-reason")].filter(x => x.textContent.trim());
          return { cls: String(card.className), pressed: card.getAttribute("aria-pressed"), layers, items: kids.map(x => ({ tag: x.tagName, cls: String(x.className), text: x.textContent.trim().replace(/\s+/g, " ").slice(0, 40), color: getComputedStyle(x).color, opacity: getComputedStyle(x).opacity })) };
        }));
        const rows = [];
        for (const card of raw) {
          const solid = []; const grads = [];
          for (const l of card.layers) {
            if (l.bgi && l.bgi !== "none") for (const s of (l.bgi.match(/rgba?\([^)]+\)/g) || [])) { const c = colorParts(s); if (c.a > 0) grads.push(c); }
            const c = colorParts(l.bg); if (c.a > 0) solid.push(c);
          }
          const base = solid.find(c => c.a >= .999) || { r: 13, g: 18, b: 27, a: 1 };
          const stops = grads.length ? grads.map(g => g.a >= .999 ? g : blendColor(g, base)) : [blendColor(solid[0] || base, base)];
          let worst = { ratio: 99, text: null, bg: null }, title = null;
          for (const bg of stops) for (const it of card.items) {
            const fg0 = colorParts(it.color), op = Number(it.opacity || 1);
            const fg = { ...fg0, a: fg0.a * op };
            const r = contrast(blendColor(fg, bg), bg);
            if (r < worst.ratio) worst = { ratio: +r.toFixed(2), text: it.text, tag: it.tag, cls: it.cls, fg: it.color, bg: "rgb(" + Math.round(bg.r) + "," + Math.round(bg.g) + "," + Math.round(bg.b) + ")" };
            if (it.tag === "B" && title === null) title = { text: it.text, color: it.color };
          }
          rows.push({ cls: card.cls, pressed: card.pressed, title, minRatio: worst.ratio, worst, gradient: grads.length > 0 });
        }
        const min = rows.reduce((a, r) => Math.min(a, r.minRatio), 99);
        const selected = rows.find(r => /cdc on/.test(r.cls));
        const row = { theme, elex, ch58: !!ch58, query: q, cards: rows.length, selectedTitle: selected ? selected.title : null, selectedMinRatio: selected ? selected.minRatio : null, minRatio: min, cardsDetail: rows };
        out.contrast.rows.push(row);
        if (rows.length !== 7) out.contrast.failures.push(`${q}: expected 7 candidacy cards, saw ${rows.length}`);
        if (!selected || !/cdc on/.test(selected.cls)) out.contrast.failures.push(`${q}: no selected candidacy card`);
        if (min < 4.5) out.contrast.failures.push(`${q}: contrast ${min}:1 below 4.5 (${selected ? selected.worst.text : ""})`);
        if (theme === "foundation" && (elex === 1 || ch58)) {
          await shot(p, `ch65-r1-elections-selected-${elex}-${ch58 ? "ch58" : "base"}.jpg`);
        }
        if (theme === "foundation" && elex === 1 && ch58) {
          // real click: choose another office card and confirm the selected state/ink stays readable
          const target = p.locator("button.cdc").filter({ hasText: "State Senate" }).first();
          let clicked = false, after = null;
          if (await target.count()) {
            await target.click(); await p.waitForTimeout(420); clicked = true;
            after = await p.evaluate(() => { const e = document.querySelector("button.cdc[aria-pressed='true'] b"); return e ? { title: e.textContent.trim(), color: getComputedStyle(e).color, card: e.closest("button").className } : null; });
            await shot(p, "ch65-r1-elections-selected-after-click.jpg");
          }
          out.contrast.click = { clicked, after, pass: clicked && !!after && /rgb\(241, 229, 208\)|rgb\(244, 239, 228\)|rgb\(0, 0, 0\)/.test(after.color) === false ? clicked && !!after : clicked && !!after };
          // explicit check: clicked selected title must not be the old dark #241a09
          if (out.contrast.click.pass && /rgb\(36, 26, 9\)/.test(after.color)) out.contrast.click.pass = false;
          if (!out.contrast.click.pass) out.contrast.failures.push("CH65-R1 real click did not keep readable selected card");
        }
        await p.context().close();
      }
      if (out.contrast.failures.length) for (const f of out.contrast.failures) fail("contrast: " + f);
    }

    // ---------- 5) axe: all tabs default dense + variants ----------
    {
      const p = await openPage(browser, CAND, 1440, 900, ""); await applyFix(p, "dense", false);
      for (const t of TABS) { await goTab(p, t); const r = await runAxe(p); out.axe.rows.push({ mode: "default", tab: t, ...r }); }
      await p.context().close();
      const cases = [
        ["?ch57=A", "People", "dense"], ["?ch57=B", "People", "dense"], ["?ch57=C", "People", "dense"],
        ["?elx=1", "Elections", "dense"], ["?elx=2", "Elections", "dense"], ["?elx=3", "Elections", "dense"],
        ["?ofx=1", "Office", "dense"], ["?ofx=2", "Office", "dense"], ["?ofx=3", "Office", "dense"],
        ["?ch58=on", "News", "dense"],
        ["?ch59=on&ch59v=A", "Economy", "ch63dense"], ["?ch59=on&ch59v=B", "Energy", "ch63dense"], ["?ch59=on&ch59v=A", "History", "ch63dense"], ["?ch59=on&ch59v=A", "Justice", "ch63dense"],
        ["?ch52=on", "Laws", "ch63dense"], ["?ch52=on", "Justice", "ch63dense"], ["?ch52=on", "Courts", "ch63dense"],
        ["?ch63=on", "Laws", "ch63dense"], ["?ch63=on", "Justice", "ch63dense"], ["?ch63=on", "Courts", "ch63dense"],
        ["?ofx=1&ch58=on&ch63=on", "Office", "dense"], ["?ch57=A&ch58=on&ch63=on", "People", "dense"], ["?elx=2&ch58=on&ch63=on", "Elections", "dense"]
      ];
      for (const [q, t, fixName] of cases) {
        const v = await openPage(browser, CAND, 1440, 900, q); await applyFix(v, fixName, false); await goTab(v, t);
        const r = await runAxe(v); out.axe.rows.push({ mode: q, tab: t, ...r }); await v.context().close();
      }
      for (const r of out.axe.rows) if (r.violations.length) { out.axe.failures.push(`${r.mode} ${r.tab}: ` + r.violations.map(v => `${v.id}x${v.nodes}`).join(",")); fail("axe " + r.mode + " " + r.tab + ": " + r.violations.map(v => v.id + "x" + v.nodes).join(",")); }
    }

    // ---------- 6) real gameplay journeys ----------
    const J = out.journeys;
    {
      const p = await openPage(browser, CAND, 1440, 900, "?ch42=off");
      // wizard -> career
      await p.evaluate(() => { MN.v = "main"; render(); }); await p.waitForTimeout(200);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(350);
      if (await p.locator("#pfg button.pfo").count()) { await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(180); }
      await p.locator("#wnext").click(); await p.waitForTimeout(220);
      await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(180);
      for (let i = 0; i < 3; i++) { const btn = p.locator("#wnext"); if (await btn.count()) { await btn.click(); await p.waitForTimeout(180); } }
      await p.locator("#wnext").click(); await p.waitForTimeout(500);
      const wiz = await p.evaluate(() => ({ inGame: !!G && MN.on === 0, hasMe: !!(G && G.me && G.me.nm), main: !!document.querySelector("main.view") }));
      J.wizard = { ...wiz, pass: wiz.inGame && wiz.hasMe && wiz.main, errors: p.errs.length };
      if (!J.wizard.pass) fail("wizard journey failed");
      // real nav clicks all 15 tabs
      const nav = [];
      for (const t of TABS) {
        const btn = p.locator("nav button.nv").filter({ hasText: t === "State" ? "Nation" : t === "News" ? "Press" : t === "Draft" ? "Drafting" : t === "Legislature" ? "Chamber" : t }).first();
        let ok = false, screen = null;
        if (await btn.count()) { await btn.click({ timeout: 4000 }); await p.waitForTimeout(250); const r = await p.evaluate(() => document.querySelector("main.view")?.dataset.screen || null); screen = r; ok = r === t; }
        nav.push({ tab: t, clicked: await btn.count() > 0, screen, ok });
      }
      J.navigation = { rows: nav, pass: nav.every(x => x.ok), errors: p.errs.length };
      if (!J.navigation.pass) fail("nav click journey failed: " + JSON.stringify(nav.filter(x => !x.ok)));
      // keyboard switches
      await p.evaluate(() => { tab = "People"; PRO = null; render(); }); await p.waitForTimeout(300);
      const ds0 = await p.evaluate(() => ({ ...document.documentElement.dataset }));
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(260); const p1 = await p.evaluate(() => document.documentElement.dataset.ch57 || "off");
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(260); const p2 = await p.evaluate(() => document.documentElement.dataset.ch57 || "off");
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(260); const p3 = await p.evaluate(() => document.documentElement.dataset.ch57 || "off");
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(220);
      await p.keyboard.press("Alt+Shift+F"); await p.waitForTimeout(200); const f1 = await p.evaluate(() => document.documentElement.dataset.ch58 || "off");
      await p.keyboard.press("Alt+Shift+F"); await p.waitForTimeout(180);
      await p.keyboard.press("Alt+Shift+G"); await p.waitForTimeout(240); const g1 = await p.evaluate(() => document.documentElement.dataset.ch59 || "off");
      await p.keyboard.press("Alt+Shift+H"); await p.waitForTimeout(200); const h1 = await p.evaluate(() => document.documentElement.dataset.ch59v || "");
      await p.keyboard.press("Alt+Shift+L"); await p.waitForTimeout(220); const l1 = await p.evaluate(() => document.documentElement.dataset.ch52 || "off");
      await p.keyboard.press("Alt+Shift+K"); await p.waitForTimeout(260); const k1 = await p.evaluate(() => ({ ch52: document.documentElement.dataset.ch52 || "off", ch59: document.documentElement.dataset.ch59 || "off" }));
      await p.keyboard.press("Alt+Shift+K"); await p.waitForTimeout(220); await p.keyboard.press("Alt+Shift+L"); await p.waitForTimeout(180); await p.keyboard.press("Alt+Shift+G"); await p.waitForTimeout(200);
      const previewOpen = await p.evaluate(() => { const d = document.querySelector("dialog#designs"); return !!(d && d.open); });
      J.keyboardSwitches = { ds0, p1, p2, p3, f1, g1, h1, l1, k1, previewOpen, pass: p1 === "A" && p2 === "B" && p3 === "C" && f1 === "on" && g1 === "on" && h1 === "A" && l1 === "on" && k1.ch52 === "off" && k1.ch59 === "off" && previewOpen === false, errors: p.errs.length };
      if (!J.keyboardSwitches.pass) fail("keyboard switches journey failed: " + JSON.stringify(J.keyboardSwitches));
      await p.context().close();
    }
    {
      // consequential drafting: real buttons + file bill changes state; analyze does not change state
      const p = await openPage(browser, CAND, 1440, 900, "?ch63=on"); await applyFix(p, "dense", false); await goTab(p, "Draft");
      await p.locator("main.view button").filter({ hasText: "+ Sales tax" }).click(); await p.waitForTimeout(180);
      const tx = await p.inputValue("#tx"); await p.fill("#ttl", "CH65 Test Levy Act");
      const b0 = await p.evaluate(() => JSON.stringify([G, R]));
      await p.locator("main.view button").filter({ hasText: "Analyze bill" }).click(); await p.waitForTimeout(450);
      const b1 = await p.evaluate(() => JSON.stringify([G, R]));
      await p.locator("main.view button").filter({ hasText: "Review for introduction" }).click(); await p.waitForTimeout(450);
      const fileBtn = p.locator("main.view button, .drawer button").filter({ hasText: /^File this bill$/ }).first();
      let filed = false;
      if (await fileBtn.count()) { await fileBtn.click(); await p.waitForTimeout(500); filed = (await p.evaluate(() => JSON.stringify([G.bills, G.R]))) !== JSON.stringify([JSON.parse(b1)[0].bills, JSON.parse(b1)[1]]); }
      const billsNow = await p.evaluate(() => (G.bills || []).length);
      J.consequentialDraft = { txIncludesSales: /sales tax/i.test(tx || ""), analyzePure: b0 === b1, filed, billsNow, errors: p.errs.length, pass: /sales tax/i.test(tx || "") && b0 === b1 && filed && billsNow > 0 && p.errs.length === 0 };
      if (!J.consequentialDraft.pass) fail("consequential drafting journey failed: " + JSON.stringify(J.consequentialDraft));
      await p.context().close();
    }
    {
      // real quarter advance + Office/Executive branch action
      const p = await openPage(browser, CAND, 1440, 900, "?ch63=on"); await applyFix(p, "dense", true);
      const before = await p.evaluate(() => JSON.stringify([G.n.q, G.bills, G.me.cash, R]));
      const adv = p.locator("#bar button, #bar [role=button]").filter({ hasText: /Advance a quarter/i }).first();
      let changed = false;
      if (await adv.count()) { await adv.click(); await p.waitForTimeout(550); changed = (await p.evaluate(() => JSON.stringify([G.n.q, G.bills, G.me.cash, R]))) !== before; }
      J.advanceQuarter = { clicked: await adv.count() > 0, changed, errors: p.errs.length, pass: changed && p.errs.length === 0 };
      if (!J.advanceQuarter.pass) fail("quarter advance journey failed: " + JSON.stringify(J.advanceQuarter));
      await p.context().close();
    }
    {
      // Elections/Office CH56 in-page clicks and state purity
      for (const [key, q, tabName, rootSel, swSel, labels] of [["elections", "?elx=1", "Elections", ".rkv", ".rk-switch", ["B · Standings sheet", "C · Terrain desk", "A · Race board"]], ["office", "?ofx=1", "Office", ".dkv", ".dk-switch", ["B · Day sheet", "C · Authority board", "A · Triage"]]]) {
        const p = await openPage(browser, CAND, 1440, 900, q); await applyFix(p, "dense", false); await goTab(p, tabName);
        const res = { clicks: [] }; const sw = p.locator(swSel);
        for (const label of labels) {
          const before = await p.evaluate(() => JSON.stringify([G, R, DR]));
          const btn = sw.getByRole("button", { name: label, exact: true });
          if (await btn.count()) { await btn.click({ timeout: 4000 }); await p.waitForTimeout(300); }
          const after = await p.evaluate(() => JSON.stringify([G, R, DR]));
          res.clicks.push({ label, variant: await p.evaluate(sel => { const e = document.querySelector(sel); return e ? +(e.dataset.rk || e.dataset.dk || 0) : 0; }, rootSel), stateUnchanged: before === after });
        }
        const orig = sw.getByRole("button", { name: "Original", exact: true });
        if (await orig.count()) { await orig.click(); await p.waitForTimeout(300); }
        res.afterOriginal = await p.evaluate(sel => ({ root: !!document.querySelector(sel), st: typeof ST !== "undefined" ? { elx: ST.elx, ofx: ST.ofx } : null }), rootSel);
        res.pass = res.clicks.length === 3 && res.clicks.every(c => c.stateUnchanged && c.variant) && res.afterOriginal.root === false && res.afterOriginal.st.elx === 0 && res.afterOriginal.st.ofx === 0 && p.errs.length === 0;
        J[key + "Clicks"] = { ...res, errors: p.errs.length };
        if (!res.pass) fail(key + " clicks journey failed: " + JSON.stringify(res));
        await p.context().close();
      }
    }
    {
      // save / reload / export / import with real controls
      const p = await openPage(browser, CAND, 1440, 900, "?ch63=on"); await applyFix(p, "dense", true);
      const before = await p.evaluate(() => JSON.stringify([G, R]));
      await p.locator('button.nv[aria-label="Save and load"]').click(); await p.waitForTimeout(300);
      await p.locator(".drawer").getByRole("button", { name: "Save", exact: true }).click(); await p.waitForTimeout(350);
      const stored = await p.evaluate(() => Object.keys(localStorage).filter(k => /rps|compare/.test(k)));
      await p.reload(); await p.waitForTimeout(650);
      const landed = await p.evaluate(() => ({ menu: typeof MN !== "undefined" && MN.on === 1, game: !!(typeof G !== "undefined" && G) }));
      let resumed = false;
      if (landed.menu) {
        const cont = p.getByRole("button", { name: /Continue/ }).first();
        if (await cont.count()) { await cont.click(); await p.waitForTimeout(700); resumed = await p.evaluate(() => !!(typeof G !== "undefined" && G) && document.querySelectorAll("main.view").length > 0); }
      }
      const reloadOk = resumed && (await p.evaluate(() => JSON.stringify([G, R]))) === before;
      await p.locator('button.nv[aria-label="Save and load"]').click(); await p.waitForTimeout(300);
      const dlPromise = p.waitForEvent("download", { timeout: 8000 }).catch(() => null);
      const exp = p.locator(".drawer").getByRole("button", { name: "Export file", exact: true }).first();
      let exportPath = null, exportBytes = 0;
      if (await exp.count()) { await exp.click(); const dl = await dlPromise; if (dl) { exportPath = await dl.path(); if (exportPath) exportBytes = fs.statSync(exportPath).size; } }
      await p.evaluate(() => { for (let i = 0; i < 2; i++) tick(1); });
      const changed = await p.evaluate(() => JSON.stringify([G, R]));
      let importOk = false;
      if (exportPath) {
        await p.evaluate(() => { if (!MNU) { MNU = 1; render(); } }); await p.waitForTimeout(350);
        await p.locator("#imp").setInputFiles(exportPath); await p.waitForTimeout(650);
        const btn = p.getByRole("button", { name: "Import this file without saving", exact: true });
        if (await btn.count()) { await btn.click(); await p.waitForTimeout(850); }
        importOk = (await p.evaluate(() => JSON.stringify([G, R]))) === before;
      }
      J.saveReloadExport = { storedKeys: stored, landed, resumed, reloadOk, exportBytes, stateChanged: changed !== before, importRestoredExact: importOk, errors: p.errs.length, pass: stored.length > 0 && resumed && reloadOk && exportBytes > 500 && changed !== before && importOk && p.errs.length === 0 };
      if (!J.saveReloadExport.pass) fail("save/reload/export journey failed: " + JSON.stringify(J.saveReloadExport));
      await p.context().close();
    }
    {
      // legacy save freeze + catalog v2 opt-in (save compatibility)
      const pb = await openPage(browser, CAND, 1440, 900, ""); await applyFix(pb, "dense", false);
      const legacySave = await pb.evaluate(() => saveText()); await pb.context().close();
      const p2 = await openPage(browser, CAND, 1440, 900, "?ch57cat=1&ch57=A");
      const loadRes = await p2.evaluate(txt => { const ok = loadText(txt); return { ok, catV: G && G.catV, pool: PFL.length }; }, legacySave);
      await applyFix(p2, "dense", true);
      const newRes = await p2.evaluate(() => ({ catV: G.catV, pool: PFL.length, added: window.CH57.catalog.addedCount }));
      J.saveCompat = { legacy: loadRes, newCareer: newRes, pass: loadRes.ok === true && loadRes.catV !== 2 && loadRes.pool === 100 && newRes.catV === 2 && newRes.pool === 112 };
      if (!J.saveCompat.pass) fail("save compatibility journey failed: " + JSON.stringify(J.saveCompat));
      await p2.context().close();
    }

    // ---------- 7) summary ----------
    out.summary = {
      captures: out.captures.length,
      tabs: TABS.length,
      sizes: SIZES.map(x => x.join("x")),
      defaultOffCaptures: out.captures.filter(c => c.variant === "default-off").length,
      variantCaptures: out.captures.filter(c => c.variant !== "default-off").length,
      pageErrors: out.captures.reduce((a, c) => a + c.errors, 0) + Object.values(out.journeys).reduce((a, j) => a + (j.errors || 0), 0),
      parityPairs: out.parity.rows.length, parityFailures: out.parity.failures,
      ch63ParityPairs: out.ch63Parity.rows.length, ch63ParityFailures: out.ch63Parity.failures,
      stateParityModes: out.stateParity.modes.length, stateParityFailures: out.stateParity.failures.length,
      axeRows: out.axe.rows.length, axeFailures: out.axe.failures.length,
      contrastRows: out.contrast ? out.contrast.rows.length : 0, contrastFailures: out.contrast ? out.contrast.failures.length : 0, contrastClickPass: !!(out.contrast && out.contrast.click && out.contrast.click.pass),
      clippedTotal: out.captures.reduce((a, c) => a + (c.clipped || 0), 0),
      overflowCaptures: out.captures.filter(c => c.mainOverflow > 1 || c.docOverflow > 1).map(c => c.name),
      duplicatePortraitCaptures: out.captures.filter(c => c.people.dupImgs > 0).map(c => c.name),
      observations: out.observations || [],
      journeys: Object.fromEntries(Object.entries(out.journeys).map(([k, v]) => [k, !!v.pass])),
      contracts: Object.fromEntries(Object.entries(out.contracts).map(([k, v]) => [k, !!v.pass])),
      contrast: out.contrast ? { rows: out.contrast.rows.length, failures: out.contrast.failures.length, click: out.contrast.click } : null,
      failures: out.failures
    };
    out.endedAt = new Date().toISOString();
    fs.writeFileSync(path.join(OUT, "verify.json"), JSON.stringify(out, null, 2) + "\n");
    fs.writeFileSync(path.join(OUT, "captures.json"), JSON.stringify({ schema: "federalis-ch65-captures/1", generated: out.endedAt, captures: out.captures }, null, 2) + "\n");
    console.log(JSON.stringify(out.summary, null, 2));
    if (out.failures.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); try { fs.writeFileSync(path.join(OUT, "verify.json"), JSON.stringify({ ...out, fatal: String(e.stack || e) }, null, 2) + "\n"); } catch (x) {} process.exit(1); });
