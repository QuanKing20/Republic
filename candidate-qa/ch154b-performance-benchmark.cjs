"use strict";
// CH154B combined-build performance rebenchmark (#645/#662/#716):
// cold and warm app startup paint, 435-member U.S. House roster first frame and full fill,
// pinned dossier open and close, JS heap and DOM after a deterministic 48-quarter save (3.3 MB)
// and after a 12-quarter long session. Timing is input-to-paint, not FPS.
// Usage: node candidate-qa/ch154b-performance-benchmark.cjs [root=desktop-preview] [out.json]
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), crypto = require("node:crypto"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const outFile = process.argv[3] ? path.resolve(process.argv[3]) : null;
const launch = require(path.join(root, "tools/runtime-profile/launch.cjs"));
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const pct = (a, p) => { const v = a.filter(x => typeof x === "number" && isFinite(x)); if (!v.length) return null; const s = v.sort((x, y) => x - y); const i = Math.min(s.length - 1, Math.ceil(p * s.length) - 1); return +s[Math.max(0, i)].toFixed(2); };
const f2 = x => +x.toFixed(2);
const PAINT_INIT = () => {
  window.__paint = {};
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!(e.name in window.__paint)) window.__paint[e.name] = +e.startTime.toFixed(2);
    }).observe({ type: "paint", buffered: true });
  } catch (e) {}
};
async function heap(p) {
  const cdp = await p.context().newCDPSession(p);
  try {
    await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage");
    const u = await cdp.send("Runtime.getHeapUsage");
    return { heapMB: f2(u.usedSize / 1048576), heapTotalMB: f2(u.totalSize / 1048576) };
  } finally { await cdp.detach(); }
}
const memory = p => p.evaluate(() => ({
  nodes: document.getElementById("app") ? document.getElementById("app").getElementsByTagName("*").length : document.querySelectorAll("*").length,
  saveChars: typeof saveText === "function" && typeof G !== "undefined" && G ? saveText().length : null
}));
const paintInfo = p => p.evaluate(() => {
  const n = performance.getEntriesByType("navigation")[0] || {}, pt = Object.fromEntries(performance.getEntriesByType("paint").map(x => [x.name, +x.startTime.toFixed(2)]));
  const all = { ...(window.__paint || {}), ...pt };
  return { firstPaint: all["first-paint"] ?? null, fcp: all["first-contentful-paint"] ?? null, responseEnd: n.responseEnd == null ? null : +n.responseEnd.toFixed(2), dcl: n.domContentLoadedEventEnd == null ? null : +n.domContentLoadedEventEnd.toFixed(2), load: n.loadEventEnd == null ? null : +n.loadEventEnd.toFixed(2), scripts: document.scripts.length };
});
async function waitApp(p) {
  await p.waitForFunction(() => typeof newGame === "function" && typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending, null, { timeout: 30000 });
  await p.getByRole("button", { name: /New career/i }).first().waitFor({ state: "visible", timeout: 15000 });
}
const server = launch.start(root, { desktop: true, testPort: 48060 });
(async () => {
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox", "--enable-precise-memory-info"] });
  const report = {
    schema: "republic.ch154b.performance/1", root, generatedAt: new Date().toISOString(), viewport: "1440x900",
    machine: { platform: process.platform, release: os.release(), arch: os.arch(), cpu: (os.cpus()[0] || {}).model, cores: os.cpus().length, totalMemGB: f2(os.totalmem() / 1073741824), node: process.version, chrome: browser.version() },
    package: { inventoryPinValid: (() => { const t = fs.readFileSync(path.join(root, "tools/runtime-profile/launch.cjs"), "utf8"), inv = fs.readFileSync(path.join(root, "tools/runtime-profile/inventory.json")); return sha(inv) === (t.match(/const INVENTORY_SHA="([0-9a-f]{64})"/) || [])[1]; })() },
    startup: {}, roster: {}, dossier: {}, memory: {}, errors: []
  };
  try {
    // ---- cold and warm first paint (fresh profile, then reload of the same profile) ----
    const coldRuns = [], warmRuns = [];
    for (let run = 0; run < 3; run++) {
      const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ch154b-bench-"));
      let ctx = null;
      try {
        ctx = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, viewport: { width: 1440, height: 900 }, args: ["--enable-precise-memory-info"] });
        await ctx.addInitScript(PAINT_INIT);
        const p = ctx.pages()[0] || await ctx.newPage();
        p.on("pageerror", e => report.errors.push(String(e)));
        const t0 = Date.now();
        await p.goto(server.url, { waitUntil: "load" });
        await waitApp(p);
        const coldWall = Date.now() - t0, coldPaint = await paintInfo(p);
        coldRuns.push({ wallMs: coldWall, ...coldPaint });
        const t1 = Date.now();
        await p.reload({ waitUntil: "load" });
        await waitApp(p);
        const warmWall = Date.now() - t1, warmPaint = await paintInfo(p);
        warmRuns.push({ wallMs: warmWall, ...warmPaint });
      } finally { if (ctx) await ctx.close(); fs.rmSync(profile, { recursive: true, force: true }); }
    }
    report.startup = {
      cold: { runs: coldRuns, wallP50: pct(coldRuns.map(x => x.wallMs), .5), wallP95: pct(coldRuns.map(x => x.wallMs), .95), paintP50: pct(coldRuns.map(x => x.firstPaint), .5), paintP95: pct(coldRuns.map(x => x.firstPaint), .95), fcpP50: pct(coldRuns.map(x => x.fcp), .5), dclP50: pct(coldRuns.map(x => x.dcl), .5) },
      warm: { runs: warmRuns, wallP50: pct(warmRuns.map(x => x.wallMs), .5), wallP95: pct(warmRuns.map(x => x.wallMs), .95), paintP50: pct(warmRuns.map(x => x.firstPaint), .5), paintP95: pct(warmRuns.map(x => x.firstPaint), .95), fcpP50: pct(warmRuns.map(x => x.fcp), .5), dclP50: pct(warmRuns.map(x => x.dcl), .5) }
    };
    // ---- deterministic 48-quarter save on the packaged desktop ----
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(PAINT_INIT);
    const p = await ctx.newPage();
    p.on("pageerror", e => report.errors.push(String(e)));
    p.on("dialog", d => d.accept());
    await p.goto(server.url, { waitUntil: "load" });
    await waitApp(p);
    // Freeze Date only while building the deterministic fixture; Playwright's clock override slows
    // rAF/timer delivery, so native timing is restored before any paint measurement.
    const before = await p.evaluate(cfg => {
      const RealDate = Date, fixedMs = new RealDate("2026-12-19T14:00:00Z").getTime();
      class FixedDate extends RealDate {
        constructor(...a) { if (a.length === 0) super(fixedMs); else super(...a); }
        static now() { return fixedMs; }
      }
      window.Date = FixedDate;
      try {
        newGame(cfg); G.intro = 0; MN.on = 0; MNU = 0; tab = "Office"; PRO = null;
        const r0 = render; render = () => { };
        const osv = sv; sv = () => true;
        try { for (let i = 0; i < 48; i++) { if (G.en && !G.en.seen) G.en.seen = 1; tick(1); G.inbox = []; } }
        finally { sv = osv; render = r0; }
      } finally { window.Date = RealDate; }
      render();
      return { q: G.n.q, r: R, text: saveText(), saveChars: saveText().length, packedChars: (typeof packText === "function" ? (packText(saveText()) || "").length : null) };
    }, CFG);
    await p.waitForFunction(() => SB.ready && !SB.busy && !SB.pending);
    report.fixture = { quarters: before.q, saveChars: before.saveChars, packedChars: before.packedChars, saveSha: sha(before.text) };
    report.memory.coldAfterLoad = { ...(await heap(p)), ...(await memory(p)) };
    // ---- roster: open People, switch to U.S. House. fp = next frame + one task (first painted frame). ----
    const openPeople = await p.evaluate(async () => {
      const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const btn = [...document.querySelectorAll(".rail nav button.nv")].find(b => b.getAttribute("aria-label") === "People");
      if (!btn) throw Error("People nav missing");
      const t0 = performance.now(); btn.click(); const clickSync = +(performance.now() - t0).toFixed(2);
      let mountFrames = 0;
      while (!document.querySelector('main.view[data-screen="People"] .r80-ws') && mountFrames < 30) { await new Promise(r => requestAnimationFrame(r)); mountFrames++; }
      const mountAt = +(performance.now() - t0).toFixed(2);
      await raf2();
      return { ms: +(performance.now() - t0).toFixed(2), clickSync, mountAt, mountFrames, rows: document.querySelectorAll(".r80-row").length };
    });
    const houseFirst = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const b = [...document.querySelectorAll(".people-tabs button")].find(x => (x.textContent || "").trim() === "U.S. House");
      if (!b) throw Error("U.S. House tab missing");
      const t0 = performance.now(); b.click(); await fp();
      return { firstMs: +(performance.now() - t0).toFixed(2), atPaintRows: document.querySelectorAll(".r80-row").length };
    });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435, null, { timeout: 10000 });
    await p.waitForTimeout(400);
    const rosterSamples = [];
    for (let i = 0; i < 12; i++) {
      const sample = await p.evaluate(async () => {
        const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        const find = t => [...document.querySelectorAll(".people-tabs button")].find(x => (x.textContent || "").trim() === t);
        const t0 = performance.now(); find("State House").click(); await fp();
        while (document.querySelectorAll(".r80-row").length !== 98 && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
        await fp();
        const b = find("U.S. House"); if (!b) throw Error("U.S. House tab missing");
        const t1 = performance.now(); b.click(); await fp();
        const first = +(performance.now() - t1).toFixed(2), atPaintRows = document.querySelectorAll(".r80-row").length;
        while (document.querySelectorAll(".r80-row").length !== 435 && performance.now() - t1 < 3000) await new Promise(r => requestAnimationFrame(r));
        await fp();
        return { first, total: +(performance.now() - t1).toFixed(2), atPaintRows, rows: document.querySelectorAll(".r80-row").length };
      });
      rosterSamples.push(sample);
      await p.waitForTimeout(140);
    }
    const shape = await p.evaluate(() => {
      const rows = [...document.querySelectorAll(".r80-row")], lis = [...document.querySelectorAll(".r80-list > li")];
      const list = document.querySelector(".r80-list");
      return { rows: rows.length, names: rows.filter(r => r.querySelector(".r80-who b")).length, nodes: document.getElementById("app").getElementsByTagName("*").length, markup: document.getElementById("app").innerHTML.length, contentVisibility: getComputedStyle(lis[0]).contentVisibility, rowHeight: f2(rows[0].getBoundingClientRect().height), scrollHeight: list.scrollHeight };
    });
    report.roster = {
      peopleScreenPaintedMs: openPeople.ms, peopleOpen: openPeople, houseFirstPaintedMs: houseFirst.firstMs, houseFirstAtPaintRows: houseFirst.atPaintRows,
      samples: rosterSamples, sampleSize: rosterSamples.length,
      firstP50Ms: pct(rosterSamples.map(x => x.first), .5), firstP95Ms: pct(rosterSamples.map(x => x.first), .95), firstMaxMs: Math.max(...rosterSamples.map(x => x.first)),
      fullP50Ms: pct(rosterSamples.map(x => x.total), .5), fullP95Ms: pct(rosterSamples.map(x => x.total), .95), fullMaxMs: Math.max(...rosterSamples.map(x => x.total)),
      shape
    };
    // ---- pinned dossier: open a row and close with the × button, measured to the first painted frame ----
    await p.locator(".r80-row").first().scrollIntoViewIfNeeded();
    await p.waitForTimeout(200);
    const openSamples = [], closeSamples = [];
    for (let i = 0; i < 12; i++) {
      const s = await p.evaluate(async idx => {
        const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        const rows = [...document.querySelectorAll(".r80-row")];
        const row = rows[Math.min(rows.length - 1, idx % 12)];
        row.scrollIntoView({ block: "center" });
        await fp();
        const t0 = performance.now(); row.click(); await fp();
        const open = +(performance.now() - t0).toFixed(2);
        const drawer = document.querySelector(".r80-doss .drawer"), x = drawer && drawer.querySelector(".x");
        if (!x) throw Error("dossier close button missing");
        const t1 = performance.now(); x.click(); await fp();
        const close = +(performance.now() - t1).toFixed(2);
        return { open, close, openDrawer: !!drawer, closedDrawer: !document.querySelector(".r80-doss .drawer"), focusRow: document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-r80-row") };
      }, i);
      openSamples.push(s.open); closeSamples.push(s.close);
      if (!s.openDrawer || !s.closedDrawer) throw Error("dossier did not open/close cleanly");
      await p.waitForTimeout(120);
    }
    report.dossier = {
      samples: openSamples, sampleSize: openSamples.length, p50Ms: pct(openSamples, .5), p95Ms: pct(openSamples, .95), maxMs: Math.max(...openSamples),
      closeSamples, closeP50Ms: pct(closeSamples, .5), closeP95Ms: pct(closeSamples, .95), closeMaxMs: Math.max(...closeSamples)
    };
    // Save/RNG parity across the People interactions (before the long session intentionally advances state).
    const afterPeople = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText() }));
    report.saveRngParity = afterPeople.q === before.q && afterPeople.r === before.r && afterPeople.text === before.text;
    report.saveRngParityDetail = { q: afterPeople.q, rBefore: before.r, rAfter: afterPeople.r, saveExact: afterPeople.text === before.text, saveShaBefore: sha(before.text), saveShaAfter: sha(afterPeople.text) };
    report.memory.warmAfterBenchmark = { ...(await heap(p)), ...(await memory(p)) };
    // ---- long session: advance 12 more quarters ----
    await p.evaluate(() => {
      const r0 = render; render = () => { };
      const osv = sv; sv = () => true;
      try { for (let i = 0; i < 12; i++) { if (G.en && !G.en.seen) G.en.seen = 1; tick(1); G.inbox = []; } }
      finally { sv = osv; render = r0; }
      tab = "Office"; render();
    });
    await p.waitForTimeout(250);
    const after = await p.evaluate(() => ({ q: G.n.q, r: R, text: saveText(), saveChars: saveText().length }));
    report.longSession = { quarters: after.q, saveChars: after.saveChars, saveSha: sha(after.text) };
    report.memory.longSession = { ...(await heap(p)), ...(await memory(p)) };
    report.errors = [...new Set(report.errors)];
  } finally {
    await browser.close();
    await new Promise(r => server.server.close(r));
  }
  if (outFile) { fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + "\n"); }
  console.log(JSON.stringify(report, null, 2));
})().catch(e => { console.error(e && e.stack || e); process.exitCode = 1; try { server.server.close(); } catch (_) { } });
