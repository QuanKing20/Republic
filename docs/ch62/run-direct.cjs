"use strict";
// CH62 direct comparison: opt vs preserved CH60 CT raw for N60-1..4, and CT vs opt fresh for P62-1/P62-2.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH62_TMP || "C:/Users/dquan/AppData/Local/Temp/ch62";
const NODE22 = process.env.CH62_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH62_NODE26 || "C:/Program Files/nodejs/node.exe";
const RAW = path.join(ROOT, "docs/ch62/raw/direct");
const PLAY = path.join(ROOT, "docs/ch62/play.cjs");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const jobsDoc = readJson(path.join(ROOT, "docs/ch62/jobs.json"));
const { canonicalTraceEntry } = require("./play.cjs");
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
const logPath = path.join(ROOT, "docs/ch62/raw/direct-progress.log");
fs.writeFileSync(logPath, `CH62 direct matrix ${new Date().toISOString()}\n`);
function runOne(job, arm, host, label) {
  const jf = path.join(TMP, `job-${job.id}.json`); fs.writeFileSync(jf, JSON.stringify(job));
  const out = path.join(RAW, arm, job.id, `${host.name}-direct.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
  if (!process.env.CH62_FRESH && fs.existsSync(out)) {
    try { const d = readJson(out); if (d && d.pass && d.job && d.job.id === job.id && d.arm === arm && (d.host === host.host || (host.host === "chrome" && d.host === "chrome"))) return { ok: true, doc: d, cached: true }; } catch (e) {}
  }
  const args = [PLAY, "--job", jf, "--arm", arm, "--mode", "candidate", "--host", host.host, "--out", out];
  const t0 = Date.now();
  const r = spawnSync(host.bin, args, { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  const ms = Date.now() - t0;
  fs.appendFileSync(logPath, `${new Date().toISOString()} ${label} exit=${r.status} ms=${ms}\n`);
  if (r.status !== 0) {
    fs.appendFileSync(logPath, (r.stderr || "").slice(0, 3000) + "\n" + (r.stdout || "").slice(0, 1500) + "\n");
    return { ok: false, status: r.status, stderr: (r.stderr || "").slice(0, 2000) };
  }
  return { ok: true, doc: readJson(out) };
}
const hosts = [
  { name: "node26", host: "node", bin: NODE26 },
  { name: "node22", host: "node", bin: NODE22 },
  { name: "chrome", host: "chrome", bin: process.execPath }
];
const FIELDS = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state"];
function compareDocs(a, b, withEnv = false) {
  const fields = withEnv ? [...FIELDS, "env"] : FIELDS;
  const diffs = [];
  if (a.trace.length !== b.trace.length) diffs.push({ field: "length", a: a.trace.length, b: b.trace.length });
  for (let i = 0; i < Math.min(a.trace.length, b.trace.length); i++) for (const f of fields) {
    if (JSON.stringify(a.trace[i][f]) !== JSON.stringify(b.trace[i][f])) {
      if (diffs.length < 20) diffs.push({ q: a.trace[i].q, field: f, a: a.trace[i][f], b: b.trace[i][f] });
    }
  }
  const summaryDiffs = [];
  for (const f of ["q", "held", "age", "cash", "off", "run", "elections", "won", "lost", "first", "funnelKeys", "errors"]) {
    if (JSON.stringify(a.summary[f]) !== JSON.stringify(b.summary[f])) summaryDiffs.push({ field: f, a: a.summary[f], b: b.summary[f] });
  }
  return { exact: diffs.length === 0 && summaryDiffs.length === 0, diffCount: diffs.length + summaryDiffs.length, diffs, summaryDiffs,
    traceHashA: hash(JSON.stringify(a.trace.map(canonicalTraceEntry))), traceHashB: hash(JSON.stringify(b.trace.map(canonicalTraceEntry))) };
}
function invariants(s) {
  return { heldAtMostOne: s.held <= 1, cashNonNegative: s.cash >= 0, wonLostEqualsElections: s.won + s.lost === s.elections, ageInRange: s.age >= 1 && s.age <= 94, funnelPresent: s.funnelKeys > 0, noErrors: s.errors === 0 };
}
const results = { schema: "ch62-direct-matrix/1", at: new Date().toISOString(), runs: {}, comparisons: {}, political: {}, failures: [] };
const jobs = [...jobsDoc.jobs, ...jobsDoc.holdout];
for (const job of jobs) {
  const isNew = job.id.startsWith("P62-");
  for (const host of hosts) {
    let refDoc, refSource;
    if (isNew) {
      const rr = runOne(job, "ct", host, `ct/${job.id}/${host.name}`);
      if (!rr.ok) { results.failures.push({ job: job.id, arm: "ct", host: host.name, ...rr }); continue; }
      refDoc = rr.doc; refSource = `docs/ch62/raw/direct/ct/${job.id}/${host.name}-direct.json`;
    } else {
      refSource = `docs/ch60/raw/direct/ct/${job.id}/${host.name}-direct.json`;
      refDoc = readJson(path.join(ROOT, refSource));
    }
    process.stdout.write(`run opt/${job.id}/${host.name}... `);
    const r = runOne(job, "opt", host, `opt/${job.id}/${host.name}`);
    if (!r.ok) { results.failures.push({ job: job.id, arm: "opt", host: host.name, ...r }); console.log("FAIL"); continue; }
    const doc = r.doc;
    const cmp = compareDocs(doc, refDoc);
    results.runs[`opt/${job.id}/${host.name}`] = { runtime: doc.runtime, browser: doc.browser || null, qEnd: doc.qEnd, pass: doc.pass, summary: doc.summary,
      traceHash: hash(JSON.stringify(doc.trace.map(canonicalTraceEntry))), bytes: doc.sizes, timings: { totalMs: doc.timings.totalMs, stepsMs: doc.timings.stepsMs }, peakRssKb: doc.peakRssKb || null, at: doc.at };
    results.comparisons[`${job.id}/${host.name}`] = { arm: "opt", ref: isNew ? "ct-fresh" : "ct-ch60-raw", refSource, ...cmp };
    const inv = invariants(doc.summary);
    results.political[`${job.id}/${host.name}`] = { pass: Object.values(inv).every(Boolean), checks: inv, outcome: { held: doc.summary.held, won: doc.summary.won, lost: doc.summary.lost, elections: doc.summary.elections, age: doc.summary.age, cash: doc.summary.cash } };
    if (!cmp.exact) results.failures.push({ job: job.id, host: host.name, stage: "comparison", diffCount: cmp.diffCount, diffs: cmp.diffs.slice(0, 5) });
    if (!results.political[`${job.id}/${host.name}`].pass) results.failures.push({ job: job.id, host: host.name, stage: "political", checks: inv });
    console.log(`${doc.timings.totalMs}ms ${cmp.exact ? "EXACT" : "DIFF(" + cmp.diffCount + ")"}`);
  }
  // Cross-host opt exactness including identical opt envelope bytes/SHA.
  const hostsDocs = hosts.map(h => ({ name: h.name, doc: readJson(path.join(RAW, "opt", job.id, `${h.name}-direct.json`)) }));
  for (const h of hostsDocs.slice(1)) {
    const cmp = compareDocs(hostsDocs[0].doc, h.doc, true);
    results.comparisons[`${job.id}/opt-node26-vs-${h.name}`] = { arm: "opt", ref: "opt-node26", ...cmp };
    if (!cmp.exact) results.failures.push({ job: job.id, stage: "opt-cross-host", host: h.name, diffCount: cmp.diffCount, diffs: cmp.diffs.slice(0, 5) });
  }
}
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/direct-matrix.json"), JSON.stringify(results, null, 1) + "\n");
console.log("DONE failures=" + results.failures.length);
if (results.failures.length) process.exitCode = 1;
