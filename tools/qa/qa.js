#!/usr/bin/env node
"use strict";
// Republic quality inspection: one command, three depths.
//   node tools/qa/qa.js quick      ~30 s   static checks, 8 short careers, determinism, migrations      (pull requests)
//   node tools/qa/qa.js full       ~5 min  every strategy x 6 states, 40 quarters, GUI sweep, fuzz/soak   (before merging a milestone)
//   node tools/qa/qa.js long       hours   40-year careers, 50-year idle worlds, GUI at all sizes        (nightly / manual)
// Other commands: repro, reload, advise, longcareer, hybrid, profile, static, determinism, checks, gui, report. Options: --jobs=N --out=DIR --quarters=N --seeds=N --strategies=a,b --fail-on=high|medium|never --gui --tools --no-gui
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../.."), R = require("./report"), { runPool } = require("./pool");
const PF = require("./lab/perf"), P = require("./lab/provenance"), H = require("./lab/history"), RES = require("./lab/resources"), { JobStore } = require("./lab/jobstore");
const FN = require("./lab/funnel"), PR = require("./lab/props"), WT = require("./lab/witness"), SH = require("./lab/shards");
const DIST = require("./lab/distributed-careers");
const D = require("./diag"), { staticChecks } = require("./diag/static"), { aggregate } = require("./play/aggregate"), { STRATEGIES } = require("./play/strategies");

const args = process.argv.slice(2), cmd = args.find(a => !a.startsWith("--")) || "quick";
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const commit = (() => { try { return cp.execSync("git rev-parse --short HEAD", { cwd: ROOT, encoding: "utf8" }).trim(); } catch (e) { return "unknown"; } })();
const known = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "known-issues.json"), "utf8")).issues; } catch (e) { return []; } })();
const MATRIX = [["OH", "D"], ["TX", "R"], ["NE", "D"], ["CA", "R"], ["VT", "D"], ["FL", "R"], ["NH", "R"], ["WA", "D"], ["KY", "R"], ["NY", "D"]];
const NATURAL = Object.keys(STRATEGIES).filter(k => !STRATEGIES[k].controlled), CONTROLLED = Object.keys(STRATEGIES).filter(k => STRATEGIES[k].controlled);

function plan(mode) {
  const sd0 = +opt["seed-base"] || 101, Q = +opt.quarters, S = opt.strategies ? opt.strategies.split(",") : null, jobs = [];
  const add = (strategy, [st, pt], sd, quarters, extra) => jobs.push({ type: "play", spec: { strategy, st, pt, sd, quarters, every: 4, heavyEvery: extra && extra.heavyEvery || 12, ...(extra || {}) } });
  if (mode === "quick") {
    const q = Q || 12; for (const s of S || ["legislator", "climber", "grassroots", "chaos", "governor", "president", "congress", "comeback", "statesman"]) add(s, MATRIX[jobs.length % 2 ? 1 : 0], sd0 + jobs.length, q, { heavyEvery: 12 });
    jobs.push({ type: "determinism", spec: { strategy: "legislator", st: "OH", pt: "D", sd: 3, quarters: 10 } }, { type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } });
  } else if (mode === "full") {
    const q = Q || 40, n = +opt.seeds || 6; for (const s of S || Object.keys(STRATEGIES)) for (let i = 0, nn = s === "planner" ? Math.min(n, 2) : n; i < nn; i++) add(s, MATRIX[i % MATRIX.length], sd0 + i * 13 + s.length, q, { heavyEvery: 20 });
    for (let i = 0; i < 3; i++) jobs.push({ type: "determinism", spec: { strategy: ["legislator", "grassroots", "chaos"][i], st: ["OH", "TX", "NE"][i], pt: i % 2 ? "R" : "D", sd: 3 + i, quarters: 14 } });
    jobs.push({ type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } }, { type: "migrations", spec: { st: "TX", pt: "R", sd: 9 } });
  } else if (mode === "long") {
    const q = Q || 160, n = +opt.seeds || 8; for (const s of S || Object.keys(STRATEGIES)) for (let i = 0, nn = s === "planner" ? Math.min(n, 3) : n; i < nn; i++) add(s, MATRIX[i % MATRIX.length], sd0 + i * 17 + s.length, q, { heavyEvery: 40, every: 8 });
    for (let i = 0; i < 4; i++) add("idle", MATRIX[i], 900 + i, 200, { heavyEvery: 50, every: 8 });
    for (let i = 0; i < 4; i++) jobs.push({ type: "determinism", spec: { strategy: ["legislator", "grassroots", "chaos", "climber"][i], st: MATRIX[i][0], pt: MATRIX[i][1], sd: 30 + i, quarters: 30 } });
    jobs.push({ type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } });
  }
  return jobs;
}

const now = () => new Date().toISOString().replace("T", " ").slice(0, 19);
const say = (...a) => console.log(...a);

// CI-only optional preparation: the same plan, independent processes, existing JobStore.
async function prepareCareerShard(mode) {
  if (!["quick", "full", "long"].includes(mode) || opt.resume || opt["require-resume"]) throw Error("Career preparation needs quick/full/long and a fresh output directory");
  const prov = P.capture("qa.js " + args.join(" ")), all = plan(mode), jobs = SH.partition(all, opt["career-shard"]), t0 = Date.now();
  if (prov.dirty) throw Error("Distributed QA needs a clean source checkout");
  const out = path.resolve(opt.out || path.join(ROOT, "qa-report", mode)), store = new JobStore(path.join(out, "jobs"), SH.stamp(prov, process.version));
  store.clear();
  const workers = opt.jobs ? +opt.jobs : RES.governor({ perWorkerMB: 700, gpu: !opt["no-gpu-check"] });
  say("Career shard " + opt["career-shard"] + ": " + jobs.length + " of " + all.length + " cases");
  const res = await runPool(jobs, { jobs: workers, store, timeoutMs: (mode === "long" ? 3600 : 600) * 1000, onDone: (r, d, tot) => say(d + "/" + tot, r.job.type, JSON.stringify(r.job.spec), r.ok ? "ok" : "FAILED", r.wall + "ms") });
  const failed = res.filter(r => !r.ok);
  if (failed.length) throw Error(failed.length + " career workers failed: " + String(failed[0].error).slice(0, 500));
  SH.requireComplete(jobs, store);
  say("Career shard complete: " + jobs.length + " cases, " + ((Date.now() - t0) / 1000).toFixed(1) + "s");
}

async function distributedFull() {
  const action = opt.distributed;
  const flags = ["distributed","shards","out","timings","jobs","no-gui","no-perf","no-gpu-check","prop-seed","fail-on","shard","from"];
  if (cmd !== "full" || args.filter(a=>!a.startsWith("--")).length!==1 || Object.keys(opt).some(k=>!flags.includes(k)) ||
      new Set(args.filter(a=>a.startsWith("--")).map(a=>a.split("=")[0])).size!==args.length-1 ||
      !["prepare","assemble"].includes(action) || typeof opt.out!=="string" || opt["prop-seed"]!==String(DIST.SEED) ||
      !["no-gui","no-perf","no-gpu-check"].every(k=>opt[k]===true) || opt["fail-on"]!=="high" ||
      (opt.jobs!==undefined && !/^(?:[1-9]|1[0-6])$/.test(opt.jobs))) throw Error("Distributed full requires the fixed full simulation acceptance contract");
  const isCI = process.env.GITHUB_ACTIONS === "true";
  const run = isCI ? process.env.GITHUB_RUN_ID : process.env.REPUBLIC_SIM_RUN;
  const attempt = isCI ? process.env.GITHUB_RUN_ATTEMPT : process.env.REPUBLIC_SIM_ATTEMPT;
  const context = () => DIST.contract(ROOT,plan("full"),Number(opt.shards),opt.timings,run,attempt);
  const ctx = context(), out = path.resolve(opt.out);
  const matches = next => JSON.stringify(ctx.proof)===JSON.stringify(next.proof);
  if (action === "prepare") {
    const shard = ctx.shards.find(s=>s.index===Number(opt.shard));
    if (!shard || opt.from!==undefined) throw Error("Supply an exact shard index");
    DIST.fresh(out);
    const store = new JobStore(path.join(out,"jobs"),ctx.stamp);
    const workers = opt.jobs ? +opt.jobs : RES.governor({perWorkerMB:700,gpu:false});
    const results = await runPool(shard.cases,{jobs:workers,store,onDone:(r,n,total)=>say(n+"/"+total,r.job.type,r.ok?"ok":"FAILED",r.wall+"ms")});
    const failed = results.find(r=>!r.ok);
    if (failed) throw Error("Distributed case failed: "+JSON.stringify(failed.job)+" "+String(failed.error).slice(0,500));
    SH.requireComplete(shard.cases,store);
    if (!matches(context())) throw Error("Checkout or plan changed during shard execution");
    DIST.writeProof(out,ctx,shard);
    return;
  }
  if (typeof opt.from!=="string" || opt.shard!==undefined) throw Error("Supply the shard artifact directory");
  const proof = DIST.assemble(ctx,path.resolve(opt.from),out);
  opt.resume = opt["require-resume"] = true;
  const result = await runMode("full",ctx.stamp);
  if (!matches(context())) throw Error("Checkout or plan changed during assembly");
  if (result.rep.limits.some(x=>/planner rewind self-test could not run/i.test(x))) throw Error("Required simulation stage could not run");
  say("DISTRIBUTED_EVIDENCE "+JSON.stringify({cases:proof.cases,caseDigest:proof.caseDigest,summary:result.rep.summary,timings:result.rep.timings}));
  process.exitCode = exitCode(result.rep);
}

async function runMode(mode, distributedStamp) {
  const prov = P.capture("qa.js " + args.join(" ")), t0 = Date.now(), timings = {}, col = new D.Collector(), all = [], coverage = [], limits = [];
  const tick = (name, t) => { timings[name] = +((Date.now() - t) / 1000).toFixed(1); };
  // 1. static
  let t = Date.now(); const st = staticChecks(); col.add(st); tick("static checks", t); say(`static: ${st.length} findings`);
  // 2. careers in parallel
  t = Date.now(); const jobs = plan(mode), gov = opt.jobs ? +opt.jobs : RES.governor({ perWorkerMB: 700, want: +opt.max || undefined, gpu: !opt["no-gpu-check"] }), n = typeof gov === "function" ? gov(true).workers : gov;
  if (opt["require-resume"] && (!opt.resume || prov.dirty)) throw Error("--require-resume needs --resume and a clean checkout");
  const outDir = path.resolve(opt.out || path.join(ROOT, "qa-report", mode)), store = new JobStore(path.join(outDir, "jobs"), distributedStamp || (opt["require-resume"] ? SH.stamp(prov, process.version) : undefined));
  if (opt["require-resume"]) { SH.requireComplete(jobs, store); limits.push("Career cases were executed in separate runners on the same commit and Node version; report duration is assembly time, not end-to-end CI time."); }
  if (!opt.resume) store.clear(); const have = opt.resume ? store.count(jobs) : 0;
  if (typeof gov === "function") say(`${mode}: ${jobs.length} jobs; ${RES.describe(gov())}`); else say(`${mode}: ${jobs.length} jobs on ${n} workers (fixed)`);
  if (opt.resume) say(`resuming: ${have} of ${jobs.length} jobs already done by this exact source`);
  store.manifest({ mode, jobs: jobs.length, stamp: store.stamp, started: new Date().toISOString(), prov: prov.short });
  const normalPriority = mode === "quick" && process.platform === "win32" &&
    process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_ENVIRONMENT === "github-hosted" &&
    process.env.REPUBLIC_QA_WINDOWS_NORMAL_PRIORITY === "1";
  const res = await runPool(jobs, { jobs: gov, lowPriority: !normalPriority, store, resume: !!opt.resume, timeoutMs: (mode === "long" ? 3600 : 600) * 1000, onGovern: b => { if (!opt.quiet) say(`\n  [resources] ${b.workers} workers${b.why && b.why.length ? " — " + b.why.join("; ") : ""}`); }, onDone: (r, d, tot) => { if (!opt.quiet) process.stdout.write(`\r  ${d}/${tot} done  `); } });
  say(""); tick("careers and scenarios", t);
  if (opt["require-resume"] && res.some(r => !r.resumed)) throw Error("Distributed assembly unexpectedly executed a case");
  const slow = res.slice().sort((a,b)=>(b.ms||0)-(a.ms||0)).slice(0,8);
  for (const r of slow) say("case timing:", r.job.type, JSON.stringify(r.job.spec), r.ms || 0, "ms" + (r.resumed ? " (reused)" : ""));
  const runs = [], seen = new Set(); let quarters = 0, sweeps = 0;
  for (const r of res) {
    if (!r.ok) { col.add([{ check: "play.worker", key: "worker:" + JSON.stringify(r.job.spec || {}).slice(0, 80), system: "harness", sev: "high", title: "A QA job crashed or timed out", expect: "Every job finishes.", actual: String(r.error).slice(0, 700), src: [], fix: "Run the job alone: node tools/qa/qa.js repro with the same spec.", cfg: r.job.spec && r.job.spec.strategy ? { strategy: r.job.spec.strategy, st: r.job.spec.st, pt: r.job.spec.pt, sd: r.job.spec.sd } : null, q: null, label: "worker", extra: null }]); continue; }
    if (r.job.type === "play") {
      const x = r.res; runs.push(x); quarters += x.metrics.quarters; sweeps++;
      for (const f of x.findings) { const ff = { ...f, controlled: x.controlled }; col.map.has(ff.check + "|" + ff.key.replace(/\d+/g, "#")) ? (col.map.get(ff.check + "|" + ff.key.replace(/\d+/g, "#")).count += f.count || 1) : col.map.set(ff.check + "|" + ff.key.replace(/\d+/g, "#"), { ...ff, count: f.count || 1, examples: f.examples && f.examples.length ? f.examples : [{ cfg: f.cfg, q: f.q, actual: f.actual, label: f.label }] }); }
    } else col.add(r.res.findings.map(f => ({ ...f })));
  }
  const metrics = distributedStamp ? DIST.careerRecords(jobs, runs) : Object.fromEntries(runs.slice(0, 200).map(r => [r.label, r.metrics]));
  const ag = aggregate(runs); col.add(ag.observations); const funnel = FN.aggregate(runs); if (funnel.careers) coverage.push(...funnel.summary.lines.slice(0, 2));
  // a finding that only ever appeared in controlled scenarios is labeled so
  for (const e of col.map.values()) if (e.controlled && e.examples.every(x => x.cfg && STRATEGIES[x.cfg.strategy] && STRATEGIES[x.cfg.strategy].controlled)) e.controlled = true; else delete e.controlled;
  // 3. existing tools
  if (opt.tools || mode !== "quick" && !opt["no-tools"]) { t = Date.now(); for (const f of await existingTools(mode)) col.add([f]); tick("existing tools (fuzz, soak)", t); }
  // 3a. property-based tests and the saved regression corpus
  if (!opt["no-props"]) { t = Date.now(); const pr = PR.runAll({ runs: +opt["prop-runs"] || ({ quick: 2, full: 20, long: 60 }[mode] || 6), seed: +opt["prop-seed"] || (Date.now() % 9973), record: !!opt.record }); col.add(pr.findings); coverage.push(`property tests: ${pr.summary.map(x => x.id + " ×" + x.runs).join(", ")}; ${pr.corpus} saved regression case(s) replayed`); tick("property tests", t); }
  // 3a'. the laboratory's own instruments: a planner is only trustworthy if rewinding the game is exact
  if (!opt["no-props"]) { try { const { Bot } = require("./play/bot"), FK = require("./lab/fork"), b = new Bot({ st: "OH", pt: "D", sd: 12, start: "office", se: "comp" }, { label: "selftest" }); for (let i = 0; i < 6; i++) b.tick(); const r = FK.selfTest(b); if (!r.ok) col.add([{ check: "lab.fork-inexact", key: "fork", system: "harness", sev: "high", title: "The rewind used by the planning agent is not exact", expect: "Restoring a snapshot reproduces the game exactly, so what-if trials never leak into the real career.", actual: r.why, src: ["tools/qa/lab/fork.js"], fix: "A new piece of game state (a cache or module-level variable) is not covered by fork.js: add it to the UI/cache variable list.", cfg: null, q: null, label: "lab" }]); coverage.push("planner rewind self-test: " + (r.ok ? "exact" : "FAILED")); } catch (e) { limits.push("planner rewind self-test could not run: " + e.message); } }
  // 3b. performance (serial and quiet, after the parallel jobs)
  let perf = null; if (mode !== "quick" && !opt["no-perf"]) { t = Date.now(); const pr = await perfStage(false); perf = pr.perf; col.add(pr.findings); coverage.push(`performance: ${perf.qps} quarters/s (${perf.norm} normalized), 95th-percentile quarter ${perf.p95} ms, heap ${perf.heapMB} MB; ${perf.baselineRuns} earlier runs on this machine`); tick("performance", t); }
  // 4. GUI
  if (opt.gui || (mode !== "quick" && !opt["no-gui"])) { t = Date.now(); const g = await guiStage(mode); for (const f of g.findings) col.add([f]); coverage.push(...g.coverage); limits.push(...g.limits); tick("graphical checks", t); }
  else limits.push("Graphical checks were not run in this mode (use --gui or run full).");
  coverage.unshift(`${runs.length} careers, ${quarters} simulated quarters (${(quarters / 4).toFixed(0)} game years) across ${new Set(runs.map(r => r.spec.strategy)).size} strategies and ${new Set(runs.map(r => r.spec.st)).size} states`, `${D.REGISTRY.length} diagnostic checks run on each of ${sweeps} careers, repeatedly (every 4 quarters; render and save checks every ${mode === "full" ? 20 : mode === "long" ? 40 : 12})`, `static checks over ${fs.readdirSync(path.join(ROOT, "src")).length} source files, determinism replays, synthetic save-migration loads`);
  limits.push("Controlled scenarios (governor, president, congress, comeback) edit state once to reach rare situations; their findings are labeled and need natural-play confirmation.", "Careers are scripted by simple strategies, not people: unfun or confusing gameplay is invisible to them.", "Migration tests use synthetic downgrades of current saves; real archived old saves are not available.", "The headless game has no layout engine: visual and layout checks only happen in the graphical stage.");
  const findings = R.annotate(col.list(), known), rep = { backlog: R.knownStatus(findings, known), mode, when: now(), durationSec: +((Date.now() - t0) / 1000).toFixed(1), commit, provenance: prov, finishedAt: new Date().toISOString(), jobs: n, perf, funnel: funnel.careers ? { careers: funnel.careers, dominant: funnel.dominant, lines: funnel.summary.lines, table: FN.table(funnel), byRung: funnel.byRung } : null, resources: typeof gov === "function" ? { workers: n, why: gov().why } : null, findings, summary: R.summarize(findings), coverage, limits, timings, table: ag.table, fixes: null, metrics };
  rep.fixes = WT.verdictsFromRuns(rep, known, runs);
  const out = path.resolve(opt.out || path.join(ROOT, "qa-report", mode)); R.write(out, rep); try { H.saveLocal(rep); } catch (e) { say("history not saved: " + e.message); }
  return { rep, out };
}

/** serial, quiet measurements (one worker at a time so jobs do not disturb each other); returns {perf, findings} */
async function perfStage(quick) {
  const cal = PF.calibrate(), sc = PF.SCENARIOS.map(x => ({ ...x, quarters: quick ? Math.min(x.quarters, 20) : x.quarters, profile: true }));
  const res = await runPool(sc.map(spec => ({ type: "perf", spec })), { jobs: 1, timeoutMs: 900000, lowPriority: false, execArgv: ["--max-old-space-size=3072", "--expose-gc"] });
  const ok = res.filter(r => r.ok).map(r => r.res), bad = res.filter(r => !r.ok);
  const sum = PF.summarize(ok, cal), hist = H.loadAll({ remote: !!opt.remote }).filter(h => h.perf);
  const f = PF.regressions(sum, hist, P.machine().id); for (const b of bad) f.push({ check: "perf.regression", key: "crash:" + JSON.stringify(b.job.spec).slice(0, 40), system: "performance", sev: "high", title: "A performance scenario crashed", expect: "Every scenario completes.", actual: String(b.error).slice(0, 400), src: [], fix: "Reproduce with node tools/qa/qa.js repro.", cfg: null, q: null, label: "perf" });
  const agg = new Map(); for (const m of ok) for (const t of m.top) agg.set(t.fn, (agg.get(t.fn) || 0) + t.ms); const top = [...agg].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([fn, ms]) => ({ fn, ms }));
  return { perf: { ...sum, top, history: hist.length, baselineRuns: hist.filter(h => h.prov && h.prov.machine && h.prov.machine.id === P.machine().id).length }, findings: f, detail: ok };
}

async function existingTools(mode) {
  const run = (file, a) => new Promise(r => cp.execFile(process.execPath, [path.join(ROOT, file), ...a], { cwd: ROOT, timeout: 1800000, maxBuffer: 1 << 26 }, (e, so, se) => r({ so: String(so || ""), se: String(se || ""), code: e ? e.code || 1 : 0 })));
  const out = [], mk = (check, title, actual, src) => ({ check, key: check + ":" + actual.slice(0, 60), system: "game code", sev: "high", title, expect: "The existing stress tool reports no exceptions.", actual: actual.slice(0, 600), src: src || [], fix: "Run the tool directly to reproduce: " + check.replace("tool.", "node tools/") + ".js", cfg: null, q: null, label: check, extra: null });
  const [fz, sk] = await Promise.all([run("tools/fuzz.js", mode === "long" ? ["24", "40"] : ["6", "24"]), run("tools/soak.js", mode === "long" ? ["120", "1", "6"] : ["32", "1", "4"])]);
  for (const l of fz.so.split("\n").slice(1)) if (l.trim() && !/no exceptions/.test(l)) out.push(mk("tool.fuzz", "tools/fuzz.js found an exception", l));
  if (fz.code) out.push(mk("tool.fuzz", "tools/fuzz.js crashed", fz.se || "exit " + fz.code));
  const m = sk.so.split("PROBLEMS:\n")[1]; if (m) for (const p of m.split(/\n- /).filter(Boolean)) out.push(mk("tool.soak", "tools/soak.js found a problem", p.replace(/\n\s+/g, " ")));
  if (sk.code) out.push(mk("tool.soak", "tools/soak.js crashed", sk.se || "exit " + sk.code));
  return out;
}

async function guiStage(mode) {
  let gui; try { gui = require("./gui/gui"); } catch (e) { return { findings: [], coverage: [], limits: ["GUI module unavailable: " + e.message] }; }
  try { return await gui.run({ mode, outDir: path.resolve(opt.out || path.join(ROOT, "qa-report", mode)), quiet: !!opt.quiet }); }
  catch (e) { return { findings: [{ check: "gui.runner", key: "runner", system: "harness", sev: "info", title: "Graphical checks could not run", expect: "Playwright and Chromium are installed.", actual: String(e && e.message).slice(0, 300), src: [], fix: "Install Playwright (see docs/QA.md, 'Graphical checks').", cfg: null, q: null, label: "gui", extra: null }], coverage: [], limits: ["Graphical checks could not run: " + String(e && e.message).slice(0, 120)] }; }
}

function printSummary(rep, out) {
  const S = rep.summary; say(`\nQA ${rep.mode}: ${S.total} findings (${S.new} new, ${S.known} known)  ` + Object.keys(R.SEV).filter(k => S.bySeverity[k]).map(k => `${S.bySeverity[k]} ${k}`).join(", ") + `   [${rep.durationSec}s]`);
  for (const f of rep.findings.filter(f => !f.known && !(f.extra && f.extra.observation)).slice(0, 25)) say(`  NEW  ${f.sev.padEnd(8)} ${f.id} ${f.check} — ${String(f.actual).slice(0, 110)}`);
  for (const f of rep.findings.filter(f => f.known).slice(0, 12)) say(`  known ${f.sev.padEnd(7)} ${f.id} ${f.known.id} ${f.check}`);
  say(`Report: ${path.relative(process.cwd(), path.join(out, "REPORT.md"))}  ${path.relative(process.cwd(), path.join(out, "report.html"))}`);
  say("Reminder: passing automated checks does not show the game is fun, fair or polished; keep the human playtest (docs/QA.md).");
}
const failOn = () => { const v = opt["fail-on"] || "high"; return v === "never" ? -1 : R.SEV[v]; };
function exitCode(rep) { const lim = failOn(); if (lim < 0) return 0; return rep.findings.some(f => !f.known && !(f.extra && f.extra.observation) && R.SEV[f.sev] <= lim) ? 1 : 0; }

// ---------------------------------------------------------------------------------------------------------------- commands
(async () => {
  if (opt.distributed) { await distributedFull(); return; }
  if (opt["career-shard"]) { await prepareCareerShard(cmd); process.exit(0); }
  else if (cmd === "verify") { // full matrix + the per-item status of every triaged backlog entry (used to decide which exemptions can be removed)
    opt.gui = opt.gui !== false; const { rep, out } = await runMode("full"); printSummary(rep, out);
    say("\nBacklog items against this run:"); for (const b of rep.backlog) say(`  ${b.id.padEnd(7)} ${b.check.padEnd(22)} ${(b.key || "").padEnd(18)} ${b.status}${b.occurrences ? " (" + b.occurrences + ")" : ""}`);
    const cand = [...new Set(rep.backlog.filter(b => !b.findings).map(b => b.id))].filter(id => !rep.backlog.some(b => b.id === id && b.findings)); say(cand.length ? `\nNot seen anywhere in this run: ${cand.join(", ")}. Read the source and the item's repro before removing the entry.` : "\nEvery triaged item still reproduces."); process.exit(exitCode(rep)); }
  else if (cmd === "perf") { // performance laboratory only
    const prov = P.capture("qa.js perf"), t0 = Date.now(), pr = await perfStage(!!opt.quick); const p = pr.perf;
    say(`Performance on ${prov.machine.cpu} (${prov.machine.cores} cores, node ${prov.machine.node}), benchmark ${(PF.calibrate(1)).ms} ms`);
    for (const x of p.scenarios) say(`  ${x.s.padEnd(18)} ${String(x.qps).padStart(6)} quarters/s   95th pct ${String(x.p95).padStart(6)} ms   state ${String(x.stateKB).padStart(5)} KB   late/early ${x.growth}x`);
    say(`  total ${p.qps} quarters/s, normalized ${p.norm}, heap ${p.heapMB} MB, rss ${p.rssMB} MB; compared with ${p.baselineRuns} earlier runs on this machine`); say("  Where the time goes (self time, all scenarios):"); for (const t of p.top.slice(0, opt.profile ? 15 : 6)) say(`    ${String(t.ms).padStart(6)} ms  ${t.fn}`);
    const findings = R.annotate(pr.findings, known), rep = { mode: "perf", when: now(), durationSec: +((Date.now() - t0) / 1000).toFixed(1), commit, provenance: prov, finishedAt: new Date().toISOString(), jobs: 1, findings, summary: R.summarize(findings), coverage: [`${p.scenarios.length} scenarios, ${p.quarters} quarters`], limits: ["Timing depends on what else the PC is doing; the governor does not run while this measures."], timings: {}, backlog: [], table: [], metrics: {}, perf: p };
    R.write(path.resolve(opt.out || path.join(ROOT, "qa-report", "perf")), rep); try { H.saveLocal(rep); } catch (e) { }
    for (const f of findings) say(`  ${f.sev} ${f.check} ${f.actual}`); process.exit(findings.some(f => R.SEV[f.sev] <= 1 && !f.known) ? 1 : 0);
  }
  else if (cmd === "quick" || cmd === "full" || cmd === "long") { const { rep, out } = await runMode(cmd); printSummary(rep, out); process.exit(exitCode(rep)); }
  else if (cmd === "doctor") { const DR = require("./lab/doctor"), d = DR.diagnose({ network: !!opt.network }); DR.print(d, say); process.exit(d.ok ? 0 : 1); }
  else if (cmd === "compare") { // history by tested commit: qa.js compare [A] [B] [--mode=full] [--remote]
    const refs = args.filter(a => !a.startsWith("--")).slice(1), mode = opt.mode || undefined, all = H.loadAll({ remote: !!opt.remote });
    if (!all.length) { say("No QA history yet. Run `node tools/qa/qa.js quick` first (each run leaves a summary in qa-report/history)."); process.exit(0); }
    if (refs.length === 0 || opt.trend) { const m = mode || (all[all.length - 1].mode); say(`History of ${m} runs (oldest first):`); for (const t of H.trend(all, m, +opt.last || 12)) say(`  ${String(t.commit).padEnd(10)} ${String(t.when || "").padEnd(20)} findings ${String(t.total).padStart(3)}  new ${t.new}  perf ${t.perf == null ? "-" : t.perf}`); if (refs.length === 0) process.exit(0); }
    const B = H.pick(all, refs[1] || "latest", mode), A = H.pick(all, refs[0] && refs.length > 1 ? refs[0] : "previous", mode);
    if (!A || !B) { say(`Need two runs to compare (found ${all.filter(e => !mode || e.mode === mode).length}).`); process.exit(0); }
    const d = H.diff(A, B); say(`\nComparing ${H.show(A)}  ->  ${H.show(B)}`);
    say(`  appeared: ${d.appeared.length}   resolved: ${d.resolved.length}   changed count: ${d.changed.length}   unchanged: ${d.unchanged}`);
    for (const x of d.appeared.slice(0, 20)) say(`    + ${x.sev.padEnd(8)} ${x.k}${x.known ? "  (known " + x.known + ")" : "  NEW"}`); for (const x of d.resolved.slice(0, 20)) say(`    - ${x.sev.padEnd(8)} ${x.k}  (gone)`); for (const x of d.changed.slice(0, 10)) say(`    ~ ${x.k}: ${x.from} -> ${x.to}`);
    if (d.perf) say(`  performance: ${d.perf.qpsFrom} -> ${d.perf.qpsTo} quarters/s, normalized ${d.perf.change > 0 ? "+" : ""}${d.perf.change}%`);
    if (A.prov && B.prov && A.prov.commit && B.prov.commit && A.prov.commit !== B.prov.commit) { const gl = P.git(["log", "--oneline", `${A.prov.commit}..${B.prov.commit}`]); if (gl) say(`  commits between them:\n    ` + gl.split("\n").slice(0, 12).join("\n    ")); }
    process.exit(0);
  }
  else if (cmd === "props") { // property-based testing: qa.js props [--runs=N] [--seed=N] [--only=id,id] [--record] [--replay='{"prop":..,"value":..}']
    if (opt.replay) { const c = JSON.parse(opt.replay), p = PR.PROPS.find(x => x.id === c.prop); if (!p) { say("unknown property; available: " + PR.PROPS.map(x => x.id).join(", ")); process.exit(2); } const why = p.test(c.value); say(why ? "FAILS: " + why : "holds (the defect is not reproduced)"); process.exit(why ? 1 : 0); }
    const seed = +opt.seed || (Date.now() % 9973); say(`Properties (seed ${seed}; rerun with --seed=${seed} to get the same inputs):`);
    const r = PR.runAll({ runs: +opt.runs || 20, seed, only: opt.only ? opt.only.split(",") : undefined, record: !!opt.record, say }); for (const f of r.findings) say(`\n${f.sev} ${f.check}\n  ${f.actual}\n  repro: ${f.repro}`);
    say(r.findings.length ? `\n${r.findings.length} property failure(s)${opt.record ? " saved to tools/qa/corpus/props.json" : " (add --record to keep them as permanent regression cases)"}.` : `\nall properties hold (${r.corpus} saved cases also replayed).`); process.exit(r.findings.length ? 1 : 0);
  }
  else if (cmd === "fixes") { // did the fixes work? plays enough natural careers of the right kinds, then judges every backlog item
    const kinds = [...new Set(Object.values(WT.WIT).flatMap(w => w.kinds))].filter(k => STRATEGIES[k]); opt.strategies = opt.strategies || kinds.join(","); opt.quarters = opt.quarters || "30"; opt.seeds = opt.seeds || "4"; opt["no-gui"] = true; opt["no-tools"] = true; opt["no-perf"] = true;
    const { rep, out } = await runMode("full"); printSummary(rep, out); say("\nGameplay fixes:\n" + WT.table(rep.fixes)); const ok = rep.fixes.filter(v => v.verdict === "VERIFIED").map(v => v.id);
    say(ok.length ? `\nVerified fixed: ${ok.join(", ")}. They can be removed from tools/qa/known-issues.json (tell Session 1 or do it in a QA PR).` : "\nNo item could be verified as fixed yet.");
    fs.writeFileSync(path.join(out, "FIXES.md"), "# Gameplay fix verification\n\n" + WT.table(rep.fixes) + "\n"); process.exit(0);
  }
  else if (cmd === "static") { const f = R.annotate(staticChecks(), known); for (const x of f) say(x.sev, x.check, x.actual); say(f.length ? `${f.length} static findings` : "static checks: clean"); process.exit(f.some(x => !x.known && R.SEV[x.sev] <= 1) ? 1 : 0); }
  else if (cmd === "checks") { for (const c of D.REGISTRY) say(`${c.id.padEnd(22)} ${c.sev.padEnd(8)} ${c.system.padEnd(14)} ${c.heavy ? "heavy " : "      "}${c.title}`); say(`${D.REGISTRY.length} checks`); }
  else if (cmd === "determinism") { const { determinism, migrations } = require("./play/determinism"); const a = determinism({ strategy: opt.strategy || "legislator", st: opt.st || "OH", pt: opt.pt || "D", sd: +opt.sd || 3, quarters: +opt.quarters || 12 }), b = migrations({}); const f = [...a.findings, ...b.findings]; for (const x of f) say(x.sev, x.check, x.title, "\n   ", x.actual.slice(0, 500)); say(f.length ? `${f.length} findings` : "determinism and migrations: clean"); process.exit(f.length ? 1 : 0); }
  else if (cmd === "repro") {
    const { Bot } = require("./play/bot"); const S = STRATEGIES[opt.strategy || "legislator"]; if (!S) { say("unknown strategy; available: " + Object.keys(STRATEGIES).join(", ")); process.exit(2); }
    const bot = new Bot({ st: opt.st || "OH", pt: opt.pt || "D", sd: +opt.sd || 1, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "repro", controlled: S.controlled }); if (S.setup) S.setup(bot);
    const Q = opt.q !== undefined ? +opt.q : 24; let i = 0; for (; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } bot.tick(); }
    const f = D.sweep(bot.g, { cfg: bot.repro({ strategy: opt.strategy || "legislator" }), q: bot.q, only: opt.check && opt.check !== "play.exception" ? [opt.check] : undefined }); for (const e of bot.errors) f.push(e);
    say(`Replayed ${i} quarters (quarter ${bot.q}, office ${bot.lastOff}).`); for (const x of f) say(`${x.sev} ${x.check} ${x.key}: ${x.actual}`); say(f.length ? `${f.length} findings` : "no findings at this point");
    if (opt.save) { fs.writeFileSync(opt.save, bot.g.run("saveText()")); say("Save written to " + opt.save + " (open the game, Save & Load, Import file)"); }
  }
  else if (cmd === "reload") { // does saving and loading change what happens next? qa.js reload --strategy=climber --st=PA --pt=D --sd=271 --q=48 --more=16
    const { Bot } = require("./play/bot"), RL = require("./lab/reload"), S = STRATEGIES[opt.strategy || "climber"]; if (!S) { say("unknown strategy; available: " + Object.keys(STRATEGIES).join(", ")); process.exit(2); }
    const bot = new Bot({ st: opt.st || "OH", pt: opt.pt || "D", sd: +opt.sd || 1, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "reload", controlled: S.controlled }); if (S.setup) S.setup(bot);
    const Q = opt.q !== undefined ? +opt.q : 24; for (let i = 0; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } bot.tick(); }
    say(`Played ${Q} quarters (quarter ${bot.q}, office ${bot.lastOff}${S.controlled ? ", CONTROLLED scenario" : ", natural play"}).`); const rep = RL.compare(bot, +opt.more || 16); for (const l of RL.lines(rep)) say(l); process.exit(rep.visible ? 1 : 0);
  }
  else if (cmd === "gui") { const gui = require("./gui/gui"); const g = await gui.run({ mode: opt.quick ? "quick" : "full", outDir: path.resolve(opt.out || path.join(ROOT, "qa-report", "gui")), quiet: false, only: opt.tab, width: opt.width && +opt.width, sd: opt.sd && +opt.sd, headed: !!opt.headed }); const f = R.annotate(g.findings.map(x => ({ ...x, count: 1, examples: [] })), known); for (const x of f) say(`${x.sev} ${x.check} ${x.title}: ${String(x.actual).slice(0, 200)}${x.screenshot ? "  [" + x.screenshot + "]" : ""}`); say(f.length + " graphical findings"); process.exit(f.some(x => R.SEV[x.sev] <= 1 && !x.known) ? 1 : 0); }
  else if (cmd === "advise") { // what the planner advisor tells a vision model: qa.js advise [--st=OH --pt=D --sd=1 --q=24] (one career, prints the prompt block) or --bench [--q=80]
    if (opt.bench) { const B = require("./lab/advisor-bench"), rep = B.run({ q: opt.q && +opt.q, strategy: opt.strategy }); say(B.table(rep)); process.exit(rep.disagree ? 1 : 0); }
    const { Bot } = require("./play/bot"), A = require("./lab/advisor"), S = STRATEGIES[opt.strategy || "climber"], bot = new Bot({ st: opt.st || "OH", pt: opt.pt || "D", sd: +opt.sd || 1, start: S.start, se: S.se || "comp" }, { label: "advise" });
    const Q = opt.q !== undefined ? +opt.q : 24; for (let i = 0; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } bot.tick(); }
    const a = A.adviseWith(e => bot.g.run(e)); say(A.render(a)); if (opt.json) say(JSON.stringify(a, null, 1)); process.exit(0);
  }
  else if (cmd === "longcareer") { // BL-040: qa.js longcareer [--q=200] [--every=20] [--strategy=climber] [--st=OH --pt=D --sd=42] [--phase=growth,quota,corrupt,migrate,reload]
    const LC = require("./lab/longcareer"), ph = String(opt.phase || "growth,quota,corrupt,migrate,reload").split(","), c = { st: opt.st || "OH", pt: opt.pt || "D", sd: +opt.sd || 42 }, q = +opt.q || 200, out = {};
    const gr = LC.growth(c, { q, every: +opt.every || 20, strategy: opt.strategy }); say(LC.table(gr)); out.growth = { ...gr, bot: undefined };
    if (ph.includes("quota")) { const r = LC.quota(c, { q: Math.max(q, 220), strategy: opt.strategy }); out.quota = r; say(`Storage fills at 5 MB (simulated): first failed autosave at quarter ${r.firstFail}; messages the player saw: ${r.messages.map(m => `q${m.q} "${m.text}"`).join(" | ") || "none"}; stored save behind by ${r.staleAt.map(s => `${s.behind} quarters at q${s.q}`).join(", ") || "n/a"}; manual save then says: "${r.manualMessage}"`); }
    if (ph.includes("corrupt")) { const rows = LC.corrupt(gr.bot.g); out.corrupt = rows; say("Damaged saves (controlled): " + rows.map(r => `${r.name}: ${r.refused ? "refused" : "ACCEPTED" + (r.poolBefore !== undefined ? ` (people kept: ${r.poolBefore} before, ${r.poolAfter} after)` : "")}${r.thrown ? " THREW " + r.thrown : ""}${r.refused && !r.intact ? " GAME CHANGED" : ""}`).join("; ")); }
    if (ph.includes("migrate")) { const rows = LC.migrations(gr.bot.g); out.migrate = rows; say("Older saves (controlled): " + rows.map(r => `v${r.from}->v${r.to}: ${r.loaded ? "loads" : "REFUSED"}${r.loaded ? (r.played ? " and plays" : " but does not advance") : ""}${r.err ? " " + r.err : ""}`).join("; ")); }
    if (ph.includes("reload")) { const r = LC.reload(gr.bot, 8); out.reload = r; say("Reload at quarter " + q + ": " + (r.loaded ? `${r.fields} stored fields differ at load; ${r.visible ? "VISIBLE DIFFERENCE: " + JSON.stringify(r.visible).slice(0, 200) : "nothing a player can see differs over 8 quarters"}` : "THE SAVE DID NOT LOAD")); }
    if (opt.out) { fs.mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true }); fs.writeFileSync(path.resolve(opt.out), JSON.stringify({ ...out, commit }, null, 1)); } process.exit(0);
  }
  else if (cmd === "hybrid") { // scorecard for a local vision playtest report: qa.js hybrid [--report=FILE | latest.json on origin/qa-local-reports] [--refs] [--gui=qa-report/gui/report.json]
    const H = require("./lab/hybrid-bench"), refFile = path.join(__dirname, "lab", "hybrid-refs.json");
    if (opt.refs) { const r = H.reference({ engine: commit }); fs.writeFileSync(refFile, JSON.stringify(r, null, 1)); say("Reference careers written to " + path.relative(ROOT, refFile)); say(JSON.stringify(r.citizen)); process.exit(0); }
    const rep = H.load(opt.report), refs = fs.existsSync(refFile) ? JSON.parse(fs.readFileSync(refFile, "utf8")) : null; let gui = null; try { const gp = path.resolve(opt.gui || path.join(ROOT, "qa-report", "gui", "report.json")); if (fs.existsSync(gp)) { const g = JSON.parse(fs.readFileSync(gp, "utf8")); gui = { file: path.relative(ROOT, gp), findings: (g.findings || g.items || []).length }; } } catch (e) { /* none */ }
    const sc = H.score(rep, refs, gui); for (const l of H.lines(sc)) say(l); if (opt.json) say(JSON.stringify(sc, null, 1)); process.exit(0);
  }
  else if (cmd === "profile") { // player-facing speed in a real browser: qa.js profile [--q=120] [--st=OH] [--pt=D] [--sd=42] [--game=DIR]
    const pr = require("./gui/profile"), rep = await pr.main({ q: opt.q, st: opt.st, pt: opt.pt, sd: opt.sd, tabs: opt.tabs, game: opt.game }); say(pr.table(rep));
    const out = path.resolve(opt.out || path.join(ROOT, "qa-report", "profile.json")); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify({ ...rep, commit }, null, 1)); process.exit(rep.findings.length ? 1 : 0);
  }
  else if (cmd === "portraits") { // render performance with a populated portrait library (synthetic by default; --lib=DIR to measure a real one)
    const pp = require("./gui/portrait-perf"), rep = await pp.main({ ids: opt.ids, lib: opt.lib, missing: opt.missing, seed: opt.seed, tabs: opt.tabs }); say(pp.table(rep));
    const out = path.resolve(opt.out || path.join(ROOT, "qa-report", "portraits.json")); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify({ ...rep, commit }, null, 1)); process.exit(rep.findings.length ? 1 : 0);
  }
  else { say("commands: quick | full | long | verify | perf | doctor | compare | props | fixes | dashboard | repro | static | determinism | checks | gui | advise | longcareer | hybrid | portraits"); process.exit(2); }
})().catch(e => { console.error("QA runner failed:", e && e.stack || e); process.exit(3); });
