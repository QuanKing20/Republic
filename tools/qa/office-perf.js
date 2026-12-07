// Office performance in a real Chromium: what a player waits for when the Office
// opens, when they switch back to it, and while the painted header scrolls.
// Measurements come from the browser itself: Navigation/Resource timing, an
// explicit image decode, Layout Instability, Long Tasks, requestAnimationFrame
// deltas, and CDP Performance counters for scripting, layout and style.
//
//   node tools/qa/office-perf.js [--game=DIR] [--out=file.json] [--compare=before.json]
//
// No fixed sleeps: readiness is document.fonts.ready + every visible image
// decoded + two animation frames, and every latency ends on a produced frame.
"use strict";
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("node:url");
const arg = (k, d) => { const hit = process.argv.find(a => a.startsWith("--" + k + "=")); return hit ? hit.slice(k.length + 3) : d; };
const ROOT = path.resolve(arg("game", path.join(__dirname, "..", "..")));
const OUT = arg("out", "");
const COMPARE = arg("compare", "");
const SEED = 21, PORTRAIT = -40;
const VIEWPORTS = [{ id: "desktop", width: 1440, height: 900 }, { id: "mobile", width: 390, height: 844 }];

const FIXTURE = `(()=>{
  localStorage.clear();
  newGame({st:"OH",pt:"D",sd:${SEED},ix:${PORTRAIT},se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0; G.plat=["edu","hlt"];
  tab="Office"; render();
  return {off:G.off,q:G.n.q,portrait:G.me.fx};
})()`;

async function ready(page) {
  return page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const imgs = [...document.images].filter(i => {
      const r = i.getBoundingClientRect(), s = getComputedStyle(i);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    });
    await Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => { }) : Promise.resolve())));
    const frame = () => new Promise(r => requestAnimationFrame(r));
    await frame(); await frame();
    return imgs.length;
  });
}

async function runViewport(browser, vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__cls = []; window.__lt = []; window.__lcp = 0;
    try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls.push({ v: e.value, t: e.startTime }); })).observe({ type: "layout-shift", buffered: true }); } catch (e) { }
    try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ entryTypes: ["longtask"] }); } catch (e) { }
    try { new PerformanceObserver(l => l.getEntries().forEach(e => { window.__lcp = Math.max(window.__lcp, e.startTime); })).observe({ type: "largest-contentful-paint", buffered: true }); } catch (e) { }
  });
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");

  await page.goto(pathToFileURL(path.join(ROOT, "index.html")).href, { waitUntil: "load" });
  const nav = await page.evaluate(fixture => {
    const res = eval(fixture);
    const n = performance.getEntriesByType("navigation")[0] || {};
    return { ...res, domInteractive: n.domInteractive, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, responseEnd: n.responseEnd };
  }, FIXTURE);
  const loadStart = Date.now();
  const images = await ready(page);
  const decodeMs = Date.now() - loadStart;
  const load = await page.evaluate(() => ({
    fcp: (performance.getEntriesByName("first-contentful-paint")[0] || {}).startTime || null,
    lcp: window.__lcp || null,
    resources: performance.getEntriesByType("resource").length,
    scrolled: window.scrollY,
  }));

  // Explicit decode cost of the painted scene and the identity portrait.
  const decode = await page.evaluate(() => {
    const scene = document.querySelector("main.view .scene-paint, main.view .view-stage");
    const portrait = document.querySelector("main.view .office-head-portrait .pt, main.view .office-head-portrait img");
    const sceneSrc = scene ? scene.getAttribute("src") : null, portraitSrc = portrait ? portrait.getAttribute("src") : null;
    const res = performance.getEntriesByType("resource").map(r => ({ name: r.name.split("/").pop(), duration: +r.duration.toFixed(2), transfer: r.transferSize, decoded: r.decodedBodySize }));
    const pick = needle => res.find(r => needle && r.name === needle.split("/").pop()) || null;
    return {
      sceneSrc: sceneSrc ? sceneSrc.split("/").pop() : null,
      portraitSrc: portraitSrc ? portraitSrc.split("/").pop() : null,
      portraitW: portrait ? Math.round(portrait.getBoundingClientRect().width) : 0,
      sceneResource: pick(sceneSrc), portraitResource: pick(portraitSrc),
    };
  });
  decode.loadMs = decodeMs;

  // Navigation latency: real rail clicks into and back out of the Office, each
  // ending on two produced frames.
  const navs = [];
  for (const [from, label] of [["Chamber", "Office from Chamber"], ["Elections", "Office from Elections"], ["Nation", "Office from Nation"]]) {
    const ms = await page.evaluate(async ({ from }) => {
      const frame = () => new Promise(r => requestAnimationFrame(r));
      const click = t => { const b = [...document.querySelectorAll(".rail nav button")].find(x => (x.textContent || "").trim() === t); if (!b) throw Error("missing nav " + t); b.click(); };
      click(from); render(); await frame(); await frame();
      const t = performance.now(); click("Office"); render(); await frame(); await frame();
      return +(performance.now() - t).toFixed(2);
    }, { from });
    navs.push({ scenario: label, ms });
  }

  // Layout stability and frame pacing through a scroll of the Office.
  await page.evaluate(() => { window.__cls.length = 0; window.__lt.length = 0; window.scrollTo(0, 0); });
  const frames = await page.evaluate(async () => {
    const deltas = []; let last = performance.now();
    await new Promise(done => {
      const target = Math.min(800, document.documentElement.scrollHeight - innerHeight);
      const t0 = performance.now();
      const step = now => {
        deltas.push(now - last); last = now;
        const p = Math.min(1, (now - t0) / 600);
        window.scrollTo(0, Math.round(target * p));
        if (p < 1) requestAnimationFrame(step); else requestAnimationFrame(() => { deltas.push(performance.now() - last); done(); });
      };
      requestAnimationFrame(step);
    });
    window.scrollTo(0, 0);
    const sorted = deltas.slice(1).sort((a, b) => a - b);
    const at = p => sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(1) : 0;
    return { n: sorted.length, p50: at(.5), p95: at(.95), worst: sorted.length ? +sorted[sorted.length - 1].toFixed(1) : 0 };
  });

  // Scripting, layout, style and task cost of ten Office renders, from CDP counters.
  const metric = (await cdp.send("Performance.getMetrics")).metrics.reduce((a, m) => (a[m.name] = m.value, a), {});
  const renderMs = await page.evaluate(() => {
    const times = [];
    for (let i = 0; i < 10; i++) { tab = "Office"; const t = performance.now(); render(); times.push(performance.now() - t); }
    times.sort((a, b) => a - b);
    return +times[5].toFixed(2);
  });
  const after = (await cdp.send("Performance.getMetrics")).metrics.reduce((a, m) => (a[m.name] = m.value, a), {});
  const delta = k => +(((after[k] || 0) - (metric[k] || 0)) * 1000 / 10).toFixed(2);
  const stability = await page.evaluate(() => ({ cls: +window.__cls.reduce((a, e) => a + e.v, 0).toFixed(4), shifts: window.__cls.length, longTasks: window.__lt.length, worstLongTask: Math.max(0, ...window.__lt) }));

  await ctx.close();
  return {
    viewport: vp.id, size: vp.width + "x" + vp.height, seed: SEED, portraitIndex: PORTRAIT,
    revision: null, game: ROOT,
    office: nav,
    load: { ...load, images, queueMs: +(nav.dcl - nav.responseEnd).toFixed(1) },
    decode,
    navigation: navs,
    frames,
    paint: { renderMs, scriptMs: delta("ScriptDuration"), layoutMs: delta("LayoutDuration"), styleMs: delta("RecalcStyleDuration"), taskMs: delta("TaskDuration") },
    stability,
    errors,
  };
}

(async () => {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--enable-precise-memory-info"] });
  const rows = [];
  try { for (const vp of VIEWPORTS) rows.push(await runViewport(browser, vp)); }
  finally { await browser.close(); }
  const report = { when: new Date().toISOString(), game: ROOT, rows };
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(report, null, 1)); }
  const before = COMPARE ? JSON.parse(fs.readFileSync(COMPARE, "utf8")) : null;
  for (const r of rows) {
    const p = before && before.rows.find(x => x.viewport === r.viewport);
    const d = (a, b) => (p && typeof a === "number" && typeof b === "number" ? ` (${a - b >= 0 ? "+" : ""}${(a - b).toFixed(1)})` : "");
    console.log(`${r.viewport} ${r.size}: Office nav ${r.navigation.map(n => n.ms).join(" / ")} ms${d(r.navigation[0].ms, p && p.navigation[0].ms)} | ` +
      `paint-ready ${r.decode.loadMs} ms (${r.load.images} images)${d(r.decode.loadMs, p && p.decode.loadMs)} | FCP ${Math.round(r.load.fcp || 0)}${d(Math.round(r.load.fcp || 0), p && Math.round(p.load.fcp || 0))} | ` +
      `frames p50 ${r.frames.p50}/p95 ${r.frames.p95}/max ${r.frames.worst} ms | CLS ${r.stability.cls} | long tasks ${r.stability.longTasks} | ` +
      `render ${r.paint.renderMs} ms, layout ${r.paint.layoutMs} ms, script counter ${r.paint.scriptMs} ms${d(r.paint.renderMs, p && p.paint.renderMs)} | errors ${r.errors.length}`);
  }
  const bad = rows.flatMap(r => r.errors.map(e => r.viewport + ": " + e));
  if (bad.length) { console.error("PAGE ERRORS:", bad.slice(0, 5)); process.exitCode = 1; }
})();
