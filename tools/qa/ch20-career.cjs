"use strict";
// CH20 focused career worker. Reads the unmodified harness, player and CH14 adapter.
const fs = require("node:fs"), { hash, gateHashes, candidate, writeJson } = require("./ch20-lib.cjs");
const { rules } = candidate().rules, { create } = candidate().adapter;
const [rule, out] = process.argv.slice(2);
if (!rule || !out) throw Error("usage: node ch20-career.cjs RULE OUT");
if (!rules.includes(rule)) throw Error("bad rule " + rule);
const jobs = [
  { strategy: "cautious", st: "OH", pt: "D", sd: 91733, q: 32 },
  { strategy: "chaos", st: "TX", pt: "R", sd: 104729, q: 32 }
];
const harness = require("../../tests/harness"), load = harness.load;
let game, seed;
harness.load = (...args) => game = create(rule, seed, () => load(...args));
const { one } = require("../career-bench");
const rows = [];
for (const job of jobs) {
  seed = job.sd;
  const t0 = performance.now(), run = one(job), ms = Math.round(performance.now() - t0);
  if (run.crashed || run.errors.length || game.run("G.n.q") !== 32) throw Error("career failed " + rule + "/" + job.sd + " " + JSON.stringify(run.errors));
  const { won, lost, held, wonOffices, lostOffices, cash, elections, first, top } = run.snaps[32];
  const saveText = game.run("saveText()");
  rows.push({ job, ms, held, won, lost, wonOffices, lostOffices, cash, elections, first, top, main: game.run("R"), story: game.run("G.sx.r"), digest: hash(saveText), saveLength: saveText.length, saveText });
  console.error(rule, process.version, job.sd, ms + "ms");
}
writeJson(out, { rule, node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch, gate: gateHashes(), rows });
