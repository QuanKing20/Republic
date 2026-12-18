"use strict";
// CH62 cross-host continuation holdouts: opt q16 envelope produced on each host, resumed on every other host q17-19.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH62_TMP || "C:/Users/dquan/AppData/Local/Temp/ch62";
const NODE22 = process.env.CH62_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH62_NODE26 || "C:/Program Files/nodejs/node.exe";
const PLAY = path.join(ROOT, "docs/ch62/play.cjs");
const RAW = path.join(ROOT, "docs/ch62/raw/resume");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const jobsDoc = readJson(path.join(ROOT, "docs/ch62/jobs.json"));
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
const logPath = path.join(RAW, "progress.log"); fs.writeFileSync(logPath, `CH62 resume matrix ${new Date().toISOString()}\n`);
const HOSTS = [
  { name: "node26", host: "node", bin: NODE26 },
  { name: "node22", host: "node", bin: NODE22 },
  { name: "chrome", host: "chrome", bin: process.execPath }
];
function runPlay(job, label, args) {
  const jf = path.join(TMP, `resume-job-${job.id}-${args.q || "full"}.json`); fs.writeFileSync(jf, JSON.stringify(job));
  const full = [PLAY, "--job", jf, ...args];
  const t0 = Date.now();
  const r = spawnSync(process.execPath, full, { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  fs.appendFileSync(logPath, `${new Date().toISOString()} ${label} exit=${r.status} ms=${Date.now() - t0}\n`);
  if (r.status !== 0) throw Error(label + " failed: " + (r.stderr || r.stdout).slice(0, 2000));
  return args.includes("--out") ? readJson(args[args.indexOf("--out") + 1]) : null;
}
const FIELDS = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state", "env"];
function compareTrace(a, b, quarters) {
  const diffs = []; let exact = true;
  for (const q of quarters) {
    const x = a.trace.find(t => t.q === q), y = b.trace.find(t => t.q === q);
    if (!x || !y) { exact = false; diffs.push({ q, missing: true }); continue; }
    for (const f of FIELDS) if (JSON.stringify(x[f]) !== JSON.stringify(y[f])) { exact = false; if (diffs.length < 12) diffs.push({ q, field: f, a: x[f], b: y[f] }); }
  }
  return { exact, diffs };
}
const evidence = { schema: "ch62-resume/1", at: new Date().toISOString(), jobs: [...jobsDoc.holdout.map(j => j.id)], producers: {}, resumes: {}, saveTopKeys: {}, failures: [] };
for (const job of jobsDoc.holdout) {
  evidence.producers[job.id] = {};
  for (const h of HOSTS) {
    const outDir = path.join(RAW, "producers", job.id); fs.mkdirSync(outDir, { recursive: true });
    const q16out = path.join(outDir, `${h.name}-q16.json`);
    const out = path.join(outDir, `${h.name}-trace.json`);
    const doc = runPlay({ ...job, q: 16 }, `producer ${job.id} ${h.name}`, ["--arm", "opt", "--mode", "candidate", "--host", h.host, "--q16out", q16out, "--out", out]);
    const direct = readJson(path.join(ROOT, `docs/ch62/raw/direct/opt/${job.id}/${h.name}-direct.json`));
    const q16text = fs.readFileSync(q16out, "utf8"), q16env = JSON.parse(q16text), payload = JSON.parse(q16env.payload);
    const topKeys = Object.keys(payload).sort();
    const noBrain = topKeys.join(",") === "G,R,app,v";
    const prodCheck = compareTrace(doc, direct, [16]);
    evidence.producers[job.id][h.name] = { runtime: doc.runtime, browser: doc.browser || null, q16: { bytes: Buffer.byteLength(q16text, "utf8"), sha256: hash(q16text) },
      entry: { app: q16env.app, schema: q16env.schema, route: q16env.route }, payloadTopKeys: topKeys, noBrainFieldsInSave: noBrain, matchesDirectQ16: prodCheck.exact, traceQs: doc.trace.map(t => t.q), peakRssKb: doc.peakRssKb || null };
    evidence.saveTopKeys[`${job.id}/${h.name}`] = { topKeys, noBrainFieldsInSave: noBrain };
    if (!noBrain || !prodCheck.exact) evidence.failures.push({ stage: "producer", job: job.id, host: h.name, noBrain, prodCheck });
  }
  evidence.resumes[job.id] = {};
  for (const from of HOSTS) for (const to of HOSTS) {
    if (from.name === to.name) continue;
    const label = `${from.name}-to-${to.name}`;
    const outDir = path.join(RAW, "candidate", job.id); fs.mkdirSync(outDir, { recursive: true });
    const out = path.join(outDir, `${label}.json`);
    const input = path.join(RAW, "producers", job.id, `${from.name}-q16.json`);
    const doc = runPlay(job, `resume ${job.id} ${label}`, ["--arm", "opt", "--mode", "candidate", "--host", to.host, "--input", input, "--out", out]);
    const direct = readJson(path.join(ROOT, `docs/ch62/raw/direct/opt/${job.id}/${to.name}-direct.json`));
    const cmp = compareTrace(doc, direct, [16, 17, 18, 19]);
    evidence.resumes[job.id][label] = { exact: cmp.exact, diffCount: cmp.diffs.length, diffs: cmp.diffs, q16RoundtripExact: compareTrace(doc, direct, [16]).exact,
      traceQs: doc.trace.map(t => t.q), summary: doc.summary, timings: doc.timings && { totalMs: doc.timings.totalMs, stepsMs: doc.timings.stepsMs }, peakRssKb: doc.peakRssKb || null, out: path.relative(ROOT, out) };
    if (!cmp.exact) evidence.failures.push({ stage: "resume", job: job.id, pair: label, diffs: cmp.diffs.slice(0, 6) });
  }
}
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/resume-matrix.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log(JSON.stringify({ jobs: evidence.jobs, comparisons: Object.values(evidence.resumes).reduce((n, j) => n + Object.keys(j).length, 0), failures: evidence.failures }, null, 1));
if (evidence.failures.length) process.exitCode = 1;
