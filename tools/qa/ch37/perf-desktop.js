"use strict";
// CH37 performance harness: same seeded fixture and render/frame metrics as tools/qa/gui/desktop-perf.js, plus
// (1) explicit source/overlay/package identity for every build (fixing CH29's repeated revision) and
// (2) real click-to-visible (action) latency on an Office action control.
// Run against one or more exact package/checkout directories in order:
//   node tools/qa/ch37/perf-desktop.js report.json [gameDirectory ...]
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { newGame } = require("../../../tests/harness");

const root = path.resolve(__dirname, "../../..");
const tabs = ["Legislature", "People", "Elections", "State"];
const viewport = { width: 1440, height: 900 };
const rounds = 20;
const actionRounds = 12;

function summary(rows, metric) {
  const values = rows.map(row => row[metric]).sort((a, b) => a - b);
  return Object.fromEntries([50, 95].map(p => ["p" + p, +values[Math.ceil(values.length * p / 100) - 1].toFixed(2)]));
}
const sha = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
function gitHead(dir) {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; }
}
function identity(game) {
  const dir = path.resolve(game);
  const pkgRoot = path.basename(dir) === "Game" ? path.dirname(dir) : null;
  const readJson = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
  const manifest = pkgRoot ? readJson(path.join(pkgRoot, "MANIFEST.json")) : null;
  const sources = pkgRoot ? readJson(path.join(pkgRoot, "SOURCES.json")) : null;
  const files = {};
  const add = (label, rel) => {
    const base = pkgRoot ? path.join(pkgRoot, "Game", rel) : path.join(dir, rel);
    files[label] = fs.existsSync(base) ? sha(base) : null;
  };
  add("index.html", "index.html");
  add("src/lg-floor.css", "src/lg-floor.css");
  add("src/screens.js", "src/screens.js");
  add("src/natview.js", "src/natview.js");
  add("src/chamber-foundation.css", "src/chamber-foundation.css");
  add("overlay/chamber-office-national.css", "src/chamber-office-national.css");
  add("overlay/chamber-office-national.js", "src/chamber-office-national.js");
  const sourceHead = gitHead(root);
  return {
    kind: pkgRoot ? "package" : "source-checkout",
    packageRoot: pkgRoot ? path.relative(root, pkgRoot).replace(/\\/g, "/") : null,
    packageName: sources ? sources.name : null,
    sourcesSchema: sources ? sources.schema : null,
    manifestSchema: manifest ? manifest.schema : null,
    manifestRevision: manifest ? manifest.revision : null,
    sourceWorktreeHead: sourceHead,
    sourceRevisionLabel: manifest ? manifest.revision : sourceHead,
    overlayPresent: files["overlay/chamber-office-national.css"] !== null && files["overlay/chamber-office-national.js"] !== null,
    files,
  };
}

async function measure(browser, game, fixture) {
  const info = identity(game);
  const id = crypto.createHash("sha256").update(JSON.stringify({ manifest: info.manifestRevision, schema: info.manifestSchema, files: info.files })).digest("hex");
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(pathToFileURL(path.join(game, "index.html")).href);
    const exact = await page.evaluate(raw => loadText(raw) && saveText() === raw, fixture);
    if (!exact) throw Error("Fixture did not restore byte-identically at " + game);
    await page.evaluate(() => { MN.on = 0; G.intro = 0; G.mm = []; render(); });
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    const rows = await page.evaluate(async ({ tabs, rounds }) => {
      const raf = () => new Promise(resolve => requestAnimationFrame(resolve));
      const out = [];
      for (let i = 0; i <= rounds; i++) {
        for (const screen of [...tabs.slice(i % tabs.length), ...tabs.slice(0, i % tabs.length)]) {
          window.scrollTo(0, 0);
          tab = screen;
          const start = performance.now();
          render();
          const rendered = performance.now();
          const visible = [...document.querySelectorAll("main.view img")].filter(img => {
            const r = img.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0;
          });
          const layout = performance.now();
          const decodes = visible.map(img => img.decode().then(() => true, () => false));
          let timer;
          let decoded;
          try {
            decoded = await Promise.race([Promise.all(decodes), new Promise((_, reject) => {
              timer = setTimeout(() => reject(Error("Visible images did not settle")), 5000);
            })]);
          } finally {
            clearTimeout(timer);
          }
          const imageReady = performance.now();
          await raf();
          await raf();
          out.push({ screen, round: i, renderMs: rendered - start, layoutMs: layout - rendered,
            imageMs: imageReady - layout, frameMs: performance.now() - start,
            visibleImages: visible.length, decodeFailures: decoded.filter(ok => !ok).length,
            nodes: document.querySelectorAll("main.view *").length });
        }
      }
      return out;
    }, { tabs, rounds });
    // Real action-to-visible latency: click the Office "Open press" action, measure to the second animation frame.
    const actionRows = await page.evaluate(async rounds => {
      const raf = () => new Promise(resolve => requestAnimationFrame(resolve));
      const out = [];
      for (let i = 0; i <= rounds; i++) {
        tab = "Office"; render();
        await raf(); await raf();
        const btn = [...document.querySelectorAll("main.view .office-press button")].find(b => /Open press/.test(b.textContent));
        if (!btn) throw Error("Office Open press action not found");
        const start = performance.now();
        btn.click();
        const switched = performance.now();
        await raf(); await raf();
        const visible = performance.now();
        const onNews = tab === "News" && !!document.querySelector("main.view .press-lead-title, main.view .press-lead, main.view [data-screen='News']");
        out.push({ round: i, clickMs: switched - start, visibleMs: visible - start, switchedTab: tab, newsVisible: !!onNews });
      }
      return out;
    }, actionRounds);
    if (errors.length || rows.some(row => row.decodeFailures)) throw Error(JSON.stringify({ info, errors, failed: rows.filter(row => row.decodeFailures) }));
    const metrics = Object.fromEntries(tabs.map(tab => {
      const warm = rows.filter(row => row.screen === tab && row.round);
      return [tab, Object.fromEntries(["renderMs", "layoutMs", "imageMs", "frameMs"].map(metric => [metric, summary(warm, metric)]))];
    }));
    const warmAction = actionRows.filter(row => row.round > 0);
    const action = {
      action: "Office: Open press button",
      rounds: actionRounds,
      p50Ms: summary(warmAction, "visibleMs").p50,
      p95Ms: summary(warmAction, "visibleMs").p95,
      clickDispatchMs: summary(warmAction, "clickMs"),
      allSwitchedToNews: warmAction.every(row => row.switchedTab === "News" && row.newsVisible),
      rows: actionRows,
    };
    return { identity: info, identityHash: id, metrics, action, rows, errors };
  } finally {
    await context.close();
  }
}

async function main() {
  const [, , output, ...games] = process.argv;
  if (!output) throw Error("Supply a report destination");
  const game = newGame("OH", "D", 42);
  game.run("render=function(){};for(let i=0;i<8;i++)tick(1);if(G.en)G.en.seen=1");
  const fixture = game.run("saveText()");
  const fixtureHash = crypto.createHash("sha256").update(fixture).digest("hex");
  const browser = await chromium.launch({ headless: true });
  try {
    const builds = [];
    for (const checkout of games.length ? games : [root]) builds.push(await measure(browser, path.resolve(checkout), fixture));
    const ids = builds.map(build => build.identityHash);
    if (new Set(ids).size !== ids.length) throw Error("Two builds share the same identity: " + JSON.stringify(builds.map(build => build.identity)));
    const report = { schema: "republic-ch37-perf-desktop/1", browser: browser.version(), viewport, fixture: { quarter: 8, state: "OH", party: "D", seed: 42, sha256: fixtureHash }, rounds, actionRounds, builds };
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify(builds.map(({ identity, identityHash, metrics, action }) => ({ identityHash, package: identity.packageRoot, schema: identity.manifestSchema, manifestRevision: identity.manifestRevision, overlay: identity.overlayPresent, action: { p50Ms: action.p50Ms, p95Ms: action.p95Ms, allSwitchedToNews: action.allSwitchedToNews }, metrics })), null, 2));
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
