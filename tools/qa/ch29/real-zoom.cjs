"use strict";
// CH29 real browser zoom audit: uses Chromium's own page zoom (chrome.tabs.setZoom through a local MV3 helper
// extension), not a halved viewport or CSS zoom. Runs headed Chromium (extensions are not available headless here).
// Usage: node tools/qa/ch29/real-zoom.cjs [gameDir] [output.json]
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV81/Game"), outFile = process.env.LOG || process.argv[3] || "docs/chamber-v81/real-zoom.json";
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const zooms = [1.25, 1.5, 2];
const tabs = ["Elections", "Legislature", "News"];
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-ch29-zoom-"));
  const ext = path.join(work, "ext"), profile = path.join(work, "profile");
  fs.mkdirSync(ext, { recursive: true }); fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Federalis zoom QA", version: "1.0", permissions: ["tabs"], host_permissions: ["<all_urls>"], background: { service_worker: "bg.js" } }));
  fs.writeFileSync(path.join(ext, "bg.js"), "self.addEventListener('install',()=>self.skipWaiting());\n");
  const out = { schema: "federalis-ch29-real-zoom/1", method: "Actual Chromium browser page zoom via chrome.tabs.setZoom (local MV3 helper extension), headed Chromium channel", game: root, sizes, zooms, rows: [], failures: 0, axeViolations: 0, errors: [] };
  let browser;
  try {
    browser = await chromium.launchPersistentContext(profile, { headless: false, channel: "chromium", viewport: { width: 1280, height: 720 }, args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext] });
    let sw = browser.serviceWorkers()[0]; if (!sw) sw = await browser.waitForEvent("serviceworker", { timeout: 15000 });
    const url = pathToFileURL(path.join(root, "index.html")).href + "?look=original";
    const axePath = require.resolve("axe-core/axe.min.js");
    const axeSrc = fs.readFileSync(axePath, "utf8");
    for (const [w, h] of sizes) for (const zoom of zooms) {
      const p = await browser.newPage();
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.setViewportSize({ width: w, height: h });
      await p.goto(url);
      await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
      await p.evaluate(() => {
        newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Zoom Check", age: 36, app: lkRand(42, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
        G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); for (let i = 0; i < 5; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Office"; render();
      });
      const before = await p.evaluate(() => ({ url: location.href }));
      await sw.evaluate(async ({ url, zoom }) => {
        const list = await chrome.tabs.query({});
        const t = list.find(x => x.url === url) || list.find(x => /index\.html/.test(x.url || ""));
        if (!t) throw Error("tab not found for zoom");
        await chrome.tabs.setZoom(t.id, zoom);
      }, { url: before.url, zoom });
      await p.waitForFunction(z => Math.abs(devicePixelRatio - z) < 0.05, zoom, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(250);
      const viewport = await p.evaluate(() => ({ innerWidth, innerHeight, dpr: +devicePixelRatio.toFixed(3), clientWidth: document.documentElement.clientWidth }));
      for (const screen of tabs) {
        const row = { size: [w, h], zoom, screen, expectedCssWidth: Math.round(w / zoom), viewport, ...(await p.evaluate(async ({ screen, doAxe, axeSrc }) => {
          const g0 = JSON.stringify(G), r0 = R;
          tab = screen; PRO = null; render();
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const main = document.querySelector("main.view"), doc = document.documentElement, bar = document.getElementById("bar")?.getBoundingClientRect();
          const vw = innerWidth;
          const clipped = [];
          for (const el of main.querySelectorAll("button, a, summary, select, input")) {
            const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) continue;
            const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
            let sc = el.parentElement, scrollX = false;
            while (sc && sc !== main) { const s = getComputedStyle(sc); if (/(auto|scroll)/.test(s.overflowX)) { scrollX = true; break; } sc = sc.parentElement; }
            if (!scrollX && (r.right > vw + 1 || r.left < -1)) clipped.push({ tag: el.tagName, cls: String(el.className).slice(0, 40), txt: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 32) });
          }
          const info = { docOverflow: doc.scrollWidth - doc.clientWidth, mainOverflow: main.scrollWidth - main.clientWidth, clipped: clipped.length, clippedSample: clipped.slice(0, 3), stateSame: JSON.stringify(G) === g0, rndSame: R === r0 };
          if (screen === "Elections") {
            const tiles = [...main.querySelectorAll(".career-task")].map(t => { const d = t.firstElementChild.getBoundingClientRect(), b = t.querySelector("button").getBoundingClientRect(), tb = t.getBoundingClientRect(), s = t.querySelector("small"); return { w: d.width, lines: s ? Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) : 0, inside: b.left >= tb.left - 1 && b.right <= tb.right + 1, below: b.top >= d.bottom - 1 }; });
            info.elections = { count: tiles.length, minTextWidth: Math.min(...tiles.map(x => x.w)), maxLines: Math.max(...tiles.map(x => x.lines)), allInside: tiles.every(x => x.inside), allBelow: tiles.every(x => x.below) };
          }
          if (screen === "Legislature") {
            const p = main.querySelector(".career-brief-head p"), pr = p.getBoundingClientRect(), cs = getComputedStyle(p), head = main.querySelector(".career-brief-head").getBoundingClientRect(), floor = main.querySelector("svg").closest(".c").getBoundingClientRect();
            info.legislature = { headH: +head.height.toFixed(1), floorTop: +floor.top.toFixed(1), guidanceVisible: cs.display !== "none" && cs.visibility === "visible" && pr.width >= 80 && pr.height >= 14, guidanceText: p.textContent.trim() };
          }
          if (screen === "News") {
            const items = [...main.querySelectorAll(".ticker>span")].map(e => e.getBoundingClientRect()), tk = main.querySelector(".ticker"); let overlap = 0;
            for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++; }
            const lead = main.querySelector(".press-lead-title h3")?.getBoundingClientRect();
            info.press = { grid: getComputedStyle(tk).display, items: items.length, overlap, columns: new Set(items.map(i => Math.round(i.left))).size, leadTop: lead ? +lead.top.toFixed(1) : null };
          }
          if (doAxe) {
            if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); }
            const ar = await window.axe.run(main, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
            info.axe = { violations: ar.violations.length, details: ar.violations.slice(0, 3).map(v => v.id + ": " + v.help) };
          }
          return info;
        }, { screen, doAxe: zoom === 2, axeSrc })) };
        row.failures = [];
        if (row.docOverflow > 1) row.failures.push("doc overflow " + row.docOverflow);
        if (row.clipped > 0) row.failures.push(row.clipped + " clipped controls");
        if (!row.stateSame || !row.rndSame) row.failures.push("render mutated state/rnd");
        if (screen === "Elections" && (!(row.elections.count >= 4) || row.elections.minTextWidth < 180 || row.elections.maxLines > 4 || !row.elections.allInside || !row.elections.allBelow)) row.failures.push("elections tiles " + JSON.stringify(row.elections));
        if (screen === "Legislature" && (!row.legislature.guidanceVisible || !/never guaranteed/.test(row.legislature.guidanceText))) row.failures.push("legislative guidance hidden or missing");
        if (screen === "News" && (row.press.items < 2 || row.press.overlap !== 0)) row.failures.push("press wire overlap/items " + JSON.stringify(row.press));
        if (row.axe && row.axe.violations) { out.axeViolations += row.axe.violations; row.failures.push("axe " + row.axe.details.join(" | ")); }
        if (row.failures.length) out.failures++;
        if (w === 1440 && zoom === 2) {
          const dir = path.join(path.dirname(outFile), "real-zoom"); fs.mkdirSync(dir, { recursive: true });
          await p.screenshot({ path: path.join(dir, screen + "-1440-z200.jpg"), type: "jpeg", quality: 86, animations: "disabled" });
        }
        out.rows.push(row);
        console.log(w + "x" + h, "@" + Math.round(zoom * 100) + "%", screen, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok", JSON.stringify(viewport));
      }
      if (errs.length) out.errors.push(w + "x" + h + " @" + zoom + ": " + errs.join(" | "));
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
