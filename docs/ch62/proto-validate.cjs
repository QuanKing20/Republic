"use strict";
// CH62-R1: compare proto arm bitwise trace/state/RNG against exact CT reference on P62 holdouts across hosts.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH62_TMP || "C:/Users/dquan/AppData/Local/Temp/ch62";
const NODE22 = process.env.CH62_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH62_NODE26 || "C:/Program Files/nodejs/node.exe";
const PLAY = path.join(ROOT, "docs/ch62/play.cjs");
const OUT = path.join(ROOT, "docs/ch62/raw/r1");
const { canonicalTraceEntry } = require("./play.cjs");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const jobs = readJson(path.join(ROOT, "docs/ch62/jobs.json")).holdout;
const hosts = [{ name: "node26", host: "node", bin: NODE26 }, { name: "node22", host: "node", bin: NODE22 }, { name: "chrome", host: "chrome", bin: process.execPath }];
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const FIELDS = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state"];
function compare(a, b) {
  const diffs = [];
  if (a.trace.length !== b.trace.length) diffs.push({ field: "length", a: a.trace.length, b: b.trace.length });
  for (let i = 0; i < Math.min(a.trace.length, b.trace.length); i++) for (const f of FIELDS) if (JSON.stringify(a.trace[i][f]) !== JSON.stringify(b.trace[i][f])) { if (diffs.length < 10) diffs.push({ q: a.trace[i].q, field: f, ref: b.trace[i][f], got: a.trace[i][f] }); }
  for (const f of ["q", "held", "age", "cash", "off", "run", "elections", "won", "lost", "first", "funnelKeys", "errors"]) if (JSON.stringify(a.summary[f]) !== JSON.stringify(b.summary[f])) diffs.push({ field: "summary." + f, ref: b.summary[f], got: a.summary[f] });
  return { exact: diffs.length === 0, diffCount: diffs.length, diffs: diffs.slice(0, 10), refTraceHash: hash(JSON.stringify(b.trace.map(canonicalTraceEntry))), gotTraceHash: hash(JSON.stringify(a.trace.map(canonicalTraceEntry))) };
}
const out = { schema: "ch62-r1-proto-direct/1", version: "ch62-proto-1", at: new Date().toISOString(), hosts: hosts.map(h => h.name), comparisons: {}, runs: {}, failures: [] };
for (const job of jobs) {
  const jf = path.join(TMP, `job-${job.id}.json`); fs.writeFileSync(jf, JSON.stringify(job));
  for (const host of hosts) {
    const label = `${job.id}/${host.name}`;
    const refPath = path.join(ROOT, `docs/ch62/raw/direct/ct/${job.id}/${host.name}-direct.json`);
    const ref = readJson(refPath);
    const outFile = path.join(OUT, "proto-direct", job.id, `${host.name}-direct.json`);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    process.stdout.write(`proto ${label}... `);
    const t0 = Date.now();
    const r = spawnSync(host.bin, [PLAY, "--job", jf, "--arm", "proto", "--mode", "candidate", "--host", host.host, "--out", outFile], { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
    const ms = Date.now() - t0;
    if (r.status !== 0) { out.failures.push({ label, exit: r.status, stderr: (r.stderr || "").slice(0, 2000) }); console.log("FAIL"); continue; }
    const doc = readJson(outFile), cmp = compare(doc, ref);
    out.runs[label] = { arm: "proto", runtime: doc.runtime, browser: doc.browser || null, qEnd: doc.qEnd, pass: doc.pass, summary: doc.summary, timings: doc.timings && { totalMs: doc.timings.totalMs, stepsMs: doc.timings.stepsMs }, traceHash: cmp.gotTraceHash, ms };
    out.comparisons[label] = { ref: `docs/ch62/raw/direct/ct/${job.id}/${host.name}-direct.json`, ...cmp };
    if (!cmp.exact) out.failures.push({ label, stage: "comparison", diffCount: cmp.diffCount, diffs: cmp.diffs });
    console.log(cmp.exact ? `EXACT ${ms}ms` : `DIFF ${cmp.diffCount}`);
  }
}
fs.writeFileSync(path.join(OUT, "proto-direct-matrix.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ comparisons: Object.keys(out.comparisons).length, failures: out.failures.length }, null, 1));
if (out.failures.length) process.exitCode = 1;
