"use strict";
// Sequential balanced trial orchestrator for CH35. QA only.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { root } = require("../../tools/qa/ch20-lib.cjs");
const [nodeExe, outDir, refDir, trialsArg, ...jobArgs] = process.argv.slice(2);
assert(nodeExe && outDir && refDir, "usage: batch.cjs <nodeExe> <outDir> <refDir> <4|2> [job indices...]");
const trials = Number(trialsArg);
assert(trials === 4 || trials === 2, "trials must be 4 or 2");
const jobIndices = jobArgs.length ? jobArgs.map(Number) : [0, 1, 2, 3, 4, 5, 6, 7];
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(refDir, { recursive: true });
const order = i => trials === 4 ? (i % 2 ? ["B", "A", "A", "B"] : ["A", "B", "B", "A"]) : (i % 2 ? ["B", "A"] : ["A", "B"]);
const started = Date.now();
const log = [];
for (const i of jobIndices) {
  for (const [j, arm] of order(i).entries()) {
    const t0 = Date.now();
    const stdout = execFileSync(nodeExe, [path.join(__dirname, "run.cjs"), "trial", String(i), arm, outDir, refDir], {
      cwd: root, encoding: "utf8", timeout: 600000, stdio: ["ignore", "pipe", "pipe"]
    });
    const line = `job=${i} trial=${j} arm=${arm} sec=${((Date.now() - t0) / 1000).toFixed(1)} ${stdout.trim()}`;
    console.log(line);
    log.push(line);
  }
}
fs.writeFileSync(path.join(outDir, "_batch.json"), JSON.stringify({
  nodeExe, nodeVersion: execFileSync(nodeExe, ["--version"], { encoding: "utf8" }).trim(),
  trials, jobIndices, elapsedSec: ((Date.now() - started) / 1000).toFixed(1),
  outDir, refDir, finishedAt: new Date().toISOString(), log
}, null, 1) + "\n");
