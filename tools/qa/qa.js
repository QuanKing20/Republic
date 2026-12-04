#!/usr/bin/env node
"use strict";
// Republic quality inspection: one command, three depths.
//   node tools/qa/qa.js quick      ~30 s   static checks, 8 short careers, determinism, migrations      (pull requests)
//   node tools/qa/qa.js full       ~5 min  every strategy x 6 states, 40 quarters, GUI sweep, fuzz/soak   (before merging a milestone)
//   node tools/qa/qa.js long       hours   40-year careers, 50-year idle worlds, GUI at all sizes        (nightly / manual)
// Other commands: repro, static, determinism, checks, gui, report. Options: --jobs=N --out=DIR --quarters=N --seeds=N --strategies=a,b --fail-on=high|medium|never --gui --tools --no-gui
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../.."), R = require("./report"), { runPool } = require("./pool");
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
    const q = Q || 40, n = +opt.seeds || 6; for (const s of S || Object.keys(STRATEGIES)) for (let i = 0; i < n; i++) add(s, MATRIX[i % MATRIX.length], sd0 + i * 13 + s.length, q, { heavyEvery: 20 });
    for (let i = 0; i < 3; i++) jobs.push({ type: "determinism", spec: { strategy: ["legislator", "grassroots", "chaos"][i], st: ["OH", "TX", "NE"][i], pt: i % 2 ? "R" : "D", sd: 3 + i, quarters: 14 } });
    jobs.push({ type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } }, { type: "migrations", spec: { st: "TX", pt: "R", sd: 9 } });
  } else if (mode === "long") {
    const q = Q || 160, n = +opt.seeds || 8; for (const s of S || Object.keys(STRATEGIES)) for (let i = 0; i < n; i++) add(s, MATRIX[i % MATRIX.length], sd0 + i * 17 + s.length, q, { heavyEvery: 40, every: 8 });
    for (let i = 0; i < 4; i++) add("idle", MATRIX[i], 900 + i, 200, { heavyEvery: 50, every: 8 });
    for (let i = 0; i < 4; i++) jobs.push({ type: "determinism", spec: { strategy: ["legislator", "grassroots", "chaos", "climber"][i], st: MATRIX[i][0], pt: MATRIX[i][1], sd: 30 + i, quarters: 30 } });
    jobs.push({ type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } });
  }
  return jobs;
}

const now = () => new Date().toISOString().replace("T", " ").slice(0, 19);
const say = (...a) => console.log(...a);

async function runMode(mode) {
  const t0 = Date.now(), timings = {}, col = new D.Collector(), all = [], coverage = [], limits = [];
  const tick = (name, t) => { timings[name] = +((Date.now() - t) / 1000).toFixed(1); };
  // 1. static
  let t = Date.now(); const st = staticChecks(); col.add(st); tick("static checks", t); say(`static: ${st.length} findings`);
  // 2. careers in parallel
  t = Date.now(); const jobs = plan(mode), n = +opt.jobs || Math.max(1, Math.min(8, os.cpus().length - 1));
  say(`${mode}: ${jobs.length} jobs on ${n} workers`);
  const res = await runPool(jobs, { jobs: n, timeoutMs: (mode === "long" ? 3600 : 600) * 1000, onDone: (r, d, tot) => { if (!opt.quiet) process.stdout.write(`\r  ${d}/${tot} done  `); } });
  say(""); tick("careers and scenarios", t);
  const runs = [], seen = new Set(); let quarters = 0, sweeps = 0;
  for (const r of res) {
    if (!r.ok) { col.add([{ check: "play.worker", key: "worker:" + JSON.stringify(r.job.spec || {}).slice(0, 80), system: "harness", sev: "high", title: "A QA job crashed or timed out", expect: "Every job finishes.", actual: String(r.error).slice(0, 700), src: [], fix: "Run the job alone: node tools/qa/qa.js repro with the same spec.", cfg: r.job.spec && r.job.spec.strategy ? { strategy: r.job.spec.strategy, st: r.job.spec.st, pt: r.job.spec.pt, sd: r.job.spec.sd } : null, q: null, label: "worker", extra: null }]); continue; }
    if (r.job.type === "play") {
      const x = r.res; runs.push(x); quarters += x.metrics.quarters; sweeps++;
      for (const f of x.findings) { const ff = { ...f, controlled: x.controlled }; col.map.has(ff.check + "|" + ff.key.replace(/\d+/g, "#")) ? (col.map.get(ff.check + "|" + ff.key.replace(/\d+/g, "#")).count += f.count || 1) : col.map.set(ff.check + "|" + ff.key.replace(/\d+/g, "#"), { ...ff, count: f.count || 1, examples: f.examples && f.examples.length ? f.examples : [{ cfg: f.cfg, q: f.q, actual: f.actual, label: f.label }] }); }
    } else col.add(r.res.findings.map(f => ({ ...f })));
  }
  const ag = aggregate(runs); col.add(ag.observations);
  // a finding that only ever appeared in controlled scenarios is labeled so
  for (const e of col.map.values()) if (e.controlled && e.examples.every(x => x.cfg && STRATEGIES[x.cfg.strategy] && STRATEGIES[x.cfg.strategy].controlled)) e.controlled = true; else delete e.controlled;
  // 3. existing tools
  if (opt.tools || mode !== "quick" && !opt["no-tools"]) { t = Date.now(); for (const f of await existingTools(mode)) col.add([f]); tick("existing tools (fuzz, soak)", t); }
  // 4. GUI
  if (opt.gui || (mode !== "quick" && !opt["no-gui"])) { t = Date.now(); const g = await guiStage(mode); for (const f of g.findings) col.add([f]); coverage.push(...g.coverage); limits.push(...g.limits); tick("graphical checks", t); }
  else limits.push("Graphical checks were not run in this mode (use --gui or run full).");
  coverage.unshift(`${runs.length} careers, ${quarters} simulated quarters (${(quarters / 4).toFixed(0)} game years) across ${new Set(runs.map(r => r.spec.strategy)).size} strategies and ${new Set(runs.map(r => r.spec.st)).size} states`, `${D.REGISTRY.length} diagnostic checks run on each of ${sweeps} careers, repeatedly (every 4 quarters; render and save checks every ${mode === "full" ? 20 : mode === "long" ? 40 : 12})`, `static checks over ${fs.readdirSync(path.join(ROOT, "src")).length} source files, determinism replays, synthetic save-migration loads`);
  limits.push("Controlled scenarios (governor, president, congress, comeback) edit state once to reach rare situations; their findings are labeled and need natural-play confirmation.", "Careers are scripted by simple strategies, not people: unfun or confusing gameplay is invisible to them.", "Migration tests use synthetic downgrades of current saves; real archived old saves are not available.", "The headless game has no layout engine: visual and layout checks only happen in the graphical stage.");
  const findings = R.annotate(col.list(), known), rep = { backlog: R.knownStatus(findings, known), mode, when: now(), durationSec: +((Date.now() - t0) / 1000).toFixed(1), commit, jobs: n, findings, summary: R.summarize(findings), coverage, limits, timings, table: ag.table, metrics: Object.fromEntries(runs.slice(0, 200).map(r => [r.label, r.metrics])) };
  const out = path.resolve(opt.out || path.join(ROOT, "qa-report", mode)); R.write(out, rep);
  return { rep, out };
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
  if (cmd === "verify") { // full matrix + the per-item status of every triaged backlog entry (used to decide which exemptions can be removed)
    opt.gui = opt.gui !== false; const { rep, out } = await runMode("full"); printSummary(rep, out);
    say("\nBacklog items against this run:"); for (const b of rep.backlog) say(`  ${b.id.padEnd(7)} ${b.check.padEnd(22)} ${(b.key || "").padEnd(18)} ${b.status}${b.occurrences ? " (" + b.occurrences + ")" : ""}`);
    const cand = [...new Set(rep.backlog.filter(b => !b.findings).map(b => b.id))].filter(id => !rep.backlog.some(b => b.id === id && b.findings)); say(cand.length ? `\nNot seen anywhere in this run: ${cand.join(", ")}. Read the source and the item's repro before removing the entry.` : "\nEvery triaged item still reproduces."); process.exit(exitCode(rep)); }
  else if (cmd === "quick" || cmd === "full" || cmd === "long") { const { rep, out } = await runMode(cmd); printSummary(rep, out); process.exit(exitCode(rep)); }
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
  else if (cmd === "gui") { const gui = require("./gui/gui"); const g = await gui.run({ mode: opt.quick ? "quick" : "full", outDir: path.resolve(opt.out || path.join(ROOT, "qa-report", "gui")), quiet: false, only: opt.tab, width: opt.width && +opt.width, sd: opt.sd && +opt.sd, headed: !!opt.headed }); const f = R.annotate(g.findings.map(x => ({ ...x, count: 1, examples: [] })), known); for (const x of f) say(`${x.sev} ${x.check} ${x.title}: ${String(x.actual).slice(0, 200)}${x.screenshot ? "  [" + x.screenshot + "]" : ""}`); say(f.length + " graphical findings"); process.exit(f.some(x => R.SEV[x.sev] <= 1 && !x.known) ? 1 : 0); }
  else { say("commands: quick | full | long | verify | repro | static | determinism | checks | gui"); process.exit(2); }
})().catch(e => { console.error("QA runner failed:", e && e.stack || e); process.exit(3); });
