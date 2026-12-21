"use strict";
// Run against one or more exact checkouts in order. Each receives the same seeded fixture.
// node tools/qa/gui/desktop-perf.js report.json [gameDirectory ...]
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { newGame } = require("../../../tests/harness");

const root = path.resolve(__dirname, "../../..");
const tabs = ["Legislature", "People", "Elections", "State"];
const viewport = { width: 1440, height: 900 };
const rounds = 20;

function summary(rows, metric) {
  const values = rows.map(row => row[metric]).sort((a, b) => a - b);
  return Object.fromEntries([50, 95].map(p => ["p" + p, +values[Math.ceil(values.length * p / 100) - 1].toFixed(2)]));
}

async function measure(browser, game, fixture) {
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: game, encoding: "utf8" }).trim();
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(pathToFileURL(path.join(game, "index.html")).href);
    const exact = await page.evaluate(raw => loadText(raw) && saveText() === raw, fixture);
    if (!exact) throw Error("Fixture did not restore byte-identically at " + revision);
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
    if (errors.length || rows.some(row => row.decodeFailures)) throw Error(JSON.stringify({ revision, errors, failed: rows.filter(row => row.decodeFailures) }));
    const metrics = Object.fromEntries(tabs.map(tab => {
      const warm = rows.filter(row => row.screen === tab && row.round);
      return [tab, Object.fromEntries(["renderMs", "layoutMs", "imageMs", "frameMs"].map(metric => [metric, summary(warm, metric)]))];
    }));
    return { revision, metrics, rows, errors };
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
  const fixtureHash = require("node:crypto").createHash("sha256").update(fixture).digest("hex");
  const browser = await chromium.launch({ headless: true });
  try {
    const builds = [];
    for (const checkout of games.length ? games : [root]) builds.push(await measure(browser, path.resolve(checkout), fixture));
    const report = { browser: browser.version(), viewport, fixture: { quarter: 8, state: "OH", party: "D", seed: 42, sha256: fixtureHash }, rounds, builds };
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify(builds.map(({ revision, metrics }) => ({ revision, metrics })), null, 2));
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
