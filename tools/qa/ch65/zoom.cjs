"use strict";
// CH65 actual Chromium browser page zoom (chrome.tabs.setZoom via local MV3 helper, headed Chromium).
// Covers CH61-R1 affected screens and CH59/CH52/CH63 affected screens at 150% and 200% (1440x900 window).
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch65/zoom.cjs
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const GAME = path.join(ROOT, "dist", "ChamberV845", "Game");
const OUT = path.join(ROOT, "docs", "ch65");
const DENSE = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;render();`;
const CH63DENSE = require(path.join(__dirname, "..", "ch63", "fixture.cjs")).boot("governor", true);
const CASES = [
  ["People-A", "?ch57=A", "People", DENSE], ["People-B", "?ch57=B", "People", DENSE],
  ["Elections-A", "?elx=1", "Elections", DENSE], ["Elections-B", "?elx=2", "Elections", DENSE],
  ["Office-A", "?ofx=1", "Office", DENSE], ["Office-C", "?ofx=3", "Office", DENSE],
  ["Nation-default", "", "State", DENSE], ["Press-CH58", "?ch58=on", "News", DENSE],
  ["Economy-CH59-A", "?ch59=on&ch59v=A", "Economy", CH63DENSE], ["Energy-CH59-B", "?ch59=on&ch59v=B", "Energy", CH63DENSE],
  ["History-CH59-A", "?ch59=on&ch59v=A", "History", CH63DENSE], ["Justice-CH63-both", "?ch63=on", "Justice", CH63DENSE],
  ["Laws-CH63-both", "?ch63=on", "Laws", CH63DENSE], ["Courts-CH63-both", "?ch63=on", "Courts", CH63DENSE],
  ["Economy-CH63-both", "?ch63=on", "Economy", CH63DENSE]
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-ch65-zoom-"));
  const ext = path.join(work, "ext"), profile = path.join(work, "profile");
  fs.mkdirSync(ext, { recursive: true }); fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Federalis CH65 zoom QA", version: "1.0", permissions: ["tabs"], host_permissions: ["<all_urls>"], background: { service_worker: "bg.js" } }));
  fs.writeFileSync(path.join(ext, "bg.js"), "self.addEventListener('install',()=>self.skipWaiting());\n");
  const out = { schema: "federalis-ch65-zoom/1", method: "Actual Chromium browser page zoom via chrome.tabs.setZoom (local MV3 helper extension), headed Chromium channel, 1440x900 window", rows: [], failures: 0, errors: [] };
  let browser;
  try {
    browser = await chromium.launchPersistentContext(profile, { headless: false, channel: "chromium", viewport: { width: 1440, height: 900 }, args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext] });
    let sw = browser.serviceWorkers()[0]; if (!sw) sw = await browser.waitForEvent("serviceworker", { timeout: 15000 });
    async function setZoom(p, zoom) {
      const href = await p.evaluate(() => location.href);
      await sw.evaluate(async ({ href, zoom }) => { const list = await chrome.tabs.query({}); const t = list.find(x => x.url === href) || list.find(x => /index\.html/.test(x.url || "")); if (!t) throw Error("tab not found"); await chrome.tabs.setZoom(t.id, zoom); }, { href, zoom });
      await p.waitForFunction(z => Math.abs(window.devicePixelRatio - z) < 0.05, zoom, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(280);
    }
    for (const [name, q, tabName, fixture] of CASES) for (const zoom of [1.5, 2]) {
      const p = await browser.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.goto(pathToFileURL(path.join(GAME, "index.html")).href + q);
      await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
      await p.evaluate(src => (0, eval)("(function(){" + src + "})()"), fixture); await p.waitForTimeout(250);
      await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName); await p.waitForTimeout(500);
      await setZoom(p, zoom);
      const res = await p.evaluate(() => {
        const m = document.querySelector("main.view"); const over = [];
        if (m) for (const el of m.querySelectorAll("button,a,summary,input,select")) { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue; if (el.closest("details") && !el.closest("details").open) continue; if (r.right > innerWidth + 1 || r.left < -1) over.push((el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 34)); }
        return { dpr: +devicePixelRatio.toFixed(3), innerWidth, innerHeight, docOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), mainOverflow: m ? Math.max(0, m.scrollWidth - m.clientWidth) : null, clipped: over.length, clippedSample: over.slice(0, 4), ch57: document.documentElement.dataset.ch57 || "off", ch58: document.documentElement.dataset.ch58 || "off", ch59: document.documentElement.dataset.ch59 || "off", ch52: document.documentElement.dataset.ch52 || "off" };
      });
      const file = `real-zoom-${name.replace(/[^A-Za-z0-9]+/g, "-")}-1440-${Math.round(zoom * 100)}pct.jpg`;
      await p.mouse.move(2, 2); await p.waitForTimeout(100);
      await p.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 84, animations: "disabled" });
      const row = { screen: name, query: q, tab: tabName, zoom, file: "docs/ch65/" + file, ...res, errors: errs.length, failures: [] };
      if (Math.abs(res.dpr - zoom) > 0.06) row.failures.push("browser zoom not applied (dpr " + res.dpr + ")");
      if (res.docOverflow > 1 || res.mainOverflow > 1) row.failures.push("horizontal overflow");
      if (res.clipped) row.failures.push(res.clipped + " clipped controls");
      if (errs.length) row.failures.push("pageerror");
      if (row.failures.length) out.failures++;
      out.rows.push(row); out.errors.push(...errs);
      await p.close();
    }
    fs.writeFileSync(path.join(OUT, "zoom.json"), JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ rows: out.rows.length, failures: out.failures, errors: out.errors.length }));
    if (out.failures || out.errors.length) process.exitCode = 1;
  } catch (e) {
    out.errors.push(String(e)); fs.writeFileSync(path.join(OUT, "zoom.json"), JSON.stringify(out, null, 2) + "\n"); console.error(String(e)); process.exitCode = 1;
  } finally { if (browser) await browser.close().catch(() => {}); fs.rmSync(work, { recursive: true, force: true }); }
})();
