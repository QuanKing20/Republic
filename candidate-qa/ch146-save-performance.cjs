// CH146 save and performance benchmark on the actual packaged desktop (desktop-preview launcher).
// Usage: node candidate-qa/ch146-save-performance.cjs [root=desktop-preview] [--runs=3] [--out=json] [--label=name]
// Runs fresh Chromium profiles against the real local launcher (IndexedDB + save worker defaults),
// measures cold startup, Continue startup, 15-tab navigation, 12 fixed-seed quarters (OH/D/42) and
// byte-exact reload, and reports 3-run medians for wall time, JS heap and save payload.
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto"), http = require("node:http");
const { chromium } = require("playwright");

const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith("--")) || "desktop-preview");
const opt = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const RUNS = +(opt("runs") || 3), OUT = opt("out"), LABEL = opt("label") || root;
const ORIGIN = "http://127.0.0.1:47725";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const median = a => { const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : +((s[m - 1] + s[m]) / 2).toFixed(2); };
const f2 = x => +(+x).toFixed(2);
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const LABELS = { Office: "Office", Stories: "Stories", People: "People", Elections: "Elections", Legislature: "Chamber", Draft: "Drafting", Laws: "Laws", Executive: "Executive", Courts: "Courts", Justice: "Justice", State: "Nation", Economy: "Economy", Energy: "Energy", News: "Press", History: "History" };
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };

function packageState(r) {
  const m = name => { try { return sha(fs.readFileSync(path.join(r, name))); } catch (e) { return null; } };
  const launch = fs.readFileSync(path.join(r, "tools/runtime-profile/launch.cjs"), "utf8");
  const inv = JSON.parse(fs.readFileSync(path.join(r, "tools/runtime-profile/inventory.json"), "utf8"));
  const pin = (launch.match(/const INVENTORY_SHA="([a-f0-9]{64})"/) || [])[1] || null;
  const stale = Object.entries(inv).filter(([k, v]) => { try { return sha(fs.readFileSync(path.join(r, k))) !== v; } catch (e) { return true; } }).map(([k]) => k);
  return {
    root: r, launcher: "tools/runtime-profile/desktop.cjs", inventoryPin: pin,
    inventoryPinValid: pin ? sha(fs.readFileSync(path.join(r, "tools/runtime-profile/inventory.json"))) === pin : false,
    inventoryEntries: Object.keys(inv).length, staleInventoryEntries: stale,
    files: Object.fromEntries(["index.html", "src/sim.js", "src/save-store.js", "src/save-browser.js", "src/save-worker.js", "src/pack.js", "src/menu.js", "src/ui.js", "src/office.js", "src/util.js"].map(k => [k, m(k)])),
  };
}

function startDesktop(r) {
  return new Promise((resolve, reject) => {
    const child = cp.spawn(process.execPath, [path.join(r, "tools/runtime-profile/desktop.cjs"), "--no-open", "--foreground"], { cwd: r, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let out = "", err = "";
    const timer = setTimeout(() => { try { child.kill(); } catch (e) { } reject(Error("Launcher timeout: " + out + err)); }, 30000);
    child.stdout.on("data", b => { out += b; if (/Snapshot [a-f0-9]{64}/.test(out) && /http:\/\/127\.0\.0\.1:47725\//.test(out)) { clearTimeout(timer); resolve({ child, log: out }); } });
    child.stderr.on("data", b => { err += b; });
    child.on("error", e => { clearTimeout(timer); reject(e); });
    child.on("exit", code => { if (!/Snapshot /.test(out)) { clearTimeout(timer); reject(Error("Launcher exited " + code + ": " + out + err)); } });
  });
}
function portOpen() { return new Promise(res => { const q = require("node:http").get(ORIGIN + "/", { timeout: 400 }, () => res(true)); q.on("error", () => res(false)); q.on("timeout", () => { q.destroy(); res(false); }); }); }
async function stopDesktop(child) {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise(r => child.once("exit", r));
  if (process.platform === "win32") { try { cp.execFileSync("taskkill.exe", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" }); } catch (e) { } } else child.kill("SIGTERM");
  await Promise.race([exited, new Promise(r => setTimeout(r, 5000))]);
  for (let i = 0; i < 40 && await portOpen(); i++) await new Promise(r => setTimeout(r, 100));
}

async function ready(p) { await p.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending && typeof render === "function"); await p.evaluate(() => document.fonts.ready); }
async function settle(p) { await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
async function gc(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage");
    const u = await cdp.send("Runtime.getHeapUsage");
    return { heapMB: +(u.usedSize / 1048576).toFixed(2), heapTotalMB: +(u.totalSize / 1048576).toFixed(2), embedderMB: +(u.embedderHeapUsedSize / 1048576).toFixed(2) };
  } finally { await cdp.detach(); }
}

async function runOnce(r, run) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-ch146-prof-"));
  let context = null;
  try {
    context = await chromium.launchPersistentContext(profileDir, { executablePath:process.env.CHROMIUM_EXECUTABLE||undefined, viewport: { width: 1440, height: 900 }, args: ["--enable-precise-memory-info"] });
    const p = context.pages()[0] || await context.newPage();
    await p.addInitScript(() => {
      window.__idb = { opens: 0, ms: 0 };
      const idb = indexedDB, open = idb.open.bind(idb);
      idb.open = function (...a) { const t = performance.now(); const req = open(...a); __idb.opens++; req.addEventListener("success", () => { __idb.ms += performance.now() - t; }, { once: true }); return req; };
    });
    const errors = [];
    p.on("pageerror", e => errors.push(String(e)));
    p.on("console", e => { if (e.type() === "error") errors.push(e.text()); });
    // ---- cold startup to interactive menu ----
    const w0 = performance.now();
    await p.goto(ORIGIN + "/", { waitUntil: "load" });
    await ready(p); await settle(p);
    const coldWall = f2(performance.now() - w0);
    const browserVersion = context.browser() ? context.browser().version() : null;
    const cold = await p.evaluate(() => {
      const n = performance.getEntriesByType("navigation")[0] || {}, paint = Object.fromEntries(performance.getEntriesByType("paint").map(x => [x.name, +x.startTime.toFixed(2)]));
      return { readyAt: +performance.now().toFixed(2), domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd, responseEnd: n.responseEnd, firstPaint: paint["first-paint"] || null, firstContentfulPaint: paint["first-contentful-paint"] || null, resources: performance.getEntriesByType("resource").length, scripts: [...document.scripts].length, mode: { idb: SB.enabled, worker: saveWorkerEnabled(), ui: typeof TF_UI_ON !== "undefined" && TF_UI_ON } };
    });
    const coldIdb = await p.evaluate(() => ({ opens: __idb.opens, openMs: +__idb.ms.toFixed(2) }));
    await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
    // instrument the public functions used by quarter advancement and tab clicks
    await p.evaluate(() => {
      window.__perf = { cur: null, rows: [] };
      const ot = tick; tick = function (s) { const a = performance.now(), r = ot(s); if (__perf.cur) __perf.cur.tick += performance.now() - a; return r; };
      const or = render; render = function () { const a = performance.now(), r = or(); if (__perf.cur) __perf.cur.render += performance.now() - a; return r; };
      const osv = sv; sv = function (k, q) { const a = performance.now(), r = osv(k, q); if (__perf.cur && k === "A") { __perf.cur.svCalls++; __perf.cur.savePromise = r; if (r && typeof r.then === "function") r.then(() => { __perf.cur.save = performance.now() - a; }, () => { __perf.cur.save = performance.now() - a; }); else __perf.cur.save = performance.now() - a; } return r; };
    });
    // ---- start a fixed-seed career ----
    await p.evaluate(cfg => { newGame(cfg); G.intro = 0; if (G.en) G.en.seen = 1; MN.on = 0; MNU = 0; tab = "Office"; PRO = null; render(); }, CFG);
    await settle(p);
    const startState = await p.evaluate(() => ({ q: G.n.q, r: R, home: G.home, mode: { idb: SB.enabled, worker: saveWorkerEnabled(), ui: typeof TF_UI_ON !== "undefined" && TF_UI_ON }, saveChars: saveText().length }));
    const heap0 = { ...(await gc(p)), ...(await p.evaluate(() => ({ nodes: document.getElementById("app").getElementsByTagName("*").length, appNodes: document.getElementById("app").getElementsByTagName("*").length }))) };
    // ---- tab navigation: 15 primary tabs in fixed order ----
    const tabsOut = [];
    for (const tab of TABS) {
      const row = await p.evaluate(async label => {
        const btn = [...document.querySelectorAll(".rail nav button.nv")].find(b => b.getAttribute("aria-label") === label);
        if (!btn) throw Error("Missing nav button " + label);
        const t0 = performance.now(); btn.click(); const sync = performance.now() - t0;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const painted = performance.now() - t0;
        const m = document.querySelector("main.view");
        return { tab: label, sync: +(sync).toFixed(2), painted: +painted.toFixed(2), screen: m && m.dataset.screen, nodes: document.getElementById("app").getElementsByTagName("*").length, markup: document.getElementById("app").innerHTML.length };
      }, LABELS[tab]);
      row.tab = tab; tabsOut.push(row);
    }
    // return to Office before quarter advancement
    await p.evaluate(() => { tab = "Office"; PRO = null; render(); });
    await settle(p);
    // ---- 12 fixed-seed quarters through the real Advance button ----
    const qRows = [];
    for (let i = 1; i <= 12; i++) {
      const row = await p.evaluate(async expect => {
        const cur = { tick: 0, render: 0, save: 0, svCalls: 0, savePromise: null }; __perf.cur = cur;
        const t0 = performance.now();
        const b = document.querySelector('#bar button[onclick="nq(1)"]');
        if (!b) throw Error("Missing Advance button");
        b.click(); { const g = document.querySelector('#bar button[onclick="advGo()"]'); if (g) g.click(); }
        const sync = performance.now() - t0;
        if (cur.savePromise) await cur.savePromise;
        while (!(SB.ready && !SB.busy && !SB.pending && G && G.n.q === expect)) await new Promise(r => setTimeout(r, 1));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const wall = performance.now() - t0; __perf.cur = null;
        return { q: G.n.q, r: R, sync: +sync.toFixed(2), wall: +wall.toFixed(2), tick: +cur.tick.toFixed(2), render: +cur.render.toFixed(2), save: +cur.save.toFixed(2), svCalls: cur.svCalls, plainChars: saveText().length, storedChars: JSON.parse(JSON.stringify(G)).length, nodes: document.getElementById("app").getElementsByTagName("*").length };
      }, i);
      qRows.push(row);
    }
    await gc(p);
    const end = await p.evaluate(async () => {
      const rec = await SB.store.read("A", { observe: false });
      const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
      return { q: G.n.q, r: R, plainChars: saveText().length, storedTextChars: rec && rec.text ? rec.text.length : -1, storedTextIsPlainJson: rec && rec.text ? rec.text.slice(0, 1) === "{" : null, revision: rec && rec.revision, meta: rec && rec.meta, estimate: est && { usage: est.usage, quota: est.quota }, nodes: document.getElementById("app").getElementsByTagName("*").length, saveTextSha256: null, idbOpens: __idb.opens, idbOpenMs: +__idb.ms.toFixed(2) };
    });
    end.heap = await gc(p);
    const before = await p.evaluate(() => saveText()), beforeHash = sha(Buffer.from(before, "utf8"));
    end.saveTextSha256 = beforeHash;
    // ---- actual reload and Continue ----
    const w1 = performance.now();
    await p.reload({ waitUntil: "load" });
    await ready(p); await settle(p);
    const warmMenuMs = f2(performance.now() - w1);
    const idbBeforeContinue = await p.evaluate(() => ({ ...__idb }));
    const cont = await p.evaluate(async () => {
      const b = [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim()));
      if (!b) throw Error("Missing Continue button");
      const oldLoad = saveBrowserLoad; let done = null;
      saveBrowserLoad = function (...a) { const p = oldLoad.apply(this, a); p.then(() => { done = performance.now(); }, () => { done = performance.now(); }); return p; };
      const t0 = performance.now(); b.click(); const sync = performance.now() - t0;
      await new Promise(resolve => { const chk = () => { if (done != null && typeof G !== "undefined" && G && !MN.on && SB.ready && !SB.busy && !SB.pending) resolve(); else requestAnimationFrame(chk); }; chk(); });
      saveBrowserLoad = oldLoad;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { sync: +sync.toFixed(2), ms: +(performance.now() - t0).toFixed(2) };
    });
    const continueMs = cont.ms, continueSyncMs = cont.sync;
    const after = await p.evaluate(() => saveText()), afterHash = sha(Buffer.from(after, "utf8"));
    const idbAfterContinue = await p.evaluate(() => ({ ...__idb }));
    const continueIdb = { opens: idbAfterContinue.opens - idbBeforeContinue.opens, openMs: +(idbAfterContinue.ms - idbBeforeContinue.ms).toFixed(2) };
    const reloadIdb = { opens: idbBeforeContinue.opens, openMs: +idbBeforeContinue.ms.toFixed(2) };
    return {
      run, browserVersion, coldStartupMs: coldWall, cold, coldIdb, warmMenuMs, continueMs, continueSyncMs, continueIdb, reloadIdb,
      startState, heapStart: heap0, tabNavigation: tabsOut,
      tabTotalSyncMs: f2(tabsOut.reduce((a, x) => a + x.sync, 0)), tabWorstSyncMs: Math.max(...tabsOut.map(x => x.sync)),
      tabTotalPaintedMs: f2(tabsOut.reduce((a, x) => a + x.painted, 0)), tabWorstPaintedMs: Math.max(...tabsOut.map(x => x.painted)),
      quarters: qRows.map(x => ({ q: x.q, r: x.r, sync: x.sync, wall: x.wall, tick: x.tick, render: x.render, save: x.save, svCalls: x.svCalls, plainChars: x.plainChars, nodes: x.nodes })),
      quarterTotals: { syncMs: f2(qRows.reduce((a, x) => a + x.sync, 0)), wallMs: f2(qRows.reduce((a, x) => a + x.wall, 0)), saveMs: f2(qRows.reduce((a, x) => a + x.save, 0)), tickMs: f2(qRows.reduce((a, x) => a + x.tick, 0)), renderMs: f2(qRows.reduce((a, x) => a + x.render, 0)), wallWorstMs: Math.max(...qRows.map(x => x.wall)), saveWorstMs: Math.max(...qRows.map(x => x.save)) },
      end, reload: { exact: beforeHash === afterHash, beforeHash, afterHash, q: after === before ? 12 : null }, errors,
    };
  } finally {
    if (context) await context.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { }
  }
}

(async () => {
  const pkg = packageState(root);
  if (!pkg.inventoryPinValid || pkg.staleInventoryEntries.length) throw Error("Package inventory pin invalid: " + JSON.stringify({ pinValid: pkg.inventoryPinValid, stale: pkg.staleInventoryEntries.slice(0, 5) }));
  const runs = [];
  let minDeterministic = false;
  const server = await startDesktop(root);
  try {
    for (let i = 1; i <= RUNS; i++) { const r = await runOnce(root, i); runs.push(r); process.stderr.write(`run ${i}/${RUNS}: cold ${r.coldStartupMs} ms, tabs ${r.tabTotalSyncMs}/${r.tabTotalPaintedMs} ms, 12q ${r.quarterTotals.wallMs} ms (save ${r.quarterTotals.saveMs}), heap ${r.heapStart.heapMB}->${r.end.heap.heapMB} MB, reload ${r.reload.exact}\n`); }
  } finally { await stopDesktop(server.child); }
  const med = key => median(runs.map(r => key(r)));
  const medians = {
    coldStartupMs: med(r => r.coldStartupMs), readyAtMs: med(r => r.cold.readyAt), domContentLoadedMs: med(r => r.cold.domContentLoaded), loadMs: med(r => r.cold.load), firstContentfulPaintMs: med(r => r.cold.firstContentfulPaint ?? r.cold.firstPaint ?? 0),
    warmMenuMs: med(r => r.warmMenuMs), continueMs: med(r => r.continueMs), continueSyncMs: med(r => r.continueSyncMs), reloadIdbOpens: med(r => r.reloadIdb.opens), continueIdbOpens: med(r => r.continueIdb.opens), coldIdbOpens: med(r => r.coldIdb.opens), coldIdbOpenMs: med(r => r.coldIdb.openMs),
    tabTotalSyncMs: med(r => r.tabTotalSyncMs), tabWorstSyncMs: med(r => r.tabWorstSyncMs), tabTotalPaintedMs: med(r => r.tabTotalPaintedMs), tabWorstPaintedMs: med(r => r.tabWorstPaintedMs),
    perTabPaintedMs: Object.fromEntries(TABS.map(t => [t, median(runs.map(r => r.tabNavigation.find(x => x.tab === t).painted))])),
    quarterSyncMs: med(r => r.quarterTotals.syncMs), quarterWallMs: med(r => r.quarterTotals.wallMs), quarterSaveMs: med(r => r.quarterTotals.saveMs), quarterTickMs: med(r => r.quarterTotals.tickMs), quarterRenderMs: med(r => r.quarterTotals.renderMs), quarterWallWorstMs: med(r => r.quarterTotals.wallWorstMs), quarterSaveWorstMs: med(r => r.quarterTotals.saveWorstMs),
    quarterP50WallMs: median(runs.flatMap(r => r.quarters.map(x => x.wall).sort((a, b) => a - b).slice(5, 7))),
    heapStartMB: med(r => r.heapStart.heapMB), heapEndMB: med(r => r.end.heap.heapMB), heapDeltaMB: med(r => r.end.heap.heapMB - r.heapStart.heapMB), heapEndTotalMB: med(r => r.end.heap.heapTotalMB),
    domStart: med(r => r.heapStart.nodes), domEnd: med(r => r.end.nodes),
    plainSaveChars: med(r => r.end.plainChars), storedSaveChars: med(r => r.end.storedTextChars), quarterIdbOpens: med(r => r.end.idbOpens - r.coldIdb.opens), idbOpensTotal: med(r => r.end.idbOpens), idbOpenMsTotal: med(r => r.end.idbOpenMs),
    q12R: runs[0].end.r, q12SaveSha256: runs[0].end.saveTextSha256, reloadExact: runs.every(r => r.reload.exact), errors: [...new Set(runs.flatMap(r => r.errors))].slice(0, 5),
  };
  minDeterministic = runs.every(r => r.end.saveTextSha256 === runs[0].end.saveTextSha256);
  const result = { schema: "federalis.ch146.save-performance/1", label: LABEL, generatedAt: new Date().toISOString(), platform: process.platform, node: process.version, browser: runs[0].browserVersion || null, root, package: pkg, config: { runs: RUNS, viewport: "1440x900", career: CFG, tabs: TABS, quarters: 12, storage: "IndexedDB + save worker (launcher default)" }, medians: { ...medians, deterministicAcrossRuns: minDeterministic }, runs };
  result.evidenceSha256 = sha(Buffer.from(JSON.stringify({ medians, package: pkg, config: result.config })));
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(path.resolve(OUT), JSON.stringify(result, null, 2) + "\n"); }
  console.log(JSON.stringify({ label: LABEL, medians, reloadExact: medians.reloadExact }, null, 2));
  if (!medians.reloadExact || medians.errors.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e); process.exitCode = 2; });
