"use strict";
// Run one seeded career through the real harness/Bot with optional audit instrumentation.
// Options: --job=JSON --method=raw|native|binary|plain|keys|identity|count --out=FILE
//          [--saves=DIR --save-quarters=14,15,30,31] [--calls --calls-through=31 --stack-quarter=31]
//          [--race-quarter=31] [--actions] [--probe-luis]
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { ROOT, sha256, runtimeInfo, jsonWrite, installInstrumentation, setupContext, postProcessTrace } = require("./ch13-lib.cjs");
function arg(name, def) {
  const hit = process.argv.find(x => x === "--" + name || x.startsWith("--" + name + "="));
  if (!hit) return def;
  if (hit === "--" + name) return true;
  return hit.slice(name.length + 3);
}
const job = JSON.parse(arg("job", "null"));
assert(job, "--job=JSON required");
const method = arg("method", "native");
assert(["raw", "native", "binary", "plain", "keys", "identity", "count"].includes(method), "method");
const out = path.resolve(arg("out", "ch13-career.json"));
const calls = !!arg("calls", false);
const opts = {
  method,
  calls,
  callsThrough: Number(arg("calls-through", 31)),
  stackQuarter: arg("stack-quarter", null) == null ? null : Number(arg("stack-quarter")),
  raceQ: arg("race-quarter", null) == null ? null : Number(arg("race-quarter"))
};
const saveDir = arg("saves", null) ? path.resolve(arg("saves", null)) : null;
const saveQuarters = String(arg("save-quarters", "14,15,30,31")).split(",").filter(Boolean).map(Number);
if (saveDir) fs.mkdirSync(saveDir, { recursive: true });

const state = installInstrumentation(opts);
const harness = require(path.join(ROOT, "tests/harness.js"));
const origLoad = harness.load;
harness.load = function (...args) {
  const g = origLoad.apply(this, args);
  setupContext(g, state, opts);
  return g;
};
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
const S = STRATEGIES[job.strategy];
assert(S, "unknown strategy " + job.strategy);
const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: job.strategy + "/" + job.st + "/" + job.pt + "/" + job.sd, controlled: S.controlled });
assert(!bot.dead && bot.errors.length === 0, "newGame failed: " + JSON.stringify(bot.errors));
const origCall = bot.call.bind(bot);
if (arg("actions", false)) {
  bot.call = function (where, code, data) {
    const text = typeof code === "string" ? code : "";
    if (/^(sxDo|inboxAct|sxInbox|draft)/.test(text)) {
      let logged = data == null ? null : data;
      if (typeof data === "string") logged = { textHash: sha256(data).slice(0, 16), chars: data.length };
      state.actions.push({ q: bot.q, where: String(where), code: text.slice(0, 60), data: logged });
    }
    return arguments.length === 3 ? origCall(where, code, data) : origCall(where, code);
  };
}
function mark(g, q) {
  const save = g.run("saveText()");
  const row = { q, R: g.run("R"), storyR: g.run("G.sx&&G.sx.r"), hash: sha256(save) };
  if (arg("probe-luis", false)) row.luis = g.run("(()=>{const m=G.pool&&G.pool[50146];return m?{nm:m.nm,lv:m.lv,out:m.out||null}:null})()");
  state.trace.push(row);
  if (saveDir && saveQuarters.includes(q)) fs.writeFileSync(path.join(saveDir, "q" + q + ".json"), save);
  return row;
}
let tick = 0;
const originalTick = Bot.prototype.tick;
Bot.prototype.tick = function () {
  tick++;
  const capture = calls && tick <= opts.callsThrough;
  if (capture) this.g.run("__ch13Capture=true");
  originalTick.call(this);
  if (capture) {
    this.g.run("__ch13Capture=false");
    const log = this.g.run("(()=>{const x=__ch13RndLog;__ch13RndLog=[];return x})()");
    state.calls.push({ q: tick, calls: log });
  }
  mark(this.g, tick);
};
mark(bot.g, 0);
const t0 = performance.now();
if (S.setup) S.setup(bot);
for (let i = 0; i < job.q && !bot.crashed; i++) {
  try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + job.strategy, e); }
  bot.tick();
}
const ms = Math.round(performance.now() - t0);
assert(!bot.crashed && bot.errors.length === 0, "career errors: " + JSON.stringify(bot.errors.slice(0, 2)));
const g = bot.g;
const last = state.trace[state.trace.length - 1] || mark(g, bot.q);
const m = bot.m;
const held = bot.call("held", `(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0)})()`);
const won = m.elections.filter(e => e.won), lost = m.elections.filter(e => !e.won);
const st = bot.state() || {};
postProcessTrace(state);
const result = {
  ...runtimeInfo(), method, job, ms,
  held, won: won.length, lost: lost.length,
  wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), cash: Math.round(st.cash || 0),
  R: last.R, saveHash: last.hash, trace: state.trace,
  decisions: state.decisions, races: state.races
};
if (arg("calls", false)) result.calls = state.calls;
if (arg("actions", false)) result.actions = state.actions;
jsonWrite(out, result);
state.restore();
