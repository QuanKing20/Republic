"use strict";
// CH37 real browser zoom audit: uses Chromium page zoom (chrome.tabs.setZoom via a local MV3 helper extension),
// not a halved viewport or CSS zoom. Runs headed Chromium. Covers Office, Elections, Legislature, News and national A.
// Usage: node tools/qa/ch37/real-zoom.cjs [gameDir] [output.json]
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV82/Game"), outFile = process.env.LOG || process.argv[3] || "docs/chamber-v82/real-zoom.json";
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const zooms = [1.25, 1.5, 2];
const tabs = ["Office", "Elections", "Legislature", "News", "State"];
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "republic-ch37-zoom-"));
  const ext = path.join(work, "ext"), profile = path.join(work, "profile");
  fs.mkdirSync(ext, { recursive: true }); fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Republic zoom QA", version: "1.0", permissions: ["tabs"], host_permissions: ["<all_urls>"], background: { service_worker: "bg.js" } }));
  fs.writeFileSync(path.join(ext, "bg.js"), "self.addEventListener('install',()=>self.skipWaiting());\n");
  const out = { schema: "republic-ch37-real-zoom/1", method: "Actual Chromium browser page zoom via chrome.tabs.setZoom (local MV3 helper extension), headed Chromium channel", game: root, sizes, zooms, rows: [], failures: 0, axeViolations: 0, errors: [] };
  let browser;
  try {
    browser = await chromium.launchPersistentContext(profile, { headless: false, channel: "chromium", viewport: { width: 1280, height: 720 }, args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext] });
    let sw = browser.serviceWorkers()[0]; if (!sw) sw = await browser.waitForEvent("serviceworker", { timeout: 15000 });
    const url = pathToFileURL(path.join(root, "index.html")).href + "?look=dusk";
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
        G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); for (let i = 0; i < 5; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; Preview.theme = "foundation"; Preview.national = "A"; tab = "Office"; render();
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
        const row = { size: [w, h], zoom, screen, expectedCssWidth: Math.round(w / zoom), viewport, ...(await p.evaluate(async ({ screen, doAxe, axeSrc, GUIDANCE }) => {
          const g0 = JSON.stringify(G), r0 = R;
          tab = screen; PRO = null; render();
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const main = document.querySelector("main.view"), doc = document.documentElement, bar = document.getElementById("bar")?.getBoundingClientRect();
          const vw = innerWidth;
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
          const info = {
            docOverflow: Math.max(0, doc.scrollWidth - vw),
            mainOverflow: main ? Math.max(0, main.scrollWidth - main.clientWidth) : 0,
            clipped: over.length, clippedSample: over.slice(0, 4), barTop: bar ? Math.round(bar.top) : null,
            stateSame: JSON.stringify(G) === g0, rndSame: R === r0,
          };
          if (screen === "Office") {
            const press = [...document.querySelectorAll(".office-press article p")].map(p => p.textContent);
            const m = document.querySelector(".office-main"), rl = document.querySelector(".office-rail");
            info.office = { press, moved: document.querySelectorAll(".office-main [data-balanced]").length, gapAbs: m && rl ? Math.round(Math.abs(m.getBoundingClientRect().height - rl.getBoundingClientRect().height)) : -1 };
          }
          if (screen === "Elections") {
            const ts = [...document.querySelectorAll(".view .career-task")].map(t => { const d = t.firstElementChild.getBoundingClientRect(), b = t.querySelector("button").getBoundingClientRect(), s = t.querySelector("small"); return { w: d.width, lines: s ? Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) : 0, below: b.top >= d.bottom - 1 }; });
            info.elections = { count: ts.length, minTextWidth: ts.length ? Math.min(...ts.map(x => x.w)) : 0, maxLines: ts.length ? Math.max(...ts.map(x => x.lines)) : 99, allInside: ts.every(x => x.w > 0), allBelow: ts.every(x => x.below) };
          }
          if (screen === "Legislature") {
            const g = document.querySelector(".view .career-brief-head p"), cs = g ? getComputedStyle(g) : null, pr = g ? g.getBoundingClientRect() : null;
            const a = document.querySelector(".view .career-brief")?.getBoundingClientRect(), hd = document.querySelector(".view .career-brief-head")?.getBoundingClientRect(), fl = document.querySelector(".view svg")?.closest(".c")?.getBoundingClientRect();
            info.legislature = { headH: hd ? +hd.height.toFixed(1) : -1, agendaH: a ? +a.height.toFixed(1) : -1, floorTop: fl ? +fl.top.toFixed(1) : -1, guidanceVisible: !!g && cs.display !== "none" && cs.visibility === "visible" && pr.width >= 100 && pr.height >= 14, guidanceText: g ? g.textContent.trim() : "" };
          }
          if (screen === "News") {
            const items = [...document.querySelectorAll(".ticker>span")].map(e => e.getBoundingClientRect()), tk = document.querySelector(".ticker"), lead = document.querySelector(".press-lead-title h3")?.getBoundingClientRect();
            let overlap = 0; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++; }
            info.press = { grid: tk ? getComputedStyle(tk).display : "", items: items.length, overlap, columns: new Set(items.map(i => Math.round(i.left))).size, leadTop: lead ? +lead.top.toFixed(1) : null };
          }
          if (screen === "State") {
            const h = document.querySelector(".nv-head");
            info.national = { head: !!h, painted: h ? getComputedStyle(h, "::before").backgroundImage.includes("national-atlas.webp") : false, headH: h ? +h.getBoundingClientRect().height.toFixed(1) : -1 };
          }
          if (doAxe) {
            if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); }
            const ar = await window.axe.run(main, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
            info.axe = { violations: ar.violations.length, details: ar.violations.slice(0, 3).map(v => v.id + ": " + v.help) };
          }
          return info;
        }, { screen, doAxe: zoom === 2, axeSrc, GUIDANCE })) };
        row.failures = [];
        if (row.docOverflow > 1) row.failures.push("doc overflow " + row.docOverflow);
        if (row.clipped > 0) row.failures.push(row.clipped + " clipped controls");
        if (!row.stateSame || !row.rndSame) row.failures.push("render mutated state/rnd");
        if (screen === "Office" && !(row.office && row.office.press.every(t => t.length <= 230 || !t.endsWith("…")) && row.office.gapAbs <= 420)) row.failures.push("office overlay " + JSON.stringify(row.office));
        if (screen === "Elections" && (!(row.elections.count >= 4) || row.elections.minTextWidth < 180 || row.elections.maxLines > 4 || !row.elections.allInside || !row.elections.allBelow)) row.failures.push("elections tiles " + JSON.stringify(row.elections));
        if (screen === "Legislature" && (!row.legislature.guidanceVisible || row.legislature.guidanceText !== GUIDANCE)) row.failures.push("legislative guidance hidden or missing");
        if (screen === "News" && (row.press.items < 2 || row.press.overlap !== 0)) row.failures.push("press wire overlap/items " + JSON.stringify(row.press));
        if (screen === "State" && !(row.national && row.national.head && row.national.painted)) row.failures.push("national painted header " + JSON.stringify(row.national));
        if (row.axe && row.axe.violations) { out.axeViolations += row.axe.violations; row.failures.push("axe " + row.axe.details.join(" | ")); }
        if (row.failures.length) out.failures++;
        if (w === 1440 && zoom === 2) {
          const dir = path.join(path.dirname(outFile), "real-zoom"); fs.mkdirSync(dir, { recursive: true });
          await p.screenshot({ path: path.join(dir, screen + "-1440-z200.jpg"), type: "jpeg", quality: 86, animations: "disabled" });
        }
        out.rows.push(row);
        console.log(w + "x" + h, "@" + Math.round(zoom * 100) + "%", screen, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok", JSON.stringify(viewport));
      }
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
