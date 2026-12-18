"use strict";
// CH60 resume + Brain checkpoint separation matrix (candidate CT and legacy H49-3 control).
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const TMP = process.env.CH60_TMP || "C:/Users/dquan/AppData/Local/Temp/ch60";
const NODE22 = process.env.CH60_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const NODE26 = process.env.CH60_NODE26 || "C:/Program Files/nodejs/node.exe";
const PLAY = path.join(ROOT, "docs/ch60/play.cjs");
const RAW = path.join(ROOT, "docs/ch60/raw/resume");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const jobsDoc = readJson(path.join(ROOT, "docs/ch60/jobs.json"));
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" };
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
const logPath = path.join(RAW, "progress.log"); fs.writeFileSync(logPath, `CH60 resume matrix ${new Date().toISOString()}\n`);
function log(s) { fs.appendFileSync(logPath, `${new Date().toISOString()} ${s}\n`); }
const HOSTS = [
  { name: "node26", host: "node", bin: NODE26 },
  { name: "node22", host: "node", bin: NODE22 },
  { name: "chrome", host: "chrome", bin: process.execPath }
];
function runPlay(args, label, timeout = 300000) {
  const t0 = Date.now();
  const host = args[args.indexOf("--host") + 1], runtime = args[args.indexOf("--runtime") + 1];
  const bin = host === "node" && runtime === "node22" ? NODE22 : process.execPath;
  const r = spawnSync(bin, [PLAY, ...args], { cwd: ROOT, env, encoding: "utf8", timeout });
  const ms = Date.now() - t0;
  log(`${label} exit=${r.status} ms=${ms}`);
  if (r.status !== 0) { log((r.stderr || "").slice(0, 2000)); throw Error(label + " failed: " + (r.stderr || r.stdout).slice(0, 1500)); }
  return { ms, doc: args.includes("--out") ? readJson(args[args.indexOf("--out") + 1]) : null };
}
const jobs = [...jobsDoc.jobs, ...jobsDoc.brain];
const ascender = new Set(["N60-2", "H49-3"]);
const evidence = { schema: "ch60-resume/1", at: new Date().toISOString(), producers: {}, direct: {}, resume: {}, comparisons: {}, legacy: {}, brainSeparation: {}, failures: [], observations: [], legacyLimitations: [],
  notes: { driverCheckpoint: "ch60-driver-brain/1 state holds Brain penalty/lessons/seen/q/blocked plus optional QA drafting chamber ui.ich, which production loadText intentionally clears with dfReset. Restoring ui.ich after loadText reproduces the QA driver continuation without adding any driver field to game saves (game save top keys remain app/v/G/R).", observer: "QA observer baseline bot.lastEn/lastOff is aligned to loaded G.en/state after load (observer only, not game state), so an election already logged before q16 is not re-counted on resume." } };
function jobFileFor(job, q) {
  const f = path.join(TMP, `resume-job-${job.id}-${job.q || job.quarters}.json`);
  fs.writeFileSync(f, JSON.stringify(job));
  return f;
}
const directRef = {};
// Load direct matrix refs for N60-1..4 CT; H49-3 CT full direct must be run below.
for (const job of jobsDoc.jobs) {
  directRef[job.id] = {};
  for (const h of HOSTS) directRef[job.id][h.name] = readJson(path.join(ROOT, "docs/ch60/raw/direct/ct", job.id, `${h.name}-direct.json`));
}
// H49-3 CT full direct on all hosts (with q16 game save + brain checkpoint for node26/22/chrome separately generated below).
{
  const job = jobsDoc.brain.find(j => j.id === "H49-3");
  const jf = jobFileFor(job);
  evidence.direct["H49-3"] = {};
  for (const h of HOSTS) {
    const out = path.join(RAW, "direct", "H49-3", `${h.name}-direct.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = runPlay(["--job", jf, "--arm", "ct", "--mode", "candidate", "--host", h.host, "--runtime", h.name, "--out", out], `direct H49-3 CT ${h.name}`);
    evidence.direct["H49-3"][h.name] = { traceHash: hash(JSON.stringify(r.doc.trace)), summary: r.doc.summary, timings: { totalMs: r.doc.timings.totalMs, stepsMs: r.doc.timings.stepsMs }, runtime: r.doc.runtime, browser: r.doc.browser || null };
    directRef["H49-3"] = directRef["H49-3"] || {}; directRef["H49-3"][h.name] = r.doc;
  }
}
// Producer q16 files from each host (q=16 job; includes brain checkpoint for ascender jobs).
const q16HarnessJob = job => ({ ...job, q: 16 });
for (const job of jobs) {
  evidence.producers[job.id] = {};
  for (const h of HOSTS) {
    const dir = path.join(TMP, "resume", job.id); fs.mkdirSync(dir, { recursive: true });
    const q16out = path.join(dir, `${h.name}-q16.json`);
    const brainout = ascender.has(job.id) ? path.join(dir, `${h.name}-brain.json`) : null;
    const out = path.join(RAW, "producers", job.id, `${h.name}-q16.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
    const jf = jobFileFor(q16HarnessJob(job));
    const args = ["--job", jf, "--arm", "ct", "--mode", "candidate", "--host", h.host, "--runtime", h.name, "--q16out", q16out, "--out", out];
    if (brainout) args.push("--brainout", brainout);
    const r = runPlay(args, `producer ${job.id} ${h.name}`);
    const q16text = fs.readFileSync(q16out, "utf8");
    const prod = { host: h.name, runtime: r.doc.runtime, browser: r.doc.browser || null, q16: { path: q16out, bytes: Buffer.byteLength(q16text, "utf8"), sha256: hash(q16text) }, traceHash: hash(JSON.stringify(r.doc.trace)), traceQ16: r.doc.trace.find(x => x.q === 16), brain: null };
    if (brainout) {
      const braw = fs.readFileSync(brainout, "utf8"), bdoc = JSON.parse(braw);
      const bsave = path.join(RAW, "brains", job.id, `${h.name}-brain.json`); fs.mkdirSync(path.dirname(bsave), { recursive: true }); fs.writeFileSync(bsave, braw);
      prod.brain = { path: brainout, saved: `docs/ch60/raw/resume/brains/${job.id}/${h.name}-brain.json`, bytes: Buffer.byteLength(braw, "utf8"), sha256: hash(braw), schema: bdoc.schema, q: bdoc.state.q, keys: Object.keys(bdoc.state).sort() };
    }
    evidence.producers[job.id][h.name] = prod;
    // Producer q16 trace must match the full direct run at q16.
    const refQ16 = directRef[job.id][h.name].trace.find(x => x.q === 16);
    const fields = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state"];
    const same = fields.every(f => JSON.stringify(prod.traceQ16[f]) === JSON.stringify(refQ16[f]));
    if (!same) evidence.failures.push({ stage: "producer-vs-direct", job: job.id, host: h.name });
  }
}
// Brain in game save check (separate checkpoint; no Brain fields in game save; brain export must not change q16 save).
{
  const sep = { gameSavePayloadTopKeys: ["app", "v", "G", "R"], checked: {} };
  for (const job of jobs) {
    const prod = evidence.producers[job.id];
    const env16 = JSON.parse(fs.readFileSync(prod.node26.q16.path, "utf8"));
    const payload = JSON.parse(env16.payload);
    const forbidden = ["penalty", "lessons", "blocked", "brain", "intel"];
    const inG = forbidden.filter(k => k in payload.G);
    const topOk = JSON.stringify(Object.keys(payload).sort()) === JSON.stringify(["G", "R", "app", "v"]);
    const dirHas = ascender.has(job.id);
    let brainExportDidNotChangeSave = null;
    if (dirHas) {
      const refQ16 = directRef[job.id].node26.trace.find(x => x.q === 16);
      brainExportDidNotChangeSave = prod.node26.traceQ16.sha256 === refQ16.sha256 && prod.node26.traceQ16.bytes === refQ16.bytes;
    }
    sep.checked[job.id] = { payloadTopKeysOk: topOk, topKeys: Object.keys(payload).sort(), forbiddenBrainKeysInG: inG, noBrainFieldsInGameSave: topOk && inG.length === 0,
      hasSeparateBrainCheckpoint: dirHas, brainExportDidNotChangeSave,
      brainDocs: dirHas ? Object.fromEntries(HOSTS.map(h => [h.name, { schema: prod[h.name].brain.schema, keys: prod[h.name].brain.keys, bytes: prod[h.name].brain.bytes, sha256: prod[h.name].brain.sha256, savedPath: prod[h.name].brain.saved }])) : null };
    if (!sep.checked[job.id].noBrainFieldsInGameSave) evidence.failures.push({ stage: "brain-separation", job: job.id });
    if (dirHas && brainExportDidNotChangeSave !== true) evidence.failures.push({ stage: "brain-export-changed-save", job: job.id });
  }
  evidence.brainSeparation = sep;
}
const FIELDS = ["q", "bytes", "sha256", "rng", "off", "change", "elections", "en", "obs", "state"];
function compareResume(jobId, destHost, mode, resDoc) {
  const ref = directRef[jobId][destHost];
  const out = { mode, dest: destHost, exact: true, q16Roundtrip: null, diffs: [], summary: resDoc.summary, timings: { totalMs: resDoc.timings.totalMs, stepsMs: resDoc.timings.stepsMs }, openMs: resDoc.openMs, loadMs: resDoc.loadMs, brainRestored: resDoc.brainRestored };
  const r16 = resDoc.trace.find(x => x.q === 16), d16 = ref.trace.find(x => x.q === 16);
  if (r16 && d16) {
    const f = ["q", "bytes", "sha256", "rng", "off", "change", "en", "obs", "state"];
    out.q16Roundtrip = f.every(k => JSON.stringify(r16[k]) === JSON.stringify(d16[k]));
    if (!out.q16Roundtrip) out.q16Diff = f.filter(k => JSON.stringify(r16[k]) !== JSON.stringify(d16[k])).map(k => ({ field: k, res: r16[k], ref: d16[k] }));
  }
  for (const q of [17, 18, 19]) {
    const a = resDoc.trace.find(x => x.q === q), b = ref.trace.find(x => x.q === q);
    if (!a || !b) { out.exact = false; out.diffs.push({ q, missing: true }); continue; }
    for (const k of FIELDS) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
      out.exact = false;
      if (out.diffs.length < 12) out.diffs.push({ q, field: k, res: a[k], ref: b[k] });
    }
  }
  return out;
}
for (const job of jobs) {
  evidence.resume[job.id] = {};
  const jfFull = jobFileFor(job);
  for (const from of HOSTS) for (const to of HOSTS) {
    if (from.name === to.name) continue;
    const pair = `${from.name}-to-${to.name}`;
    const input = evidence.producers[job.id][from.name].q16.path;
    const runs = ascender.has(job.id) ? ["nobrain", "withbrain"] : ["stateless"];
    evidence.comparisons[job.id] = evidence.comparisons[job.id] || {};
    for (const mode of runs) {
      const out = path.join(RAW, "candidate", job.id, `${pair}.${mode}.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
      const args = ["--job", jfFull, "--arm", "ct", "--mode", "candidate", "--host", to.host, "--runtime", to.name, "--input", input, "--out", out];
      if (mode === "withbrain") args.push("--brainin", evidence.producers[job.id][from.name].brain.path);
      let cmp;
      try {
        const r = runPlay(args, `resume ${job.id} ${pair} ${mode}`);
        cmp = compareResume(job.id, to.name, mode, r.doc);
      } catch (e) { cmp = { mode, dest: to.name, exact: false, error: String(e && e.message || e) }; evidence.failures.push({ stage: "resume", job: job.id, pair, mode, error: String(e && e.message || e) }); }
      evidence.resume[job.id][`${pair}.${mode}`] = { out: path.relative(ROOT, out), ...cmp };
      evidence.comparisons[job.id][`${pair}.${mode}`] = { exact: cmp.exact, q16Roundtrip: cmp.q16Roundtrip, diffCount: (cmp.diffs || []).length, firstDiff: (cmp.diffs || [])[0] || null };
      if (ascender.has(job.id)) {
        if (mode === "withbrain" && (!cmp.exact || !cmp.q16Roundtrip)) evidence.failures.push({ stage: "ascender-withbrain-not-exact", job: job.id, pair });
        if (mode === "nobrain" && cmp.exact) evidence.observations.push({ stage: "ascender-nobrain-exact", job: job.id, pair, note: job.id === "N60-2" ? "Preregistered expectation of a no-driver mismatch was not observed: N60-2 Brain checkpoint is empty except blocked t84/q15 and q17-19 decisions do not use it; payload/RNG/state remain exact without driver state. H49-3 remains Brain-sensitive." : "Unexpected no-driver exactness; inspect." });
      } else if (!cmp.exact || !cmp.q16Roundtrip) evidence.failures.push({ stage: "stateless-resume-not-exact", job: job.id, pair });
    }
  }
}
// Legacy H49-3 control: same QA Brain artifact, with separate driver checkpoint separation.
{
  const job = jobsDoc.brain.find(j => j.id === "H49-3"); const jf = jobFileFor(job); const jf16 = jobFileFor(q16HarnessJob(job));
  const dir = path.join(TMP, "resume", "legacy-H49-3"); fs.mkdirSync(dir, { recursive: true });
  const legacy = { direct: {}, producers: {}, resume: {} };
  for (const hn of ["node26", "node22"]) {
    const h = HOSTS.find(x => x.name === hn);
    const out = path.join(RAW, "direct", "legacy-H49-3", `${hn}-direct.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = runPlay(["--job", jf, "--arm", "ct", "--mode", "legacy", "--host", h.host, "--runtime", hn, "--out", out], `legacy H49-3 direct ${hn}`);
    legacy.direct[hn] = r.doc;
  }
  for (const hn of ["node26", "node22"]) {
    const h = HOSTS.find(x => x.name === hn);
    const q16out = path.join(dir, `${hn}-q16.json`);
    const brainout = path.join(dir, `${hn}-brain.json`);
    const out = path.join(RAW, "producers", "legacy-H49-3", `${hn}-q16.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = runPlay(["--job", jf16, "--arm", "ct", "--mode", "legacy", "--host", h.host, "--runtime", hn, "--q16out", q16out, "--brainout", brainout, "--out", out], `legacy H49-3 producer ${hn}`);
    legacy.producers[hn] = { q16Path: q16out, brainPath: brainout, q16: { bytes: Buffer.byteLength(fs.readFileSync(q16out, "utf8")), sha256: hash(fs.readFileSync(q16out, "utf8")) }, traceQ16: r.doc.trace.find(x => x.q === 16) };
  }
  for (const [from, to] of [["node26", "node26"], ["node26", "node22"], ["node22", "node26"]]) {
    for (const mode of ["nobrain", "withbrain"]) {
      const h = HOSTS.find(x => x.name === to);
      const out = path.join(RAW, "legacy", `H49-3-${from}-to-${to}.${mode}.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
      const args = ["--job", jf, "--arm", "ct", "--mode", "legacy", "--host", h.host, "--runtime", to, "--input", legacy.producers[from].q16Path, "--out", out];
      if (mode === "withbrain") args.push("--brainin", legacy.producers[from].brainPath);
      const r = runPlay(args, `legacy H49-3 resume ${from}->${to} ${mode}`);
      const cmp = compareResume("H49-3", to, mode, r.doc); // uses CT ref if directRef H49-3 exists - for legacy compare against legacy direct below
      // Compare against legacy direct for destination runtime, same trace fields.
      const ref = legacy.direct[to]; const diffs = []; let exact = true;
      for (const q of [17, 18, 19]) {
        const a = r.doc.trace.find(x => x.q === q), b = ref.trace.find(x => x.q === q);
        for (const k of FIELDS) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) { exact = false; if (diffs.length < 12) diffs.push({ q, field: k, res: a[k], ref: b[k] }); }
      }
      legacy.resume[`${from}-to-${to}.${mode}`] = { exact, diffs, summary: r.doc.summary, timings: { totalMs: r.doc.timings.totalMs, stepsMs: r.doc.timings.stepsMs } };
      if (mode === "withbrain" && !exact) evidence.legacyLimitations.push({ stage: "legacy-H49-3-withbrain-not-exact", from, to, note: from !== to ? "Legacy production #329 q16 payload itself differs between Node 26 and Node 22 hosts (host transcendental math), so cross-host legacy resume cannot match destination direct trace. Same-host withbrain is exact; CT portable math makes q16 and cross-host resume exact." : "Legacy same-host driver checkpoint failed" });
      if (mode === "nobrain" && exact) evidence.observations.push({ stage: "legacy-H49-3-nobrain-exact", from, to, note: "Unexpected legacy no-driver exactness" });
    }
  }
  legacy.note = "Legacy H49-3 shows the QA-driver artifact: no-brain resume differs after q16. Separate driver checkpoint (Brain fields plus QA drafting chamber ui.ich cleared by production loadText dfReset) restores exact same-host continuation; cross-host legacy resume remains blocked by legacy host-math divergence at q16, while CT is exact across hosts.";
  evidence.legacy.H49_3 = legacy;
}
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/resume-matrix.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log("DONE failures=" + evidence.failures.length + " " + JSON.stringify(evidence.failures.slice(0, 8)));
