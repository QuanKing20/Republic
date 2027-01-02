"use strict";
// CH43 expanded P1 interaction benchmark: source-identified packages, three fresh-page runs per build,
// real screens under the foundation/national A preview, and four real click-to-visible actions.
// Usage: node tools/qa/ch43/perf-panel.js docs/chamber-v83/perf-panel.json [V82 Game dir] [V83 Game dir]
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { newGame } = require("../../../tests/harness");
const root = path.resolve(__dirname, "../../..");
const viewport = { width: 1440, height: 900 };
const screens = ["Office", "State", "Economy", "Energy", "Justice", "History", "People", "Legislature"];
const runs = 3, rounds = 10, actionRounds = 6;
const sha = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
function summary(rows, metric) {
  const v = rows.map(r => r[metric]).filter(x => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return { p50: null, p95: null };
  return { p50: +v[Math.ceil(v.length * .5) - 1].toFixed(2), p95: +v[Math.ceil(v.length * .95) - 1].toFixed(2) };
}
function gitHead(dir) { try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } }
function identity(game) {
  const dir = path.resolve(game), pkgRoot = path.basename(dir) === "Game" ? path.dirname(dir) : null;
  const readJson = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
  const manifest = pkgRoot ? readJson(path.join(pkgRoot, "MANIFEST.json")) : null;
  const sources = pkgRoot ? readJson(path.join(pkgRoot, "SOURCES.json")) : null;
  const files = {};
  for (const rel of ["index.html", "src/natview.js", "src/natview.css", "src/lg-floor.css", "src/chamber-foundation.css", "src/chamber-office-national.css", "src/chamber-office-national.js", "src/chamber-v83-charts.css", "src/chamber-v83-charts.js"]) {
    const base = pkgRoot ? path.join(pkgRoot, "Game", rel) : path.join(dir, rel);
    files[rel] = fs.existsSync(base) ? sha(base) : null;
  }
  return {
    kind: pkgRoot ? "package" : "source-checkout",
    packageRoot: pkgRoot ? path.relative(root, pkgRoot).replace(/\\/g, "/") : null,
    packageName: sources ? sources.name : null,
    sourcesSchema: sources ? sources.schema : null,
    sourcesSha256: pkgRoot && fs.existsSync(path.join(pkgRoot, "SOURCES.json")) ? sha(path.join(pkgRoot, "SOURCES.json")) : null,
    manifestSchema: manifest ? manifest.schema : null,
    manifestRevision: manifest ? manifest.revision : null,
    manifestSha256: pkgRoot && fs.existsSync(path.join(pkgRoot, "MANIFEST.json")) ? sha(path.join(pkgRoot, "MANIFEST.json")) : null,
    v82Head: sources && sources.v82Predecessor ? sources.v82Predecessor.head : null,
    v83OverlayPresent: files["src/chamber-v83-charts.css"] !== null && files["src/chamber-v83-charts.js"] !== null,
    v83OverlaySha256: { css: files["src/chamber-v83-charts.css"], js: files["src/chamber-v83-charts.js"] },
    sourceWorktreeHead: gitHead(root),
    files
  };
}
const screenFixture = () => {
  const game = newGame("OH", "D", 42);
  game.run("render=function(){};for(let i=0;i<8;i++)tick(1);if(G.en)G.en.seen=1");
  return game.saveText ? game.saveText() : game.run("saveText()");
};
async function oneRun(browser, game, fixture, runIndex) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage(); const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  try {
    await page.goto(pathToFileURL(path.join(game, "index.html")).href);
    const exact = await page.evaluate(raw => loadText(raw) && saveText() === raw, fixture);
    if (!exact) throw Error("Fixture did not restore byte-identically at " + game);
    await page.evaluate(() => { MN.on = 0; G.intro = 0; G.mm = []; Preview.theme = "foundation"; Preview.national = "A"; render(); });
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    const srows = await page.evaluate(async ({ screens, rounds }) => {
      const raf = () => new Promise(r => requestAnimationFrame(r));
      const out = [];
      for (let i = 0; i <= rounds; i++) {
        for (const screen of [...screens.slice(i % screens.length), ...screens.slice(0, i % screens.length)]) {
          window.scrollTo(0, 0);
          tab = screen; PRO = null;
          if (screen === "History") HSUB = "world";
          if (screen === "Energy") ENSUB = "st";
          if (screen === "State") { SSEL = G.home; }
          const start = performance.now(); render(); const rendered = performance.now();
          const visible = [...document.querySelectorAll("main.view img")].filter(img => { const r = img.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; });
          const layout = performance.now();
          const decodes = visible.map(img => img.decode().then(() => true, () => false));
          let timer; let decoded;
          try { decoded = await Promise.race([Promise.all(decodes), new Promise((_, rej) => { timer = setTimeout(() => rej(Error("images did not settle")), 5000); })]); } finally { clearTimeout(timer); }
          const imageReady = performance.now(); await raf(); await raf();
          out.push({ screen, round: i, renderMs: rendered - start, layoutMs: layout - rendered, imageMs: imageReady - layout, frameMs: performance.now() - start, nodes: document.querySelectorAll("main.view *").length, visibleImages: visible.length, decodeFailures: decoded.filter(ok => !ok).length });
        }
      }
      return out;
    }, { screens, rounds });
    const arows = await page.evaluate(async ({ actionRounds }) => {
      const raf = () => new Promise(r => requestAnimationFrame(r));
      const acts = [
        { id: "office-open-press", prep: () => { tab = "Office"; PRO = null; }, run: () => { const b = [...document.querySelectorAll("main.view .office-press button")].find(x => /Open press/.test(x.textContent)); if (!b) throw Error("Open press action missing"); b.click(); }, visible: () => tab === "News" && !!document.querySelector("main.view") && document.querySelector("main.view").innerText.trim().length > 40 },
        { id: "state-select-rank", prep: () => { tab = "State"; SSEL = G.home; PRO = null; }, run: () => { const b = [...document.querySelectorAll(".nv-rk")].find(x => !x.classList.contains("on")); if (!b) throw Error("rank button missing"); b.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, visible: () => !!document.querySelector(".nv-rk.on") },
        { id: "energy-nation-tab", prep: () => { tab = "Energy"; ENSUB = "st"; PRO = null; }, run: () => { const b = [...document.querySelectorAll(".nv-energy button")].find(x => x.textContent.trim() === "The nation"); if (!b) throw Error("Energy nation tab missing"); b.click(); }, visible: () => ENSUB === "map" },
        { id: "history-open-event", prep: () => { tab = "History"; HSUB = "world"; NVEV = 0; PRO = null; }, run: () => { const b = document.querySelector(".nv-ev"); if (!b) throw Error("timeline event missing"); b.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, visible: () => !!document.querySelector(".nv-ev.on") && !!document.querySelector(".nv-evc") }
      ];
      const out = [];
      for (const act of acts) for (let i = 0; i <= actionRounds; i++) {
        act.prep(); render(); await raf(); await raf();
        const start = performance.now(); act.run(); const clicked = performance.now();
        await raf(); await raf(); const visible = performance.now();
        out.push({ action: act.id, round: i, clickMs: clicked - start, visibleMs: visible - start, visible: !!act.visible() });
      }
      return out;
    }, { actionRounds });
    const screenMetrics = Object.fromEntries(screens.map(s => {
      const warm = srows.filter(r => r.screen === s && r.round > 0);
      return [s, Object.fromEntries(["renderMs", "layoutMs", "imageMs", "frameMs"].map(m => [m, summary(warm, m)]))];
    }));
    const actionMetrics = Object.fromEntries([...new Set(arows.map(r => r.action))].map(a => {
      const warm = arows.filter(r => r.action === a && r.round > 0);
      return [a, { clickMs: summary(warm, "clickMs").p50, visibleMs: summary(warm, "visibleMs"), allVisible: warm.every(r => r.visible) }];
    }));
    return { run: runIndex + 1, screenMetrics, actionMetrics, screenRows: srows, actionRows: arows, errors };
  } finally { await ctx.close(); }
}
async function main() {
  const [, , output, ...games] = process.argv;
  if (!output) throw Error("Supply output path");
  const fixture = screenFixture();
  const browser = await chromium.launch({ headless: true });
  try {
    const builds = [];
    for (const g of (games.length ? games : ["dist/ChamberV83/Game"])) {
      const game = path.resolve(g), info = identity(game);
      const runResults = [];
      for (let r = 0; r < runs; r++) runResults.push(await oneRun(browser, game, fixture, r));
      const allS = runResults.flatMap(x => x.screenRows), allA = runResults.flatMap(x => x.actionRows);
      const aggregate = {
        screenMetrics: Object.fromEntries(screens.map(s => {
          const warm = allS.filter(r => r.screen === s && r.round > 0);
          return [s, Object.fromEntries(["renderMs", "layoutMs", "imageMs", "frameMs"].map(m => [m, summary(warm, m)]))];
        })),
        actionMetrics: Object.fromEntries([...new Set(allA.map(r => r.action))].map(a => {
          const warm = allA.filter(r => r.action === a && r.round > 0);
          return [a, { clickMs: summary(warm, "clickMs").p50, visibleMs: summary(warm, "visibleMs"), allVisible: warm.every(r => r.visible), samples: warm.length }];
        })),
        decodeFailures: allS.reduce((n, r) => n + r.decodeFailures, 0),
        errors: runResults.flatMap(x => x.errors)
      };
      const id = crypto.createHash("sha256").update(JSON.stringify({ name: info.packageName, schema: info.sourcesSchema, sources: info.sourcesSha256, manifest: info.manifestSha256, files: info.files })).digest("hex");
      builds.push({ identity: info, identityHash: id, runs: runResults.map(({ screenRows, actionRows, ...rest }) => rest), aggregate });
    }
    const ids = builds.map(b => b.identityHash);
    if (new Set(ids).size !== ids.length) throw Error("Two builds share an identity: " + JSON.stringify(builds.map(b => b.identity)));
    const report = { schema: "federalis-ch43-perf-panel/1", browser: browser.version(), viewport, fixture: { state: "OH", party: "D", seed: 42, ticks: 8, sha256: crypto.createHash("sha256").update(fixture).digest("hex") }, preview: { theme: "foundation", national: "A" }, screens, runs, rounds, actionRounds, builds, notes: ["Screens are rendered on fresh pages with animations and transitions disabled; renderMs is the synchronous render() call, frameMs includes two animation frames.", "Each action is reset by re-rendering its source screen; visibleMs is two animation frames after the click, and allVisible confirms the expected post-click screen state.", "Author-collected on one Windows machine; no cross-machine comparison is implied."] };
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify(builds.map(b => ({ identity: b.identity.packageName, schema: b.identity.sourcesSchema, manifest: b.identity.manifestRevision, hash: b.identityHash, css: b.identity.v83OverlaySha256.css, js: b.identity.v83OverlaySha256.js, screens: Object.fromEntries(Object.entries(b.aggregate.screenMetrics).map(([k, v]) => [k, v.frameMs.p50])), actions: b.aggregate.actionMetrics, decodeFailures: b.aggregate.decodeFailures, errors: b.aggregate.errors.length })), null, 2));
    if (builds.some(b => b.aggregate.decodeFailures || b.aggregate.errors.length || Object.values(b.aggregate.actionMetrics).some(a => !a.allVisible))) process.exitCode = 1;
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e.stack || e); process.exit(1); });
