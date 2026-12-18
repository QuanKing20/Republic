"use strict";
// CH46 frozen holdout panel: runs the exact five careers from tests/career-holdout.test.js through the unchanged career-bench one().
// Usage: <node> docs/ch46/run-panel.cjs <output.json>
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), crypto = require("node:crypto");
const { one } = require("../../tools/career-bench.js");
const ROOT = path.resolve(__dirname, "../..");
const JOBS = [
  { strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 64 },
  { strategy: "chaos", st: "TX", pt: "R", sd: 302, q: 64 },
  { strategy: "idle", st: "NE", pt: "D", sd: 303, q: 64 },
  { strategy: "statesman", st: "KY", pt: "R", sd: 304, q: 64 },
  { strategy: "grassroots", st: "VT", pt: "D", sd: 305, q: 64 },
];
const out = process.argv[2];
if (!out) throw Error("Supply output path");
const src = fs.readFileSync(path.join(ROOT, "tests/career-holdout.test.js"), "utf8");
if (!src.includes('{ strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 64 }')) throw Error("Frozen JOBS source changed");
const startedAt = new Date().toISOString();
const runs = JOBS.map(job => {
  const r = one(job);
  return { job: r.job, ms: r.ms, crashed: r.crashed, errors: r.errors, snaps: r.snaps, races: r.races, roundTrip: r.roundTrip };
});
const snap = r => r.snaps[64];
const holding = runs.filter(r => snap(r) && snap(r).held === 1).length;
const won = runs.reduce((a, r) => a + (snap(r) ? snap(r).won : 0), 0);
const bad = runs.filter(r => r.crashed || !r.snaps || !r.snaps[64]).length;
const report = {
  schema: "republic-ch46-panel/1",
  startedAt, finishedAt: new Date().toISOString(),
  runtime: {
    node: process.version, v8: process.versions.v8, execPath: process.execPath,
    platform: process.platform, arch: process.arch, os: `${os.type()} ${os.release()}`,
    cpus: os.cpus().length, cpu: (os.cpus()[0] || {}).model,
  },
  source: { head: (() => { try { return require("node:child_process").execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch { return "not-a-git-worktree"; } })(), testSha256: crypto.createHash("sha256").update(src).digest("hex") },
  jobs: JOBS,
  gate: {
    bad, holding, won,
    holdingPass: holding >= 2,
    wonPass: won >= 2,
    otherInvariantsPass: runs.every(r => { const s = snap(r); return s && r.errors.length === 0 && s.held <= 1 && s.cash >= 0 && s.won + s.lost === s.elections && s.age > 0 && s.age < 95 && s.funnel && Object.keys(s.funnel).length; }),
  },
  summary: runs.map(r => ({
    who: `${r.job.strategy}/${r.job.st}/${r.job.pt}/${r.job.sd}`, ms: r.ms, crashed: r.crashed, errors: r.errors.length,
    ...Object.fromEntries(["held", "won", "lost", "elections", "age", "cash", "top", "topName", "now", "first", "wonOffices", "lostOffices", "errors", "store", "bills"].map(k => [k, snap(r) ? snap(r)[k] : null])),
  })),
  runs,
};
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report.summary.map(s => ({ who: s.who, held: s.held, won: s.won, lost: s.lost, first: s.first, age: s.age, cash: s.cash, errors: s.errors })), null, 1));
console.log(JSON.stringify(report.gate));
