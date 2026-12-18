"use strict";
// CH49 evidence orchestrator. Runs natural careers via docs/ch49/play.cjs in separate fresh processes.
// Usage: node docs/ch49/run.cjs [--phase node|chrome|all] [--base <baseTreeRoot>]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { spawn } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const BASE = "C:/Users/dquan/AppData/Local/Temp/ch49-base";
const N22 = "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const N26 = "C:/Program Files/nodejs/node.exe";
const PLAYWRIGHT_PATH = "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules";
const JOBS = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch49/jobs.json"), "utf8")).jobs;
const RAW = path.join(ROOT, "docs/ch49/raw");
const TMP = "C:/Users/dquan/AppData/Local/Temp/ch49-run";
fs.mkdirSync(TMP, { recursive: true });
for (const j of JOBS) fs.writeFileSync(path.join(TMP, j.id + ".job.json"), JSON.stringify(j));
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const lf = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

function waitFile(p, ms) { return new Promise(async resolve => { const t0 = Date.now(); while (!fs.existsSync(p) && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 250)); resolve(fs.existsSync(p)); }); }
function runPlay({ root, jobId, mode, host, runtime, input, q16out, out }) {
  return new Promise(async (resolve) => {
    if (out && fs.existsSync(out)) { try { JSON.parse(fs.readFileSync(out, "utf8")); return resolve({ task: `${mode}/${jobId}/${host}/${runtime}${input ? "/resume" : ""}`, code: 0, skipped: true, stdout: "", stderr: "" }); } catch (e) {} }
    if (input && !(await waitFile(input, 120000))) return resolve({ task: `${mode}/${jobId}/${host}/${runtime}/resume`, code: 99, stdout: "", stderr: "missing input " + input });
    await new Promise(r => setTimeout(r, 50));
    const exe = runtime === "node22" ? N22 : N26;
    const script = path.join(root, "docs/ch49/play.cjs");
    const args = [script, "--job", path.join(TMP, jobId + ".job.json"), "--mode", mode, "--host", host, "--out", out];
    if (input) args.push("--input", input);
    if (q16out) args.push("--q16out", q16out);
    const env = { ...process.env };
    delete env.NODE_OPTIONS;
    if (host === "chrome") env.NODE_PATH = PLAYWRIGHT_PATH; else delete env.NODE_PATH;
    const p = spawn(exe, args, { cwd: root, env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    p.stdout.on("data", d => stdout += d); p.stderr.on("data", d => stderr += d);
    p.on("close", code => resolve({ task: `${mode}/${jobId}/${host}/${runtime}${input ? "/resume" : ""}`, code, stdout: stdout, stderr: stderr }));
  });
}
const tasks = [];
const q = (label, fn) => tasks.push({ label, fn });
function queueNodePhases(phase) {
  if (phase !== "node" && phase !== "all") return;
  // Candidate Node direct + cross-runtime resume.
  for (const j of JOBS) {
    const dir = path.join(RAW, "candidate", j.id);
    for (const rt of ["node26", "node22"]) {
      q(`cand-${j.id}-${rt}-direct`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "node", runtime: rt, q16out: path.join(dir, rt + "-q16.env"), out: path.join(dir, rt + "-direct.json") }));
    }
    q(`cand-${j.id}-node26-to-node22`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "node", runtime: "node22", input: path.join(dir, "node26-q16.env"), out: path.join(dir, "node26-to-node22-resume.json") }));
    q(`cand-${j.id}-node22-to-node26`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "node", runtime: "node26", input: path.join(dir, "node22-q16.env"), out: path.join(dir, "node22-to-node26-resume.json") }));
  }
  // Modified worktree legacy default and base baseline, same runtimes.
  for (const j of JOBS) {
    const ldir = path.join(RAW, "legacy", j.id), bdir = path.join(RAW, "baseline", j.id);
    for (const rt of ["node26", "node22"]) {
      q(`legacy-${j.id}-${rt}-direct`, () => runPlay({ root: ROOT, jobId: j.id, mode: "legacy", host: "node", runtime: rt, q16out: path.join(ldir, rt + "-q16.save"), out: path.join(ldir, rt + "-direct.json") }));
      q(`baseline-${j.id}-${rt}-direct`, () => runPlay({ root: BASE, jobId: j.id, mode: "baseline", host: "node", runtime: rt, q16out: path.join(bdir, rt + "-q16.save"), out: path.join(bdir, rt + "-direct.json") }));
    }
    for (const rt of ["node26", "node22"]) {
      q(`legacy-${j.id}-${rt}-old-save-resume`, () => runPlay({ root: ROOT, jobId: j.id, mode: "legacy", host: "node", runtime: rt, input: path.join(bdir, rt + "-q16.save"), out: path.join(ldir, rt + "-old-save-resume.json") }));
    }
  }
}
function queueChromePhases(phase) {
  if (phase !== "chrome" && phase !== "all") return;
  const chromeJobs = JOBS;
  for (const j of chromeJobs) {
    const cdir = path.join(RAW, "candidate", j.id), ldir = path.join(RAW, "legacy", j.id), bdir = path.join(RAW, "baseline", j.id);
    q(`cand-${j.id}-chrome-direct`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "chrome", runtime: "node26", q16out: path.join(cdir, "chrome-q16.env"), out: path.join(cdir, "chrome-direct.json") }));
    q(`cand-${j.id}-chrome-resume`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "chrome", runtime: "node26", input: path.join(cdir, "chrome-q16.env"), out: path.join(cdir, "chrome-from-chrome-resume.json") }));
    q(`cand-${j.id}-node26-to-chrome`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "chrome", runtime: "node26", input: path.join(cdir, "node26-q16.env"), out: path.join(cdir, "node26-to-chrome-resume.json") }));
    q(`cand-${j.id}-chrome-to-node26`, () => runPlay({ root: ROOT, jobId: j.id, mode: "candidate", host: "node", runtime: "node26", input: path.join(cdir, "chrome-q16.env"), out: path.join(cdir, "chrome-to-node26-resume.json") }));
  }
  // Legacy and baseline Chrome on the original frozen five only (feasibility/time bound).
  for (const j of JOBS.filter(x => x.group === "frozen")) {
    const ldir = path.join(RAW, "legacy", j.id), bdir = path.join(RAW, "baseline", j.id);
    q(`legacy-${j.id}-chrome-direct`, () => runPlay({ root: ROOT, jobId: j.id, mode: "legacy", host: "chrome", runtime: "node26", out: path.join(ldir, "chrome-direct.json") }));
    q(`baseline-${j.id}-chrome-direct`, () => runPlay({ root: BASE, jobId: j.id, mode: "baseline", host: "chrome", runtime: "node26", out: path.join(bdir, "chrome-direct.json") }));
  }
}

function readJson(p) { return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; }
function canon(trace, omitElections) { return trace.map(x => omitElections ? ({ q: x.q, bytes: x.bytes, sha256: x.sha256, rng: x.rng, off: x.off, change: x.change, en: x.en, obs: x.obs }) : ({ q: x.q, bytes: x.bytes, sha256: x.sha256, rng: x.rng, off: x.off, change: x.change, elections: x.elections, en: x.en, obs: x.obs })); }
function firstDiff(a, b) {
  if (!a || !b) return { available: false };
  if (a.length !== b.length) return { equal: false, reason: "length", aLen: a.length, bLen: b.length };
  for (let i = 0; i < a.length; i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return { equal: false, q: a[i].q, a: a[i], b: b[i] };
  }
  return { equal: true };
}
function sameSlice(direct, resume) {
  if (!direct || !resume) return { available: false };
  const sl = direct.filter(x => x.q >= 16 && x.q <= 19);
  return firstDiff(canon(sl, true), canon(resume.trace, true));
}
function holdoutCheck(sum) {
  if (!sum) return null;
  return { heldMinus: sum.held, cashOk: sum.cash >= 0, electionsOk: sum.won + sum.lost === sum.elections, ageOk: sum.age > 0 && sum.age < 95, funnelOk: sum.funnelKeys > 0, errors: sum.errors, heldOk: sum.held <= 1 };
}
function frozenAgg(runs) {
  const m = {};
  for (const r of runs) if (r && r.job.group === "frozen") { const k = r.host + "/" + r.runtime; m[k] = m[k] || { wins: 0, holding: 0, count: 0, summaries: {} }; m[k].wins += r.summary.won; m[k].holding += r.summary.held === 1 ? 1 : 0; m[k].count++; m[k].summaries[r.job.id] = { held: r.summary.held, won: r.summary.won, lost: r.summary.lost, age: r.summary.age, cash: r.summary.cash, elections: r.summary.elections }; }
  return m;
}
function assemble() {
  const files = {};
  for (const sub of ["src", "tests"]) {
    for (const f of fs.readdirSync(path.join(ROOT, sub))) if (f.endsWith(".js")) files[sub + "/" + f] = { lf: hash(Buffer.from(lf(sub + "/" + f))), raw: hash(fs.readFileSync(path.join(ROOT, sub, f))) };
  }
  files["tests/career-holdout.test.js"] = { lf: hash(Buffer.from(lf("tests/career-holdout.test.js"))), raw: hash(fs.readFileSync(path.join(ROOT, "tests/career-holdout.test.js"))) };
  const ev = {
    at: new Date().toISOString(), branch: "freebuff/chamber-deterministic-career-1217", base: "f6e3bb8d64098a07c463a36106e19dc60b63e0dd",
    route: { ruleset: "portable", version: "ch49-deterministic-candidate-1", schema: "republic-route/1" },
    runtimes: { node26: { path: N26, version: "v26.14.0" }, node22: { path: N22, version: "v22.24.0" }, chrome: "playwright chromium 159.0.8154.6 offline" },
    files, jobs: JOBS, candidate: {}, legacy: {}, baseline: {}, controls: readJson(path.join(RAW, "controls.json")), gateLogs: {}
  };
  for (const j of JOBS) {
    const cdir = path.join(RAW, "candidate", j.id);
    const c = { node26Direct: readJson(path.join(cdir, "node26-direct.json")), node22Direct: readJson(path.join(cdir, "node22-direct.json")), chromeDirect: readJson(path.join(cdir, "chrome-direct.json")),
      node26to22: readJson(path.join(cdir, "node26-to-node22-resume.json")), node22to26: readJson(path.join(cdir, "node22-to-node26-resume.json")),
      chromeResume: readJson(path.join(cdir, "chrome-from-chrome-resume.json")), node26toChrome: readJson(path.join(cdir, "node26-to-chrome-resume.json")), chromeToNode26: readJson(path.join(cdir, "chrome-to-node26-resume.json")) };
    const cmp = {};
    if (c.node26Direct && c.node22Direct) cmp.node26_vs_node22 = firstDiff(canon(c.node26Direct.trace), canon(c.node22Direct.trace));
    if (c.node26Direct && c.node22Direct) cmp.nodeSummaryEqual = JSON.stringify(c.node26Direct.summary) === JSON.stringify(c.node22Direct.summary);
    if (c.node22Direct && c.node26to22) cmp.node26_to_node22_resume = sameSlice(c.node22Direct.trace, c.node26to22);
    if (c.node26Direct && c.node22to26) cmp.node22_to_node26_resume = sameSlice(c.node26Direct.trace, c.node22to26);
    if (c.chromeDirect && c.node26Direct) cmp.chrome_vs_node26 = firstDiff(canon(c.chromeDirect.trace), canon(c.node26Direct.trace));
    if (c.chromeDirect && c.node26Direct) cmp.chromeSummaryEqual = JSON.stringify(c.chromeDirect.summary) === JSON.stringify(c.node26Direct.summary);
    if (c.chromeDirect && c.chromeResume) cmp.chrome_direct_vs_resume = sameSlice(c.chromeDirect.trace, c.chromeResume);
    if (c.node26Direct && c.node26toChrome) cmp.node26_to_chrome_resume = sameSlice(c.node26Direct.trace, c.node26toChrome);
    if (c.chromeDirect && c.chromeToNode26) cmp.chrome_to_node26_resume = sameSlice(c.chromeDirect.trace, c.chromeToNode26);
    ev.candidate[j.id] = { job: j, comparisons: cmp, summaryNode26: c.node26Direct && c.node26Direct.summary, summaryNode22: c.node22Direct && c.node22Direct.summary, summaryChrome: c.chromeDirect && c.chromeDirect.summary,
      holdoutCheck: holdoutCheck(c.node26Direct && c.node26Direct.summary),
      timings: { node26Ms: c.node26Direct && c.node26Direct.timings.totalMs, node22Ms: c.node22Direct && c.node22Direct.timings.totalMs, chromeMs: c.chromeDirect && c.chromeDirect.timings.totalMs,
        node26StepsMs: c.node26Direct && c.node26Direct.timings.stepsMs, node22StepsMs: c.node22Direct && c.node22Direct.timings.stepsMs },
      sizes: { node26: c.node26Direct && c.node26Direct.sizes, node22: c.node22Direct && c.node22Direct.sizes, chrome: c.chromeDirect && c.chromeDirect.sizes } };
    const ldir = path.join(RAW, "legacy", j.id), bdir = path.join(RAW, "baseline", j.id);
    const l = { node26Direct: readJson(path.join(ldir, "node26-direct.json")), node22Direct: readJson(path.join(ldir, "node22-direct.json")), chromeDirect: readJson(path.join(ldir, "chrome-direct.json")) };
    const b = { node26Direct: readJson(path.join(bdir, "node26-direct.json")), node22Direct: readJson(path.join(bdir, "node22-direct.json")), chromeDirect: readJson(path.join(bdir, "chrome-direct.json")) };
    const lcmp = {};
    for (const rt of ["node26", "node22"]) {
      const base = b[rt + "Direct"], mod = l[rt + "Direct"];
      if (base && mod) lcmp[rt + "_legacy_vs_base"] = firstDiff(canon(base.trace), canon(mod.trace));
      const lr = readJson(path.join(ldir, rt + "-old-save-resume.json"));
      if (base && lr) lcmp[rt + "_old_save_resume"] = sameSlice(base.trace, lr);
    }
    if (b.chromeDirect && l.chromeDirect) lcmp.chrome_legacy_vs_base = firstDiff(canon(b.chromeDirect.trace), canon(l.chromeDirect.trace));
    if (b.node22Direct && b.node26Direct) lcmp.baseline_node22_vs_node26 = firstDiff(canon(b.node22Direct.trace), canon(b.node26Direct.trace));
    ev.legacy[j.id] = { job: j, comparisons: lcmp, baselineSummaryNode26: b.node26Direct && b.node26Direct.summary, baselineSummaryNode22: b.node22Direct && b.node22Direct.summary,
      modifiedLegacySummaryNode26: l.node26Direct && l.node26Direct.summary, modifiedLegacySummaryNode22: l.node22Direct && l.node22Direct.summary,
      baselineSummaryChrome: b.chromeDirect && b.chromeDirect.summary, modifiedLegacySummaryChrome: l.chromeDirect && l.chromeDirect.summary,
      legacySizes: { node26: l.node26Direct && l.node26Direct.sizes, node22: l.node22Direct && l.node22Direct.sizes } };
  }
  const allBase = JOBS.map(j => readJson(path.join(RAW, "baseline", j.id, "node26-direct.json"))).filter(Boolean);
  // add job metadata to baseline runs for aggregation
  for (const j of JOBS) {
    for (const rt of ["node26", "node22"]) {
      const p = path.join(RAW, "baseline", j.id, rt + "-direct.json"); const r = readJson(p);
      if (r) { r.job = { ...r.job, group: j.group, id: j.id }; if (!ev._baseRuns) ev._baseRuns = []; ev._baseRuns.push(r); }
    }
  }
  ev.schema = {
    noDefaultActivation: true, productionMerge: false, testsUnchanged: files["tests/career-holdout.test.js"].lf === "742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550",
    publicInterface: "legacy default; explicit RepublicRouting.enable only; route envelope is external persistence wrapper"
  };
  // Strip large internals not needed? keep all summaries/timings.
  for (const k of ["candidate", "legacy"]) for (const id of Object.keys(ev[k])) {
    const e = ev[k][id];
    if (e.comparisons) for (const ck of Object.keys(e.comparisons)) { const v = e.comparisons[ck]; if (v && v.a && typeof v.a === "object" && "sha256" in v.a) { /* keep compact */ } }
  }
  return ev;
}

async function main() {
  const args = process.argv.slice(2);
  let phase = "all";
  for (let i = 0; i < args.length; i++) if (args[i] === "--phase") phase = args[++i];
  queueNodePhases(phase); queueChromePhases(phase);
  const workers = phase === "chrome" ? 1 : 2;
  let idx = 0; let done = 0; const failures = [];
  async function worker() {
    while (idx < tasks.length) {
      const t = tasks[idx++];
      const r = await t.fn();
      done++;
      if (r.code !== 0) failures.push(r);
      console.log(`[${done}/${tasks.length}] ${t.label} exit=${r.code}${r.code ? " :: " + (r.stderr || r.stdout).slice(-200) : ""}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(workers, tasks.length) }, worker));
  fs.writeFileSync(path.join(RAW, "run-log.json"), JSON.stringify({ at: new Date().toISOString(), phase, tasks: tasks.length, failures }, null, 1) + "\n");
  const ev = assemble();
  fs.writeFileSync(path.join(RAW, "evidence.json"), JSON.stringify(ev, null, 1) + "\n");
  console.log("evidence written", path.join(RAW, "evidence.json"), "failures", failures.length);
  if (failures.length) process.exitCode = 1;
}
if (require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
module.exports = { assemble, firstDiff, canon, sameSlice };
