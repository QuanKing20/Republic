"use strict";
// Mutation proof (issue #53): the contracts are only worth anything if they fail when the game is wrong. This runs the contract suite on the unmodified game and then once per
// injected defect (lib/mutants.js). A mutant is KILLED when a contract that was green on the unmodified game turns red. A mutant that survives, or that no longer applies to the
// source (BROKEN), makes the proof fail; nothing is skipped silently.
//   node tools/qa/contracts/mutation-proof.js [--root DIR] [--only id,id] [--out DIR]
const { spawnSync } = require("child_process"), fs = require("fs"), path = require("path"), { MUTANTS, applies } = require("./lib/mutants");
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const ROOT = path.resolve(arg("--root", process.env.REPUBLIC_ROOT || path.join(__dirname, "..", "..", "..")));
const OUT = path.resolve(arg("--out", path.join(__dirname, "out", "mutation"))), only = arg("--only", "") ? arg("--only").split(",") : Object.keys(MUTANTS);
const CONFIG = path.join(__dirname, "playwright.config.js");
function run(label, env, extra = []) {
  const out = path.join(OUT, label); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const r = spawnSync("npx", ["playwright", "test", "-c", CONFIG, "--trace", "off", ...extra], { env: { ...process.env, REPUBLIC_ROOT: ROOT, QA_OUT: out, QA_MUTANT: "", QA_RUNS: process.env.QA_RUNS || "8", ...env }, encoding: "utf8", maxBuffer: 1 << 26 });
  const f = path.join(out, "ledger.json"); if (!fs.existsSync(f)) return { error: "no ledger written: " + (r.stderr || r.stdout || "").slice(-400) };
  const d = JSON.parse(fs.readFileSync(f, "utf8")); return { rows: d.rows, failed: d.rows.filter(x => x.status === "failed").map(x => x.id), total: d.total };
}
console.log(`mutation proof on ${ROOT}`);
const base = run("_baseline", {}); if (base.error) { console.error(base.error); process.exit(2); }
console.log(`  unmodified game: ${base.total} contracts, red already: ${base.failed.join(", ") || "none"}`);
const results = [];
for (const id of only) {
  const ap = applies(id, ROOT); if (!ap.ok) { results.push({ id, status: "BROKEN", why: MUTANTS[id].why, detail: ap.error }); console.log(`  ${id}: BROKEN (${ap.error})`); continue; }
  // contracts that are already red on the unmodified game cannot prove anything, so they are left out; the first contract that turns red proves the kill
  const r = run(id, { QA_MUTANT: id }, ["--max-failures=1", ...(base.failed.length ? ["--grep-invert", "\\[(" + base.failed.join("|") + ")\\]"] : [])]); if (r.error) { results.push({ id, status: "ERROR", detail: r.error }); console.log(`  ${id}: ERROR`); continue; }
  const killed = r.failed.filter(x => !base.failed.includes(x)); results.push({ id, status: killed.length ? "KILLED" : "SURVIVED", why: MUTANTS[id].why, killedBy: killed, evidence: path.relative(OUT, path.join(OUT, id)) });
  console.log(`  ${id}: ${killed.length ? "killed by " + killed.join(", ") : "SURVIVED"}`);
}
const doc = { schema: 1, when: new Date().toISOString(), root: ROOT, baselineRed: base.failed, total: results.length, killed: results.filter(r => r.status === "KILLED").length, results };
fs.writeFileSync(path.join(OUT, "mutation.json"), JSON.stringify(doc, null, 1));
console.log(`killed ${doc.killed} of ${doc.total}`); process.exit(doc.killed === doc.total ? 0 : 1);
