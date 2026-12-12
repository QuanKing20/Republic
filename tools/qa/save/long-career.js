"use strict";
// LONG-CAREER SAVE MEASUREMENTS
//
//   node tools/qa/save/long-career.js --root=<tree> --label=<name> --browser=all --quarters=200,400
//
// One candidate tree, three engines, both storage paths. It plays a real career to each target quarter and records,
// at every target: the exact save size (plain JSON, packed, and as stored), the save and load time, the cold load
// after a page reload, the cost of a quarter, the cost of a render, the object count of the career state, and a memory
// figure. It does not change the candidate and it does not write into the candidate tree.
//
// Memory: Chromium reports a precise JavaScript heap with --enable-precise-memory-info. Firefox and WebKit expose no
// heap figure to Playwright, so their record carries the serialized career size and the object count instead, and the
// heap field is null. The note says so beside the table.
//
//   --root=<path>          tree to serve (default: this tool's tree)
//   --label=<name>         evidence file suffix
//   --browser=all|chromium|firefox|webkit
//   --quarters=200,400     career lengths to measure
//   --mode=local|idb|both  storage paths (default both)
//   --json=<path>          evidence file (default QA/screenshots/save-integrity/long-career-<label>.json)
const fs = require("fs"), path = require("path"), http = require("http"), os = require("os"), crypto = require("crypto");
const { execFileSync } = require("child_process");

const arg = (n, d) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a === undefined ? d : a.slice(n.length + 3); };
const RUNNER_ROOT = path.resolve(__dirname, "..", "..", "..");
const ROOT = path.resolve(arg("root", RUNNER_ROOT));
const LABEL = arg("label", "current");
const WANT = arg("browser", "all");
const BROWSERS = WANT === "all" ? ["chromium", "firefox", "webkit"] : WANT.split(",").map(s => s.trim()).filter(Boolean);
const TARGETS = arg("quarters", "200,400").split(",").map(Number).filter(n => Number.isFinite(n) && n >= 40).sort((a, b) => a - b);
const MODE = arg("mode", "both");
const MODES = MODE === "both" ? ["local", "idb"] : MODE.split(",").map(s => s.trim()).filter(Boolean);
const OUT = path.resolve(arg("json", path.join(ROOT, "QA/screenshots/save-integrity", "long-career-" + LABEL + ".json")));

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };

function serve(root) {
  const server = http.createServer((req, res) => {
    try {
      const u = new globalThis.URL(req.url, "http://127.0.0.1");
      const f = path.resolve(root, "." + decodeURIComponent(u.pathname));
      if (!f.startsWith(root + path.sep) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
      res.setHeader("Content-Type", TYPES[path.extname(f).toLowerCase()] || "application/octet-stream");
      res.setHeader("Cache-Control", "no-store");
      fs.createReadStream(f).pipe(res);
    } catch (e) { res.writeHead(404).end(); }
  });
  return new Promise((ok, no) => { server.once("error", no); server.listen(0, "127.0.0.1", () => ok({ server, url: "http://127.0.0.1:" + server.address().port + "/index.html" })); });
}
function gitInfo(dir) {
  try {
    const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
    const dirty = !!execFileSync("git", ["status", "--porcelain", "--", "src", "index.html", "tests", "tools"], { cwd: dir, encoding: "utf8" }).trim();
    return { revision, dirty };
  } catch (e) { return { revision: null, dirty: null }; }
}
const digest = f => { try { return crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 16); } catch (e) { return null; } };

const BOOT = `newGame({st:"CA",pt:"D",sd:1,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"});
 G.intro=0;G.plat=["edu","hlt"];G.inbox=[];G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=9;`;
const GROW = (n) => `for(let i=0;i<${n};i++){tick(1);if(G.en){G.en.seen=1;G.en=null}}`;

// The page side of one measurement. Everything runs in the game's own context.
async function sample(page, { idb, quarters }) {
  return page.evaluate(async ({ idb, quarters }) => {
    render = function () { };
    const now = () => performance.now();
    const count = o => { let n = 0; const seen = new Set(); const w = v => { if (!v || typeof v !== "object" || seen.has(v)) return; seen.add(v); n++; if (Array.isArray(v)) v.forEach(w); else for (const k in v) w(v[k]); }; w(o); return n; };
    const plain = saveText();
    let packed = null; try { packed = packText(plain); } catch (e) { }
    const t0 = now();
    let saved;
    if (idb) { saved = await sv("1", 1); while (SB.busy) await new Promise(r => setTimeout(r, 5)); } else saved = sv("1", 1);
    const saveMs = now() - t0;
    const rec = idb ? await SB.store.read("1") : null;
    const stored = idb ? (rec ? rec.text : null) : localStorage.getItem("rps1");
    const storedText = !idb && stored != null ? unpackText(stored) : stored;
    const quarterAtSave = G.n.q;
    const t1 = now(); const loadOk = loadText(storedText); const loadMs = now() - t1;
    const exactAfterLoad = saveText() === plain && G.n.q === quarterAtSave;
    const t2 = now(); for (let i = 0; i < 8; i++) { tick(1); if (G.en) { G.en.seen = 1; G.en = null } } const tickMs = (now() - t2) / 8;
    const real = window.__realRender || render;
    render = real; render(); G.intro = 0;
    let renderMs = 0; for (let i = 0; i < 3; i++) { const a = now(); render(); renderMs = Math.max(renderMs, now() - a); }
    render = function () { };
    let fit = null; try { localStorage.setItem("__lcfit", plain); localStorage.removeItem("__lcfit"); fit = true; } catch (e) { fit = false; }
    const heap = performance.memory ? performance.memory.usedJSHeapSize : null;
    return {
      quarterAtSave, plainBytes: plain.length, packedBytes: packed ? packed.length : null,
      storedBytes: stored == null ? 0 : stored.length, packedAsStored: !idb && stored != null ? isPacked(stored) : false,
      saveMs: +saveMs.toFixed(1), loadMs: +loadMs.toFixed(1), loadOk: loadOk === true, exactAfterLoad,
      idbRevision: rec ? rec.revision : null, tickMs: +tickMs.toFixed(2), renderMs: +renderMs.toFixed(1),
      stateBytes: JSON.stringify(G).length, objects: count(G), heapBytes: heap, plainWouldFit: fit,
      saved: saved === true, quarters
    };
  }, { idb, quarters });
}

async function runEngine(pw, name, base) {
  const engine = pw[name];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-lc-" + name + "-"));
  const opts = { headless: true, viewport: { width: 1440, height: 900 } };
  if (name === "chromium") opts.args = ["--no-sandbox", "--hide-scrollbars", "--enable-precise-memory-info"];
  const report = { browser: name, version: null, modes: {}, errors: [], ok: false };
  let ctx = null;
  try {
    ctx = await engine.launchPersistentContext(dir, opts);
    report.version = await (async () => { try { const b = await engine.launch({ headless: true }); const v = b.version(); await b.close(); return v; } catch (e) { return null; } })();

    for (const mode of MODES) {
      const out = { mode, samples: [], ok: false };
      const page = await ctx.newPage();
      const cdp = name === "chromium" ? await ctx.newCDPSession(page) : null;
      page.on("pageerror", e => report.errors.push(name + ":" + mode + ": " + String(e && e.message || e).split("\n")[0]));
      page.on("console", m => { if (m.type() === "error") report.errors.push(name + ":" + mode + ": console: " + m.text().slice(0, 160)); });
      const wait = () => page.waitForFunction(idb => typeof newGame === "function" && typeof sv === "function" && (!idb || (typeof SB !== "undefined" && SB.ready === true && !SB.busy)), mode === "idb", { timeout: 90000 });
      await page.goto(mode === "idb" ? base + "?storage=idb" : base);
      await wait();
      await page.evaluate(BOOT + GROW(4));
      await page.evaluate(() => { window.__realRender = render; render = function () { }; });
      let reached = await page.evaluate(() => G.n.q);

      for (const target of TARGETS) {
        const t0 = Date.now();
        while (reached < target) {
          const stepN = Math.min(10, target - reached);
          await page.evaluate(GROW(stepN));
          reached = await page.evaluate(() => G.n.q);
        }
        const growMs = Date.now() - t0;
        const s = await sample(page, { idb: mode === "idb", quarters: target });
        s.growMs = growMs;
        // Chromium heap before and after a forced collection: a snapshot, not a peak, but comparable between lengths.
        if (cdp) {
          s.heapBeforeGc = s.heapBytes;
          try { await cdp.send("HeapProfiler.collectGarbage"); } catch (e) { }
          s.heapBytes = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
        }
        // Cold load: a real page reload, then the first slot the menu offers.
        const r0 = Date.now();
        await page.reload();
        await wait();
        // A reload drops the captured renderer; capture it again for the next measurement.
        await page.evaluate(() => { window.__realRender = render; render = function () { }; });
        const cold = await page.evaluate(async ({ idb }) => {
          const b = bestSlot(); if (!b) return { ok: false, error: "no slot after reload" };
          const t = performance.now(); MN.on = 1;
          if (idb) { await mnLoad(b[0], 1); while (SB.busy) await new Promise(r => setTimeout(r, 5)); } else mnLoad(b[0], 1);
          return { ok: true, slot: b[0], quarter: G.n.q, ms: performance.now() - t };
        }, { idb: mode === "idb" });
        s.coldLoadMs = +(Date.now() - r0);
        s.coldLoadSlotMs = cold.ok ? +cold.ms.toFixed(1) : null;
        s.coldLoadOk = cold.ok === true;
        s.coldQuarter = cold.ok ? cold.quarter : null;
        out.samples.push(s);
        console.log("SAMPLE", name, mode, target, JSON.stringify(s));
      }
      out.ok = out.samples.length === TARGETS.length && out.samples.every(s => s.saved && s.loadOk && s.exactAfterLoad && s.coldLoadOk && s.coldQuarter === s.quarters);
      report.modes[mode] = out;
      await page.close();
    }
    report.ok = Object.values(report.modes).every(m => m.ok) && report.errors.length === 0;
  } finally {
    if (ctx) await ctx.close().catch(() => { });
    fs.rmSync(dir, { recursive: true, force: true });
  }
  return report;
}

(async () => {
  const pw = require("playwright");
  const started = new Date();
  const evidence = {
    schema: "republic.save.long-career/1", label: LABEL, at: started.toISOString(),
    tool: "tools/qa/save/long-career.js",
    target: { root: ROOT, ...gitInfo(ROOT), files: { "index.html": digest("index.html"), "src/sim.js": digest("src/sim.js"), "src/save-store.js": digest("src/save-store.js"), "src/save-browser.js": digest("src/save-browser.js"), "src/pack.js": digest("src/pack.js") } },
    runner: { root: RUNNER_ROOT, ...gitInfo(RUNNER_ROOT) },
    playwright: require("playwright/package.json").version, modes: MODES, quarters: TARGETS,
    heap: "Chromium: precise JavaScript heap. Firefox and WebKit: null, with stateBytes and objects recorded instead.",
    engines: [], ok: false
  };
  const { server, url } = await serve(ROOT);
  try {
    for (const name of BROWSERS) {
      console.log("ENGINE", name);
      const r = await runEngine(pw, name, url);
      evidence.engines.push(r);
      console.log("ENGINE DONE", name, r.ok ? "ok" : "FAIL", JSON.stringify(r.modes));
    }
    evidence.ok = evidence.engines.length === BROWSERS.length && evidence.engines.every(e => e.ok);
  } finally {
    server.close();
    evidence.finishedAt = new Date().toISOString();
    evidence.durationMs = Date.now() - started.getTime();
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(evidence, null, 1) + "\n");
    console.log(JSON.stringify({ ok: evidence.ok, file: OUT, target: evidence.target.revision, engines: evidence.engines.map(e => ({ browser: e.browser, version: e.version, ok: e.ok, modes: Object.keys(e.modes), errors: e.errors.length })) }, null, 1));
    if (!evidence.ok) process.exitCode = 1;
  }
})().catch(e => { console.error(e); process.exit(1); });
