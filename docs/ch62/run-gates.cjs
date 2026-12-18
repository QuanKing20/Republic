"use strict";
// CH62 unchanged-gate runner: original production context vs isolated candidate CT context.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const NODE22 = process.env.CH62_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH62_NODE26 || "C:/Program Files/nodejs/node.exe";
const PRELOAD = path.join(ROOT, "docs/ch62/gate-preload.cjs").replace(/\\/g, "/");
const OUT = path.join(ROOT, "docs/ch62/raw/gates"); fs.mkdirSync(OUT, { recursive: true });
const PROV = ["tests/chamber-v7.test.js", "tests/chamber-v8.test.js", "tests/save-gov-integrity.test.js"];
const runs = [];
function baseEnv(ctx) {
  const e = { ...process.env };
  delete e.NODE_OPTIONS; delete e.CH62_ARM; delete e.CH62_NO_PLIB;
  if (ctx === "candidate") { e.NODE_OPTIONS = "--require " + PRELOAD; e.CH62_ARM = "opt"; }
  return e;
}
function run({ id, ctx, runtime, testArgs, expectFail = false, expectReason = null }) {
  const bin = runtime === "node22" ? NODE22 : NODE26;
  const env = baseEnv(ctx);
  const t0 = Date.now();
  const r = spawnSync(bin, ["--test", ...testArgs], { cwd: ROOT, env, encoding: "utf8", timeout: 600000, maxBuffer: 32 * 1024 * 1024 });
  const ms = Date.now() - t0;
  const log = `docs/ch62/raw/gates/${id}.log`;
  fs.writeFileSync(path.join(ROOT, log), (r.stdout || "") + (r.stderr || ""), "utf8");
  const text = (r.stdout || "") + "\n" + (r.stderr || "");
  const passLines = [...text.matchAll(/^# pass (\d+)$/gm)].map(m => +m[1]);
  const failLines = [...text.matchAll(/^# fail (\d+)$/gm)].map(m => +m[1]);
  const plan = [...text.matchAll(/^1\.\.(\d+)$/gm)].map(m => +m[1]);
  const observedFail = r.status !== 0;
  const reasonOk = !expectReason || text.includes(expectReason);
  const pass = expectFail ? (observedFail && reasonOk) : (r.status === 0);
  const entry = { id, ctx, runtime, nodeVersion: runtime === "node22" ? "v22.24.0" : "v26.14.0", command: `node --test ${testArgs.join(" ")}`, env: ctx === "candidate" ? "NODE_OPTIONS=--require docs/ch62/gate-preload.cjs CH62_ARM=opt" : "production (no preload)",
    exit: r.status, ms, expectedFailure: expectFail, expectedReason: expectReason, reasonObserved: expectReason ? reasonOk : null, pass, log, tap: { plan: plan.at(-1) || null, passLines, failLines },
    summary: text.split(/\r?\n/).filter(l => /^(# (tests|pass|fail)|ℹ (tests|pass|fail)|✖|not ok)/.test(l)).slice(0, 20) };
  runs.push(entry);
  fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/gates/progress.log"), `${new Date().toISOString()} ${id} exit=${r.status} pass=${pass} ms=${ms}\n`, { flag: "a" });
  console.log(`${id} exit=${r.status} pass=${pass} ms=${ms}`);
  return entry;
}
fs.writeFileSync(path.join(OUT, "progress.log"), `CH62 gates ${new Date().toISOString()}\n`);
// Original production context (exact #329).
for (const rt of ["node26", "node22"]) {
  run({ id: `original-frozen-${rt}`, ctx: "original", runtime: rt, testArgs: ["tests/career-holdout.test.js"], expectFail: rt === "node22", expectReason: rt === "node22" ? "1 of 5 hold one" : null });
  run({ id: `original-budget-${rt}`, ctx: "original", runtime: rt, testArgs: ["tests/runtime-budget.test.js"] });
  run({ id: `original-provenance-${rt}`, ctx: "original", runtime: rt, testArgs: PROV });
}
// Candidate opt context (unchanged tests, explicit route metadata via preload).
for (const rt of ["node26", "node22"]) {
  run({ id: `candidate-opt-frozen-${rt}`, ctx: "candidate", runtime: rt, testArgs: ["tests/career-holdout.test.js"] });
  run({ id: `candidate-opt-budget-${rt}`, ctx: "candidate", runtime: rt, testArgs: ["tests/runtime-budget.test.js"] });
  run({ id: `candidate-opt-provenance-${rt}`, ctx: "candidate", runtime: rt, testArgs: PROV });
}
const out = { schema: "ch62-gates/1", at: new Date().toISOString(), preflight: "git status / base tree checked by verify-containment", runs,
  summary: { total: runs.length, pass: runs.filter(x => x.pass).length, fail: runs.filter(x => !x.pass).length, failures: runs.filter(x => !x.pass).map(x => x.id),
    originalNode22FrozenFailureVisible: runs.some(x => x.id === "original-frozen-node22" && x.exit !== 0 && x.reasonObserved),
    candidateOptAllPass: runs.filter(x => x.ctx === "candidate").every(x => x.pass) } };
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/gates.json"), JSON.stringify(out, null, 1) + "\n");
console.log("DONE pass=" + out.summary.pass + "/" + out.summary.total + " failures=" + JSON.stringify(out.summary.failures));
if (out.summary.fail) process.exitCode = 1;
