"use strict";
// CH62 inherited holdout diagnostic: run the exact five unchanged tests/career-holdout.test.js jobs
// with production #329 harness and report per-job outcomes. Does not edit tests or production.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const { one } = require(path.join(ROOT, "tools/career-bench.js"));
const JOBS = [
  { strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 64 },
  { strategy: "chaos", st: "TX", pt: "R", sd: 302, q: 64 },
  { strategy: "idle", st: "NE", pt: "D", sd: 303, q: 64 },
  { strategy: "statesman", st: "KY", pt: "R", sd: 304, q: 64 },
  { strategy: "grassroots", st: "VT", pt: "D", sd: 305, q: 64 }
];
const out = { schema: "ch62-holdout-diag/1", at: new Date().toISOString(), runtime: process.version, v8: process.versions.v8, jobs: [] };
let holding = 0, won = 0;
for (const job of JOBS) {
  const r = one(job); const s = r.snaps[64];
  const row = { id: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, strategy: job.strategy, held: s.held, won: s.won, lost: s.lost, elections: s.elections,
    topName: s.topName, off: null, errors: r.errors.length, crashed: r.crashed, first: s.first, wonOffices: s.wonOffices, lostOffices: s.lostOffices,
    cash: s.cash, age: s.age };
  if (s.held === 1) holding++; won += s.won;
  out.jobs.push(row);
}
out.holding = holding;
out.wonTotal = won;
out.gateExpectation = { heldAtLeast2: holding >= 2, wonAtLeast2: won >= 2 };
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
