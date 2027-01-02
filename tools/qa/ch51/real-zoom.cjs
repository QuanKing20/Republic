"use strict";
// CH51 real browser page zoom (chrome.tabs.setZoom via local MV3 helper, headed Chromium) over the V8.4.1 package.
// Default-off creator preview (#pv) at Portrait selected, Identity and Review; Office citizen/office at 200%.
// Usage: node tools/qa/ch51/real-zoom.cjs [gameRoot] [outputJson]
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV841/Game");
const outFile = process.env.LOG || process.argv[3] || "docs/chamber-v841/real-zoom.json";
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const zooms = [1.25, 1.5, 2];
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const bootInfo = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-ch51-zoom-"));
  const ext = path.join(work, "ext"), profile = path.join(work, "profile");
  fs.mkdirSync(ext, { recursive: true }); fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Federalis CH51 zoom QA", version: "1.0", permissions: ["tabs"], host_permissions: ["<all_urls>"], background: { service_worker: "bg.js" } }));
  fs.writeFileSync(path.join(ext, "bg.js"), "self.addEventListener('install',()=>self.skipWaiting());\n");
  const out = { schema: "federalis-ch51-real-zoom/1", method: "Actual Chromium browser page zoom via chrome.tabs.setZoom (local MV3 helper extension), headed Chromium channel", game: root, sizes, zooms, rows: [], failures: 0, axeViolations: 0, errors: [] };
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
    for (const [w, h] of sizes) for (const zoom of zooms) {
      const errs = [];
      for (const stage of ["portrait", "identity", "review"]) {
        const p = await browser.newPage(); p.on("pageerror", e => errs.push(e.message));
        await p.setViewportSize({ width: w, height: h });
        await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?ch42=off");
        await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function" && typeof window.CH51 === "object");
        await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(350);
        await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(180);
        if (stage === "identity") { await p.locator("#wnext").click(); await p.waitForTimeout(200); }
        if (stage === "review") { await p.locator("#wnext").click(); await p.waitForTimeout(180); await p.fill("#ng-nm", "Dana Whitfield"); for (let i = 0; i < 4; i++) { await p.locator("#wnext").click(); await p.waitForTimeout(160); } }
        await setZoom(p, zoom);
        const res = await p.evaluate(async src => {
          if (!window.axe) { const s = document.createElement("script"); s.textContent = src; document.head.appendChild(s); }
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const doc = document.documentElement, m = document.querySelector(".op-C"), v = document.querySelector("#pv");
          const over = [];
          for (const el of m.querySelectorAll("button,a,summary,input,select")) { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue; if (el.closest("details") && !el.closest("details").open) continue; if (r.right > innerWidth + 1 || r.left < -1) over.push((el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)); }
          const ar = await window.axe.run(m, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
          return { docOverflow: Math.max(0, doc.scrollWidth - innerWidth), mainOverflow: Math.max(0, m.scrollWidth - m.clientWidth), clipped: over.length, clippedSample: over.slice(0, 3), pv: { tabindex: v.getAttribute("tabindex"), own: v.dataset.a11yScroll || null, scrolls: v.scrollHeight > v.clientHeight + 1 || v.scrollWidth > v.clientWidth + 1, sh: v.scrollHeight, ch: v.clientHeight }, axe: ar.violations.map(x => x.id + ":" + x.nodes.length), ch42: document.documentElement.hasAttribute("data-ch42"), viewport: { innerWidth, innerHeight, dpr: +devicePixelRatio.toFixed(3) } };
        }, axeSrc);
        const row = { size: [w, h], zoom, stage, ...res, failures: [] };
        if (row.docOverflow > 1) row.failures.push("doc overflow " + row.docOverflow);
        if (row.clipped) row.failures.push(row.clipped + " clipped controls");
        if (row.axe.length) { out.axeViolations += row.axe.length; row.failures.push("axe " + row.axe.join(",")); }
        if (row.ch42) row.failures.push("overlay not off");
        if (row.pv.scrolls && row.pv.tabindex !== "0") row.failures.push("scrollable #pv not focusable");
        if (!row.pv.scrolls && row.pv.tabindex) row.failures.push("unneeded #pv tabindex");
        if (row.failures.length) out.failures++;
        if (w === 1440 && zoom === 2 && stage === "portrait") { const dir = path.join(path.dirname(outFile), "real-zoom"); fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, "1440-default-creator-portrait-200pct.jpg"), type: "jpeg", quality: 86, animations: "disabled" }); }
        out.rows.push(row); console.log(w + "x" + h, "@" + Math.round(zoom * 100) + "%", stage, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok " + JSON.stringify(row.pv));
        await p.close();
      }
      if (errs.length) out.errors.push(w + "x" + h + " @@" + zoom + ": " + errs.join(" | "));
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ rows: out.rows.length, failures: out.failures, axeViolations: out.axeViolations, errors: out.errors.length }));
    if (out.failures || out.axeViolations || out.errors.length) process.exitCode = 1;
  } finally { if (browser) await browser.close().catch(() => {}); fs.rmSync(work, { recursive: true, force: true }); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
