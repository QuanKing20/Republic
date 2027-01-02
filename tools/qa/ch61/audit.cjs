"use strict";
// CH61 consolidated desktop comparison audit. Author-collected Playwright Chromium on one Windows machine.
// Produces: docs/ch61/audit.json, inventory.json, shots/*.jpg, parity results, journeys, axe, interactions.
// Usage: NODE_PATH=<node_modules with playwright, pngjs, axe-core> node tools/qa/ch61/audit.cjs
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { PNG } = require("pngjs");
const ROOT = path.join(__dirname, "..", "..", "..");
const CAND = path.join(ROOT, "dist", "ChamberV84Consolidated", "Game");
const BASE = path.join(ROOT, "dist", "ChamberV842", "Game");
const OUT = path.join(ROOT, "docs", "ch61");
const SHOTS = path.join(OUT, "shots");
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const TABS = [["Office", "office", "Office"], ["Stories", "book", "Stories"], ["People", "people", "People"], ["Elections", "ballot", "Elections"], ["Legislature", "chamber", "Chamber"], ["Draft", "draft", "Drafting"], ["Laws", "laws", "Laws"], ["Executive", "flag", "Executive"], ["Courts", "gavel", "Courts"], ["Justice", "shield", "Justice"], ["State", "map", "Nation"], ["Economy", "coin", "Economy"], ["Energy", "bolt", "Energy"], ["News", "news", "Press"], ["History", "history", "History"]];
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const FIX = {
  dense: `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`,
  sparse: `newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.en=null;G.cap=3;MN.on=0;PRO=null;tab="Office";render();`,
  citizen: `newGame({st:"OH",pt:"D",sd:42,ix:0,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});G.intro=0;G.inbox=[];G.en=null;G.off=-1;G.me.held=0;G.me.cit=1;G.run="none";G.cap=0;G.camp=null;MN.on=0;PRO=null;tab="Office";render();`
};
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const url = (root, q = "") => pathToFileURL(path.join(root, "index.html")).href + q;
const files = {};
fs.mkdirSync(SHOTS, { recursive: true });

async function openPage(browser, root, w = 1440, h = 900, dsf = 1, q = "") {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(url(root, q)); await p.waitForTimeout(320);
  return p;
}
async function applyFix(p, state) { await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), FIX[state]); await p.waitForTimeout(180); }
async function goTab(p, tabName) { await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName); await p.waitForTimeout(420); }
function resetScroll(p) { return p.evaluate(() => { window.scrollTo(0, 0); const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; }); }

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
    const people = m ? [...m.querySelectorAll("[data-ch57-face]")].map(x => ({ kind: x.dataset.ch57Face, idn: x.dataset.ch57Idn || null })) : [];
    const paintedImgs = m ? [...m.querySelectorAll(".ch57-facebox img.pt, img.pt")].map(i => i.getAttribute("src")).filter(Boolean) : [];
    const dupImgs = paintedImgs.filter((s, i) => paintedImgs.indexOf(s) !== i);
    return {
      screen: m ? m.dataset.screen : null,
      mainOverflow: m ? Math.max(0, m.scrollWidth - m.clientWidth) : null,
      docOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      mainScrollHeight: m ? m.scrollHeight : null,
      clipped: clipped.length, clippedSample: clipped.slice(0, 4),
      ch57: document.documentElement.dataset.ch57 || "off", ch58: document.documentElement.dataset.ch58 || "off",
      ch56: { elx: typeof ST !== "undefined" ? ST.elx : null, ofx: typeof ST !== "undefined" ? ST.ofx : null },
      variantRoot: { ch57ws: !!(m && m.querySelector(".ch57-ws")), rkv: !!(m && m.querySelector(".rkv")), rkvN: m && m.querySelector(".rkv") ? +m.querySelector(".rkv").dataset.rk : null, dkv: !!(m && m.querySelector(".dkv")), dkvN: m && m.querySelector(".dkv") ? +m.querySelector(".dkv").dataset.dk : null, ch58list: !!(m && m.querySelector(".ch58-list")) },
      people: { cards: m ? m.querySelectorAll(".ch57-card,.ch57-mrow,.ch57-tr").length : 0, faces: people.length, painted: people.filter(x => x.kind === "painted").length, initials: people.filter(x => x.kind === "initials").length, imgSrc: paintedImgs.length, dupImgs: dupImgs.length, dupSample: [...new Set(dupImgs)].slice(0, 3) }
    };
  });
}
async function runAxe(p) {
  return await p.evaluate(async src => {
    if (!window.axe) { const s = document.createElement("script"); s.textContent = src; document.head.appendChild(s); }
    const m = document.querySelector("main.view"); if (!m) return { error: "no main" };
    try { const r = await window.axe.run(m, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }); return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map(n => n.target.join(" ")) })) }; } catch (e) { return { error: String(e) }; }
  }, axeSrc);
}
async function capture(p, meta) {
  await resetScroll(p); await p.mouse.move(2, 2); await p.waitForTimeout(90);
  const file = meta.name + ".jpg";
  await p.screenshot({ path: path.join(SHOTS, file), type: "jpeg", quality: 82, animations: "disabled" });
  const g = await geometry(p);
  const row = { file: "shots/" + file, ...meta, ...g, errors: p.errs.length };
  files[meta.name] = row; return row;
}
const captures = [], inventories = {};

async function inventory(p, state, variant) {
  return await p.evaluate(({ state, variant }) => {
    const m = document.querySelector("main.view"); if (!m) return null;
    const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && !(el.closest("details") && !el.closest("details").open); };
    const ctrls = [...m.querySelectorAll("button,a[href],input,select,textarea,summary,[role=button]")].filter(vis).map(el => ({
      tag: el.tagName.toLowerCase(), label: (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 90),
      id: el.id || null, onclick: (el.getAttribute("onclick") || "").slice(0, 70) || null
    }));
    const heads = [...m.querySelectorAll("h1,h2,h3")].filter(vis).map(h => ({ level: h.tagName.toLowerCase(), text: h.textContent.trim().replace(/\s+/g, " ").slice(0, 100) }));
    const topKids = [...m.children].filter(vis).map(c => c.tagName.toLowerCase() + (c.className && typeof c.className === "string" ? "." + c.className.trim().split(/\s+/).slice(0, 2).join(".") : ""));
    return {
      state, variant, screen: m.dataset.screen, tab, textLength: m.textContent.length, scrollHeight: m.scrollHeight,
      headings: heads, topChildren: topKids,
      counts: { buttons: ctrls.filter(c => c.tag === "button").length, links: ctrls.filter(c => c.tag === "a").length, inputs: ctrls.filter(c => c.tag === "input").length, selects: ctrls.filter(c => c.tag === "select").length, textareas: ctrls.filter(c => c.tag === "textarea").length, summaries: ctrls.filter(c => c.tag === "summary").length, sections: m.querySelectorAll("section").length, tables: m.querySelectorAll("table").length, cards: m.querySelectorAll(".c,.card,.panel,.people-directory,.rkv,.dkv").length },
      controlLabels: ctrls.map(c => c.label).filter(Boolean).slice(0, 140),
      handlers: [...new Set(ctrls.map(c => c.onclick && (c.onclick.match(/^([A-Za-z_$][\w$]*)\s*\(/) || [])[1]).filter(Boolean))].sort()
    };
  }, { state, variant });
}

function pixelDiff(a, b) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return { equal: false, differingPixels: -1, reason: "size" };
  let diff = 0, max = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d) { diff++; if (d > max) max = d; }
  }
  return { equal: diff === 0, differingPixels: diff, maxChannelSumDiff: max };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const audit = { schema: "federalis-ch61-audit/1", startedAt: new Date().toISOString(), environment: { node: process.version, browser: await browser.version(), platform: process.platform, viewports: SIZES, authorNote: "Author-run; Freebuff 1 authored CH57. Author does not certify CH57 art. One machine; fixture states; emulated zoom unless labeled actual." }, overview: {}, inventory: "inventory.json", captures: "shots", parity: {}, journeys: {}, axe: {}, catalog: {}, failures: [] };
  try {
    // ---------- 1) default off: all tabs at four sizes (dense governor) and 1440 sparse/citizen ----------
    for (const [w, h] of SIZES) for (const state of (w === 1440 ? ["dense", "sparse", "citizen"] : ["dense"])) {
      const p = await openPage(browser, CAND, w, h, 1, "");
      await applyFix(p, state);
      for (const [tabName, id, label] of TABS) {
        await goTab(p, tabName);
        const row = await capture(p, { name: `off-${state}-${id}-${w}x${h}`, root: "candidate", variant: "default-off", state, tab: tabName, label, size: `${w}x${h}` });
        captures.push(row);
        if (w === 1440) { (inventories[state] = inventories[state] || {})[id] = await inventory(p, state, "off"); }
        if (w === 1440 && state === "dense" && p.errs.length) audit.failures.push(`pageerror off ${tabName}: ${p.errs[0]}`);
      }
      await p.context().close();
    }
    // ---------- 2) variant panels: People A/B/C, Elections 1/2/3, Office 1/2/3 ----------
    const variantPlan = [
      { key: "ch57", cases: [["A", "?ch57=A"], ["B", "?ch57=B"], ["C", "?ch57=C"]], tab: ["People"], invKey: "people" },
      { key: "ch56elx", cases: [["1", "?elx=1"], ["2", "?elx=2"], ["3", "?elx=3"]], tab: ["Elections"], invKey: "elections" },
      { key: "ch56ofx", cases: [["1", "?ofx=1"], ["2", "?ofx=2"], ["3", "?ofx=3"]], tab: ["Office"], invKey: "office" }
    ];
    for (const vp of variantPlan) {
      for (const [v, q] of vp.cases) {
        for (const [w, h] of SIZES) {
          const states = w === 1440 ? ["dense", "sparse", "citizen"] : ["dense"];
          for (const state of states) {
            const p = await openPage(browser, CAND, w, h, 1, q); await applyFix(p, state);
            for (const [tabName, id, label] of TABS.filter(t => vp.tab.includes(t[0]))) {
              await goTab(p, tabName);
              const row = await capture(p, { name: `${vp.key}-${v}-${state}-${id}-${w}x${h}`, root: "candidate", variant: `${vp.key}=${v}`, state, tab: tabName, label, size: `${w}x${h}`, query: q });
              captures.push(row);
              if (w === 1440 && !(inventories[state] && inventories[state]["var_" + vp.invKey + "_" + v])) { (inventories[state] = inventories[state] || {})["var_" + vp.invKey + "_" + v] = await inventory(p, state, `${vp.key}=${v}`); }
              if (p.errs.length) audit.failures.push(`pageerror ${vp.key}=${v} ${state} ${tabName} ${w}: ${p.errs[0]}`);
            }
            await p.context().close();
          }
        }
      }
    }
    // reference: CH56 Original over a look=original base (no inherited CH19 Elections preview)
    {
      const p = await openPage(browser, CAND, 1440, 900, 1, "?look=original"); await applyFix(p, "dense"); await goTab(p, "Elections");
      captures.push(await capture(p, { name: "off-dense-elections-1440-look-original", root: "candidate", variant: "default-off (look=original)", state: "dense", tab: "Elections", label: "Elections", size: "1440x900", query: "?look=original" }));
      await p.context().close();
    }
    // catalog v2 new-career opt-in (People A, sparse, 1440)
    for (const [v, q] of [["A", "?ch57cat=1&ch57=A"], ["B", "?ch57cat=1&ch57=B"]]) {
      const p = await openPage(browser, CAND, 1440, 900, 1, q); await applyFix(p, "sparse"); await goTab(p, "People");
      const row = await capture(p, { name: `ch57cat2-${v}-sparse-people-1440x900`, root: "candidate", variant: `catalog v2 + ch57=${v}`, state: "sparse", tab: "People", label: "People", size: "1440x900", query: q });
      captures.push(row);
      audit.catalog[`v2_${v}`] = await p.evaluate(() => ({ catV: G && G.catV, pool: PFL.length, overlayVersion: document.documentElement.dataset.ch57Cat || null, variants: window.CH57.catalog.version(), added: window.CH57.catalog.addedCount, base: window.CH57.catalog.baseCount }));
      await p.context().close();
    }
    // ---------- 3) CH58 on: affected screens at four sizes + creator 200% emulation ----------
    for (const [w, h] of SIZES) {
      const p = await openPage(browser, CAND, w, h, 1, "?ch58=on"); await applyFix(p, "dense");
      for (const [tabName, id, label] of TABS.filter(t => ["News", "Executive", "Draft"].includes(t[0]))) {
        await goTab(p, tabName);
        const row = await capture(p, { name: `ch58on-dense-${id}-${w}x${h}`, root: "candidate", variant: "ch58=on", state: "dense", tab: tabName, label, size: `${w}x${h}`, query: "?ch58=on" });
        captures.push(row);
        if (w === 1440) audit.axe[`ch58_${id}_1440`] = await runAxe(p);
      }
      await p.context().close();
    }
    // creator: default off vs CH58 on at 1440 and emulated 200% (label clearly emulated)
    for (const [tag, q, w, h, dsf] of [["creator-off-1440x900", "?ch42=off", 1440, 900, 1], ["creator-on-1440x900", "?ch42=off&ch58=on", 1440, 900, 1], ["creator-on-200pct-emulated-1440x900", "?ch42=off&ch58=on", 720, 450, 2], ["creator-on-200pct-emulated-1280x720", "?ch42=off&ch58=on", 640, 360, 2], ["creator-off-200pct-emulated-1440x900", "?ch42=off", 720, 450, 2]]) {
      const p = await openPage(browser, CAND, w, h, dsf, q);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(420);
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(200);
      await p.locator("#wnext").click(); await p.waitForTimeout(220);
      await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(150);
      for (let i = 0; i < 3; i++) { await p.locator("#wnext").click(); await p.waitForTimeout(140); }
      await p.mouse.move(2, 2); await p.waitForTimeout(200);
      await resetScroll(p); const f = tag + ".jpg";
      await p.screenshot({ path: path.join(SHOTS, f), type: "jpeg", quality: 84, animations: "disabled" });
      const geo = await p.evaluate(() => {
        const btns = [...document.querySelectorAll(".op-route button")].map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), l: +r.left.toFixed(1), r: +r.right.toFixed(1), top: +r.top.toFixed(1), h: +r.height.toFixed(1) }; });
        const touching = btns.filter((x, i) => btns[i + 1] && Math.abs(btns[i + 1].top - x.top) < 2 && Math.abs(btns[i + 1].l - x.r) < 0.5).length;
        const dts = [...document.querySelectorAll("#pv dl dt")].map(e => ({ t: e.textContent, h: +e.getBoundingClientRect().height.toFixed(1), lh: parseFloat(getComputedStyle(e).lineHeight) || 0 }));
        const a = [...document.querySelectorAll("button")].find(e => /Analyze bill/.test(e.textContent)), foot = document.querySelector(".foot");
        return { buttons: btns.length, touching, dtWrapped: dts.filter(d => d.h > (d.lh || 20) * 1.6).map(d => d.t), analyzeClear: a && foot ? a.getBoundingClientRect().bottom <= foot.getBoundingClientRect().top + 0.5 : null };
      });
      const row = { file: "shots/" + f, name: tag, root: "candidate", variant: q.includes("ch58=on") ? "ch58=on" : "default-off", state: "creator-review", tab: "Creator", label: "Creator", size: `${w}x${h} @${dsf}x${dsf === 2 ? " (emulated 200%, not real browser zoom)" : ""}`, query: q, ...geo, errors: p.errs.length };
      captures.push(row); if (p.errs.length) audit.failures.push("creator pageerror " + p.errs[0]);
      await p.context().close();
    }

    // ---------- 4) default-off pixel and DOM parity vs exact base V8.4.2 ----------
    audit.parity = { method: "Playwright PNG screenshots at 1440x900, default-off consolidated vs dist/ChamberV842, same fixture and tab; plus text and [G,R,DR] JSON equality.", rows: [], failures: 0 };
    for (const state of ["dense", "sparse"]) {
      const pb = await openPage(browser, BASE, 1440, 900, 1, ""); const pc = await openPage(browser, CAND, 1440, 900, 1, "");
      await applyFix(pb, state); await applyFix(pc, state);
      for (const [tabName, id] of TABS) {
        await goTab(pb, tabName); await goTab(pc, tabName);
        await resetScroll(pb); await resetScroll(pc); await pb.mouse.move(2, 2); await pc.mouse.move(2, 2); await pb.waitForTimeout(80); await pc.waitForTimeout(80);
        const a = await pb.screenshot({ type: "png", animations: "disabled" }); const b = await pc.screenshot({ type: "png", animations: "disabled" });
        const diff = pixelDiff(a, b);
        const ta = await pb.evaluate(() => document.querySelector("main.view").textContent); const tb = await pc.evaluate(() => document.querySelector("main.view").textContent);
        const ra = await pb.evaluate(() => JSON.stringify([G, R, DR])); const rb = await pc.evaluate(() => JSON.stringify([G, R, DR]));
        const row = { state, tab: tabName, id, ...diff, textEqual: ta === tb, stateEqual: ra === rb };
        if (!diff.equal || ta !== tb || ra !== rb) { audit.parity.failures++; audit.failures.push(`default-off parity ${state} ${tabName}: pixel diff ${diff.differingPixels}, text ${ta === tb}, state ${ra === rb}`); }
        audit.parity.rows.push(row);
      }
      await pb.context().close(); await pc.context().close();
    }
    // settings storage isolation and explicit controls
    {
      const p = await openPage(browser, CAND, 1440, 900, 1, ""); await applyFix(p, "dense");
      await p.evaluate(() => { tab = "SettingsTest"; tab = "Elections"; render(); });
      // toggle via real click on CH56 in-page switch after choosing A through the Settings select in the settings view
      await p.evaluate(() => { mnGo("set"); }); await p.waitForTimeout(300);
      const hasElx = await p.locator("#elx-view").count(), hasOfx = await p.locator("#ofx-view").count();
      let changed = false, prodKeyTouched = null, keys = [];
      if (hasElx) { await p.selectOption("#elx-view", "1"); await p.waitForTimeout(300); changed = await p.evaluate(() => ST.elx === 1); keys = await p.evaluate(() => Object.keys(localStorage).sort()); prodKeyTouched = keys.includes("rpsSet"); }
      audit.settings = { elxSelectPresent: hasElx === 1, ofxSelectPresent: hasOfx === 1, selectingElx1SetsST: changed, localStorageKeys: keys, productionKeyRpsSetTouched: prodKeyTouched, pass: hasElx === 1 && hasOfx === 1 && changed && prodKeyTouched === false };
      if (!audit.settings.pass) audit.failures.push("settings control/storage isolation failed: " + JSON.stringify(audit.settings));
      await p.context().close();
    }
    // ---------- 5) inventory for every tab (dense at 1440 already collected) ----------
    fs.writeFileSync(path.join(OUT, "inventory.json"), JSON.stringify({ schema: "federalis-ch61-inventory/1", generated: new Date().toISOString(), tabs: TABS.map(([tabName, id, label]) => ({ tab: tabName, id, label })), states: inventories }, null, 2));

    // ---------- 6) axe on all tabs dense default-off + variants ----------
    {
      const p = await openPage(browser, CAND, 1440, 900, 1, ""); await applyFix(p, "dense");
      audit.axe.tabs = {};
      for (const [tabName, id] of TABS) { await goTab(p, tabName); audit.axe.tabs[id] = await runAxe(p); }
      await p.context().close();
    }
    for (const [key, q, tabName] of [["ch57A", "?ch57=A", "People"], ["ch57B", "?ch57=B", "People"], ["ch57C", "?ch57=C", "People"], ["ch56E1", "?elx=1", "Elections"], ["ch56E2", "?elx=2", "Elections"], ["ch56E3", "?elx=3", "Elections"], ["ch56O1", "?ofx=1", "Office"], ["ch56O2", "?ofx=2", "Office"], ["ch56O3", "?ofx=3", "Office"], ["cat2", "?ch57cat=1&ch57=A", "People"]]) {
      const p = await openPage(browser, CAND, 1440, 900, 1, q); await applyFix(p, "dense"); await goTab(p, tabName);
      audit.axe[key] = await runAxe(p); await p.context().close();
    }
    const axeViol = Object.entries(audit.axe).filter(([k, v]) => k !== "tabs" && v && v.violations && v.violations.length).map(([k, v]) => k + ":" + v.violations.map(x => x.id + "x" + x.nodes).join(","));
    const tabViol = Object.entries(audit.axe.tabs || {}).filter(([k, v]) => v && v.violations && v.violations.length).map(([k, v]) => k + ":" + v.violations.map(x => x.id + "x" + x.nodes).join(","));
    audit.axe.summary = { tabViolations: tabViol, variantViolations: axeViol };

    // ---------- 7) real player task journeys with actual clicks/keyboard ----------
    const J = audit.journeys;
    // 7a: wizard -> career via real clicks
    {
      const p = await openPage(browser, CAND, 1440, 900, 1, "?ch42=off"); const step = [];
      await p.evaluate(() => { MN.v = "main"; render(); }); await p.waitForTimeout(200);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(350);
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(220); step.push("portrait selected");
      await p.locator("#wnext").click(); await p.waitForTimeout(220); step.push("identity open");
      await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(180);
      for (let i = 0; i < 3; i++) { const btn = p.locator("#wnext"); if (await btn.count()) { await btn.click(); await p.waitForTimeout(180); } }
      const beginText = await p.locator("#wnext").textContent().catch(() => ""); await p.locator("#wnext").click(); await p.waitForTimeout(500);
      const ok = await p.evaluate(() => ({ inGame: !!G && MN.on === 0, hasMe: !!(G && G.me && G.me.nm), tab: typeof tab !== "undefined" ? tab : null, main: !!document.querySelector("main.view") }));
      J.wizard = { pass: ok.inGame && ok.hasMe && ok.main, beginText: (beginText || "").trim(), steps: step, result: ok, errors: p.errs.length };
      if (!J.wizard.pass) audit.failures.push("wizard journey failed: " + JSON.stringify(J.wizard));
      // 7b: real nav clicks all 15 tabs
      const nav = [];
      for (const [tabName, id, label] of TABS) {
        const btn = p.locator("nav button.nv").filter({ hasText: label }).first();
        await btn.click({ timeout: 4000 }); await p.waitForTimeout(260);
        const res = await p.evaluate(() => ({ tab: typeof tab !== "undefined" ? tab : null, screen: document.querySelector("main.view")?.dataset.screen || null }));
        nav.push({ label, clicked: true, ...res, ok: res.screen === tabName });
      }
      J.navigation = { pass: nav.every(x => x.ok) && p.errs.length === 0, rows: nav, errors: p.errs.length };
      if (!J.navigation.pass) audit.failures.push("nav click journey failed");
      // 7c: keyboard switches + People in-place filter and search
      await p.locator("nav button.nv").filter({ hasText: "People" }).first().click(); await p.waitForTimeout(300);
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(300);
      const afterP = await p.evaluate(() => document.documentElement.dataset.ch57 || "off");
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(300);
      const afterP2 = await p.evaluate(() => document.documentElement.dataset.ch57 || "off");
      await p.keyboard.press("Alt+Shift+F"); await p.waitForTimeout(220);
      const afterF = await p.evaluate(() => document.documentElement.dataset.ch58 || "off");
      await p.keyboard.press("Alt+Shift+F"); await p.waitForTimeout(160);
      const afterF2 = await p.evaluate(() => document.documentElement.dataset.ch58 || "off");
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(300); // B -> C
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(250); // C -> off
      await p.keyboard.press("Alt+Shift+P"); await p.waitForTimeout(450); // off -> A
      const appNodeBefore = await p.evaluateHandle(() => document.querySelector("#app").firstElementChild);
      const countBefore = await p.evaluate(() => document.querySelectorAll(".ch57-card,.ch57-mrow,.ch57-tr").length);
      await p.fill("#people-search", "Quigley"); await p.waitForTimeout(550);
      const countAfterSearch = await p.evaluate(() => document.querySelectorAll(".ch57-card,.ch57-mrow,.ch57-tr").length);
      const sameShell = await p.evaluate(n => document.querySelector("#app").firstElementChild === n, appNodeBefore);
      await p.fill("#people-search", ""); await p.waitForTimeout(450);
      const filt = p.locator("#people-party"); await filt.selectOption("D"); await p.waitForTimeout(500);
      const countAfterFilter = await p.evaluate(() => document.querySelectorAll(".ch57-card,.ch57-mrow,.ch57-tr").length);
      await filt.selectOption("all"); await p.waitForTimeout(600);
      const firstCard = p.locator(".ch57-card").first();
      let cardClick = null;
      if (await firstCard.count()) { await firstCard.click(); await p.waitForTimeout(350); cardClick = await p.evaluate(() => ({ drawer: !!document.querySelector(".drawer"), dossier: (document.querySelector(".ch57-dossierbody")?.textContent || "").trim().length })); await p.keyboard.press("Escape"); await p.waitForTimeout(200); }
      J.keyboard_people = { pass: afterP === "A" && afterP2 === "B" && afterF === "on" && afterF2 === "off" && sameShell && countAfterSearch < countBefore && countAfterFilter < countBefore && (cardClick ? (cardClick.drawer || cardClick.dossier > 0) : false), afterP, afterP2, afterF, afterF2, sameAppShellWhileTyping: sameShell, counts: { before: countBefore, search: countAfterSearch, filterD: countAfterFilter }, cardClick, errors: p.errs.length };
      if (!J.keyboard_people.pass) audit.failures.push("keyboard/people journey failed: " + JSON.stringify(J.keyboard_people));
      // 7d: focus ring check
      await p.evaluate(() => { document.body.focus(); }); await p.keyboard.press("Tab"); await p.waitForTimeout(100);
      J.focus = await p.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return { tag: a.tagName, label: (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 50), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, hasVisibleFocus: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 }; });
      await p.context().close();
    }
    // 7e: Elections/Office variants real clicks + state purity
    for (const [key, q, tabName, rootSel, btnSel] of [["elections", "?elx=1", "Elections", ".rkv", ".rk-switch button"], ["office", "?ofx=1", "Office", ".dkv", ".dk-switch button"]]) {
      const p = await openPage(browser, CAND, 1440, 900, 1, q); await applyFix(p, "dense"); await goTab(p, tabName);
      const res = { clicks: [] };
      const sw = p.locator(key === "elections" ? ".rk-switch" : ".dk-switch");
      for (const label of key === "elections" ? ["B · Standings sheet", "C · Terrain desk", "A · Race board"] : ["B · Day sheet", "C · Authority board", "A · Triage"]) {
        const before = await p.evaluate(() => JSON.stringify([G, R, DR]));
        const btn = sw.getByRole("button", { name: label, exact: true });
        await btn.click({ timeout: 3000 }); await p.waitForTimeout(350);
        const after = await p.evaluate(() => JSON.stringify([G, R, DR]));
        const variant = await p.evaluate(sel => { const e = document.querySelector(sel); return e ? (e.dataset.rk || e.dataset.dk) : null; }, rootSel);
        res.clicks.push({ label, variant, stateUnchanged: before === after });
        if (key === "elections" && label.startsWith("C")) { // state select in terrain desk
          const tile = p.locator(".rk-tiles button").first(); if (await tile.count()) { const c0 = await p.evaluate(() => G.cash); await tile.click(); await p.waitForTimeout(160); res.cashFree = (await p.evaluate(() => G.cash)) === c0; }
        }
      }
      // Original returns to shipped V8.4.1 screen
      await sw.getByRole("button", { name: "Original", exact: true }).click(); await p.waitForTimeout(350);
      res.afterOriginal = await p.evaluate(sel => ({ root: !!document.querySelector(sel), st: typeof ST !== "undefined" ? { elx: ST.elx, ofx: ST.ofx } : null }), rootSel);
      res.pass = res.clicks.every(c => c.stateUnchanged && c.variant) && res.afterOriginal.root === false && res.afterOriginal.st.elx === 0 && res.afterOriginal.st.ofx === 0;
      res.errors = p.errs.length; if (!res.pass || p.errs.length) audit.failures.push(`${key} variant click journey failed: ` + JSON.stringify(res));
      J[key + "_clicks"] = res; await p.context().close();
    }
    // 7f: save / export / import roundtrip with real controls
    {
      const p = await openPage(browser, CAND, 1440, 900, 1, ""); await applyFix(p, "dense");
      const beforeState = await p.evaluate(() => JSON.stringify([G, R, DR]));
      await p.locator('button.nv[aria-label="Save and load"]').click(); await p.waitForTimeout(300);
      await p.locator(".drawer").getByRole("button", { name: "Save", exact: true }).click(); await p.waitForTimeout(250);
      const stored = await p.evaluate(() => Object.keys(localStorage).filter(k => /rps/.test(k)));
      const dlPromise = p.waitForEvent("download", { timeout: 8000 }).catch(() => null);
      await p.locator(".drawer").getByRole("button", { name: "Export file", exact: true }).click();
      const dl = await dlPromise; let exportPath = null, exportBytes = 0;
      if (dl) { exportPath = await dl.path(); if (exportPath) exportBytes = fs.statSync(exportPath).size; }
      // change state, then import the exported file via the real file input
      await p.evaluate(() => { for (let i = 0; i < 2; i++) tick(1); });
      const changedState = await p.evaluate(() => JSON.stringify([G, R, DR]));
      let importOk = false;
      if (exportPath) {
        await p.evaluate(() => { if (!MNU) { MNU = 1; render(); } }); await p.waitForTimeout(250);
        await p.locator("#imp").setInputFiles(exportPath); await p.waitForTimeout(600);
        if (await p.getByRole("button", { name: "Import this file without saving", exact: true }).count()) { await p.getByRole("button", { name: "Import this file without saving", exact: true }).click(); await p.waitForTimeout(800); }
        importOk = await p.evaluate(() => JSON.stringify([G, R, DR])) === beforeState;
      }
      J.save_export_import = { pass: stored.length > 0 && !!exportPath && exportBytes > 500 && changedState !== beforeState && importOk, storedKeys: stored, exportBytes, changed: changedState !== beforeState, importRestoredExactState: importOk, errors: p.errs.length };
      if (!J.save_export_import.pass) audit.failures.push("save/export/import journey failed: " + JSON.stringify(J.save_export_import));
      await p.context().close();
    }
    // 7g: legacy save freeze + catalog v2
    {
      const pb = await openPage(browser, CAND, 1440, 900, 1, ""); await applyFix(pb, "dense");
      const legacySave = await pb.evaluate(() => saveText()); await pb.context().close();
      const p2 = await openPage(browser, CAND, 1440, 900, 1, "?ch57cat=1&ch57=A");
      const loadRes = await p2.evaluate(txt => { const ok = loadText(txt); return { ok, catV: G && G.catV, pool: PFL.length, overlay: document.documentElement.dataset.ch57Cat || null }; }, legacySave);
      // new career opted into v2
      await applyFix(p2, "dense");
      const newRes = await p2.evaluate(() => ({ catV: G.catV, pool: PFL.length, overlay: document.documentElement.dataset.ch57Cat || null, added: window.CH57.catalog.addedCount }));
      await p2.context().close();
      audit.catalog.legacy = loadRes; audit.catalog.newCareer = newRes;
      audit.catalog.pass = loadRes.ok === true && loadRes.catV !== 2 && loadRes.pool === 100 && newRes.catV === 2 && newRes.pool === 112;
      if (!audit.catalog.pass) audit.failures.push("legacy catalog freeze failed: " + JSON.stringify(audit.catalog));
    }

    audit.overview = {
      captures: captures.length, defaultOffCaptures: captures.filter(c => c.variant === "default-off").length,
      variantCaptures: captures.filter(c => c.variant !== "default-off" && !String(c.variant).includes("catalog") && !String(c.variant).includes("ch58")).length,
      ch58Captures: captures.filter(c => String(c.variant).includes("ch58")).length,
      parityPairs: audit.parity.rows.length, parityFailures: audit.parity.failures,
      pageErrors: captures.reduce((a, c) => a + (c.errors || 0), 0),
      axeTabViolations: (audit.axe.summary || {}).tabViolations || [], axeVariantViolations: (audit.axe.summary || {}).variantViolations || [],
      clippedTotal: captures.reduce((a, c) => a + (c.clipped || 0), 0), mainOverflowCaptures: captures.filter(c => c.mainOverflow > 1 || c.docOverflow > 1).map(c => c.name),
      failures: audit.failures
    };
    audit.endedAt = new Date().toISOString();
    fs.writeFileSync(path.join(OUT, "audit.json"), JSON.stringify(audit, null, 2) + "\n");
    fs.writeFileSync(path.join(OUT, "captures.json"), JSON.stringify({ schema: "federalis-ch61-captures/1", generated: audit.endedAt, captures }, null, 2) + "\n");
    console.log(JSON.stringify({ captures: captures.length, overview: audit.overview, journeys: Object.fromEntries(Object.entries(audit.journeys).map(([k, v]) => [k, v.pass])), settings: audit.settings, catalogPass: audit.catalog.pass, failures: audit.failures.length }, null, 2));
    if (audit.failures.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
