// CH149 performance and long-career benchmark on the actual packaged desktop (desktop-preview launcher).
// Usage: node candidate-qa/ch149-performance.cjs [root=desktop-preview] [--quarters=200] [--runs=1] [--out=json] [--label=name]
// Fresh Chromium persistent profile per run against the real local launcher (IndexedDB + save worker defaults).
// Measures: cold startup, reload menu, Continue, 15-tab navigation, per-quarter time breakdown, manual save,
// JS heap and DOM at checkpoints (Q12/Q50/Q100/Qmax), top-level save growth, and byte-exact reload+Continue.
// Fixed seed/config OH/D/42 with 12, 50, 100 and 200 quarter spans. Identical script runs on base and after.
// --direct=1 is a diagnostic override that forces direct serialization; final comparisons use the default.
"use strict";
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto"), http = require("node:http");
const { chromium } = require("playwright");
const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith("--")) || "desktop-preview");
const opt = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const RUNS = +(opt("runs") || 1), OUT = opt("out"), LABEL = opt("label") || root, QMAX = +(opt("quarters") || 200), DIRECT = opt("direct") === "1";
const ORIGIN = "http://127.0.0.1:47725";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const f2 = x => +(+x).toFixed(2);
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const LABELS = { Office: "Office", Stories: "Stories", People: "People", Elections: "Elections", Legislature: "Chamber", Draft: "Drafting", Laws: "Laws", Executive: "Executive", Courts: "Courts", Justice: "Justice", State: "Nation", Economy: "Economy", Energy: "Energy", News: "Press", History: "History" };
const FN = ["tick", "render", "render0", "sv", "saveWorkerSnapshot", "saveBrowserCommit", "saveText", "metaOf", "news", "agg", "natStep", "natAgg", "fedStep", "fedPolitics", "worldTick", "officeTick", "procTick", "exTick", "ctTick", "sxTick", "campTick", "lbills", "dateCareer", "appr", "openI", "refreshDist", "slotMax", "hdrPad", "snap", "restore", "nq", "stepS", "sched", "pol_pre", "ecStep", "genBill", "alBg", "elect", "econEvents"];

function packageState(r) {
  const m = name => { try { return sha(fs.readFileSync(path.join(r, name))); } catch (e) { return null; } };
  const launch = fs.readFileSync(path.join(r, "tools/runtime-profile/launch.cjs"), "utf8");
  const inv = JSON.parse(fs.readFileSync(path.join(r, "tools/runtime-profile/inventory.json"), "utf8"));
  const pin = (launch.match(/const INVENTORY_SHA="([a-f0-9]{64})"/) || [])[1] || null;
  const stale = Object.entries(inv).filter(([k, v]) => { try { return sha(fs.readFileSync(path.join(r, k))) !== v; } catch (e) { return true; } }).map(([k]) => k);
  return {
    root: r, inventoryPin: pin, inventoryPinValid: pin ? sha(fs.readFileSync(path.join(r, "tools/runtime-profile/inventory.json"))) === pin : false,
    inventoryEntries: Object.keys(inv).length, staleInventoryEntries: stale,
    files: Object.fromEntries(["index.html", "src/sim.js", "src/save-store.js", "src/save-browser.js", "src/save-worker.js", "src/pack.js", "src/menu.js", "src/main.js", "src/ui.js", "src/helpers.js"].map(k => [k, m(k)])),
  };
}
function startDesktop(r) { return new Promise((resolve, reject) => { const c = cp.spawn(process.execPath, [path.join(r, "tools/runtime-profile/desktop.cjs"), "--no-open"], { cwd: r, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }); let o = "", e = ""; c.stdout.on("data", b => { o += b; if (/Snapshot [a-f0-9]{64}/.test(o) && /http:\/\/127/.test(o)) resolve(c); }); c.stderr.on("data", b => e += b); c.on("exit", x => { if (!/Snapshot /.test(o)) reject(Error("Launcher exited " + x + ": " + o + e)); }); setTimeout(() => reject(Error("Launcher timeout: " + o + e)), 30000); }); }
function portOpen() { return new Promise(res => { const q = http.get(ORIGIN + "/", { timeout: 400 }, () => res(true)); q.on("error", () => res(false)); q.on("timeout", () => { q.destroy(); res(false); }); }); }
async function stopDesktop(c) { if (!c || c.exitCode !== null) return; const ex = new Promise(r => c.once("exit", r)); if (process.platform === "win32") { try { cp.execFileSync("taskkill.exe", ["/pid", String(c.pid), "/t", "/f"], { stdio: "ignore" }); } catch (e) { } } else c.kill("SIGTERM"); await Promise.race([ex, sleep(5000)]); for (let i = 0; i < 40 && await portOpen(); i++) await sleep(100); }
async function ready(p) { await p.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending && typeof render === "function"); await p.evaluate(() => document.fonts.ready); }
async function settle(p) { await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
async function gc(page) { const cdp = await page.context().newCDPSession(page); try { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const u = await cdp.send("Runtime.getHeapUsage"); return { heapMB: f2(u.usedSize / 1048576), heapTotalMB: f2(u.totalSize / 1048576) }; } finally { await cdp.detach(); } }
async function stateSnapshot(p) {
  return p.evaluate(() => {
    const size = o => { try { return JSON.stringify(o).length; } catch (e) { return -1; } };
    const top = Object.fromEntries(Object.keys(G).map(k => [k, size(G[k])]).sort((a, b) => b[1] - a[1]).slice(0, 15));
    const states = Object.fromEntries(Object.entries(G.S).map(([id, s]) => [id, { laws: s.laws && s.laws.length, hist: s.hist && s.hist.length, pend: s.pend && s.pend.length, size: size(s) }]).sort((a, b) => b[1].size - a[1].size).slice(0, 5));
    const counts = { news: G.news && G.news.length, dig: G.dig && G.dig.length, inbox: G.inbox && G.inbox.length, bills: G.bills && G.bills.length, done: G.done && G.done.length, arch: G.arch && G.arch.length, laws: G.laws && G.laws.length, floor: G.floor && G.floor.length, leg: G.leg && G.leg.length, pool: G.pool && Object.keys(G.pool).length, prs: G.prs && G.prs.length, met: G.met && Object.keys(G.met).length, sto: G.sto && G.sto.length, sxHist: G.sx && G.sx.hist && G.sx.hist.length, exNom: G.ex && G.ex.nom && G.ex.nom.length };
    const memAvg = G.leg.reduce((a, m) => a + (m.mem ? m.mem.length : 0), 0) / Math.max(1, G.leg.length);
    return { q: G.n.q, r: R, plainChars: saveText().length, nodes: document.getElementById("app").getElementsByTagName("*").length, top, states, counts, memAvg: Math.round(memAvg * 100) / 100 };
  });
}
async function runOnce(run) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ch149-perf-prof-"));
  let ctx = null;
  try {
    ctx = await chromium.launchPersistentContext(profileDir, { viewport: { width: 1440, height: 900 }, args: ["--enable-precise-memory-info"] });
    const p = ctx.pages()[0] || await ctx.newPage();
    await p.addInitScript(() => { window.__idb = { opens: 0 }; const idb = indexedDB, open = idb.open.bind(idb); idb.open = function (...a) { __idb.opens++; return open(...a); }; });
    const errors = []; p.on("pageerror", e => errors.push(String(e))); p.on("console", e => { if (e.type() === "error") errors.push(e.text()); }); p.on("dialog", d => d.accept());
    const w0 = performance.now();
    await p.goto(ORIGIN + "/", { waitUntil: "load" }); await ready(p); await settle(p);
    const coldStartupMs = f2(performance.now() - w0);
    const cold = await p.evaluate(() => { const rf = x => Math.round(x * 100) / 100; const n = performance.getEntriesByType("navigation")[0] || {}, paint = Object.fromEntries(performance.getEntriesByType("paint").map(x => [x.name, rf(x.startTime)])); return { readyAt: rf(performance.now()), domContentLoaded: rf(n.domContentLoadedEventEnd || 0), load: rf(n.loadEventEnd || 0), firstContentfulPaint: paint["first-contentful-paint"] || paint["first-paint"] || null, resources: performance.getEntriesByType("resource").length, scripts: [...document.scripts].length }; });
    const coldIdb = await p.evaluate(() => __idb.opens);
    if (DIRECT) await p.evaluate(() => { SB.workerUnavailable = true; });
    await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
    await p.evaluate(names => {
      window.__p = { cur: null };
      for (const n of names) { try { const orig = window[n]; if (typeof orig !== "function") continue; if (n === "sv") { window[n] = function (...a) { const t = performance.now(), r2 = orig.apply(this, a); if (__p.cur && a[0] === "A") { __p.cur.svCalls = (__p.cur.svCalls || 0) + 1; __p.cur.svSync = (__p.cur.svSync || 0) + (performance.now() - t); if (r2 && typeof r2.then === "function") { r2.then(() => { if (__p.cur) __p.cur.save = Math.max(__p.cur.save || 0, performance.now() - t); }, () => { if (__p.cur) __p.cur.save = Math.max(__p.cur.save || 0, performance.now() - t); }); } } return r2; }; } else if (n === "saveWorkerSnapshot") { window[n] = function (...a) { const t = performance.now(), r2 = orig.apply(this, a); if (__p.cur) { __p.cur.snapSync = (__p.cur.snapSync || 0) + (performance.now() - t); if (r2 && typeof r2.then === "function") r2.then(() => { if (__p.cur) __p.cur.workerTotal = Math.max(__p.cur.workerTotal || 0, performance.now() - t); }, () => { if (__p.cur) __p.cur.workerTotal = Math.max(__p.cur.workerTotal || 0, performance.now() - t); }); } return r2; }; } else window[n] = function (...a) { const t = performance.now(), r2 = orig.apply(this, a); if (__p.cur) { __p.cur[n] = (__p.cur[n] || 0) + (performance.now() - t); __p.cur[n + "Calls"] = (__p.cur[n + "Calls"] || 0) + 1; } return r2; }; } catch (e) { } }
      try { if (SB.store && typeof SB.store.write === "function") { const w = SB.store.write.bind(SB.store); SB.store.write = function (...a) { const t = performance.now(), r2 = w(...a); if (__p.cur) { const done = () => { if (__p.cur) __p.cur.idbWrite = Math.max(__p.cur.idbWrite || 0, performance.now() - t); }; r2.then(done, done); __p.cur.idbWriteCalls = (__p.cur.idbWriteCalls || 0) + 1; } return r2; }; } } catch (e) { }
    }, FN);
    await p.evaluate(cfg => { newGame(cfg); G.intro = 0; if (G.en) G.en.seen = 1; MN.on = 0; MNU = 0; tab = "Office"; PRO = null; render(); }, CFG);
    await settle(p);
    const startState = await p.evaluate(() => ({ q: G.n.q, r: R, home: G.home, mode: { idb: SB.enabled, worker: saveWorkerEnabled(), ui: typeof TF_UI_ON !== "undefined" && TF_UI_ON }, plainChars: saveText().length, nodes: document.getElementById("app").getElementsByTagName("*").length }));
    const startHeap = await gc(p);
    const out = { run, label: LABEL, coldStartupMs, cold, coldIdb, startState, startHeap, checkpoints: [], buckets: [], tabs: [], quartersSampled: [], errors };
    let bucket = [];
    const sumBucket = (from, to, name) => {
      const sum = k => f2(bucket.reduce((a, r2) => a + (r2[k] || 0), 0));
      const calls = {}; for (const r2 of bucket) for (const k in r2) if (k.endsWith("Calls")) calls[k] = (calls[k] || 0) + r2[k];
      out.buckets.push({ name, from, to, quarters: bucket.length, wall: sum("wall"), sync: sum("sync"), tick: sum("tick"), render: sum("render"), render0: sum("render0"), save: sum("save"), svSync: sum("svSync"), snapSync: sum("snapSync"), workerTotal: sum("workerTotal"), idbWrite: sum("idbWrite"), saveText: sum("saveText"), metaOf: sum("metaOf"), news: sum("news"), agg: sum("agg"), natStep: sum("natStep"), natAgg: sum("natAgg"), fedStep: sum("fedStep"), fedPolitics: sum("fedPolitics"), worldTick: sum("worldTick"), officeTick: sum("officeTick"), procTick: sum("procTick"), exTick: sum("exTick"), ctTick: sum("ctTick"), sxTick: sum("sxTick"), campTick: sum("campTick"), lbills: sum("lbills"), appr: sum("appr"), openI: sum("openI"), dateCareer: sum("dateCareer"), stepS: sum("stepS"), sched: sum("sched"), pol_pre: sum("pol_pre"), ecStep: sum("ecStep"), genBill: sum("genBill"), alBg: sum("alBg"), elect: sum("elect"), econEvents: sum("econEvents"), svCalls: bucket.reduce((a, r2) => a + (r2.svCalls || 0), 0), renderCalls: bucket.reduce((a, r2) => a + (r2.renderCalls || 0), 0), nqCalls: bucket.reduce((a, r2) => a + (r2.nqCalls || 0), 0), calls });
      bucket = [];
    };
    const tabRun = async () => { const rows = []; for (const tab of TABS) { const row = await p.evaluate(async label => { const rf = x => Math.round(x * 100) / 100; const btn = [...document.querySelectorAll(".rail nav button.nv")].find(b => b.getAttribute("aria-label") === label); if (!btn) throw Error("Missing nav " + label); const t0 = performance.now(); btn.click(); const sync = performance.now() - t0; await new Promise(r2 => requestAnimationFrame(() => requestAnimationFrame(r2))); return { tab: label, sync: rf(sync), painted: rf(performance.now() - t0) }; }, LABELS[tab]); row.tab = tab; rows.push(row); } await p.evaluate(() => { tab = "Office"; PRO = null; render(); }); await settle(p); return { totalPainted: f2(rows.reduce((a, x) => a + x.painted, 0)), totalSync: f2(rows.reduce((a, x) => a + x.sync, 0)), worstPainted: f2(Math.max(...rows.map(x => x.painted))), rows: rows.map(x => ({ tab: x.tab, painted: x.painted, sync: x.sync })) }; };
    const checkpoint = async q => {
      const heap = await gc(p); const state = await stateSnapshot(p);
      const manualSave = await p.evaluate(async () => { const t0 = performance.now(); const ok = await saveBrowserWrite("2", 1); return { ms: Math.round((performance.now() - t0) * 100) / 100, ok, chars: saveText().length, idbOpens: __idb.opens }; });
      const direct = await p.evaluate(() => { const t0 = performance.now(); const text = JSON.stringify({ app: "republic", v: SAVE_VER, G, R }); const ms = Math.round((performance.now() - t0) * 100) / 100; return { ms, chars: text.length, equalsSaveText: text === saveText() }; });
      const adaptive = await p.evaluate(() => ({ workerId: typeof SBWorkerId !== "undefined" ? SBWorkerId : null, lastSnapshotChars: typeof SBLastSnapshotChars !== "undefined" ? SBLastSnapshotChars : null, workerEnabled: typeof saveWorkerEnabled === "function" ? saveWorkerEnabled() : null }));
      return { q, heap, state, manualSave, directStringify: direct, adaptive };
    };
    const marks = new Set([12, 50, 100, QMAX].filter(x => x <= QMAX));
    for (let i = 1; i <= QMAX; i++) {
      const row = await p.evaluate(async expect => {
        const rf = x => Math.round(x * 100) / 100;
        const cur = {}; __p.cur = cur; const t0 = performance.now();
        const b = document.querySelector('#bar button[onclick="nq(1)"]'); if (!b) throw Error("Missing Advance button");
        b.click(); const sync = performance.now() - t0;
        while (!(SB.ready && !SB.busy && !SB.pending && G && G.n.q === expect)) await new Promise(r2 => setTimeout(r2, 1));
        await new Promise(r2 => requestAnimationFrame(() => requestAnimationFrame(r2)));
        cur.wall = rf(performance.now() - t0); cur.sync = rf(sync); cur.q = G.n.q; cur.r = R; __p.cur = null;
        return cur;
      }, i);
      bucket.push(row); out.quartersSampled.push({ q: row.q, wall: row.wall, sync: row.sync, tick: f2(row.tick || 0), render: f2(row.render || 0), save: f2(row.save || 0), r: row.r });
      if (i === 12) sumBucket(1, 12, "Q1-12");
      if (i === 50) { sumBucket(13, 50, "Q13-50"); }
      if (i === 100) { sumBucket(51, 100, "Q51-100"); }
      if (i === QMAX && QMAX > 100) sumBucket(101, QMAX, "Q101-" + QMAX);
      if (i === QMAX && QMAX < 50) sumBucket(1, QMAX, "Q1-" + QMAX);
      if (marks.has(i)) { const tabs = await tabRun(); out.tabs.push({ q: i, ...tabs }); out.checkpoints.push(await checkpoint(i)); }
    }
    const before = await p.evaluate(() => saveText()), beforeHash = sha(Buffer.from(before, "utf8"));
    const w1 = performance.now(); await p.reload({ waitUntil: "load" }); await ready(p); await settle(p); const warmMenuMs = f2(performance.now() - w1);
    const reloadIdb = await p.evaluate(() => __idb.opens);
    const cont = await p.evaluate(async () => { const rf = x => Math.round(x * 100) / 100; const b = [...document.querySelectorAll("button")].find(x => /^Continue/.test(x.textContent.trim())); if (!b) throw Error("Missing Continue button"); const oldLoad = saveBrowserLoad; let done = null; saveBrowserLoad = function (...a) { const p2 = oldLoad.apply(this, a); p2.then(() => { done = performance.now(); }, () => { done = performance.now(); }); return p2; }; const t0 = performance.now(); b.click(); const sync = performance.now() - t0; await new Promise(resolve => { const chk = () => { if (done != null && typeof G !== "undefined" && G && !MN.on && SB.ready && !SB.busy && !SB.pending) resolve(); else requestAnimationFrame(chk); }; chk(); }); saveBrowserLoad = oldLoad; await new Promise(r2 => requestAnimationFrame(() => requestAnimationFrame(r2))); return { ms: rf(done - t0), sync: rf(sync) }; });
    const after = await p.evaluate(() => saveText()), afterHash = sha(Buffer.from(after, "utf8"));
    const continueIdb = await p.evaluate(() => __idb.opens);
    const end = await p.evaluate(async () => { const rec = await SB.store.read("A", { observe: false }); const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; return { q: G.n.q, r: R, plainChars: saveText().length, storedTextChars: rec && rec.text ? rec.text.length : -1, storedTextIsPlainJson: rec && rec.text ? rec.text.charAt(0) === "{" : null, revision: rec && rec.revision, meta: rec && rec.meta, usage: est && est.usage, quota: est && est.quota, nodes: document.getElementById("app").getElementsByTagName("*").length }; });
    const endHeap = await gc(p);
    return { run, coldStartupMs, cold, coldIdb, startState, startHeap, checkpoints: out.checkpoints, buckets: out.buckets, tabs: out.tabs, quartersSampled: out.quartersSampled, warmMenuMs, reloadIdbOpens: reloadIdb, continueMs: cont.ms, continueSyncMs: cont.sync, continueIdbOpens: continueIdb - reloadIdb, end, endHeap, reload: { exact: beforeHash === afterHash, beforeHash, afterHash, q: JSON.parse(after).G.n.q, r: JSON.parse(after).R }, errors };
  } finally {
    if (ctx) await ctx.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { }
  }
}
const median = a => { const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : f2((s[m - 1] + s[m]) / 2); };
(async () => {
  const pkg = packageState(root);
  if (!pkg.inventoryPinValid || pkg.staleInventoryEntries.length) throw Error("Package inventory pin invalid: " + JSON.stringify({ pinValid: pkg.inventoryPinValid, stale: pkg.staleInventoryEntries.slice(0, 5) }));
  const runs = []; const server = await startDesktop(root);
  try { for (let i = 1; i <= RUNS; i++) { const r2 = await runOnce(i); runs.push(r2); process.stderr.write(`run ${i}/${RUNS}: cold ${r2.coldStartupMs} ms, 12q ${r2.buckets.find(b => b.name === "Q1-12").wall} ms, Q${QMAX} heap ${r2.startHeap.heapMB}->${r2.endHeap.heapMB} MB, chars ${r2.end.plainChars}, reload ${r2.reload.exact}\n`); } } finally { await stopDesktop(server); }
  const med = key => median(runs.map(key));
  const medians = {
    coldStartupMs: med(r => r.coldStartupMs), readyAtMs: med(r => r.cold.readyAt), domContentLoadedMs: med(r => r.cold.domContentLoaded), loadMs: med(r => r.cold.load), firstContentfulPaintMs: med(r => r.cold.firstContentfulPaint || 0),
    coldIdbOpens: med(r => r.coldIdb), warmMenuMs: med(r => r.warmMenuMs), reloadIdbOpens: med(r => r.reloadIdbOpens), continueMs: med(r => r.continueMs), continueSyncMs: med(r => r.continueSyncMs), continueIdbOpens: med(r => r.continueIdbOpens),
    startHeapMB: med(r => r.startHeap.heapMB), endHeapMB: med(r => r.endHeap.heapMB), heapDeltaMB: med(r => f2(r.endHeap.heapMB - r.startHeap.heapMB)), endHeapTotalMB: med(r => r.endHeap.heapTotalMB),
    startNodes: med(r => r.startState.nodes), endNodes: med(r => r.end.nodes), endPlainChars: med(r => r.end.plainChars), endStoredChars: med(r => r.end.storedTextChars), endRevision: med(r => r.end.revision),
    qmax: med(r => r.end.q), qmaxR: runs[0].end.r, qmaxSaveSha256: runs[0].reload.beforeHash, qmaxSaveExactAcrossRuns: runs.every(r => r.reload.beforeHash === runs[0].reload.beforeHash), reloadExact: runs.every(r => r.reload.exact),
    buckets: Object.fromEntries(runs[0].buckets.map((b, i) => [b.name, Object.fromEntries(["wall", "sync", "tick", "render", "render0", "save", "svSync", "snapSync", "workerTotal", "idbWrite", "saveText", "metaOf", "news", "agg", "natStep", "natAgg", "fedStep", "fedPolitics", "worldTick", "officeTick", "procTick", "exTick", "ctTick", "sxTick", "campTick", "lbills", "appr", "openI", "dateCareer", "stepS", "sched", "pol_pre", "ecStep", "genBill", "alBg", "elect", "econEvents", "svCalls", "renderCalls", "nqCalls"].map(k => [k, median(runs.map(r => r.buckets[i][k]))]))])),
    tabs: Object.fromEntries(runs[0].tabs.map((t, i) => [t.q, { totalPainted: median(runs.map(r => r.tabs[i].totalPainted)), totalSync: median(runs.map(r => r.tabs[i].totalSync)), worstPainted: median(runs.map(r => r.tabs[i].worstPainted)) }])),
    checkpoints: runs[0].checkpoints.map((c, i) => ({ q: c.q, heapMB: median(runs.map(r => r.checkpoints[i].heap.heapMB)), plainChars: median(runs.map(r => r.checkpoints[i].state.plainChars)), nodes: median(runs.map(r => r.checkpoints[i].state.nodes)), manualSaveMs: median(runs.map(r => r.checkpoints[i].manualSave.ms)), directStringifyMs: median(runs.map(r => r.checkpoints[i].directStringify.ms)), directStringifyEquals: runs.every(r => r.checkpoints[i].directStringify.equalsSaveText), workerId: c.adaptive.workerId, lastSnapshotChars: c.adaptive.lastSnapshotChars, workerEnabled: c.adaptive.workerEnabled, counts: c.state.counts, top: c.state.top, states: c.state.states })),
    errors: [...new Set(runs.flatMap(r => r.errors))].slice(0, 5),
  };
  const result = { schema: "republic.ch149.performance/1", label: LABEL, generatedAt: new Date().toISOString(), platform: process.platform, node: process.version, root, package: pkg, config: { runs: RUNS, quarters: QMAX, viewport: "1440x900", career: CFG, tabs: TABS, directSerializationOverride: DIRECT, storage: "IndexedDB + adaptive save snapshot (worker below 1.5M chars, direct above)" }, medians, runs };
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(path.resolve(OUT), JSON.stringify(result, null, 2) + "\n"); }
  console.log(JSON.stringify({ label: LABEL, medians }, null, 2));
  if (!medians.reloadExact || medians.errors.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e); process.exitCode = 2; });
