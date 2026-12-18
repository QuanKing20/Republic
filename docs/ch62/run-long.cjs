"use strict";
// CH62 long-career L62-1: CT vs opt exactness on Node26/Node22 plus peak RSS and cache bounds.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH62_TMP || "C:/Users/dquan/AppData/Local/Temp/ch62";
const NODE22 = process.env.CH62_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH62_NODE26 || "C:/Program Files/nodejs/node.exe";
const PLAY = path.join(ROOT, "docs/ch62/play.cjs");
const RAW = path.join(ROOT, "docs/ch62/raw/long");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const job = readJson(path.join(ROOT, "docs/ch62/jobs.json")).long.find(j => j.id === "L62-1");
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
const jf = path.join(TMP, "job-L62-1.json"); fs.writeFileSync(jf, JSON.stringify(job));
const hosts = [{ name: "node26", bin: NODE26 }, { name: "node22", bin: NODE22 }];
const arms = ["ct", "opt"];
const docs = {};
for (const h of hosts) for (const arm of arms) {
  const out = path.join(RAW, `${arm}-${h.name}.json`);
  const r = spawnSync(h.bin, [PLAY, "--job", jf, "--arm", arm, "--mode", "candidate", "--host", "node", "--out", out], { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  if (r.status !== 0) throw Error(`${arm}/${h.name} failed: ` + (r.stderr || r.stdout).slice(0, 2000));
  docs[`${arm}/${h.name}`] = readJson(out);
}
const FIELDS = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state"];
function compare(a, b, includeEnv) {
  const fields = includeEnv ? [...FIELDS, "env"] : FIELDS, diffs = [];
  if (a.trace.length !== b.trace.length) diffs.push({ field: "length", a: a.trace.length, b: b.trace.length });
  for (let i = 0; i < Math.min(a.trace.length, b.trace.length); i++) for (const f of fields) {
    if (JSON.stringify(a.trace[i][f]) !== JSON.stringify(b.trace[i][f])) { if (diffs.length < 10) diffs.push({ q: a.trace[i].q, field: f }); }
  }
  return { exact: diffs.length === 0, diffCount: diffs.length, diffs, traceLength: a.trace.length };
}
const comparisons = {
  "opt-node26-vs-ct-node26": compare(docs["opt/node26"], docs["ct/node26"], false),
  "opt-node22-vs-ct-node22": compare(docs["opt/node22"], docs["ct/node22"], false),
  "opt-node26-vs-opt-node22": compare(docs["opt/node26"], docs["opt/node22"], true),
  "ct-node26-vs-ct-node22": compare(docs["ct/node26"], docs["ct/node22"], true)
};
const runs = {};
const cacheBounds = [];
for (const [k, d] of Object.entries(docs)) {
  runs[k] = { q: d.qEnd, runtime: d.runtime, summary: d.summary, timings: { totalMs: d.timings.totalMs, stepsMs: d.timings.stepsMs }, peakRssKb: d.peakRssKb || null, cacheStats: d.cacheStats || null,
    traceHash: hash(JSON.stringify(d.trace.map(t => ({ q: t.q, bytes: t.bytes, sha256: t.sha256, rng: t.rng, off: t.off, state: t.state })))) };
  if (d.cacheStats) for (const [name, s] of Object.entries(d.cacheStats)) {
    cacheBounds.push({ run: k, name, peak: s.peak, cap: s.cap, hits: s.hits, calls: s.calls, evicted: s.evicted, withinCap: s.peak <= s.cap });
  }
}
const failures = [];
for (const [name, c] of Object.entries(comparisons)) if (!c.exact) failures.push({ name, diffCount: c.diffCount, diffs: c.diffs });
for (const c of cacheBounds) if (!c.withinCap) failures.push({ stage: "cache-bound", ...c });
const evidence = { schema: "ch62-long/1", at: new Date().toISOString(), job, comparisons, runs, cacheBounds, failures };
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/long-career.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log(JSON.stringify({ comparisons: Object.fromEntries(Object.entries(comparisons).map(([k, v]) => [k, v.exact])), peaks: Object.fromEntries(Object.entries(runs).map(([k, v]) => [k, v.peakRssKb])), failures: failures.length }, null, 1));
if (failures.length) process.exitCode = 1;
