"use strict";
// CH53 People redesign audit: 6-seed portrait collision before/after, allocator prepass vs rendered fallback,
// near-pair co-occurrence, layout geometry, axe, keyboard, in-place search/filter, inline dossier, former fallback,
// default-off pixel equality vs base V8.4 and save/state preservation. Author-collected Playwright Chromium on one machine.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { PNG } = require("pngjs");
const root = path.resolve(__dirname, "..", "..", "..");
const baseGame = path.join(root, "dist", "ChamberV84", "Game");
const candGame = path.join(root, "dist", "ChamberV84People", "Game");
const outDir = path.join(root, "docs", "ch53");
const outFile = path.join(outDir, "audit.json");
const fixtureNet22 = path.join(__dirname, "fixture-net22.json");
const nearPairs = JSON.parse(fs.readFileSync(path.join(__dirname, "near-pairs.json"), "utf8"));
const nearSet = new Set(nearPairs.map(p => [p.a, p.b].sort().join("|")));
const nearMae = new Map(nearPairs.map(p => [[p.a, p.b].sort().join("|"), p.mae]));
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const url = (dir, q) => pathToFileURL(path.join(dir, "index.html")).href + (q || "");
const panel = [["OH", 42], ["OH", 417], ["PA", 42], ["TX", 42], ["CA", 42], ["NE", 42]];
const sparseSetup = (st, sd) => `newGame({st:${JSON.stringify(st)},pt:"D",sd:${Number(sd)},ix:-40,se:"comp",nm:"Tester",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;MN.on=0;PCH="SH";PPF="all";PRF="all";PSORT="role";PQ="";tab="People";render();`;
async function dismiss(browser, page) {
  for (let i = 0; i < 16; i++) {
    const mb = page.locator(".mm button.big").first();
    if (!(await mb.count())) break;
    try { await mb.click({ timeout: 1500 }); } catch (e) { break; }
    await page.waitForTimeout(100);
  }
}
async function setupRich(page) {
  const txt = fs.readFileSync(fixtureNet22, "utf8");
  await page.evaluate(t => { const r0 = render; render = () => {}; loadText(t); render = r0; G.intro = 0; MN.on = 0; PCH = "SH"; PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; tab = "People"; render(); }, txt);
  await page.waitForTimeout(250); await dismiss(page, page); await page.waitForTimeout(250);
}
async function resetScroll(page) {
  await page.evaluate(() => { window.scrollTo(0, 0); const m = document.querySelector(".main"); if (m) m.scrollTop = 0; const v = document.querySelector("main.view"); if (v) v.scrollTop = 0; });
  await page.waitForTimeout(80);
}
async function shotPng(page, file) {
  await resetScroll(page);
  await page.mouse.move(Math.max(2, page.viewportSize().width - 4), Math.max(2, page.viewportSize().height - 4));
  await page.waitForTimeout(120);
  return await page.screenshot({ path: file, type: "png", animations: "disabled" });
}
function pixelDiff(a, b) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return { equal: false, reason: "size", a: [A.width, A.height], b: [B.width, B.height] };
  let diff = 0, max = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d) { diff++; if (d > max) max = d; }
  }
  return { equal: diff === 0, pixels: A.width * A.height, differingPixels: diff, maxChannelSumDiff: max };
}
const rosterFaceFn = (near) => {
  const nearSet = new Set(near.set), nearMae = new Map(near.mae);
  const main = document.querySelector("main.view[data-screen='People']"), ws = main && main.querySelector(".ch53-ws");
  if (!ws) return { missing: true };
  const els = [...ws.querySelectorAll(".ch53-card[data-person], .ch53-mrow[data-ch53-mrow], .ch53-tr[data-ch53-row]")];
  const seen = new Set(), rows = [];
  for (const el of els) {
    const id = Number(el.dataset.person || el.dataset.ch53Mrow || el.dataset.ch53Row);
    if (!id || seen.has(id)) continue; seen.add(id);
    const mono = el.querySelector('.ch53-mono[data-ch53-face="initials"]');
    const box = el.querySelector('.ch53-facebox[data-ch53-face]');
    if (mono) rows.push({ person: id, kind: "initials", owner: Number(mono.dataset.ch53Owner) || null, idn: null, img: null, aria: mono.getAttribute("aria-hidden") });
    else if (box) { const img = box.querySelector("img.pt"); rows.push({ person: id, kind: box.dataset.ch53Face, owner: null, idn: box.dataset.ch53Idn || null, img: img ? img.getAttribute("src") : null }); }
    else rows.push({ person: id, kind: "none", owner: null, idn: null, img: null });
  }
  const painted = rows.filter(r => r.kind === "painted");
  const initials = rows.filter(r => r.kind === "initials");
  const drawn = rows.filter(r => r.kind === "drawn");
  const idnGroups = new Map(), imgGroups = new Map();
  for (const r of painted) {
    if (r.idn) { if (!idnGroups.has(r.idn)) idnGroups.set(r.idn, []); idnGroups.get(r.idn).push(r.person); }
    if (r.img) { if (!imgGroups.has(r.img)) imgGroups.set(r.img, []); imgGroups.get(r.img).push(r.person); }
  }
  const identityCollisions = [...idnGroups].filter(([, ids]) => new Set(ids).size > 1).map(([idn, ids]) => ({ idn, persons: [...new Set(ids)] }));
  const imageCollisions = [...imgGroups].filter(([, ids]) => new Set(ids).size > 1).map(([img, ids]) => ({ img, persons: [...new Set(ids)] }));
  const idns = [...idnGroups.keys()], pairs = [];
  for (let i = 0; i < idns.length; i++) for (let j = i + 1; j < idns.length; j++) {
    const k = [idns[i], idns[j]].sort().join("|");
    if (nearSet.has(k)) pairs.push({ a: idns[i], b: idns[j], mae: nearMae.get(k) });
  }
  const pi = ws.querySelector(".profile-identity");
  const dEl = [...document.querySelectorAll("#app > .drawer")].find(d => d.querySelector(".drawer") || d.classList.contains("drawer"));
  const slotDrawer = ws.querySelector(".ch53-dossierbody .drawer, .ch53-detailbody .drawer");
  const modalDrawer = dEl && dEl.classList.contains("drawer") && !slotDrawer ? dEl : null;
  const dossier = slotDrawer ? { mode: "inline", person: Number(slotDrawer.querySelector(".profile-identity")?.dataset.ch53Person) || null, face: slotDrawer.querySelector(".profile-identity")?.dataset.ch53Face || null, idn: slotDrawer.querySelector(".profile-identity")?.dataset.ch53Idn || null, aria: slotDrawer.getAttribute("aria-label"), role: slotDrawer.getAttribute("role"), modal: slotDrawer.getAttribute("aria-modal") } : modalDrawer ? { mode: "modal", aria: modalDrawer.getAttribute("aria-label") } : null;
  return {
    persons: rows.length, painted: painted.length, initials: initials.length, drawn: drawn.length, uniqueIdn: idnGroups.size, uniqueImg: imgGroups.size,
    identityRepeatAssignments: painted.length - idnGroups.size, imageRepeatAssignments: painted.length - imgGroups.size,
    identityCollisions, imageCollisions,
    initialsPersons: initials.map(r => r.person), ownerLinksValid: initials.every(r => r.owner && painted.some(p => p.person === r.owner)),
    dossier, dossierSamePersonAsRoster: dossier && dossier.person ? rows.some(r => r.person === dossier.person) : null,
    nearPairsCooccurring: pairs.length, nearPairs: pairs.slice(0, 8), nearMinMae: pairs.length ? Math.min(...pairs.map(p => p.mae)) : null,
    ariaHiddenInitials: initials.every(r => r.aria === "true")
  };
};
async function geom(page) {
  return await page.evaluate(() => {
    const main = document.querySelector("main.view[data-screen='People']"), ws = main && main.querySelector(".ch53-ws"), doc = document.documentElement, vw = innerWidth;
    const clipped = [];
    if (ws) for (const e of ws.querySelectorAll("button,input,select")) {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue;
      let sc = e.parentElement, scroll = false;
      while (sc && sc !== ws) { const x = getComputedStyle(sc); if (/(auto|scroll)/.test(x.overflowX)) { scroll = true; break; } sc = sc.parentElement; }
      if (!scroll && (r.right > vw + 1 || r.left < -1)) clipped.push((e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24));
    }
    const box = sel => { const e = ws && ws.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
    const cols = ws ? [...ws.querySelectorAll(".ch53-grid > *")].map(e => { const r = e.getBoundingClientRect(); return { cls: e.className, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }) : [];
    const firstCard = box(".ch53-card"), firstRow = box(".ch53-mrow"), firstTable = box(".ch53-tablewrap"), summary = box(".people-summary"), toolbar = box(".ch53-toolbar"), banner = box("header.scene");
    return { docOverflow: Math.max(0, doc.scrollWidth - vw), mainOverflow: main ? Math.max(0, main.scrollWidth - main.clientWidth) : 0, clipped, cols, firstCard, firstRow, firstTable, summary, toolbar, banner, scrollHeight: doc.scrollHeight };
  });
}
async function axeRun(page, sel) {
  await page.addScriptTag({ content: axeSrc });
  return await page.evaluate(async s => {
    const r = await window.axe.run(document.querySelector(s), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
    return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes.slice(0, 2).map(n => n.target.join(" ")) })), incomplete: r.incomplete.map(v => v.id + ":" + v.nodes.length) };
  }, sel);
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const out = {
    schema: "republic-ch53-people-audit/1", baseGame, candGame, generated: new Date().toISOString(), panel, nearPairsMethod: "100 catalog identities; 32x40 center face crop; MAE/correlation top 60 pairs (MAE 17.68-24.16), reviewed on contact sheet as visually distinct people; near co-occurrence counts rendered unique identities in this top-60 set. Perceptual metric, not human approval.",
    baseline: [], overlay: [], layout: {}, axe: [], interactions: [], keyboard: {}, pixelEquality: [], savePreservation: [], failures: 0, errors: [], limitations: [
      "Author-collected Playwright Chromium on one Windows machine; fixture state and sparse Q0 seeds; not independent visual approval.",
      "Layout collision audit counts exact identity/image repeats across distinct roster persons; a selected member's face repeated in the pinned dossier is the same person and reported separately.",
      "Near-duplicate metric is a perceptual face-crop MAE research aid with known limits, not a trained face recogniser.",
      "Default-off equality is measured on sparse OH42 and rich net22 at 1440x900 against local V8.4 Game build."
    ]
  };
  const fail = m => { out.failures++; out.errors.push(m); };
  const browser = await chromium.launch({ headless: true, args: ["--disable-gpu"] });
  try {
    // ---------- baseline 6-seed visible roster + default-off pixels ----------
    for (const [st, sd] of panel) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(20000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(baseGame, "")); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(sparseSetup(st, sd)); await p.waitForTimeout(250);
      const b = await p.evaluate(() => {
        const cards = [...document.querySelectorAll(".people-grid .person-card")].map(c => {
          const id = Number(c.dataset.person), m = who(id), e = pfOn() && pfPick(m);
          return { id, name: m && m.nm, file: pfFile(m), idn: e ? e.i : null, img: c.querySelector(".person-art img.pt")?.getAttribute("src") || null };
        });
        const g = (key) => { const mp = new Map(); for (const r of cards) { if (!r[key]) continue; if (!mp.has(r[key])) mp.set(r[key], []); mp.get(r[key]).push(r.id); } return { painted: cards.filter(r => r[key]).length, unique: mp.size, repeats: cards.filter(r => r[key]).length - mp.size, collisions: [...mp].filter(([, v]) => new Set(v).size > 1).map(([k, v]) => ({ key: k, persons: [...new Set(v)] })) }; };
        return { count: cards.length, ids: cards.map(c => c.id), image: g("img"), identity: g("idn"), unknownRelation: cards.filter(c => relLbl(who(c.id)) === "has not dealt with you").length, thm: document.documentElement.dataset.chTheme || null };
      });
      out.baseline.push({ state: st, seed: sd, ...b, errors: errs });
      if (b.count !== 36) fail(`baseline ${st}${sd}: expected 36 visible cards, got ${b.count}`);
      await ctx.close();
    }
    const bsum = k => out.baseline.reduce((s, r) => s + r[k].repeats, 0);
    out.baselineSummary = { visiblePeople: out.baseline.reduce((s, r) => s + r.count, 0), exactImageRepeatAssignments: bsum("image"), identityRepeatAssignments: bsum("identity") };
    if (out.baselineSummary.visiblePeople !== 216 || out.baselineSummary.exactImageRepeatAssignments !== 28 || out.baselineSummary.identityRepeatAssignments !== 49) fail("baseline 6-seed totals do not match #334 (216/28/49)");

    // ---------- overlay 6-seed × A/B/C ----------
    for (const [st, sd] of panel) {
      for (const v of ["A", "B", "C"]) {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(20000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(url(candGame, "?ch53=" + v)); await p.waitForFunction(() => typeof newGame === "function");
        await p.evaluate(sparseSetup(st, sd)); await p.waitForTimeout(300); await dismiss(p, p); await p.waitForTimeout(150);
        const snap = await p.evaluate(() => window.CH53 && CH53.snapshot());
        const dom = await p.evaluate(rosterFaceFn, { set: [...nearSet], mae: [...nearMae] });
        const gm = await geom(p);
        const row = { state: st, seed: sd, variant: v, roster: dom, prepass: { shown: snap && snap.shown, paintedOwners: snap && snap.plan.paintedOwners, fallbackCount: snap && snap.plan.fallback.length, fallbackPersons: snap && snap.plan.fallback.map(x => x.personId) }, geom: { docOverflow: gm.docOverflow, mainOverflow: gm.mainOverflow, clipped: gm.clipped }, errors: errs };
        if (!dom.missing) {
          row.prepassMatchesRendered = dom.initials === row.prepass.fallbackCount && dom.initials === row.prepass.fallbackPersons.length && dom.initialsPersons.every(id => row.prepass.fallbackPersons.includes(id)) && dom.painted === (row.prepass.paintedOwners || 0);
          if (!row.prepassMatchesRendered) fail(`${st}${sd} ${v}: prepass/rendered fallback mismatch ${JSON.stringify({ init: dom.initials, pre: row.prepass })}`);
          if (dom.identityRepeatAssignments !== 0 || dom.imageRepeatAssignments !== 0) fail(`${st}${sd} ${v}: rendered exact repeats image=${dom.imageRepeatAssignments} identity=${dom.identityRepeatAssignments}`);
          if (!dom.ownerLinksValid) fail(`${st}${sd} ${v}: initials owner link invalid`);
          if (!dom.ariaHiddenInitials) fail(`${st}${sd} ${v}: initials not aria-hidden`);
          if (gm.docOverflow > 0 || gm.mainOverflow > 0 || gm.clipped.length) fail(`${st}${sd} ${v}: overflow/clipped ${JSON.stringify({ doc: gm.docOverflow, main: gm.mainOverflow, clip: gm.clipped.slice(0, 3) })}`);
        } else fail(`${st}${sd} ${v}: overlay workspace missing`);
        if (errs.length) fail(`${st}${sd} ${v}: page errors ${errs.join(" | ")}`);
        if (st === "OH" && sd === 42) {
          out.layout[v] = { variant: v, geom: gm, initialImages: dom.painted, initials: dom.initials };
          const ax = await axeRun(p, ".ch53-ws");
          out.axe.push({ state: st, seed: sd, variant: v, scope: ".ch53-ws", ...ax });
          if (ax.violations.length) fail(`OH42 ${v}: axe violations ${ax.violations.map(x => x.id).join(",")}`);
        }
        out.overlay.push(row);
        await ctx.close();
      }
    }
    const osum = (v, k) => out.overlay.filter(r => r.variant === v).reduce((s, r) => s + r.roster[k], 0);
    out.overlaySummary = {};
    for (const v of ["A", "B", "C"]) {
      const rows = out.overlay.filter(r => r.variant === v);
      out.overlaySummary[v] = {
        domRenderedPeople: osum(v, "persons"), paintedFaces: osum(v, "painted"), initialsFallback: osum(v, "initials"), prepassFallback: rows.reduce((s, r) => s + r.prepass.fallbackCount, 0),
        uniquePaintedIdentities: osum(v, "uniqueIdn"), exactImageRepeatAssignments: osum(v, "imageRepeatAssignments"), exactIdentityRepeatAssignments: osum(v, "identityRepeatAssignments"),
        crossPersonIdentityCollisionCases: rows.filter(r => r.roster.identityCollisions.length).length, nearPairCooccurrences: osum(v, "nearPairsCooccurring"), nearMinMae: Math.min(...rows.map(r => r.roster.nearMinMae == null ? 999 : r.roster.nearMinMae)),
        prepassRenderedParity: rows.every(r => r.prepassMatchesRendered)
      };
    }
    // Layout distinctness: composition signatures from actual geometry at 1440
    const sig = g => JSON.stringify({ cols: g.cols.map(c => [c.x, c.y, c.w]), card: g.firstCard, row: g.firstRow, table: g.firstTable, summary: g.summary });
    out.layoutDistinct = new Set(["A", "B", "C"].map(v => sig(out.layout[v].geom))).size === 3;
    if (!out.layoutDistinct) fail("A/B/C layout geometry signatures are not distinct");

    // ---------- interactions, keyboard, axe baseline, save preservation (OH42 sparse, 1440) ----------
    // keyboard cycle from default off
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(20000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(candGame, "")); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(sparseSetup("OH", 42)); await p.waitForTimeout(250);
      const states = [await p.evaluate(() => ({ v: document.documentElement.dataset.ch53 || "off", ws: !!document.querySelector(".ch53-ws"), layout: getComputedStyle(document.querySelector(".people-layout")).display }))];
      for (let i = 0; i < 4; i++) { await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(350); states.push(await p.evaluate(() => ({ v: document.documentElement.dataset.ch53 || "off", ws: !!document.querySelector(".ch53-ws"), layout: getComputedStyle(document.querySelector(".people-layout")).display }))); }
      out.keyboard.cycle = states;
      if (JSON.stringify(states.map(s => s.v)) !== JSON.stringify(["off", "A", "B", "C", "off"])) fail("Alt+Shift+P cycle order wrong: " + JSON.stringify(states));
      if (states[0].ws || states[4].ws || states[4].layout === "none") fail("default-off state not baseline");
      const axBase = await axeRun(p, "main.view[data-screen='People']");
      out.axe.push({ state: "OH", seed: 42, variant: "off", scope: "main.view", ...axBase });
      out.keyboard.cycleErrors = errs;
      await ctx.close();
    }
    // per-variant interaction checks
    for (const v of ["A", "B", "C"]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(20000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(candGame, "?ch53=" + v)); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(sparseSetup("OH", 42)); await p.waitForTimeout(300); await dismiss(p, p); await p.waitForTimeout(120);
      const it = { variant: v, errors: errs };
      // search in place and focus preservation
      const before = await p.locator(v === "A" ? ".ch53-card" : v === "C" ? ".ch53-tr" : ".ch53-mrow").count();
      await p.locator("#people-search").click();
      await p.locator("#people-search").pressSequentially("Barlow", { delay: 25 });
      await p.waitForTimeout(400);
      it.search = await p.evaluate(() => ({ active: document.activeElement && document.activeElement.id, count: document.querySelectorAll(".ch53-card, .ch53-tr, .ch53-mrow").length, q: PQ, names: [...document.querySelectorAll(".ch53-cardname, .ch53-rowname b, .ch53-mtop b")].slice(0, 4).map(e => e.textContent), baselineCount: document.querySelector("#people-cards") ? document.querySelector("#people-cards").children.length : null }));
      it.searchBefore = before;
      if (it.search.active !== "people-search" || it.search.q !== "Barlow" || it.search.count === 0 || it.search.count >= before) fail(`${v}: in-place search failed ${JSON.stringify(it.search)}`);
      if (it.search.names.some(n => !/Barlow/i.test(n))) fail(`${v}: search results include non-matching names`);
      await p.locator("#people-search").fill(""); await p.waitForTimeout(350);
      it.searchRestored = (await p.locator(v === "A" ? ".ch53-card" : v === "C" ? ".ch53-tr" : ".ch53-mrow").count()) === before;
      if (!it.searchRestored) fail(`${v}: clearing search did not restore list`);
      // party filter
      await p.locator("#people-party").selectOption("D"); await p.waitForTimeout(350);
      it.partyFilter = await p.evaluate(() => ({ count: document.querySelectorAll(".ch53-card, .ch53-tr, .ch53-mrow").length, parties: [...new Set([...document.querySelectorAll(".ch53-card .ch53-party[data-party], .ch53-tr .ch53-party[data-party], .ch53-mrow .ch53-party[data-party]")].map(e => e.dataset.party))] }));
      if (!it.partyFilter.count || it.partyFilter.parties.some(p => p !== "D")) fail(`${v}: party filter failed ${JSON.stringify(it.partyFilter)}`);
      await p.locator(".ch53-toolbar .people-filters > button").click(); await p.waitForTimeout(400);
      it.clearFilters = await p.evaluate(() => ({ ppf: PPF, prf: PRF, q: PQ, ws: !!document.querySelector(".ch53-ws") }));
      if (it.clearFilters.ppf !== "all" || it.clearFilters.prf !== "all" || !it.clearFilters.ws) fail(`${v}: clear filters failed`);
      // open/close dossier
      if (v === "A" || v === "C") {
        const sel = v === "A" ? ".ch53-card" : ".ch53-rowbtn";
        await p.locator(sel).first().click(); await p.waitForTimeout(400);
        it.dossierOpen = await p.evaluate(() => {
          const slot = document.querySelector(".ch53-dossierbody, .ch53-detailbody");
          const d = slot && slot.querySelector(".drawer"), pi = d && d.querySelector(".profile-identity");
          const r = d && d.getBoundingClientRect();
          return { inline: !!d, person: pi && Number(pi.dataset.ch53Person), role: d && d.getAttribute("role"), aria: d && d.getAttribute("aria-label"), visible: !!(r && r.width > 0 && r.height > 0), external: document.querySelectorAll("#app > .drawer").length, slotId: slot && slot.dataset.ch53Dyn, shellInert: document.querySelector("#app > .shell").inert, xInert: !!(d && d.querySelector(".x").closest("[inert]")) };
        });
        if (!it.dossierOpen.inline || !it.dossierOpen.visible || it.dossierOpen.role !== "region" || !/^Pinned dossier: /.test(it.dossierOpen.aria || "") || it.dossierOpen.external !== 0 || it.dossierOpen.shellInert || it.dossierOpen.xInert) fail(`${v}: pinned dossier failed ${JSON.stringify(it.dossierOpen)}`);
        await p.locator(v === "A" ? ".ch53-dossierbody .drawer .x" : ".ch53-detailbody .drawer .x").click(); await p.waitForTimeout(400);
        it.dossierClosed = await p.evaluate(() => ({ drawer: !!document.querySelector(".ch53-dossierbody .drawer, .ch53-detailbody .drawer"), empty: !!document.querySelector(".ch53-empty"), quick: document.querySelectorAll(".ch53-quickbtn").length }));
        if (it.dossierClosed.drawer || !it.dossierClosed.empty || !it.dossierClosed.quick) fail(`${v}: closing pinned dossier failed ${JSON.stringify(it.dossierClosed)}`);
      } else {
        // select a committee, then open a member in the modal drawer
        const cm = p.locator('.ch53-clusterbtn[data-ch53-cluster="cm"]').first();
        await cm.click(); await p.waitForTimeout(400);
        it.cluster = await p.evaluate(() => ({ head: document.querySelector(".ch53-clusterhead h3")?.textContent, rows: document.querySelectorAll(".ch53-mrow").length, pressed: document.querySelectorAll('.ch53-clusterbtn[aria-pressed="true"]').length }));
        if (!it.cluster.head || !it.cluster.rows || it.cluster.pressed !== 1) fail(`B: committee selection failed ${JSON.stringify(it.cluster)}`);
        await p.locator(".ch53-mrow").first().click(); await p.waitForTimeout(400);
        it.dossierOpen = await p.evaluate(() => {
          const d = document.querySelector('#app > .drawer[aria-label="Profile"]'), r = d && d.getBoundingClientRect();
          return { modal: !!d, mode: d && d.dataset.ch53Drawer, visible: !!(r && r.width > 0 && r.height > 0), scrim: !!document.querySelector("#app > .scrim"), tag: d && d.querySelector(".profile-identity")?.dataset.ch53Person };
        });
        if (!it.dossierOpen.modal || it.dossierOpen.mode !== "modal" || !it.dossierOpen.visible || !it.dossierOpen.scrim) fail(`B: modal dossier failed ${JSON.stringify(it.dossierOpen)}`);
        await p.locator('#app > .drawer[aria-label="Profile"] .x').click(); await p.waitForTimeout(350);
        it.dossierClosed = await p.evaluate(() => ({ modal: !!document.querySelector('#app > .drawer[aria-label="Profile"]'), ws: !!document.querySelector(".ch53-ws") }));
        if (it.dossierClosed.modal || !it.dossierClosed.ws) fail(`B: closing modal dossier failed`);
      }
      // tabs: switch chamber then back
      await p.locator(".ch53-toolbar .people-tabs > button", { hasText: "State Senate" }).click(); await p.waitForTimeout(450);
      it.tabSwitch = await p.evaluate(() => ({ pch: PCH, ws: !!document.querySelector(".ch53-ws"), count: document.querySelectorAll(".ch53-card, .ch53-tr, .ch53-mrow").length, chamber: window.CH53.snapshot().chamber }));
      if (!it.tabSwitch.ws || it.tabSwitch.chamber !== "SS") fail(`${v}: chamber tab switch failed ${JSON.stringify(it.tabSwitch)}`);
      await p.locator(".ch53-toolbar .people-tabs > button", { hasText: "State House" }).click(); await p.waitForTimeout(450);
      // Former & candidates fallback
      await p.locator(".ch53-toolbar .people-tabs > button", { hasText: "Former & candidates" }).click(); await p.waitForTimeout(450);
      it.former = await p.evaluate(() => {
        const cards = [...document.querySelectorAll(".former-grid .person-card[data-person]")];
        const painted = [...document.querySelectorAll('.former-grid .person-art[data-ch53-face="painted"] .pt')].map(i => i.getAttribute("src"));
        const initials = document.querySelectorAll('.former-grid .person-art[data-ch53-face="initials"] .ch53-mono').length;
        return { cards: cards.length, painted: painted.length, uniqueImages: new Set(painted).size, initials, overlayPresent: !!document.querySelector(".ch53-ws") };
      });
      if (it.former.painted !== it.former.uniqueImages || it.former.overlayPresent) fail(`${v}: former fallback failed ${JSON.stringify(it.former)}`);
      await p.locator(".view[data-screen='People'] .tabs > button", { hasText: "State House" }).click(); await p.waitForTimeout(450);
      it.formerReturn = await p.evaluate(() => ({ ws: !!document.querySelector(".ch53-ws"), pch: PCH }));
      if (!it.formerReturn.ws) fail(`${v}: could not return from Former`);
      it.pageErrors = errs.slice();
      if (errs.length) fail(`${v}: interaction page errors ${errs.join(" | ")}`);
      out.interactions.push(it);
      await ctx.close();
    }

    // ---------- default-off pixel equality base vs candidate ----------
    for (const [name, mode] of [["sparse", "sparse"], ["rich", "rich"]]) {
      const imgs = {};
      for (const [label, dir, q] of [["base", baseGame, ""], ["candidate", candGame, ""]]) {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(20000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(url(dir, q)); await p.waitForFunction(() => typeof newGame === "function");
        if (mode === "rich") await setupRich(p); else { await p.evaluate(sparseSetup("OH", 42)); await p.waitForTimeout(300); }
        await resetScroll(p);
        const f = path.join(outDir, `off-${name}-${label}.png`);
        imgs[label] = await shotPng(p, f);
        imgs[label + "Info"] = await p.evaluate(() => ({ ws: !!document.querySelector(".ch53-ws"), dt: document.documentElement.dataset.ch53 || null, cards: document.querySelectorAll(".people-grid .person-card").length, ls: Object.keys(localStorage).length, errs: [] }));
        imgs[label + "Info"].errs = errs;
        await ctx.close();
      }
      const cmp = pixelDiff(imgs.base, imgs.candidate);
      out.pixelEquality.push({ state: name, base: imgs.baseInfo, candidate: imgs.candidateInfo, ...cmp, baseSha: sha(imgs.base), candidateSha: sha(imgs.candidate) });
      if (!cmp.equal) fail(`default-off ${name}: pixels differ ${JSON.stringify(cmp)}`);
      if (imgs.baseInfo.ws || imgs.candidateInfo.ws || imgs.candidateInfo.dt) fail(`default-off ${name}: overlay active without switch`);
    }

    // ---------- save preservation with rich authentic net22 fixture ----------
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(20000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(candGame, "?ch53=A")); await p.waitForFunction(() => typeof newGame === "function");
      await setupRich(p);
      const before = await p.evaluate(() => ({ g: JSON.stringify(G), pf: JSON.stringify(G.pf || null), ls: Object.keys(localStorage).length, people: typeof peopleCount === "function" ? peopleCount() : null }));
      await p.locator(".ch53-card").first().click(); await p.waitForTimeout(350);
      await p.evaluate(() => CH53.set("B")); await p.waitForTimeout(350);
      const mclose = p.locator('#app > .drawer[aria-label="Profile"] .x');
      if (await mclose.count()) { await mclose.click(); await p.waitForTimeout(350); }
      const caus = p.locator('[data-ch53-cluster="cau"]').first();
      if (await caus.count()) { await caus.click(); await p.waitForTimeout(300); }
      await p.evaluate(() => CH53.set("C")); await p.waitForTimeout(350);
      await p.locator(".ch53-rowbtn").first().click(); await p.waitForTimeout(350);
      const after = await p.evaluate(() => ({ g: JSON.stringify(G), pf: JSON.stringify(G.pf || null), ls: Object.keys(localStorage).length }));
      await p.locator(".ch53-toolbar .people-tabs > button", { hasText: "Former & candidates" }).click(); await p.waitForTimeout(450);
      const formerRich = await p.evaluate(() => {
        const cards = [...document.querySelectorAll(".former-grid .person-card[data-person]")];
        const painted = [...document.querySelectorAll('.former-grid .person-art[data-ch53-face="painted"] .pt')].map(i => i.getAttribute("src"));
        const initials = document.querySelectorAll('.former-grid .person-art[data-ch53-face="initials"] .ch53-mono').length;
        const failures = [...document.querySelectorAll('.former-grid .person-art[data-ch53-face="initials"] .ch53-mono')].filter(e => e.dataset.ch53Face !== "initials" || !e.dataset.ch53Owner).length;
        return { cards: cards.length, painted: painted.length, uniqueImages: new Set(painted).size, initials, overlayPresent: !!document.querySelector(".ch53-ws"), failures };
      });
      out.formerRich = formerRich;
      if (formerRich.painted !== formerRich.uniqueImages || formerRich.overlayPresent || formerRich.failures) fail(`rich former fallback failed ${JSON.stringify(formerRich)}`);
      const sameG = before.g === after.g, samePf = before.pf === after.pf, noStorage = after.ls === before.ls;
      out.savePreservation.push({ fixture: "fixture-net22.json", sameG, samePf, noStorage, localStorageKeys: after.ls, former: formerRich, errors: errs });
      if (!sameG || !samePf || !noStorage) fail(`save preservation failed sameG=${sameG} samePf=${samePf} noStorage=${noStorage}`);
      if (errs.length) fail(`save preservation errors ${errs.join(" | ")}`);
      await ctx.close();
    }

    // ---------- rich fixture captured metrics (covered in capture.cjs too) ----------
  } catch (e) {
    fail("audit exception: " + (e && e.stack || e));
  } finally { await browser.close(); }
  out.generatedEnd = new Date().toISOString();
  out.pass = out.failures === 0;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 2));
  console.log(JSON.stringify({ pass: out.pass, failures: out.failures, errors: out.errors.slice(0, 8), baseline: out.baselineSummary, overlay: out.overlaySummary, layoutDistinct: out.layoutDistinct, pixelEquality: out.pixelEquality.map(x => ({ state: x.state, equal: x.equal, diff: x.differingPixels })), save: out.savePreservation.map(x => ({ sameG: x.sameG, samePf: x.samePf, noStorage: x.noStorage })), axe: out.axe.map(x => ({ v: x.variant, scope: x.scope, violations: x.violations.map(v => v.id) })) }, null, 2));
  if (!out.pass) process.exitCode = 1;
})();
