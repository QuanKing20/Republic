"use strict";
// CH43 real browser zoom audit: Chromium page zoom (chrome.tabs.setZoom via a local MV3 helper extension), headed.
// Original look: Elections, Legislature (unique guidance), News (CH27/CH29 preservation) at 4 sizes x 125/150/200%.
// Foundation look: Office (CH34 balance/excerpts) and State/Nation A (painted header) at the same matrix.
// Usage: node tools/qa/ch37/real-zoom.cjs [gameDir] [output.json]
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV83/Game"), outFile = process.env.LOG || process.argv[3] || "docs/chamber-v83/real-zoom.json";
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const zooms = [1.25, 1.5, 2];
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-ch37-zoom-"));
  const ext = path.join(work, "ext"), profile = path.join(work, "profile");
  fs.mkdirSync(ext, { recursive: true }); fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Federalis zoom QA", version: "1.0", permissions: ["tabs"], host_permissions: ["<all_urls>"], background: { service_worker: "bg.js" } }));
  fs.writeFileSync(path.join(ext, "bg.js"), "self.addEventListener('install',()=>self.skipWaiting());\n");
  const out = { schema: "federalis-ch43-real-zoom/1", method: "Actual Chromium browser page zoom via chrome.tabs.setZoom (local MV3 helper extension), headed Chromium channel", game: root, sizes, zooms, matrix: { original: ["Elections", "Legislature", "News"], foundation: ["Office", "State", "Energy", "History"] }, rows: [], failures: 0, axeViolations: 0, errors: [] };
  let browser;
  try {
    browser = await chromium.launchPersistentContext(profile, { headless: false, channel: "chromium", viewport: { width: 1280, height: 720 }, args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext] });
    let sw = browser.serviceWorkers()[0]; if (!sw) sw = await browser.waitForEvent("serviceworker", { timeout: 15000 });
    const axePath = require.resolve("axe-core/axe.min.js"), axeSrc = fs.readFileSync(axePath, "utf8");
    const fixtureOriginal = () => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Zoom Check", age: 36, app: lkRand(42, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); for (let i = 0; i < 5; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Office"; render(); };
    const fixtureGov = () => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Zoom Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0; Preview.theme = "foundation"; Preview.national = "A"; tab = "Office"; render(); };
    async function setZoom(p, zoom) {
      const url = await p.evaluate(() => location.href);
      await sw.evaluate(async ({ url, zoom }) => { const list = await chrome.tabs.query({}); const t = list.find(x => x.url === url) || list.find(x => /index\.html/.test(x.url || "")); if (!t) throw Error("tab not found for zoom"); await chrome.tabs.setZoom(t.id, zoom); }, { url, zoom });
      await p.waitForFunction(z => Math.abs(devicePixelRatio - z) < 0.05, zoom, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(220);
    }
    for (const [w, h] of sizes) for (const zoom of zooms) {
      const p = await browser.newPage();
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.setViewportSize({ width: w, height: h });
      await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=original");
      await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
      await p.evaluate(fixtureOriginal);
      await setZoom(p, zoom);
      const viewport = await p.evaluate(() => ({ innerWidth, innerHeight, dpr: +devicePixelRatio.toFixed(3), clientWidth: document.documentElement.clientWidth }));
      const rowsFor = async (screen, group, doAxe) => {
        const row = { size: [w, h], zoom, group, screen, expectedCssWidth: Math.round(w / zoom), viewport, ...(await p.evaluate(async ({ screen, group, doAxe, axeSrc, GUIDANCE }) => {
          const g0 = JSON.stringify(G), r0 = R;
          tab = screen; PRO = null; if (screen === "History") HSUB = "world"; render();
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const main = document.querySelector("main.view"), doc = document.documentElement, bar = document.getElementById("bar")?.getBoundingClientRect(), vw = innerWidth;
          const over = [];
          for (const el of main.querySelectorAll("button, a, summary, select, input")) {
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            const cs = getComputedStyle(el);
            if (cs.visibility === "hidden" || cs.display === "none") continue;
            let sc = el.parentElement, scrollX = false;
            while (sc && sc !== main) { const s = getComputedStyle(sc); if (/(auto|scroll)/.test(s.overflowX)) { scrollX = true; break; } sc = sc.parentElement; }
            if (!scrollX && (r.right > vw + 1 || r.left < -1)) over.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), txt: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40) });
          }
          const info = { docOverflow: Math.max(0, doc.scrollWidth - vw), mainOverflow: main ? Math.max(0, main.scrollWidth - main.clientWidth) : 0, clipped: over.length, clippedSample: over.slice(0, 4), barTop: bar ? Math.round(bar.top) : null, stateSame: JSON.stringify(G) === g0, rndSame: R === r0 };
          if (group === "foundation" && screen === "Office") {
            const press = [...document.querySelectorAll(".office-press article p")].map(p => p.textContent);
            const m = document.querySelector(".office-main"), rl = document.querySelector(".office-rail");
            info.office = { press, moved: document.querySelectorAll(".office-main [data-balanced]").length, gapAbs: m && rl ? Math.round(Math.abs(m.getBoundingClientRect().height - rl.getBoundingClientRect().height)) : -1, allVisible: [...document.querySelectorAll(".office-front .c, .office-front .doc")].every(e => e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== "none") };
          }
          if (group === "foundation" && screen === "State") {
            const h = document.querySelector(".nv-head");
            info.national = { head: !!h, painted: h ? getComputedStyle(h, "::before").backgroundImage.includes("national-atlas.webp") : false, headH: h ? +h.getBoundingClientRect().height.toFixed(1) : -1 };
          }
          if (group === "original" && screen === "Elections") {
            const ts = [...document.querySelectorAll(".view .career-task")].map(t => { const d = t.firstElementChild.getBoundingClientRect(), b = t.querySelector("button").getBoundingClientRect(), s = t.querySelector("small"); return { w: d.width, lines: s ? Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) : 0, below: b.top >= d.bottom - 1 }; });
            info.elections = { count: ts.length, minTextWidth: ts.length ? Math.min(...ts.map(x => x.w)) : 0, maxLines: ts.length ? Math.max(...ts.map(x => x.lines)) : 99, allInside: ts.every(x => x.w > 0), allBelow: ts.every(x => x.below) };
          }
          if (group === "original" && screen === "Legislature") {
            const g = document.querySelector(".view .career-brief-head p"), cs = g ? getComputedStyle(g) : null, pr = g ? g.getBoundingClientRect() : null;
            const a = document.querySelector(".view .career-brief")?.getBoundingClientRect(), hd = document.querySelector(".view .career-brief-head")?.getBoundingClientRect(), fl = document.querySelector(".view svg")?.closest(".c")?.getBoundingClientRect();
            info.legislature = { headH: hd ? +hd.height.toFixed(1) : -1, agendaH: a ? +a.height.toFixed(1) : -1, floorTop: fl ? +fl.top.toFixed(1) : -1, guidanceVisible: !!g && cs.display !== "none" && cs.visibility === "visible" && pr.width >= 100 && pr.height >= 14, guidanceText: g ? g.textContent.trim() : "" };
          }
          if (group === "original" && screen === "News") {
            const items = [...document.querySelectorAll(".ticker>span")].map(e => e.getBoundingClientRect()), tk = document.querySelector(".ticker"), lead = document.querySelector(".press-lead-title h3")?.getBoundingClientRect();
            let overlap = 0; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++; }
            info.press = { grid: tk ? getComputedStyle(tk).display : "", items: items.length, overlap, columns: new Set(items.map(i => Math.round(i.left))).size, leadTop: lead ? +lead.top.toFixed(1) : null };
          }
          if (group === "foundation" && ["State", "Energy", "History"].includes(screen)) {
            const over = [];
            for (const svg of main.querySelectorAll(".nvr svg")) {
              const sr = svg.getBoundingClientRect();
              for (const t of svg.querySelectorAll("text")) {
                const tr = t.getBoundingClientRect(); if (!tr.width || !tr.height) continue;
                if (tr.right > sr.right + 1 || tr.left < sr.left - 1 || tr.bottom > sr.bottom + 1 || tr.top < sr.top - 1) over.push({ svg: svg.getAttribute("class"), text: t.textContent.slice(0, 30) });
              }
            }
            const rk = screen === "State" ? [...main.querySelectorAll(".nv-rk[role='button']")] : [];
            info.nationalChart = {
              overflow: over.length, sample: over.slice(0, 3),
              rankMismatch: rk.filter(g => { const v = g.querySelector(".nv-rkl")?.textContent.trim() || ""; return v && !(g.getAttribute("aria-label") || "").includes(v); }).length,
              energyViewBox: screen === "Energy" ? main.querySelector(".nv-energy svg.nv-stack")?.getAttribute("viewBox") || null : null,
              historyViewBox: screen === "History" ? main.querySelector(".nv-hist svg.nv-tl")?.getAttribute("viewBox") || null : null,
              units: screen === "Energy" ? { generation: main.textContent.includes("TWh a year"), price: main.textContent.includes("cents per kWh"), naturalGas: main.textContent.includes("Natural gas") } : null
            };
          }
          if (group === "foundation" && screen === "History") {
            HSUB = "me"; render();
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            const sel = document.querySelector("#vt"), sr = sel ? sel.getBoundingClientRect() : null;
            info.yourRecord = { present: !!sel, right: sr ? +sr.right.toFixed(1) : null, left: sr ? +sr.left.toFixed(1) : null, vw, fits: !!sel && sr.right <= vw + 1 && sr.left >= -1 };
            HSUB = "world"; render();
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            info.stateSame = info.stateSame && JSON.stringify(G) === g0;
            info.rndSame = info.rndSame && R === r0;
          }
          if (doAxe) {
            if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); }
            const liveMain = document.querySelector("main.view"); const ar = await window.axe.run(liveMain, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
            info.axe = { violations: ar.violations.length, details: ar.violations.slice(0, 3).map(v => v.id + ": " + v.help) };
          }
          return info;
        }, { screen, group, doAxe, axeSrc, GUIDANCE })) };
        row.failures = [];
        if (row.docOverflow > 1) row.failures.push("doc overflow " + row.docOverflow);
        if (row.clipped > 0) row.failures.push(row.clipped + " clipped controls");
        if (!row.stateSame || !row.rndSame) row.failures.push("render mutated state/rnd");
        if (group === "foundation" && screen === "Office" && !(row.office && row.office.press.every(t => t.length <= 230 || !t.endsWith("…")) && row.office.gapAbs <= 420 && row.office.allVisible)) row.failures.push("office overlay " + JSON.stringify(row.office));
        if (group === "foundation" && screen === "State" && !(row.national && row.national.head && row.national.painted)) row.failures.push("national painted header " + JSON.stringify(row.national));
        if (group === "foundation" && screen === "History" && !(row.yourRecord && row.yourRecord.fits)) row.failures.push("your-record controls clipped " + JSON.stringify(row.yourRecord));
        if (group === "foundation" && row.nationalChart) { const c = row.nationalChart; if (c.overflow !== 0) row.failures.push("national chart labels clipped " + JSON.stringify(c)); if (screen === "State" && c.rankMismatch) row.failures.push("rank label mismatch " + JSON.stringify(c)); if (screen === "Energy" && !(c.units && c.units.generation && c.units.price && c.units.naturalGas)) row.failures.push("energy units/legend " + JSON.stringify(c)); }
        if (group === "original" && screen === "Elections" && (!(row.elections.count >= 4) || row.elections.minTextWidth < 180 || row.elections.maxLines > 4 || !row.elections.allInside || !row.elections.allBelow)) row.failures.push("elections tiles " + JSON.stringify(row.elections));
        if (group === "original" && screen === "Legislature" && (!row.legislature.guidanceVisible || row.legislature.guidanceText !== GUIDANCE)) row.failures.push("legislative guidance hidden or missing " + JSON.stringify(row.legislature));
        if (group === "original" && screen === "News" && (row.press.items < 2 || row.press.overlap !== 0)) row.failures.push("press wire overlap/items " + JSON.stringify(row.press));
        if (row.axe && row.axe.violations) { out.axeViolations += row.axe.violations; row.failures.push("axe " + row.axe.details.join(" | ")); }
        if (row.failures.length) out.failures++;
        if (w === 1440 && zoom === 2) {
          const dir = path.join(path.dirname(outFile), "real-zoom"); fs.mkdirSync(dir, { recursive: true });
          await p.screenshot({ path: path.join(dir, group + "-" + screen + "-1440-z200.jpg"), type: "jpeg", quality: 86, animations: "disabled" });
        }
        out.rows.push(row);
        console.log(w + "x" + h, "@" + Math.round(zoom * 100) + "%", group, screen, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok", JSON.stringify(viewport));
      };
      for (const screen of out.matrix.original) await rowsFor(screen, "original", zoom === 2);
      // Foundation: Office balance/excerpts and National A painted header under the overlay.
      await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=dusk");
      await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
      await p.evaluate(fixtureGov);
      await setZoom(p, zoom);
      for (const screen of out.matrix.foundation) await rowsFor(screen, "foundation", zoom === 2);
      if (errs.length) out.errors.push(w + "x" + h + " @@" + zoom + ": " + errs.join(" | "));
      await p.close();
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ rows: out.rows.length, failures: out.failures, axeViolations: out.axeViolations, errors: out.errors.length }));
    if (out.failures || out.axeViolations || out.errors.length) process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    fs.rmSync(work, { recursive: true, force: true });
  }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
