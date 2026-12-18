"use strict";
// CH57 People redesign audit: 6-seed portrait collision before/after, allocator prepass vs rendered fallback,
// near-pair co-occurrence, layout geometry, axe, keyboard, in-place search/filter, inline dossier, former fallback,
// default-off pixel equality vs base V8.4 and save/state preservation. Author-collected Playwright Chromium on one machine.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { PNG } = require("pngjs");
const root = path.resolve(__dirname, "..", "..", "..");
const baseGame = path.join(root, "dist", "ChamberV84", "Game");
const candGame = path.join(root, "dist", "ChamberV84PeopleCh57", "Game");
const outDir = path.join(root, "docs", "ch57");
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
  const main = document.querySelector("main.view[data-screen='People']"), ws = main && main.querySelector(".ch57-ws");
  if (!ws) return { missing: true };
  const els = [...ws.querySelectorAll(".ch57-card[data-person], .ch57-mrow[data-ch57-mrow], .ch57-tr[data-ch57-row]")];
  const seen = new Set(), rows = [];
  for (const el of els) {
    const id = Number(el.dataset.person || el.dataset.ch57Mrow || el.dataset.ch57Row);
    if (!id || seen.has(id)) continue; seen.add(id);
    const mono = el.querySelector('.ch57-mono[data-ch57-face="initials"]');
    const box = el.querySelector('.ch57-facebox[data-ch57-face]');
    if (mono) rows.push({ person: id, kind: "initials", owner: Number(mono.dataset.ch57Owner) || null, idn: null, img: null, aria: mono.getAttribute("aria-hidden") });
    else if (box) { const img = box.querySelector("img.pt"); rows.push({ person: id, kind: box.dataset.ch57Face, owner: null, idn: box.dataset.ch57Idn || null, img: img ? img.getAttribute("src") : null }); }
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
  const slotDrawer = ws.querySelector(".ch57-dossierbody .drawer, .ch57-detailbody .drawer");
  const modalDrawer = dEl && dEl.classList.contains("drawer") && !slotDrawer ? dEl : null;
  const dossier = slotDrawer ? { mode: "inline", person: Number(slotDrawer.querySelector(".profile-identity")?.dataset.ch57Person) || null, face: slotDrawer.querySelector(".profile-identity")?.dataset.ch57Face || null, idn: slotDrawer.querySelector(".profile-identity")?.dataset.ch57Idn || null, aria: slotDrawer.getAttribute("aria-label"), role: slotDrawer.getAttribute("role"), modal: slotDrawer.getAttribute("aria-modal") } : modalDrawer ? { mode: "modal", aria: modalDrawer.getAttribute("aria-label") } : null;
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
    const main = document.querySelector("main.view[data-screen='People']"), ws = main && main.querySelector(".ch57-ws"), doc = document.documentElement, vw = innerWidth;
    const clipped = [];
    if (ws) for (const e of ws.querySelectorAll("button,input,select")) {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue;
      let sc = e.parentElement, scroll = false;
      while (sc && sc !== ws) { const x = getComputedStyle(sc); if (/(auto|scroll)/.test(x.overflowX)) { scroll = true; break; } sc = sc.parentElement; }
      if (!scroll && (r.right > vw + 1 || r.left < -1)) clipped.push((e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24));
    }
    const box = sel => { const e = ws && ws.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
    const cols = ws ? [...ws.querySelectorAll(".ch57-grid > *")].map(e => { const r = e.getBoundingClientRect(); return { cls: e.className, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }) : [];
    const firstCard = box(".ch57-card"), firstRow = box(".ch57-mrow"), firstTable = box(".ch57-tablewrap"), summary = box(".people-summary"), toolbar = box(".ch57-toolbar"), banner = box("header.scene");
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
    schema: "republic-ch57-people-catalog-audit/2", baseGame, candGame, generated: new Date().toISOString(), panel, nearPairsMethod: "100 catalog identities; 32x40 center face crop; MAE/correlation top 60 pairs (MAE 17.68-24.16), reviewed on contact sheet as visually distinct people; near co-occurrence counts rendered unique identities in this top-60 set. Perceptual metric, not human approval.",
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
        await p.goto(url(candGame, "?ch57=" + v)); await p.waitForFunction(() => typeof newGame === "function");
        await p.evaluate(sparseSetup(st, sd)); await p.waitForTimeout(300); await dismiss(p, p); await p.waitForTimeout(150);
        const snap = await p.evaluate(() => window.CH57 && CH57.snapshot());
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
          const ax = await axeRun(p, ".ch57-ws");
          out.axe.push({ state: st, seed: sd, variant: v, scope: ".ch57-ws", ...ax });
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
      const states = [await p.evaluate(() => ({ v: document.documentElement.dataset.ch57 || "off", ws: !!document.querySelector(".ch57-ws"), layout: getComputedStyle(document.querySelector(".people-layout")).display }))];
      for (let i = 0; i < 4; i++) { await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(350); states.push(await p.evaluate(() => ({ v: document.documentElement.dataset.ch57 || "off", ws: !!document.querySelector(".ch57-ws"), layout: getComputedStyle(document.querySelector(".people-layout")).display }))); }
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
      await p.goto(url(candGame, "?ch57=" + v)); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(sparseSetup("OH", 42)); await p.waitForTimeout(300); await dismiss(p, p); await p.waitForTimeout(120);
      const it = { variant: v, errors: errs };
      // search in place and focus preservation
      const before = await p.locator(v === "A" ? ".ch57-card" : v === "C" ? ".ch57-tr" : ".ch57-mrow").count();
      await p.locator("#people-search").click();
      await p.locator("#people-search").pressSequentially("Barlow", { delay: 25 });
      await p.waitForTimeout(400);
      it.search = await p.evaluate(() => ({ active: document.activeElement && document.activeElement.id, count: document.querySelectorAll(".ch57-card, .ch57-tr, .ch57-mrow").length, q: PQ, names: [...document.querySelectorAll(".ch57-cardname, .ch57-rowname b, .ch57-mtop b")].slice(0, 4).map(e => e.textContent), baselineCount: document.querySelector("#people-cards") ? document.querySelector("#people-cards").children.length : null }));
      it.searchBefore = before;
      if (it.search.active !== "people-search" || it.search.q !== "Barlow" || it.search.count === 0 || it.search.count >= before) fail(`${v}: in-place search failed ${JSON.stringify(it.search)}`);
      if (it.search.names.some(n => !/Barlow/i.test(n))) fail(`${v}: search results include non-matching names`);
      await p.locator("#people-search").fill(""); await p.waitForTimeout(350);
      it.searchRestored = (await p.locator(v === "A" ? ".ch57-card" : v === "C" ? ".ch57-tr" : ".ch57-mrow").count()) === before;
      if (!it.searchRestored) fail(`${v}: clearing search did not restore list`);
      // party filter
      await p.locator("#people-party").selectOption("D"); await p.waitForTimeout(350);
      it.partyFilter = await p.evaluate(() => ({ count: document.querySelectorAll(".ch57-card, .ch57-tr, .ch57-mrow").length, parties: [...new Set([...document.querySelectorAll(".ch57-card .ch57-party[data-party], .ch57-tr .ch57-party[data-party], .ch57-mrow .ch57-party[data-party]")].map(e => e.dataset.party))] }));
      if (!it.partyFilter.count || it.partyFilter.parties.some(p => p !== "D")) fail(`${v}: party filter failed ${JSON.stringify(it.partyFilter)}`);
      await p.locator(".ch57-toolbar .people-filters > button").click(); await p.waitForTimeout(400);
      it.clearFilters = await p.evaluate(() => ({ ppf: PPF, prf: PRF, q: PQ, ws: !!document.querySelector(".ch57-ws") }));
      if (it.clearFilters.ppf !== "all" || it.clearFilters.prf !== "all" || !it.clearFilters.ws) fail(`${v}: clear filters failed`);
      // open/close dossier
      if (v === "A" || v === "C") {
        const sel = v === "A" ? ".ch57-card" : ".ch57-rowbtn";
        await p.locator(sel).first().click(); await p.waitForTimeout(400);
        it.dossierOpen = await p.evaluate(() => {
          const slot = document.querySelector(".ch57-dossierbody, .ch57-detailbody");
          const d = slot && slot.querySelector(".drawer"), pi = d && d.querySelector(".profile-identity");
          const r = d && d.getBoundingClientRect();
          return { inline: !!d, person: pi && Number(pi.dataset.ch57Person), role: d && d.getAttribute("role"), aria: d && d.getAttribute("aria-label"), visible: !!(r && r.width > 0 && r.height > 0), external: document.querySelectorAll("#app > .drawer").length, slotId: slot && slot.dataset.ch57Dyn, shellInert: document.querySelector("#app > .shell").inert, xInert: !!(d && d.querySelector(".x").closest("[inert]")) };
        });
        if (!it.dossierOpen.inline || !it.dossierOpen.visible || it.dossierOpen.role !== "region" || !/^Pinned dossier: /.test(it.dossierOpen.aria || "") || it.dossierOpen.external !== 0 || it.dossierOpen.shellInert || it.dossierOpen.xInert) fail(`${v}: pinned dossier failed ${JSON.stringify(it.dossierOpen)}`);
        await p.locator(v === "A" ? ".ch57-dossierbody .drawer .x" : ".ch57-detailbody .drawer .x").click(); await p.waitForTimeout(400);
        it.dossierClosed = await p.evaluate(() => ({ drawer: !!document.querySelector(".ch57-dossierbody .drawer, .ch57-detailbody .drawer"), empty: !!document.querySelector(".ch57-empty"), quick: document.querySelectorAll(".ch57-quickbtn").length }));
        if (it.dossierClosed.drawer || !it.dossierClosed.empty || !it.dossierClosed.quick) fail(`${v}: closing pinned dossier failed ${JSON.stringify(it.dossierClosed)}`);
      } else {
        // select a committee, then open a member in the modal drawer
        const cm = p.locator('.ch57-clusterbtn[data-ch57-cluster="cm"]').first();
        await cm.click(); await p.waitForTimeout(400);
        it.cluster = await p.evaluate(() => ({ head: document.querySelector(".ch57-clusterhead h3")?.textContent, rows: document.querySelectorAll(".ch57-mrow").length, pressed: document.querySelectorAll('.ch57-clusterbtn[aria-pressed="true"]').length }));
        if (!it.cluster.head || !it.cluster.rows || it.cluster.pressed !== 1) fail(`B: committee selection failed ${JSON.stringify(it.cluster)}`);
        await p.locator(".ch57-mrow").first().click(); await p.waitForTimeout(400);
        it.dossierOpen = await p.evaluate(() => {
          const d = document.querySelector('#app > .drawer[aria-label="Profile"]'), r = d && d.getBoundingClientRect();
          return { modal: !!d, mode: d && d.dataset.ch57Drawer, visible: !!(r && r.width > 0 && r.height > 0), scrim: !!document.querySelector("#app > .scrim"), tag: d && d.querySelector(".profile-identity")?.dataset.ch57Person };
        });
        if (!it.dossierOpen.modal || it.dossierOpen.mode !== "modal" || !it.dossierOpen.visible || !it.dossierOpen.scrim) fail(`B: modal dossier failed ${JSON.stringify(it.dossierOpen)}`);
        await p.locator('#app > .drawer[aria-label="Profile"] .x').click(); await p.waitForTimeout(350);
        it.dossierClosed = await p.evaluate(() => ({ modal: !!document.querySelector('#app > .drawer[aria-label="Profile"]'), ws: !!document.querySelector(".ch57-ws") }));
        if (it.dossierClosed.modal || !it.dossierClosed.ws) fail(`B: closing modal dossier failed`);
      }
      // tabs: switch chamber then back
      await p.locator(".ch57-toolbar .people-tabs > button", { hasText: "State Senate" }).click(); await p.waitForTimeout(450);
      it.tabSwitch = await p.evaluate(() => ({ pch: PCH, ws: !!document.querySelector(".ch57-ws"), count: document.querySelectorAll(".ch57-card, .ch57-tr, .ch57-mrow").length, chamber: window.CH57.snapshot().chamber }));
      if (!it.tabSwitch.ws || it.tabSwitch.chamber !== "SS") fail(`${v}: chamber tab switch failed ${JSON.stringify(it.tabSwitch)}`);
      await p.locator(".ch57-toolbar .people-tabs > button", { hasText: "State House" }).click(); await p.waitForTimeout(450);
      // Former & candidates fallback
      await p.locator(".ch57-toolbar .people-tabs > button", { hasText: "Former & candidates" }).click(); await p.waitForTimeout(450);
      it.former = await p.evaluate(() => {
        const cards = [...document.querySelectorAll(".former-grid .person-card[data-person]")];
        const painted = [...document.querySelectorAll('.former-grid .person-art[data-ch57-face="painted"] .pt')].map(i => i.getAttribute("src"));
        const initials = document.querySelectorAll('.former-grid .person-art[data-ch57-face="initials"] .ch57-mono').length;
        return { cards: cards.length, painted: painted.length, uniqueImages: new Set(painted).size, initials, overlayPresent: !!document.querySelector(".ch57-ws") };
      });
      if (it.former.painted !== it.former.uniqueImages || it.former.overlayPresent) fail(`${v}: former fallback failed ${JSON.stringify(it.former)}`);
      await p.locator(".view[data-screen='People'] .tabs > button", { hasText: "State House" }).click(); await p.waitForTimeout(450);
      it.formerReturn = await p.evaluate(() => ({ ws: !!document.querySelector(".ch57-ws"), pch: PCH }));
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
        imgs[label + "Info"] = await p.evaluate(() => ({ ws: !!document.querySelector(".ch57-ws"), dt: document.documentElement.dataset.ch57 || null, cards: document.querySelectorAll(".people-grid .person-card").length, ls: Object.keys(localStorage).length, errs: [] }));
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
      await p.goto(url(candGame, "?ch57=A")); await p.waitForFunction(() => typeof newGame === "function");
      await setupRich(p);
      const before = await p.evaluate(() => ({ g: JSON.stringify(G), pf: JSON.stringify(G.pf || null), ls: Object.keys(localStorage).length, people: typeof peopleCount === "function" ? peopleCount() : null }));
      await p.locator(".ch57-card").first().click(); await p.waitForTimeout(350);
      await p.evaluate(() => CH57.set("B")); await p.waitForTimeout(350);
      const mclose = p.locator('#app > .drawer[aria-label="Profile"] .x');
      if (await mclose.count()) { await mclose.click(); await p.waitForTimeout(350); }
      const caus = p.locator('[data-ch57-cluster="cau"]').first();
      if (await caus.count()) { await caus.click(); await p.waitForTimeout(300); }
      await p.evaluate(() => CH57.set("C")); await p.waitForTimeout(350);
      await p.locator(".ch57-rowbtn").first().click(); await p.waitForTimeout(350);
      const after = await p.evaluate(() => ({ g: JSON.stringify(G), pf: JSON.stringify(G.pf || null), ls: Object.keys(localStorage).length }));
      await p.locator(".ch57-toolbar .people-tabs > button", { hasText: "Former & candidates" }).click(); await p.waitForTimeout(450);
      const formerRich = await p.evaluate(() => {
        const cards = [...document.querySelectorAll(".former-grid .person-card[data-person]")];
        const painted = [...document.querySelectorAll('.former-grid .person-art[data-ch57-face="painted"] .pt')].map(i => i.getAttribute("src"));
        const initials = document.querySelectorAll('.former-grid .person-art[data-ch57-face="initials"] .ch57-mono').length;
        const failures = [...document.querySelectorAll('.former-grid .person-art[data-ch57-face="initials"] .ch57-mono')].filter(e => e.dataset.ch57Face !== "initials" || !e.dataset.ch57Owner).length;
        return { cards: cards.length, painted: painted.length, uniqueImages: new Set(painted).size, initials, overlayPresent: !!document.querySelector(".ch57-ws"), failures };
      });
      out.formerRich = formerRich;
      if (formerRich.painted !== formerRich.uniqueImages || formerRich.overlayPresent || formerRich.failures) fail(`rich former fallback failed ${JSON.stringify(formerRich)}`);
      const sameG = before.g === after.g, samePf = before.pf === after.pf, noStorage = after.ls === before.ls;
      out.savePreservation.push({ fixture: "fixture-net22.json", sameG, samePf, noStorage, localStorageKeys: after.ls, former: formerRich, errors: errs });
      if (!sameG || !samePf || !noStorage) fail(`save preservation failed sameG=${sameG} samePf=${samePf} noStorage=${noStorage}`);
      if (errs.length) fail(`save preservation errors ${errs.join(" | ")}`);
      await ctx.close();
    }

    // ---------- CH57: 12-seed full unfiltered roster, stable plan invariance, dossier fallback, catalog v1/v2 ----------
    out.ch57 = {
      panel: [["OH", 42, "D"], ["OH", 417, "D"], ["PA", 42, "D"], ["TX", 42, "D"], ["CA", 42, "D"], ["NE", 42, "D"], ["FL", 77, "D"], ["NY", 131, "R"], ["WA", 223, "D"], ["GA", 307, "R"], ["MI", 401, "D"], ["AZ", 503, "R"]],
      seeds: [], stable: { cases: [], pass: false }, dossier: [], coverage: {}, catalog: {}, failures: 0
    };
    const addedIds = await (async () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "catalog-v2.json"), "utf8")).added.map(e => e.i); } catch (e) { return []; } })();
    const c57fail = m => { out.ch57.failures++; fail("CH57: " + m); };
    const seedSetup = (st, sd, pt) => `newGame({st:${JSON.stringify(st)},pt:${JSON.stringify(pt)},sd:${Number(sd)},ix:-40,se:"comp",nm:"Tester",age:36,bg:"teacher",pri:["edu","hlt"],start:"office",app:{g:0,sk:2,hairC:1,facial:0,glasses:0,pid:"unique05"}});G.intro=0;MN.on=0;PCH="SH";PPF="all";PRF="all";PSORT="role";PQ="";tab="People";render();`;
    const faceKey = plan => JSON.stringify((plan.fallback || []).map(x => [x.personId, x.ownerId]).sort((a, b) => a[0] - b[0]));
    const domFaces = () => {
      const ws = document.querySelector(".ch57-ws"); if (!ws) return { missing: true };
      const cards = [...ws.querySelectorAll(".ch57-card[data-person], .ch57-mrow[data-ch57-mrow], .ch57-tr[data-ch57-row]")];
      const painted = [...ws.querySelectorAll('.ch57-facebox[data-ch57-face="painted"]')].filter(e => !e.closest(".profile-identity"));
      const idns = painted.map(e => e.getAttribute("data-ch57-idn")).filter(Boolean);
      const initials = [...ws.querySelectorAll('.ch57-mono[data-ch57-face="initials"]')];
      return { persons: cards.length, painted: painted.length, uniqueIdns: new Set(idns).size, identityRepeats: painted.length - new Set(idns).size, initials: initials.length, initialsOwnerLinks: initials.filter(e => Number(e.getAttribute("data-ch57-owner")) > 0).length, idns, monoMarks: [...ws.querySelectorAll(".ch57-mono")].length };
    };
    for (const [st, sd, pt] of out.ch57.panel) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(25000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(candGame, "?ch57=A&ch57cat=1")); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(seedSetup(st, sd, pt)); await p.waitForTimeout(350); await dismiss(p, p); await p.waitForTimeout(200);
      const snaps = {}, doms = {};
      for (const v of ["A", "B", "C"]) {
        await p.evaluate(v => window.CH57.set(v), v); await p.waitForTimeout(350);
        if (v === "B") { const cm = p.locator('[data-ch57-cluster="cm"]').first(); if (await cm.count()) { await cm.click(); await p.waitForTimeout(250); } }
        snaps[v] = await p.evaluate(() => window.CH57.snapshot());
        doms[v] = await p.evaluate(domFaces);
      }
      const key = faceKey(snaps.A.plan);
      const invariant = ["A", "B", "C"].every(v => snaps[v].plan.paintedOwners === snaps.A.plan.paintedOwners && snaps[v].plan.chamberCount === snaps.A.plan.chamberCount && faceKey(snaps[v].plan) === key);
      if (!invariant) c57fail(`${st}${sd}: chamber plan changed across A/B/C`);
      if (snaps.A.catalog.version !== 2 || snaps.A.catalog.poolSize !== snaps.A.catalog.baseCount + snaps.A.catalog.addedCount) c57fail(`${st}${sd}: catalog v2 not active (${JSON.stringify(snaps.A.catalog)})`);
      if (doms.A.missing || doms.A.painted !== snaps.A.plan.paintedOwners || doms.A.initials !== snaps.A.plan.fallback.length || doms.A.identityRepeats !== 0 || doms.A.initialsOwnerLinks !== doms.A.initials) c57fail(`${st}${sd}: A rendered/prepass mismatch ${JSON.stringify({ dom: doms.A, plan: { p: snaps.A.plan.paintedOwners, f: snaps.A.plan.fallback.length } })}`);
      if (errs.length) c57fail(`${st}${sd}: page errors ${errs.join(" | ")}`);
      out.ch57.seeds.push({
        state: st, seed: sd, party: pt, chamber: snaps.A.chamber, chamberCount: snaps.A.plan.chamberCount,
        paintedOwners: snaps.A.plan.paintedOwners, fallback: snaps.A.plan.fallback.length, pairs: snaps.A.plan.pairs.length,
        catalog: snaps.A.catalog, invariant, renderedA: { painted: doms.A.painted, uniqueIdns: doms.A.uniqueIdns, initials: doms.A.initials, persons: doms.A.persons },
        newIdsUsed: [...new Set(doms.A.idns.filter(i => addedIds.includes(i)))].sort(),
        fallbackView: { A: snaps.A.view.fallbackInView, B: snaps.B.view.fallbackInView, C: snaps.C.view.fallbackInView }, errors: errs
      });
      // Selection/filter/sort invariance on A plus same-person dossier fallback on A and C.
      const fb = snaps.A.plan.fallback[0];
      if (fb) {
        for (const v of ["A", "C"]) {
          await p.evaluate(v => window.CH57.set(v), v); await p.waitForTimeout(300);
          await p.evaluate(() => { PQ = ""; render(); }); await p.waitForTimeout(150);
          await p.evaluate(id => openPro(id), fb.personId); await p.waitForTimeout(300);
          const d = await p.evaluate(({ painted, key }) => {
            const fk = plan => JSON.stringify((plan.fallback || []).map(x => [x.personId, x.ownerId]).sort((a, b) => a[0] - b[0]));
            const ws = document.querySelector(".ch57-ws");
            const slot = ws.querySelector(".ch57-dossierbody, .ch57-detailbody");
            const pi = slot.querySelector(".profile-identity"), box = pi && pi.querySelector(".profile-portrait");
            const mono = box && box.querySelector(".ch57-dossier-mono"), img = box && box.querySelector("img.pt");
            const snap = window.CH57.snapshot();
            return { face: pi && pi.dataset.ch57Face, person: pi && Number(pi.dataset.ch57Person), hasInitials: !!(box && box.classList.contains("ch57-has-initials")), monoText: mono && mono.textContent, owner: pi && pi.dataset.ch57Owner, imgDisplay: img ? getComputedStyle(img).display : null, snapFace: snap.selectedDossier && snap.selectedDossier.face, snapOwner: snap.selectedDossier && snap.selectedDossier.ownerId, samePlan: snap.plan.paintedOwners === painted && fk(snap.plan) === key };
          }, { painted: snaps.A.plan.paintedOwners, key });
          const ok = d.face === "initials" && d.person === fb.personId && d.hasInitials && d.monoText && d.owner === String(fb.ownerId) && d.imgDisplay === "none" && d.snapFace === "initials" && d.snapOwner === fb.ownerId && d.samePlan;
          out.ch57.dossier.push({ state: st, seed: sd, variant: v, target: "fallback", personId: fb.personId, expectedOwner: fb.ownerId, ok, ...d });
          if (!ok) c57fail(`${st}${sd} ${v}: fallback dossier wrong ${JSON.stringify(d)}`);
          await p.evaluate(id => openPro(id), fb.ownerId); await p.waitForTimeout(300);
          const d2 = await p.evaluate(({ painted, key }) => {
            const fk = plan => JSON.stringify((plan.fallback || []).map(x => [x.personId, x.ownerId]).sort((a, b) => a[0] - b[0]));
            const ws = document.querySelector(".ch57-ws"); const slot = ws.querySelector(".ch57-dossierbody, .ch57-detailbody");
            const pi = slot.querySelector(".profile-identity"), box = pi && pi.querySelector(".profile-portrait");
            const snap = window.CH57.snapshot();
            return { face: pi && pi.dataset.ch57Face, hasInitials: !!(box && box.classList.contains("ch57-has-initials")), snapFace: snap.selectedDossier && snap.selectedDossier.face, samePlan: snap.plan.paintedOwners === painted && fk(snap.plan) === key };
          }, { painted: snaps.A.plan.paintedOwners, key });
          const ok2 = d2.face !== "initials" && !d2.hasInitials && d2.snapFace === "painted" && d2.samePlan;
          out.ch57.dossier.push({ state: st, seed: sd, variant: v, target: "owner", personId: fb.ownerId, ok: ok2, ...d2 });
          if (!ok2) c57fail(`${st}${sd} ${v}: owner dossier wrong ${JSON.stringify(d2)}`);
          const x = p.locator(v === "A" ? ".ch57-dossierbody .drawer .x" : ".ch57-detailbody .drawer .x").first();
          if (await x.count()) { await x.click(); await p.waitForTimeout(200); }
        }
        // Filter + sort invariance on A: fallback map stays identical while the visible list is filtered.
        await p.evaluate(() => window.CH57.set("A")); await p.waitForTimeout(250);
        await p.evaluate(() => { PQ = "a"; PSORT = "name"; render(); }); await p.waitForTimeout(250);
        const filt = await p.evaluate(() => window.CH57.snapshot());
        await p.evaluate(() => { PQ = ""; PPF = "D"; PSORT = "trust"; render(); }); await p.waitForTimeout(250);
        const party = await p.evaluate(() => window.CH57.snapshot());
        await p.evaluate(() => { PQ = ""; PPF = "all"; PRF = "all"; PSORT = "role"; render(); }); await p.waitForTimeout(200);
        if (faceKey(filt.plan) !== key || faceKey(party.plan) !== key || filt.plan.paintedOwners !== snaps.A.plan.paintedOwners) c57fail(`${st}${sd}: plan changed under search/filter/sort`);
        out.ch57.stable.cases.push({ state: st, seed: sd, invariant, searchShown: filt.shown, partyShown: party.shown, paintedOwners: snaps.A.plan.paintedOwners, fallback: snaps.A.plan.fallback.length });
      } else {
        out.ch57.stable.cases.push({ state: st, seed: sd, invariant, note: "no fallback in this chamber (all painted)" });
      }
      await ctx.close();
    }
    out.ch57.stable.pass = out.ch57.stable.cases.every(c => c.invariant);
    out.ch57.coverage = {
      seeds: out.ch57.seeds.length, people: out.ch57.seeds.reduce((s, r) => s + r.chamberCount, 0),
      paintedOwners: out.ch57.seeds.reduce((s, r) => s + r.paintedOwners, 0),
      initialsFallback: out.ch57.seeds.reduce((s, r) => s + r.fallback, 0),
      newIdentitySeedUses: Object.fromEntries(addedIds.map(i => [i, out.ch57.seeds.filter(r => r.newIdsUsed.includes(i)).length])),
      newIdsSeen: [...new Set(out.ch57.seeds.flatMap(r => r.newIdsUsed))].sort(),
      distinctNewIdsUsed: new Set(out.ch57.seeds.flatMap(r => r.newIdsUsed)).size
    };
    const catChecks = [];
    // v1 legacy freeze: saved before any catalog opt-in, then loaded in an opt-in page; old pool, picks and plan stay frozen.
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(25000); const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(candGame, "")); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(seedSetup("OH", 42, "D")); await p.waitForTimeout(300); await dismiss(p, p); await p.waitForTimeout(150);
      const v1 = await p.evaluate(() => { window.CH57.set("A"); return null; }); await p.waitForTimeout(250);
      const before = await p.evaluate((addedIds) => {
        const snap = window.CH57.snapshot();
        const sample = (snap.plan ? who && peopleResults().chamber.slice().sort((a, b) => a.id - b.id).slice(0, 25).map(m => [m.id, pfFile(m), pfPick(m) && pfPick(m).i]) : []);
        return { text: saveText(), pf: JSON.stringify(G.pf || null), appPid: G.me.app.pid, catV: G.catV == null ? null : G.catV, catalog: snap.catalog, plan: snap.plan, sample, addedInPool: PFL.some(e => addedIds.includes(e.i)) };
      }, addedIds);
      await ctx.close();
      if (before.catalog.version !== 1 || before.catalog.poolSize !== before.catalog.baseCount || before.addedInPool) c57fail("catalog v1 legacy page not frozen: " + JSON.stringify(before.catalog));
      const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p2 = await ctx2.newPage(); p2.setDefaultTimeout(25000); const errs2 = []; p2.on("pageerror", e => errs2.push(e.message));
      await p2.goto(url(candGame, "?ch57=A&ch57cat=1")); await p2.waitForFunction(() => typeof newGame === "function");
      const pre = await p2.evaluate(() => ({ version: window.CH57.catalog.version(), pool: PFL.length }));
      await p2.evaluate(t => { const r0 = render; render = () => {}; const ok = loadText(t); render = r0; G.intro = 0; MN.on = 0; PCH = "SH"; PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; tab = "People"; render(); return ok; }, before.text);
      await p2.waitForTimeout(350); await dismiss(p2, p2); await p2.waitForTimeout(150);
      const after = await p2.evaluate((addedIds) => {
        const snap = window.CH57.snapshot();
        const sample = peopleResults().chamber.slice().sort((a, b) => a.id - b.id).slice(0, 25).map(m => [m.id, pfFile(m), pfPick(m) && pfPick(m).i]);
        return { ok: true, pf: JSON.stringify(G.pf || null), appPid: G.me.app.pid, catV: G.catV == null ? null : G.catV, catalog: snap.catalog, plan: snap.plan, sample, addedInPool: PFL.some(e => addedIds.includes(e.i)) };
      }, addedIds);
      const same = before.pf === after.pf && before.appPid === after.appPid && JSON.stringify(before.sample) === JSON.stringify(after.sample) && faceKey(before.plan) === faceKey(after.plan) && before.plan.paintedOwners === after.plan.paintedOwners;
      const frozen = after.catalog.version === 1 && after.catalog.poolSize === after.catalog.baseCount && !after.addedInPool && after.catV !== 2;
      catChecks.push({ check: "legacy v1 frozen when loaded in opt-in page", pre, samePicksAndPlan: same, frozenPool: frozen, sampleCount: before.sample.length, errors: errs.concat(errs2) });
      if (!same || !frozen || errs.length || errs2.length) c57fail("legacy v1 freeze failed " + JSON.stringify({ same, frozen, errs, errs2 }));
      await ctx2.close();
    }
    // v2 opt-in new career: save/load in a no-query page, recorded faces, 8-quarter transition.
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(30000); const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(candGame, "?ch57=A&ch57cat=1")); await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(seedSetup("OH", 42, "D")); await p.waitForTimeout(300); await dismiss(p, p); await p.waitForTimeout(200);
      const v2 = await p.evaluate(() => {
        const snap = window.CH57.snapshot();
        const sample = peopleResults().chamber.slice().sort((a, b) => a.id - b.id).map(m => [m.id, pfPick(m) && pfPick(m).i]);
        return { text: saveText(), pf: JSON.stringify(G.pf || null), appPid: G.me.app.pid, catV: G.catV, catalog: snap.catalog, plan: snap.plan, sample, meAge: ageFor(G.me), meFile: pfFile(G.me) };
      });
      if (v2.catalog.version !== 2 || v2.catalog.poolSize !== v2.catalog.baseCount + v2.catalog.addedCount || v2.catV !== 2 || !/"catV":2/.test(v2.text)) c57fail("catalog v2 opt-in new career not active " + JSON.stringify({ cat: v2.catalog, catV: v2.catV }));
      // 8 quarters of real tick; recorded faces and player identity must persist.
      await p.evaluate(() => { const r0 = render; render = () => {}; try { for (let i = 0; i < 8; i++) tick(1); } finally { render = r0; } G.intro = 0; MN.on = 0; PCH = "SH"; PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; tab = "People"; render(); });
      await p.waitForTimeout(700); await dismiss(p, p); await p.waitForTimeout(200);
      const later = await p.evaluate(() => {
        const snap = window.CH57.snapshot();
        return { text: saveText(), pf: JSON.stringify(G.pf || null), appPid: G.me.app.pid, catV: G.catV, q: G.n.q, meAge: ageFor(G.me), meFile: pfFile(G.me), plan: snap.plan, catalog: snap.catalog, sample: peopleResults().chamber.slice().sort((a, b) => a.id - b.id).map(m => [m.id, pfPick(m) && pfPick(m).i]) };
      });
      const pf0 = JSON.parse(v2.pf || "{}") || {}, pf1 = JSON.parse(later.pf || "{}") || {};
      const recordedKept = Object.keys(pf0).every(id => pf1[id] === pf0[id]);
      if (!recordedKept) c57fail("8-quarter tick changed recorded G.pf faces");
      if (later.appPid !== v2.appPid || !later.meFile || later.meFile.indexOf(v2.appPid) !== 0) c57fail("player identity changed during aging ticks: " + JSON.stringify({ before: v2.appPid, after: later.appPid, file: later.meFile }));
      await ctx.close();
      // Load the v2 save in a fresh page without the query.
      const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p2 = await ctx2.newPage(); p2.setDefaultTimeout(30000); const errs2 = []; p2.on("pageerror", e => errs2.push(e.message));
      await p2.goto(url(candGame, "?ch57=A")); await p2.waitForFunction(() => typeof newGame === "function");
      const pre = await p2.evaluate(() => ({ version: window.CH57.catalog.version(), pool: PFL.length }));
      await p2.evaluate(t => { const r0 = render; render = () => {}; const ok = loadText(t); render = r0; G.intro = 0; MN.on = 0; PCH = "SH"; PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; tab = "People"; render(); return ok; }, later.text);
      await p2.waitForTimeout(350); await dismiss(p2, p2); await p2.waitForTimeout(150);
      const after = await p2.evaluate(() => {
        const snap = window.CH57.snapshot();
        return { pf: JSON.stringify(G.pf || null), appPid: G.me.app.pid, catV: G.catV, catalog: snap.catalog, plan: snap.plan, sample: peopleResults().chamber.slice().sort((a, b) => a.id - b.id).map(m => [m.id, pfPick(m) && pfPick(m).i]), added: PFL.length };
      });
      const same = after.pf === later.pf && after.appPid === later.appPid && JSON.stringify(after.sample) === JSON.stringify(later.sample) && faceKey(after.plan) === faceKey(later.plan) && after.plan.paintedOwners === later.plan.paintedOwners && after.catV === 2;
      const active = after.catalog.version === 2 && after.catalog.poolSize === after.catalog.baseCount + after.catalog.addedCount;
      catChecks.push({ check: "v2 opt-in save loads without query, keeps picks/plan, 8-quarter age ticks", beforeTicks: { catV: v2.catV, meAge: v2.meAge, meFile: v2.meFile, catalog: v2.catalog }, afterTicks: { q: later.q, meAge: later.meAge, meFile: later.meFile, pfEntries: Object.keys(pf1).length, recordedKept }, loadPagePre: pre, samePicksPlanPid: same, activePool: active, errors: errs.concat(errs2) });
      if (!same || !active || errs.length || errs2.length) c57fail("v2 load failed " + JSON.stringify({ same, active, pre, errs, errs2 }));
      await ctx2.close();
    }
    out.ch57.catalog = { addedIds, checks: catChecks };
    if (out.ch57.failures) fail(`CH57 section failures: ${out.ch57.failures}`);
    if (out.ch57.coverage.distinctNewIdsUsed < 1) c57fail("no new catalog identity was used in the 12-seed panel");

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
