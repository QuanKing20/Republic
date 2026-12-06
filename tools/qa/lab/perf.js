"use strict";
// Performance laboratory: how fast does the simulation run, how much memory does it hold, and which game functions cost the time?
// Measurements are taken in a quiet single worker. Because a PC is never exactly as fast as it was yesterday, throughput is also expressed
// against a small fixed benchmark (`norm`), so two machines, or one machine on two days, can be compared fairly.
const os = require("node:os");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");

/** a fixed, deterministic CPU workload (about 150 ms): integer math, array sorts and string building like the simulation does */
function calibrate(times = 3) { let best = null; for (let i = 0; i < times; i++) { const r = once(); if (!best || r.ms < best.ms) best = r; } return best; }
function once() {
  const t = process.hrtime.bigint(); let x = 12345, a = []; for (let i = 0; i < 3e6; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; if (i % 30 === 0) a.push(x); }
  a.sort((p, q) => p - q); let s = ""; for (let i = 0; i < 40000; i++) s += (a[i % a.length] % 97).toString(36);
  const ms = Number(process.hrtime.bigint() - t) / 1e6; return { ms: +ms.toFixed(1), check: s.length };
}
const pct = (v, p) => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

function startProfile() { try { const insp = require("node:inspector"), ses = new insp.Session(); ses.connect(); ses.post("Profiler.enable"); ses.post("Profiler.start"); return ses; } catch (e) { return null; } }
function stopProfile(ses, top = 14) {
  if (!ses) return []; let prof; ses.post("Profiler.stop", (e, r) => { prof = r && r.profile; }); try { ses.disconnect(); } catch (e) { } if (!prof) return [];
  const self = new Map(), byId = new Map(prof.nodes.map(n => [n.id, n]));
  for (let i = 0; i < prof.samples.length; i++) { const n = byId.get(prof.samples[i]), dt = (prof.timeDeltas[i] || 0) / 1000; if (!n) continue; const cf = n.callFrame, f = (cf.functionName || "(anonymous)") + " " + String(cf.url || "").replace(/^.*[\\/]/, "") + ":" + (cf.lineNumber + 1); self.set(f, (self.get(f) || 0) + dt); }
  const tot = [...self.values()].reduce((a, b) => a + b, 0) || 1; return [...self].filter(([f]) => !/^\(idle\)|^\(program\)|^\(garbage/.test(f)).sort((a, b) => b[1] - a[1]).slice(0, top).map(([f, ms]) => ({ fn: f, ms: +ms.toFixed(0), pct: +(100 * ms / tot).toFixed(1) }));
}
/** run one career without any diagnostic sweeps and measure it. spec: {strategy, st, pt, sd, quarters, profile} */
function measure(spec) {
  const S = STRATEGIES[spec.strategy] || { start: "office", quarter() { } }, Q = spec.quarters || 40;
  const bot = new Bot({ st: spec.st || "OH", pt: spec.pt || "D", sd: spec.sd || 1, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "perf", controlled: S.controlled });
  if (S.setup) S.setup(bot); if (global.gc) global.gc();
  let sErr = 0, sFirst = ""; const m0 = process.memoryUsage(), ticks = [], state = [], prof = spec.profile ? startProfile() : null, t0 = process.hrtime.bigint();
  for (let i = 0; i < Q && !bot.crashed; i++) {
    try { S.quarter && S.quarter(bot, i); } catch (e) { sErr++; if (!sFirst) sFirst = String(e && e.message).split("\n")[0].slice(0, 120); } // a strategy that throws changes what is being measured: count it, never hide it
    const a = process.hrtime.bigint(); bot.call("tick", "tick(1)"); ticks.push(Number(process.hrtime.bigint() - a) / 1e6);
    if (i % 10 === 9 || i === Q - 1) { try { state.push({ q: i + 1, kb: Math.round(bot.g.run("JSON.stringify(G)").length / 1024) }); } catch (e) { } }
  }
  const wall = Number(process.hrtime.bigint() - t0) / 1e6, top = stopProfile(prof), m1 = process.memoryUsage();
  const n = ticks.length, stateKB = state.length ? state[state.length - 1].kb : 0;
  return { spec, quarters: n, wallMs: Math.round(wall), qps: +(n / (wall / 1000)).toFixed(2), tickMs: { p50: +pct(ticks, .5).toFixed(1), p95: +pct(ticks, .95).toFixed(1), max: +Math.max(0, ...ticks).toFixed(1), first10: +(ticks.slice(0, 10).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(10, n))).toFixed(1), last10: +(ticks.slice(-10).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(10, n))).toFixed(1) },
    heapMB: +(m1.heapUsed / 2 ** 20).toFixed(0), heapGrowthMB: +((m1.heapUsed - m0.heapUsed) / 2 ** 20).toFixed(0), rssMB: +(m1.rss / 2 ** 20).toFixed(0), stateKB, stateCurve: state, top, crashed: !!bot.crashed, strategyErrors: sErr, firstStrategyError: sFirst };
}
/** scenarios chosen to exercise different engines: world only, legislature, executive, campaigns */
const SCENARIOS = [{ strategy: "idle", st: "OH", pt: "D", sd: 901, quarters: 60 }, { strategy: "legislator", st: "TX", pt: "R", sd: 902, quarters: 40 }, { strategy: "statesman", st: "CA", pt: "R", sd: 903, quarters: 40 }, { strategy: "president", st: "VT", pt: "D", sd: 904, quarters: 30 }];
/** summarize several measurements into the numbers the history keeps */
function summarize(list, cal) {
  const ok = list.filter(x => !x.crashed && x.quarters), qs = ok.reduce((a, x) => a + x.quarters, 0), ms = ok.reduce((a, x) => a + x.wallMs, 0), qps = qs / (ms / 1000 || 1);
  const worst = ok.reduce((a, x) => Math.max(a, x.tickMs.p95), 0), heap = ok.reduce((a, x) => Math.max(a, x.heapMB), 0);
  return { qps: +qps.toFixed(2), norm: +(qps * (cal.ms / 50)).toFixed(2), p95: +worst.toFixed(1), heapMB: heap, rssMB: ok.reduce((a, x) => Math.max(a, x.rssMB), 0), calMs: cal.ms, cores: os.cpus().length, quarters: qs, score: +(qps * (cal.ms / 50)).toFixed(2), strategyErrors: ok.reduce((a, x) => a + (x.strategyErrors || 0), 0), scenarios: ok.map(x => ({ s: `${x.spec.strategy}/${x.spec.st}`, errors: x.strategyErrors || 0, first: x.firstStrategyError || "", qps: x.qps, p95: x.tickMs.p95, stateKB: x.stateKB, growth: x.tickMs.first10 ? +(x.tickMs.last10 / x.tickMs.first10).toFixed(2) : 1 })) };
}
/** find regressions against earlier runs of the SAME machine (raw) and any machine (normalized). Returns findings in the diagnostic format. */
function regressions(cur, hist, machineId, opt = {}) {
  const out = [], tol = opt.tolerance || 0.2, same = hist.filter(h => h.perf && h.prov && h.prov.machine && h.prov.machine.id === machineId && h.perf.qps).slice(-6);
  const mk = (key, sev, title, actual) => ({ check: "perf.regression", key, system: "performance", sev, title, expect: "Simulation throughput, tick latency and memory stay close to their history on the same machine.", actual, src: [], fix: "Compare the two commits with `node tools/qa/qa.js compare`, then profile with `node tools/qa/qa.js perf --profile` to see which functions grew.", cfg: null, q: null, label: "perf" });
  if (same.length >= 3) {
    const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }, bq = med(same.map(h => h.perf.qps)), bn = med(same.map(h => h.perf.norm || h.perf.qps)), bp = med(same.map(h => h.perf.p95));
    if (cur.norm < bn * (1 - tol)) out.push(mk("throughput", "medium", "Simulation throughput regressed", `throughput ${cur.norm} (benchmark-normalized) is ${Math.round((1 - cur.norm / bn) * 100)}% below the median ${bn} of the last ${same.length} runs on this machine (raw ${cur.qps} vs ${bq} quarters/s).`));
    if (cur.p95 > bp * (1 + 2 * tol) && cur.p95 > 40) out.push(mk("tick-latency", "medium", "Slow quarters got slower", `95th-percentile quarter time ${cur.p95} ms vs a median of ${bp} ms before.`));
  }
  for (const s of cur.scenarios) if (s.errors > 0) out.push(mk("strategy-error:" + s.s, "medium", "A measured career threw in its strategy", `${s.s}: ${s.errors} quarter(s) of the strategy threw (first: ${s.first}); the timing describes a different career than the one named.`));
  for (const s of cur.scenarios) if (s.growth > 3 && s.qps > 0) out.push(mk("slowdown:" + s.s, "low", "A career gets slower as it ages", `${s.s}: the last 10 quarters take ${s.growth}x as long as the first 10 (state growth: ${s.stateKB} KB). Long careers may become impractical.`));
  return out;
}
module.exports = { calibrate, measure, summarize, regressions, SCENARIOS, pct, startProfile, stopProfile };
