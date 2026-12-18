"use strict";
// CH60 direct-run qualification matrix (sequential, one process per run).
// Runs all preregistered N60 jobs on all arms and hosts; saves compact receipts.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH60_TMP || "C:/Users/dquan/AppData/Local/Temp/ch60";
const NODE22 = process.env.CH60_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH60_NODE26 || "C:/Program Files/nodejs/node.exe";
const RAW = path.join(ROOT, "docs/ch60/raw/direct");
const PLAY = path.join(ROOT, "docs/ch60/play.cjs");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const jobsDoc = readJson(path.join(ROOT, "docs/ch60/jobs.json"));
const { canonicalTraceEntry } = require("./play.cjs");
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
const logPath = path.join(ROOT, "docs/ch60/raw/direct-progress.log");
fs.writeFileSync(logPath, `CH60 direct matrix ${new Date().toISOString()}\n`);

function runOne({ job, arm, mode, host, nodeBin, label, q16out, input, brainout, brainin, out }) {
  const jobFile = path.join(TMP, `job-${job.id}.json`);
  fs.writeFileSync(jobFile, JSON.stringify(job));
  const args = [PLAY, "--job", jobFile, "--arm", arm, "--mode", mode, "--host", host, "--out", out];
  if (q16out) args.push("--q16out", q16out);
  if (input) args.push("--input", input);
  if (brainout) args.push("--brainout", brainout);
  if (brainin) args.push("--brainin", brainin);
  const t0 = Date.now();
  const r = spawnSync(nodeBin, args, { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  const ms = Date.now() - t0;
  const line = `${new Date().toISOString()} ${label} exit=${r.status} ms=${ms}`;
  fs.appendFileSync(logPath, line + "\n");
  if (r.status !== 0) {
    fs.appendFileSync(logPath, (r.stderr || "").slice(0, 4000) + "\n" + (r.stdout || "").slice(0, 2000) + "\n");
    return { ok: false, status: r.status, stderr: (r.stderr || "").slice(0, 2000), stdout: (r.stdout || "").slice(0, 1000) };
  }
  const doc = readJson(out);
  return { ok: true, doc, ms };
}

const arms = ["c", "ct", "p"], hosts = [
  { name: "node26", host: "node", bin: NODE26, runtime: "node22?" },
  { name: "node22", host: "node", bin: NODE22 },
  { name: "chrome", host: "chrome", bin: process.execPath }
];
const results = { schema: "ch60-direct-matrix/1", at: new Date().toISOString(), runs: {}, failures: [], comparisons: {} };
for (const job of jobsDoc.jobs) {
  for (const arm of arms) {
    for (const h of hosts) {
      const out = path.join(RAW, arm, job.id, `${h.name}-direct.json`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      process.stdout.write(`run ${arm}/${job.id}/${h.name}... `);
      const r = runOne({ job, arm, mode: "candidate", host: h.host, nodeBin: h.bin, label: `${arm}/${job.id}/${h.name}`, out });
      if (!r.ok) { results.failures.push({ arm, job: job.id, host: h.name, ...r }); console.log("FAIL"); continue; }
      const d = r.doc;
      results.runs[`${arm}/${job.id}/${h.name}`] = { runtime: d.runtime, browser: d.browser || null, qEnd: d.qEnd, pass: d.pass, summary: d.summary,
        traceHash: hash(JSON.stringify(d.trace.map(canonicalTraceEntry))), bytes: d.sizes, timings: { totalMs: d.timings.totalMs, stepsMs: d.timings.stepsMs }, at: d.at };
      console.log(`${d.timings.totalMs}ms`);
    }
  }
}
// Bridge: C on H49-1 Node26 against preserved CH49 compact receipts.
{
  const job = jobsDoc.bridge.find(j => j.id === "H49-1");
  const out = path.join(RAW, "bridge", "H49-1", "node26-direct.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = runOne({ job, arm: "c", mode: "candidate", host: "node", nodeBin: NODE26, label: "bridge/c/H49-1/node26", out });
  if (!r.ok) results.failures.push({ bridge: "H49-1", ...r });
  else {
    const ours = r.doc, compact = readJson(path.join(ROOT, "docs/ch49/raw/compact.json"));
    const ref = compact.files["docs/ch49/raw/candidate/H49-1/node26-direct.json"];
    const fields = ["q", "bytes", "sha256", "rng", "off", "en", "obs"];
    const diffs = [];
    if (ours.trace.length !== ref.trace.length) diffs.push({ field: "trace.length", ours: ours.trace.length, ref: ref.trace.length });
    for (let i = 0; i < Math.min(ours.trace.length, ref.trace.length); i++) for (const f of fields) {
      const a = JSON.stringify(ours.trace[i][f]), b = JSON.stringify(ref.trace[i][f]);
      if (a !== b) diffs.push({ q: ours.trace[i].q, field: f, ours: ours.trace[i][f], ref: ref.trace[i][f] });
    }
    const sumFields = ["q", "held", "age", "cash", "off", "run", "elections", "won", "lost", "wonOffices", "lostOffices", "first", "errors"];
    const sumDiffs = [];
    for (const f of sumFields) if (JSON.stringify(ours.summary[f]) !== JSON.stringify(ref.summary[f])) sumDiffs.push({ field: f, ours: ours.summary[f], ref: ref.summary[f] });
    results.comparisons.bridge_H49_1_C_node26 = { pass: diffs.length === 0 && sumDiffs.length === 0, traceDiffs: diffs.slice(0, 20), summaryDiffs: sumDiffs,
      refSource: "docs/ch49/raw/compact.json candidate/H49-1/node26-direct.json; env field not compared (CH49 Node receipts record env=null)",
      traceHash: hash(JSON.stringify(ours.trace.map(canonicalTraceEntry))), summary: ours.summary };
    console.log(`bridge H49-1 C node26: ${results.comparisons.bridge_H49_1_C_node26.pass ? "PASS" : "FAIL"} diffs=${diffs.length + sumDiffs.length}`);
  }
}
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/direct-matrix.json"), JSON.stringify(results, null, 1) + "\n");
console.log("DONE failures=" + results.failures.length);
