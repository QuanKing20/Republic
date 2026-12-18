"use strict";
// Population view of action parity. For every career in a matrix, play it directly and with the UI guard enforcing,
// and report how often each ends holding an office, how many actions had no control, and (control experiment) how
// much a single harmless random-number draw moves the same career.
//   node tools/qa/play/parity-ensemble.js --seeds=10 --q=64 --workers=3 --out=file.json [--perturb=TX302]
const cp = require("node:child_process"), fs = require("node:fs");
const GATE = [["cautious", "OH", "D", 301], ["chaos", "TX", "R", 302], ["idle", "NE", "D", 303], ["statesman", "KY", "R", 304], ["grassroots", "VT", "D", 305]];

function job(j) {
  const { Bot } = require("./bot"), { STRATEGIES } = require("./strategies"), { Guard } = require("./ui-guard"), S = STRATEGIES[j.strategy];
  const bot = new Bot({ st: j.st, pt: j.pt, sd: j.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "ens", controlled: S.controlled });
  const guard = j.mode === "direct" || j.mode === "noop" ? null : new Guard(bot, j.mode);
  if (S.setup) S.setup(bot);
  for (let i = 0; i < j.q && !bot.dead && !bot.crashed; i++) {
    if (j.mode === "noop" && i === j.at) bot.call("noop", "rnd()");
    const t = () => { try { S.quarter(bot, i); } catch (e) { bot.exception("s", e); } };
    if (guard) guard.turn(t); else t();
    bot.tick();
  }
  const held = bot.call("held", `(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0)})()`);
  const miss = guard ? guard.events.filter(e => !e.ok).map(e => e.call.replace(/\(.*/, "")) : [];
  const staleFund = guard ? guard.events.filter(e => e.ok && /^fund\(/.test(e.call) && e.out).length : 0;
  return { j, held, errors: bot.errors.length, won: bot.m.elections.filter(e => e.won).length, lost: bot.m.elections.filter(e => !e.won).length, calls: guard ? guard.events.length : 0, miss, staleFund };
}
if (process.argv.some(a => a.startsWith("--job="))) { console.log(JSON.stringify(job(JSON.parse(process.argv.find(a => a.startsWith("--job=")).slice(6))))); process.exit(0); }

const a = Object.fromEntries(process.argv.slice(2).map(s => s.replace(/^--/, "").split("=")));
const N = +a.seeds || 10, q = +a.q || 64, W = +a.workers || 3, jobs = [];
for (let k = 0; k < N; k++) for (const [strategy, st, pt, sd] of GATE) for (const mode of ["direct", "enforce"]) jobs.push({ strategy, st, pt, sd: sd + 100 * k, q, mode });
if (a.perturb) { const [st, sd] = [a.perturb.slice(0, 2), +a.perturb.slice(2)]; for (let at = 0; at < 24; at++) jobs.push({ strategy: "chaos", st, pt: "R", sd, q, mode: "noop", at }); }
const out = [], queue = jobs.slice(); let active = 0;
function next() {
  while (active < W && queue.length) { const j = queue.shift(); active++;
    const c = cp.spawn(process.execPath, [__filename, "--job=" + JSON.stringify(j)], { stdio: ["ignore", "pipe", "inherit"] }); let buf = "";
    c.stdout.on("data", d => buf += d);
    c.on("close", () => { active--; try { out.push(JSON.parse(buf.trim().split("\n").pop())); } catch (e) { out.push({ j, failed: true }); } process.stderr.write(`\r${out.length}/${jobs.length} `); next(); }); }
  if (!active && !queue.length) { fs.writeFileSync(a.out || "parity-ensemble.json", JSON.stringify(out)); report(out); }
}
function report(r) {
  const by = (s, f) => r.filter(x => !x.failed && f(x)), rate = L => `${L.filter(x => x.held === 1).length}/${L.length}`;
  console.log("\ncareers holding an office at quarter " + q + ", by gate strategy (direct vs enforce):");
  for (const [strategy, st] of GATE.map(g => g.slice(0, 2))) { const d = by(0, x => x.j.strategy === strategy && x.j.mode === "direct"), e = by(0, x => x.j.strategy === strategy && x.j.mode === "enforce"); console.log(`  ${strategy.padEnd(11)} ${st}  direct ${rate(d)}  enforce ${rate(e)}`); }
  const d = by(0, x => x.j.mode === "direct"), e = by(0, x => x.j.mode === "enforce");
  console.log(`  ALL: direct ${rate(d)}  enforce ${rate(e)}  errors direct ${d.reduce((s, x) => s + x.errors, 0)} enforce ${e.reduce((s, x) => s + x.errors, 0)}`);
  const miss = {}, calls = e.reduce((s, x) => s + x.calls, 0); for (const x of e) for (const m of x.miss) miss[m] = (miss[m] || 0) + 1;
  console.log("  refused actions (enforce):", JSON.stringify(miss), "of", calls, "guarded calls; allowed fund() with a lost campaign still on file:", e.reduce((s, x) => s + x.staleFund, 0));
  const p = by(0, x => x.j.mode === "noop"); if (p.length) console.log(`  perturbation control (one unused random draw at quarter k, TX/chaos): holds office ${rate(p)}; by k: ${p.sort((x, y) => x.j.at - y.j.at).map(x => x.held).join("")}`);
  // paired gate readings: five-career panels with the same offsets
  const panels = [...new Set(r.map(x => Math.floor((x.j.sd - 301) / 100)))].filter(k => k >= 0 && k < N);
  for (const m of ["direct", "enforce"]) console.log(`  five-career panels reaching 2-of-5 holding (${m}): ${panels.filter(k => by(0, x => x.j.mode === m && Math.floor((x.j.sd - 301) / 100) === k && x.held === 1).length >= 2).length}/${panels.length}`);
}
next();
