"use strict";
const fs = require("node:fs"), crypto = require("node:crypto"), path = require("node:path");
const out = process.argv[2];
if (!out) throw Error("usage: node tools/qa/ch23/career.cjs OUT");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const rules = require("./rules.cjs"), adapter = require("./adapter.cjs");
const jobs = [
  { strategy: "cautious", st: "OH", pt: "D", sd: 91733, q: 32 },
  { strategy: "chaos", st: "TX", pt: "R", sd: 104729, q: 32 }
];
const harness = require("../../../tests/harness"), load = harness.load;
let game, seed;
harness.load = (...args) => game = adapter.create("portable", seed, () => load(...args));
const { one } = require("../../career-bench");
const rows = [];
for (const job of jobs) {
  seed = job.sd;
  const t0 = performance.now(), run = one(job), ms = Math.round(performance.now() - t0);
  if (run.crashed || run.errors.length || game.run("G.n.q") !== 32) throw Error("career failed " + job.sd + " " + JSON.stringify(run.errors));
  const { won, lost, held, wonOffices, lostOffices, cash, elections, first, top } = run.snaps[32];
  const saveText = game.run("saveText()");
  rows.push({ job, ms, held, won, lost, wonOffices, lostOffices, cash, elections, first, top, main: game.run("R"), story: game.run("G.sx.r"), digest: hash(saveText), saveLength: saveText.length, saveText });
  console.error("ch23-portable", process.version, job.sd, ms + "ms");
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  rule: "portable/2", node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
  inventory: { powFiles: Object.keys(adapter.EXPECT_POW).length, powSites: adapter.EXPECT_TOTAL_POW, expFiles: Object.keys(adapter.EXPECT_EXP).length, expSites: adapter.EXPECT_TOTAL_EXP },
  rows
}, null, 1) + "\n");
console.log("career", process.version, rows.map(r => r.digest.slice(0, 12)).join(","));
