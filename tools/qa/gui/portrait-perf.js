"use strict";
// Rendering performance with a populated portrait library.
//
// The game switches from drawn SVG faces to painted images when assets/portraits/index.js lists identities. This tool measures what that costs in a real browser:
// how long render() takes per screen, how long until every painted face has loaded and decoded, how many faces a screen draws, whether any image is missing (a
// sparse or partly copied library must fall back, not show a broken picture), heap use, long tasks, and scrolling smoothness. Each screen is measured with
// painted portraits ON and with them OFF (the Settings switch), so the difference is the portrait cost and nothing else.
//
// It never touches the real artwork or its engine. The game is copied to a temporary folder; the library is either a folder you give (--lib=<dir containing
// index.js and the .webp files>, for example a curated release) or, by default, a SYNTHETIC library of --ids identities x 5 age stages drawn with canvas and
// encoded as real webp files of a realistic size. Synthetic results say how many/large images the game can carry; they say nothing about the art.
//
//   node tools/qa/gui/portrait-perf.js [--ids=300] [--lib=DIR] [--out=report.json] [--seed=42] [--tabs=Office,People,...] [--missing=N]
// --missing=N deletes N image files from the copy first to prove the missing-file behavior. Exit 1 when a hard limit is broken.
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "../../..");
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"] };
const TABS = ["Office", "Legislature", "People", "Chamber", "Elections", "Executive", "Courts", "Press"];
const LIMITS = { renderMs: 400, settleMs: 4000, brokenImages: 0, longTaskMs: 400 };

function args(argv) { const o = {}; for (const a of argv) { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); if (m) o[m[1]] = m[2] === undefined ? true : m[2]; } return o; }

/** copy what the game needs (not node_modules, .git, reports, screenshots) to a temp folder */
function copyGame(dst, root = ROOT) {
  const skip = new Set(["node_modules", ".git", "qa", "qa-report", "screenshots", "legacy", "tests", "docs", "tools", "QA", "scripts", ".github"]);
  fs.cpSync(root, dst, { recursive: true, filter: s => { const rel = path.relative(root, s); return !rel || !skip.has(rel.split(path.sep)[0]); } });
}

/** a deterministic hash-based generator (no Math.random: library contents and look attributes are the same on every run) */
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

async function synthLibrary(browser, dir, n) {
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage(), lib = [];
  for (let k = 0; k < n; k++) {
    const id = "s" + String(k + 1).padStart(3, "0"), r = h32(id), g = k % 2 ? 2 : 0;
    lib.push({ i: id, g, sk: [1 + (r % 5), Math.min(5, 2 + (r % 4))].filter((x, j, a) => a.indexOf(x) === j), hc: (r >> 3) % 5, fh: g === 2 && (r >> 5) % 3 === 0 ? 1 : 0, gl: (r >> 7) % 4 === 0 ? 1 : 0, b: [0, 1, 2, 3, 4], n: 5 });
  }
  // encode in the browser so the files are genuine webp; painterly noise keeps the size near a real portrait (tens of KB)
  const files = await page.evaluate(async ({ lib }) => {
    const out = {}, c = document.createElement("canvas"); c.width = 384; c.height = 480; const x = c.getContext("2d");
    for (const e of lib) for (let b = 0; b < 5; b++) {
      let s = 0; for (const ch of e.i + b) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
      const hue = Math.floor(rnd() * 360); x.fillStyle = `hsl(${hue},25%,${30 + b * 4}%)`; x.fillRect(0, 0, 384, 480);
      for (let i = 0; i < 260; i++) { x.fillStyle = `hsla(${hue + rnd() * 50 - 25},${25 + rnd() * 30}%,${25 + rnd() * 50}%,.35)`; x.beginPath(); x.ellipse(rnd() * 384, rnd() * 480, 6 + rnd() * 40, 4 + rnd() * 30, rnd() * 3, 0, 6.3); x.fill(); }
      x.fillStyle = `hsl(${20 + rnd() * 15},${30 + rnd() * 20}%,${35 + rnd() * 35}%)`; x.beginPath(); x.ellipse(192, 200, 90, 118, 0, 0, 6.3); x.fill();
      out[e.i + "abcde"[b]] = c.toDataURL("image/webp", 0.8).split(",")[1];
    }
    return out;
  }, { lib });
  let bytes = 0; for (const [f, b64] of Object.entries(files)) { const buf = Buffer.from(b64, "base64"); bytes += buf.length; fs.writeFileSync(path.join(dir, f + ".webp"), buf); }
  fs.writeFileSync(path.join(dir, "index.js"), "// synthetic QA library\nconst PLIB=" + JSON.stringify(lib) + ";\n");
  await page.close(); return { ids: n, files: Object.keys(files).length, kb: Math.round(bytes / 1024) };
}

/** measure one screen: render() cost, then time until every <img> of the screen has loaded and decoded */
const MEASURE = `(async (tabName) => {
  const t0 = performance.now(); tab = tabName; render(); const renderMs = performance.now() - t0;
  const imgs = [...document.querySelectorAll("img.pf")], faces = imgs.length, svgFaces = document.querySelectorAll("svg.pt").length;
  // lazy images far below the fold are never fetched until scrolled to: only the ones the browser will load now are waited for (and never longer than 8 s)
  const near = imgs.filter(i => !i.closest("details:not([open])") && i.getBoundingClientRect().width > 0 && i.getBoundingClientRect().top < innerHeight + 1200), s0 = performance.now();
  await Promise.race([Promise.all(near.map(i => i.complete ? i.decode().catch(() => 0) : new Promise(r => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); }))), new Promise(r => setTimeout(r, 8000))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const settleMs = performance.now() - s0;
  // only an image that is still in the page can be seen broken. One the game replaced after a load failure (a detached node that still reports width 0) is a recovery, not a defect.
  const broken = imgs.filter(i => i.isConnected && i.complete && i.naturalWidth === 0).map(i => i.getAttribute("src")), lazy = imgs.filter(i => i.isConnected && !i.complete).length, nearCount = near.length;
  const failedLoads = imgs.filter(i => i.complete && i.naturalWidth === 0 && !i.isConnected).length, fallbackSvgs = document.querySelectorAll("svg.pf-fallback").length;
  const stuck = near.filter(i => !i.complete).slice(0, 3).map(i => { const r = i.getBoundingClientRect(), cs = getComputedStyle(i); return i.getAttribute('src') + ' top=' + Math.round(r.top) + ' w=' + Math.round(r.width) + ' display=' + cs.display + ' vis=' + cs.visibility + ' in=' + (i.closest('details:not([open])') ? 'closed-details' : i.parentElement.tagName); });
  const ok = imgs.filter(i => i.isConnected && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width > 0);
  // visible quality: source pixels per displayed pixel (below 1 the browser upscales and the face looks soft); decoded size is what the image costs in memory once drawn
  const sharp = ok.map(i => i.naturalWidth / (i.getBoundingClientRect().width * devicePixelRatio)), minSharp = sharp.length ? Math.min(...sharp) : null, decodedMB = ok.reduce((a, i) => a + i.naturalWidth * i.naturalHeight * 4, 0) / 1048576;
  return { minSharp, decodedMB, renderMs, settleMs, faces, near: nearCount, stuck, svgFaces, broken, failedLoads, fallbackSvgs, pending: lazy, nodes: document.getElementsByTagName("*").length, heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null };
})`;

const SCROLL = `(async () => { const el = document.scrollingElement; const h = el.scrollHeight - innerHeight; if (h < 50) return { frames: 0 };
  const dt = []; let last = performance.now(); for (let i = 0; i < 40; i++) { el.scrollTop = h * i / 39; await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); dt.push(n - last); last = n; }
  el.scrollTop = 0; dt.sort((a, b) => a - b); return { frames: dt.length, p50: dt[Math.floor(dt.length / 2)], p95: dt[Math.floor(dt.length * .95)], worst: dt[dt.length - 1], scrollPx: h }; })()`;

async function measureAll(page, tabs, label) {
  const rows = [];
  for (const t of tabs) {
    await page.evaluate(() => { try { document.scrollingElement.scrollTop = 0; } catch (e) { } });
    const m = await page.evaluate(`${MEASURE}(${JSON.stringify(t)})`); m.scroll = await page.evaluate(SCROLL); m.tab = t; m.mode = label; rows.push(m);
  }
  return rows;
}

/** turns the measurements into findings (and the per-screen table). Separate from main() so the rules can be tested without a browser. */
function judge(rep, { on, off, tabs, errs, unexpected, gone }) {
    for (const t of tabs) {
      const a = on.find(r => r.tab === t), b = off.find(r => r.tab === t); rep.tabs[t] = { faces: a.faces, drawnFaces: b.svgFaces, renderPainted: +a.renderMs.toFixed(1), renderDrawn: +b.renderMs.toFixed(1), settlePainted: +a.settleMs.toFixed(0), settleDrawn: +b.settleMs.toFixed(0), broken: a.broken.length, scrollP95: a.scroll.p95 && +a.scroll.p95.toFixed(1), scrollP95Drawn: b.scroll.p95 && +b.scroll.p95.toFixed(1), heapMB: a.heapMB && +a.heapMB.toFixed(0) };
      if (a.renderMs > LIMITS.renderMs) rep.findings.push(`${t}: render() takes ${a.renderMs.toFixed(0)} ms with painted portraits (limit ${LIMITS.renderMs})`);
      if (a.settleMs > LIMITS.settleMs) rep.findings.push(`${t}: ${a.faces} faces need ${a.settleMs.toFixed(0)} ms to load and decode (limit ${LIMITS.settleMs})` + (a.stuck && a.stuck.length ? `; never loaded: ${a.stuck.join(" | ")}` : ""));
      if (a.broken.length) rep.findings.push(`${t}: ${a.broken.length} broken portrait image(s), e.g. ${a.broken[0]}: a missing file must fall back to the drawn face`);
    }
    if (!rep.save.sameIdentity) rep.findings.push("a saved and reloaded career lost its portrait identity");
    if (rep.save.faces < 1) rep.findings.push("no face drawn after loading a save");
    if (isFinite(rep.quality.minSourcePerDisplayPx) && rep.quality.minSourcePerDisplayPx < 1) rep.findings.push(`portraits are upscaled: the smallest source is ${rep.quality.minSourcePerDisplayPx.toFixed(2)} source px per displayed px (below 1 looks soft)`);
    if (rep.longTasks.worst > LIMITS.longTaskMs) rep.findings.push(`a main-thread task blocked the page for ${rep.longTasks.worst} ms`);
    if (errs.length) rep.findings.push("page errors: " + rep.errors.join("; "));
    if (unexpected.length) rep.findings.push(`${unexpected.length} image request(s) failed for files that were not removed: ${unexpected.slice(0, 3).join(", ")}`);
    if (rep.recovery.failedLoads && !rep.recovery.fallbackSvgs) rep.findings.push(`${rep.recovery.failedLoads} image(s) failed to load and no drawn fallback appeared`);
  // A run that measured nothing must not read as a pass: both of these used to end in "No limit broken".
  if (!on.some(r => r.faces > 0)) rep.findings.push("no painted portrait was drawn on any screen: the library was not used (is index.js in the expected format?), so nothing was measured");
  if (gone && !rep.requests.expectedMissing) rep.findings.push(`${rep.library.removed || 0} file(s) were removed but none was requested by any screen, so the missing-file fallback was not exercised (remove more files, or use --missing with a library the screens draw from)`);
  return rep;
}

async function main(o = args(process.argv.slice(2))) {
  const { chromium } = require("playwright");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "republic-pperf-")), tabs = o.tabs ? String(o.tabs).split(",") : TABS, browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const rep = { kind: o.lib ? "library" : "synthetic", when: new Date().toISOString(), tabs: {}, findings: [], limits: LIMITS };
  try {
    copyGame(tmp, o.game ? path.resolve(String(o.game)) : ROOT); const pdir = path.join(tmp, "assets", "portraits"); fs.rmSync(pdir, { recursive: true, force: true });
    if (o.lib) { fs.cpSync(path.resolve(String(o.lib)), pdir, { recursive: true }); rep.library = { dir: path.resolve(String(o.lib)), files: fs.readdirSync(pdir).filter(f => /\.(webp|png|jpg)$/.test(f)).length }; }
    else rep.library = await synthLibrary(browser, pdir, +(o.ids || 300));
    const lib = fs.readFileSync(path.join(pdir, "index.js"), "utf8"); rep.library.identities = (lib.match(/"i":/g) || lib.match(/\bi:/g) || []).length;
    const gone = +(o.missing || 0); let removed = new Set(); if (gone) { const fs2 = fs.readdirSync(pdir).filter(f => f.endsWith(".webp")).sort(); removed = new Set(); for (let k = 0; k < gone; k++) { const f = fs2[(k * 7) % fs2.length]; if (!removed.has(f)) { fs.unlinkSync(path.join(pdir, f)); removed.add(f); } } rep.library.removed = removed.size; }
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errs = [], failed = new Set(); page.on("pageerror", e => errs.push(String(e))); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push("console: " + m.text().slice(0, 160)); }); page.on("requestfailed", r => failed.add(decodeURIComponent(r.url().split("/").pop())));
    await page.addInitScript(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(e.duration))).observe({ entryTypes: ["longtask"] }); } catch (e) { } });
    await page.goto("file://" + path.join(tmp, "index.html")); await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
    await page.evaluate(c => { newGame(c); tick(3); tab = "Office"; render(); }, { ...CFG, sd: +(o.seed || CFG.sd) }); await page.click("text=Got it").catch(() => { });
    for (let k = 0; k < 6; k++) await page.evaluate("tick(1)"); // a few years of history so the screens are populated
    const on = await measureAll(page, tabs, "painted");
    await page.evaluate("stSet('pf',0)"); const off = await measureAll(page, tabs, "drawn"); await page.evaluate("stSet('pf',1)");
    // cold first paint of the heaviest screen with painted faces, reloaded so nothing is cached
    const cold = []; for (let k = 0; k < 3; k++) { await page.reload(); await page.evaluate(c => { newGame(c); tick(3); render(); }, { ...CFG, sd: +(o.seed || CFG.sd) }); cold.push(await page.evaluate(`${MEASURE}("People")`)); }
    const lt = await page.evaluate("window.__lt"), heap = await page.evaluate("performance.memory?performance.memory.usedJSHeapSize/1048576:null");
    rep.rows = [...on, ...off]; rep.cold = { People: cold.map(c => ({ renderMs: +c.renderMs.toFixed(0), settleMs: +c.settleMs.toFixed(0), faces: c.faces })) }; rep.quality = { minSourcePerDisplayPx: Math.min(...on.map(r => r.minSharp).filter(x => x != null)), decodedMBWorstScreen: +Math.max(0, ...on.map(r => r.decodedMB)).toFixed(1) };
    // a saved career must come back with the same identity and look, and the screen must draw again
    rep.save = await page.evaluate(() => { const t0 = performance.now(), txt = saveText(), t1 = performance.now(), pid = (G.me.app || {}).pid, nm = G.me.nm; loadText(txt); render(); const t2 = performance.now(); return { kb: Math.round(txt.length / 1024), saveMs: +(t1 - t0).toFixed(0), loadMs: +(t2 - t1).toFixed(0), sameIdentity: (G.me.app || {}).pid === pid && G.me.nm === nm, faces: document.querySelectorAll("img.pf,svg.pt").length }; });
    rep.longTasks = { n: lt.length, worst: Math.round(Math.max(0, ...lt)) }; rep.heapMB = heap && +heap.toFixed(0); rep.errors = [...new Set(errs)].slice(0, 10);
    // three kinds of evidence, kept apart: page errors (always a defect), failed requests (expected only for files this run deleted), and recoveries (images replaced by the drawn face)
    const unexpected = [...failed].filter(f => !removed.has(f)); rep.requests = { failed: failed.size, expectedMissing: [...failed].filter(f => removed.has(f)).length, unexpected: unexpected.slice(0, 5) }; rep.recovery = { failedLoads: on.reduce((a, r) => a + r.failedLoads, 0), fallbackSvgs: Math.max(0, ...on.map(r => r.fallbackSvgs)), connectedBroken: on.reduce((a, r) => a + r.broken.length, 0) };
    judge(rep, { on, off, tabs, errs, unexpected, gone });
  } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  return rep;
}

function table(rep) {
  const L = [`Portrait rendering (${rep.kind} library: ${JSON.stringify(rep.library)})`, "", "| Screen | faces | render ms painted / drawn | settle ms painted / drawn | broken | scroll p95 ms painted / drawn |", "|---|---|---|---|---|---|"];
  for (const [t, r] of Object.entries(rep.tabs)) L.push(`| ${t} | ${r.faces} (drawn ${r.drawnFaces}) | ${r.renderPainted} / ${r.renderDrawn} | ${r.settlePainted} / ${r.settleDrawn} | ${r.broken} | ${r.scrollP95 == null ? "-" : r.scrollP95} / ${r.scrollP95Drawn == null ? "-" : r.scrollP95Drawn} |`);
  L.push("", `Cold People screen (3 reloads): ${JSON.stringify(rep.cold.People)}; requests failed ${rep.requests.failed} (${rep.requests.expectedMissing} expected: files this run removed); recovered by drawn face ${rep.recovery.failedLoads} (drawn fallbacks on screen: ${rep.recovery.fallbackSvgs}); broken still visible ${rep.recovery.connectedBroken}; page errors ${rep.errors.length}; source px per displayed px (min) ${rep.quality.minSourcePerDisplayPx.toFixed(2)}; decoded images on the busiest screen ${rep.quality.decodedMBWorstScreen} MB; save ${rep.save.kb} KB, save ${rep.save.saveMs} ms, load+render ${rep.save.loadMs} ms, identity kept ${rep.save.sameIdentity}; long tasks ${rep.longTasks.n} (worst ${rep.longTasks.worst} ms); heap ${rep.heapMB} MB`, rep.findings.length ? "\nFINDINGS:\n- " + rep.findings.join("\n- ") : "\nNo limit broken.");
  return L.join("\n");
}

module.exports = { main, table, args, LIMITS, judge };
if (require.main === module) main().then(rep => { const o = args(process.argv.slice(2)); console.log(table(rep)); if (o.out) fs.writeFileSync(String(o.out), JSON.stringify(rep, null, 1)); process.exit(rep.findings.length ? 1 : 0); }).catch(e => { console.error(e); process.exit(3); });
