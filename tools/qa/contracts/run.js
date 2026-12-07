"use strict";
// One command for the contract laboratory (issue #53); qa.js delegates `qa.js contracts ...` here.
//   node tools/qa/contracts/run.js [--root DIR] [--out DIR] [--grep TEXT] [--mutants] [--only id,id] [--reproduce-pr52 DIR] [--update-visual] [--allow-red ids] [--require-visual] [--seed N] [--runs N]
// Default: run every contract against the game in --root (this checkout), write out/ledger.json + REPORT.md, then apply the gate. --mutants adds the mutation proof (the contracts must
// notice every injected defect). --reproduce-pr52 runs the portrait-regression reproduction against a checkout of the old defective revision. --update-visual is the ONLY way a
// screenshot baseline is written, and it is never used by CI. The exit code is the gate verdict: a missing browser, report or asset fails, it never passes quietly.
const { spawnSync } = require("child_process"), fs = require("fs"), path = require("path"), G = require("./gate"), R = require("./report");
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf(k); return i >= 0 && a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : d; }, has = k => a.includes(k);
const ROOT = path.resolve(arg("--root", path.join(__dirname, "..", "..", ".."))), OUT = path.resolve(arg("--out", path.join(__dirname, "out"))), CONFIG = path.join(__dirname, "playwright.config.js");

function preflight() {
  const miss = [];
  if (!fs.existsSync(path.join(ROOT, "index.html"))) miss.push(`no index.html in ${ROOT}`);
  let pw = null; try { pw = require("playwright/test"); } catch (e) { miss.push("Playwright is not installed (npm install --no-save playwright fast-check@4)"); }
  try { require("fast-check"); } catch (e) { miss.push("fast-check is not installed (npm install --no-save fast-check@4)"); }
  if (pw) { try { const p = require("playwright").chromium.executablePath(); if (!fs.existsSync(p)) miss.push("the Chromium browser is not installed (npx playwright install chromium)"); } catch (e) { miss.push("Chromium could not be located: " + e.message); } }
  return miss;
}
function pw(extra, env) { return spawnSync("npx", ["playwright", "test", "-c", CONFIG, ...extra], { stdio: "inherit", env: { ...process.env, REPUBLIC_ROOT: ROOT, QA_OUT: OUT, ...(arg("--seed") ? { QA_SEED: arg("--seed") } : {}), ...(arg("--runs") ? { QA_RUNS: arg("--runs") } : {}), ...env } }); }

const miss = preflight(); if (miss.length) { console.log("CONTRACT GATE: FAIL\n" + miss.map(m => "  x mandatory browser verification cannot run: " + m).join("\n")); process.exit(3); }
if (has("--inventory")) { const r = spawnSync(process.execPath, [path.join(__dirname, "inventory.js"), "--root", ROOT, "--out", OUT, ...(arg("--start") ? ["--start", arg("--start")] : [])], { stdio: "inherit" }); process.exit(r.status === null ? 1 : r.status); } // whole-game control inventory: observations with denominators, not a gate
fs.rmSync(path.join(OUT, "ledger.json"), { force: true });
if (has("--reproduce-pr52")) {
  const old = path.resolve(arg("--reproduce-pr52", "")); if (!fs.existsSync(path.join(old, "index.html"))) { console.error("--reproduce-pr52 needs the checkout of the defective revision"); process.exit(2); }
  const r = spawnSync("npx", ["playwright", "test", "-c", CONFIG], { stdio: "inherit", env: { ...process.env, REPUBLIC_ROOT: old, QA_OUT: path.join(OUT, "repro"), QA_REPRO: "1" } });
  const l = G.load(path.join(OUT, "repro", "ledger.json")); console.log(l ? `reproduction: ${l.failed} of ${l.total} contracts caught the defect (expected: at least one)` : "reproduction wrote no ledger"); process.exit(l && l.failed > 0 ? 0 : 1);
}
const extra = ["--trace", "retain-on-failure"]; if (arg("--grep")) extra.push("--grep", arg("--grep")); if (has("--update-visual")) extra.push("--update-snapshots"), console.log("updating visual baselines: review the changed files before committing them");
const r = pw(extra, has("--update-visual") ? { QA_UPDATE_VISUAL: "1" } : {});
const ledger = G.load(path.join(OUT, "ledger.json"));
if (has("--mutants")) { const m = spawnSync("node", [path.join(__dirname, "mutation-proof.js"), "--root", ROOT, "--out", path.join(OUT, "mutation"), ...(arg("--only") ? ["--only", arg("--only")] : [])], { stdio: "inherit", env: process.env }); if (m.status === 2) console.log("mutation proof could not run"); }
const mutation = G.load(path.join(OUT, "mutation", "mutation.json"));
if (ledger) fs.writeFileSync(path.join(OUT, "REPORT.md"), R.build(ledger, mutation, { allowRed: (arg("--allow-red", "") || "").split(",").filter(Boolean) }));
const v = G.evaluate(ledger, { baselines: has("--require-visual") ? require("./lib/baselines").status() : null, mutation, requireMutation: has("--mutants"), requireVisual: has("--require-visual"), allowRed: (arg("--allow-red", "") || "").split(",").filter(Boolean) });
console.log("\n" + G.format(v) + (ledger ? `\nreport: ${path.join(OUT, "REPORT.md")}` : "")); process.exit(v.pass ? 0 : 1);
