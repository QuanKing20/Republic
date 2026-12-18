"use strict";
// Compare only portrait markup generation, in one browser and one seeded game.
// node tools/qa/gui/portrait-render-bench.js <baseline commit> <output JSON>
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

async function main() {
  const [, , baseline, output] = process.argv;
  if (!/^[a-f0-9]{7,40}$/.test(baseline || "") || !output) throw Error("Provide a baseline commit and report path");
  const oldSource = git(["show", baseline + ":src/pface.js"]);
  const oldRenderer = /^function pfImg\([\s\S]*?(?=^\/\/ People)/m.exec(oldSource)?.[0].trim();
  assert.ok(oldRenderer, "the baseline painted renderer is available");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, "index.html")).href);
    const result = await page.evaluate(source => {
      const before = (0, eval)("(" + source + ")");
      newGame({ st: "OH", pt: "D", nm: "Benchmark Fixture", sd: 42, start: "office", se: "comp", ix: -40, pri: ["edu"] });
      ST.pf = 1;
      const people = members("SH").slice(0, 80);
      const assigned = G.pf;
      const results = {};
      for (const [mode, mapping] of [["normal", assigned], ["unassigned", {}]]) {
        G.pf = mapping;
        const saved = saveText();
        const batch = render => people.map(person => render(person, 110, "person-photo"));
        const check = JSON.stringify(batch(before));
        if (people.length !== 80 || JSON.stringify(batch(pfImg)) !== check) throw Error("Portrait output changed");
        const times = { baseline: [], current: [] }, lookups = {};
        const originalPick = pfPick;
        for (const [name, render] of [["baseline", before], ["current", pfImg]]) {
          let calls = 0;
          pfPick = Object.assign(person => { calls++; return originalPick(person); }, { memo: originalPick.memo });
          try { batch(render); } finally { pfPick = originalPick; }
          lookups[name] = calls;
        }
        for (let i = 0; i < 24; i++) {
          for (const [name, render] of i % 2 ? [["current", pfImg], ["baseline", before]] : [["baseline", before], ["current", pfImg]]) {
            const at = performance.now();
            for (let j = 0; j < 5; j++) batch(render);
            if (i >= 4) times[name].push((performance.now() - at) / 5);
          }
        }
        if (saveText() !== saved) throw Error("Portrait generation modified the state");
        const p = (a, x) => [...a].sort((l, r) => l - r)[Math.ceil(a.length * x) - 1];
        results[mode] = { portraits: people.length, lookups, byteIdenticalMarkup: true, exactSave: true,
          timing: Object.fromEntries(Object.entries(times).map(([name, a]) => [name, { n: a.length, p50: p(a, .5), p95: p(a, .95), samples: a }])) };
      }
      return results;
    }, oldRenderer);
    assert.deepEqual(errors, []);
    const out = { baseline: git(["rev-parse", baseline]), checkout: git(["rev-parse", "HEAD"]),
      currentPortraitBlob: git(["hash-object", "--path=src/pface.js", "src/pface.js"]), seed: 42, browser: browser.version(), result };
    fs.writeFileSync(output, JSON.stringify(out, null, 2) + "\n");
    for (const [mode, row] of Object.entries(result)) console.log(mode, row.lookups, "ms p50/p95",
      ...Object.entries(row.timing).map(([name, m]) => name + "=" + m.p50.toFixed(2) + "/" + m.p95.toFixed(2)));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
