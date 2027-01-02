"use strict";
// CH47 real browser zoom audit for V8.4 overlays: Chromium page zoom (chrome.tabs.setZoom via local MV3 helper), headed.
// Creator A/B at Portrait and Review; R info citizen Office/People/Stories and office holder Office; four sizes x 125/150/200%.
// Usage: node tools/qa/ch47/real-zoom.cjs [gameRoot] [outputJson]
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV84/Game");
const outFile = process.env.LOG || process.argv[3] || "docs/chamber-v84/real-zoom.json";
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const zooms = [1.25, 1.5, 2];
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-ch47-zoom-"));
  const ext = path.join(work, "ext"), profile = path.join(work, "profile");
  fs.mkdirSync(ext, { recursive: true }); fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Federalis CH47 zoom QA", version: "1.0", permissions: ["tabs"], host_permissions: ["<all_urls>"], background: { service_worker: "bg.js" } }));
  fs.writeFileSync(path.join(ext, "bg.js"), "self.addEventListener('install',()=>self.skipWaiting());\n");
  const out = { schema: "federalis-ch47-real-zoom/1", method: "Actual Chromium browser page zoom via chrome.tabs.setZoom (local MV3 helper extension), headed Chromium channel", game: root, sizes, zooms, matrix: { creator: ["A-portrait", "A-identity", "A-review", "B-portrait", "B-identity", "B-review"], info: ["citizen-Office", "citizen-People", "citizen-Stories", "office-Office"] }, rows: [], failures: 0, axeViolations: 0, errors: [] };
  const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const infoBoot = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;
  let browser;
  try {
    browser = await chromium.launchPersistentContext(profile, { headless: false, channel: "chromium", viewport: { width: 1280, height: 720 }, args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext] });
    let sw = browser.serviceWorkers()[0]; if (!sw) sw = await browser.waitForEvent("serviceworker", { timeout: 15000 });
    async function setZoom(p, zoom) {
      const href = await p.evaluate(() => location.href);
      await sw.evaluate(async ({ href, zoom }) => { const list = await chrome.tabs.query({}); const t = list.find(x => x.url === href) || list.find(x => /index\.html/.test(x.url || "")); if (!t) throw Error("tab not found"); await chrome.tabs.setZoom(t.id, zoom); }, { href, zoom });
      await p.waitForFunction(z => Math.abs(devicePixelRatio - z) < 0.05, zoom, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(240);
    }
    async function check(p, { screen, doAxe, selector = "main.view" }) {
      return p.evaluate(async ({ screen, doAxe, selector, axeSrc }) => {
        const g0 = JSON.stringify(G), r0 = R;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const rootEl = document.querySelector(selector), doc = document.documentElement, vw = innerWidth;
        const over = [];
        for (const el of rootEl.querySelectorAll("button, a, summary, select, input")) {
          const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) continue;
          const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue;
          if (el.closest("details") && !el.closest("details").open) continue;
          let sc = el.parentElement, scrollX = false;
          while (sc && sc !== rootEl) { const s = getComputedStyle(sc); if (/(auto|scroll)/.test(s.overflowX)) { scrollX = true; break; } sc = sc.parentElement; }
          if (!scrollX && (r.right > vw + 1 || r.left < -1)) over.push({ tag: el.tagName, cls: String(el.className).slice(0, 50), txt: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 36) });
        }
        const info = { docOverflow: Math.max(0, doc.scrollWidth - vw), mainOverflow: Math.max(0, rootEl.scrollWidth - rootEl.clientWidth), clipped: over.length, clippedSample: over.slice(0, 4), stateSame: JSON.stringify(G) === g0, rndSame: R === r0 };
        if (selector === ".op-C") info.creator = { ch42: document.documentElement.getAttribute("data-ch42"), file: !!document.querySelector(".ch42-file"), years: !!document.querySelector(".ch42-years"), step: MN.step };
        else info.info = { ch42i: document.documentElement.getAttribute("data-ch42i"), ch40: document.documentElement.getAttribute("data-ch40"), fold: !!document.querySelector(".office-press .ch42-fold"), screen: document.querySelector("main.view")?.dataset.screen || null };
        if (doAxe) {
          if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); }
          const ar = await window.axe.run(rootEl, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
          info.axe = { violations: ar.violations.length, details: ar.violations.slice(0, 3).map(v => v.id + ": " + v.help) };
        }
        return info;
      }, { screen, doAxe, selector, axeSrc });
    }
    for (const [w, h] of sizes) for (const zoom of zooms) {
      const errs = [];
      // Creator A/B at Portrait and Review
      for (const v of ["A", "B"]) {
        for (const stage of ["portrait", "identity", "review"]) {
          const p = await browser.newPage(); p.on("pageerror", e => errs.push(e.message));
          await p.setViewportSize({ width: w, height: h });
          await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?ch42=" + v);
          await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
          await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); });
          await setZoom(p, zoom);
          if (stage !== "portrait") {
            await p.locator("#pfg button.pfo").nth(1).click();
            const last = stage === "identity" ? 1 : 5;
            for (let i = 1; i <= last; i++) { if (i === 2) await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(90); }
          }
          await p.waitForTimeout(260);
          const res = await check(p, { screen: "creator-" + v + "-" + stage, doAxe: zoom === 2, selector: ".op-C" });
          const row = { size: [w, h], zoom, group: "creator", screen: v + "-" + stage, viewport: await p.evaluate(() => ({ innerWidth, innerHeight, dpr: +devicePixelRatio.toFixed(3) })), ...res };
          row.failures = [];
          if (row.docOverflow > 1) row.failures.push("doc overflow " + row.docOverflow);
          if (row.clipped > 0) row.failures.push(row.clipped + " clipped controls");
          if (!row.stateSame || !row.rndSame) row.failures.push("render mutated state/rnd");
          if (!row.creator || row.creator.ch42 !== v) row.failures.push("creator overlay missing");
          if (v === "A" ? (!row.creator.file || row.creator.years !== (stage === "identity")) : (row.creator.file || row.creator.years !== (stage === "identity"))) row.failures.push("creator state " + JSON.stringify(row.creator));
          if (row.axe && row.axe.violations) { out.axeViolations += row.axe.violations; row.failures.push("axe " + row.axe.details.join(" | ")); }
          if (row.failures.length) out.failures++;
          if (w === 1440 && zoom === 2) { const dir = path.join(path.dirname(outFile), "real-zoom"); fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, "creator-" + v + "-" + stage + "-1440-z200.jpg"), type: "jpeg", quality: 86, animations: "disabled" }); }
          out.rows.push(row); console.log(w + "x" + h, "@" + Math.round(zoom * 100) + "%", "creator", v, stage, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok");
          await p.close();
        }
      }
      // Info R screens
      for (const [st, tabName] of [["citizen", "Office"], ["citizen", "People"], ["citizen", "Stories"], ["office", "Office"]]) {
        const p = await browser.newPage(); p.on("pageerror", e => errs.push(e.message));
        await p.setViewportSize({ width: w, height: h });
        await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=dusk&theme=foundation&ch42i=R");
        await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, infoBoot(st));
        await p.evaluate(t => { tab = t; render(); }, tabName);
        await setZoom(p, zoom); await p.waitForTimeout(320);
        const res = await check(p, { screen: st + "-" + tabName, doAxe: zoom === 2 });
        const row = { size: [w, h], zoom, group: "info", screen: st + "-" + tabName, viewport: await p.evaluate(() => ({ innerWidth, innerHeight, dpr: +devicePixelRatio.toFixed(3) })), ...res };
        row.failures = [];
        if (row.docOverflow > 1) row.failures.push("doc overflow " + row.docOverflow);
        if (row.clipped > 0) row.failures.push(row.clipped + " clipped controls");
        if (!row.stateSame || !row.rndSame) row.failures.push("render mutated state/rnd");
        if (!row.info || row.info.ch42i !== "R" || row.info.ch40 !== "A") row.failures.push("R overlay missing");
        if (tabName === "Office" && !row.info.fold) row.failures.push("press fold missing");
        if (row.axe && row.axe.violations) { out.axeViolations += row.axe.violations; row.failures.push("axe " + row.axe.details.join(" | ")); }
        if (row.failures.length) out.failures++;
        if (w === 1440 && zoom === 2) { const dir = path.join(path.dirname(outFile), "real-zoom"); fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, "info-R-" + st + "-" + tabName + "-1440-z200.jpg"), type: "jpeg", quality: 86, animations: "disabled" }); }
        out.rows.push(row); console.log(w + "x" + h, "@" + Math.round(zoom * 100) + "%", "info", st, tabName, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok");
        await p.close();
      }
      if (errs.length) out.errors.push(w + "x" + h + " @@" + zoom + ": " + errs.join(" | "));
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ rows: out.rows.length, failures: out.failures, axeViolations: out.axeViolations, errors: out.errors.length }));
    if (out.failures || out.axeViolations || out.errors.length) process.exitCode = 1;
  } finally { if (browser) await browser.close().catch(() => {}); fs.rmSync(work, { recursive: true, force: true }); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
