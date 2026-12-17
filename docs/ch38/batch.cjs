"use strict";
// CH38 sequential balanced trial orchestrator. QA only.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process");
const [nodeExe, outDir, refDir, tag] = process.argv.slice(2);
if (!nodeExe || !outDir || !refDir || !["node26", "node22"].includes(tag)) {
  console.error("usage: node docs/ch38/batch.cjs <nodeExe> <outDir> <refDir> <node26|node22>");
  process.exit(2);
}
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(refDir, { recursive: true });
const jobs = 8;
const trials = [];
for (let j = 0; j < jobs; j++) {
  if (tag === "node26") {
    const order = j % 2 === 0 ? ["L", "P", "P", "L"] : ["P", "L", "L", "P"];
    for (const route of order) trials.push({ job: j, route });
  } else {
    const order = j % 2 === 0 ? ["L", "P"] : ["P", "L"];
    for (const route of order) trials.push({ job: j, route });
  }
}
const log = [], started = new Date().toISOString();
process.stdout.write(JSON.stringify({ tag, nodeExe, planned: trials.length, started }) + "\n");
for (const t of trials) {
  const at = new Date().toISOString();
  const t0 = Date.now();
  const r = spawnSync(nodeExe, [path.join(__dirname, "run.cjs"), "trial", String(t.job), t.route, outDir, refDir],
    { cwd: path.resolve(__dirname, "../.."), encoding: "utf8", env: process.env, timeout: 600000 });
  const ms = Date.now() - t0;
  const line = { ...t, at, ms, exit: r.status, out: (r.stdout || "").trim().split(/\r?\n/).slice(-1)[0], err: r.status ? (r.stderr || "").trim().slice(0, 800) : "" };
  log.push(line);
  process.stdout.write(JSON.stringify(line) + "\n");
  if (r.status !== 0) {
    fs.writeFileSync(path.join(outDir, "_batch.json"), JSON.stringify({ tag, nodeExe, started, finished: null, ok: false, failed: line, trials: log }, null, 1) + "\n");
    process.exit(1);
  }
}
const batch = { tag, nodeExe, started, finished: new Date().toISOString(), ok: true, trials: log };
fs.writeFileSync(path.join(outDir, "_batch.json"), JSON.stringify(batch, null, 1) + "\n");
process.stdout.write(JSON.stringify({ tag, ok: true, count: log.length, finished: batch.finished }) + "\n");
