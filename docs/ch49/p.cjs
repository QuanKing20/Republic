"use strict";
// CH49 comparison arm P: existing broader portable rules (CH23 power + keyed SHA selection +
// CH32 fixed math + CH33 cache), applied to the exact f6e3bb8 base sources with pr-327 QA tools.
// QA only; does not modify production. Run from a base worktree containing extracted CH23/CH32/CH33 tools.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), vm = require("node:vm");
const ROOT = path.resolve(__dirname, "../..");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const rules = require(path.join(ROOT, "tools/qa/ch23/rules.cjs"));
const math = require(path.join(ROOT, "tools/qa/ch32/math.cjs"));
const install = require(path.join(ROOT, "docs/ch33/cache.cjs"));
const job = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), "utf8"));
const out = process.argv[3] || null;
const harness = require(path.join(ROOT, "tests/harness.js"));
const originalLoad = harness.load;
harness.load = function pLoad(skip) {
  const selectors = rules.choice("portable", job.sd), old = vm.runInContext;
  const replace = (code, a, b) => { if (code.split(a).length !== 2) throw Error("P transform site missing: " + a); return code.replace(a, b); };
  const operators = {
    "economy.js": [["Math.max(0,r-x)**1.25", "labPower(Math.max(0,r-x),1.25)"]],
    "econ.js": [["(z.f/100)**.35", "labPower(z.f/100,.35)"], ["z.d**.6", "labPower(z.d,.6)"]],
    "sim.js": [["s.risk**3", "labPower(s.risk,3)"]],
    "policy.js": [[".5**(qa+1)", "labPower(.5,qa+1)"], [".4**(qa+1)", "labPower(.4,qa+1)"], [".6**(qa+1)", "labPower(.6,qa+1)"]]
  };
  let g;
  try {
    vm.runInContext = function (code, ctx, opt) {
      const f = opt && opt.filename;
      if (f) {
        ctx.labPower = rules.power; ctx.labChoices = selectors;
        if (f === "util.js") ctx.Math = Object.assign(Object.create(Math), math);
        if (f === "story.js") code = replace(code, "X.jr.slice().sort((a,b)=>(b.skep*rnd())-(a.skep*rnd()))[0]", 'labChoices.press(X.jr,q,"int:"+q)');
        if (f === "exec.js") code = replace(code, "ags(l).filter(x=>x!==a).sort(()=>rnd()-.5).slice(0,2)", 'labChoices.shift(ags(l).filter(x=>x!==a),q,l,it.id,a.id,"stf:"+q+":"+it.id)');
        code = code.replaceAll("Math.pow(", "labPower(");
        for (const [a, b] of operators[f] || []) code = replace(code, a, b);
      }
      return old(code, ctx, opt);
    };
    g = originalLoad(skip);
  } finally { vm.runInContext = old; }
  g.__pStats = install(g.ctx.Math, 4096);
  return g;
};
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
const s = STRATEGIES[job.strategy];
if (!s || s.controlled || s.setup) throw Error("unexpected strategy");
const tAll = performance.now();
const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: `P:${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: false });
if (bot.crashed || bot.errors.length) throw Error("P newGame failed " + JSON.stringify(bot.errors.map(e => e.actual)));
const trace = [];
let prevOff = bot.state().off, stepsMs = 0;
const snap = (q) => {
  const payload = bot.g.run("saveText()");
  const rng = bot.g.run("[R,G.sx.r]");
  const st = bot.g.run(`(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return {q:G.n.q,held:c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),age:plAge(),cash:Math.round(G.cash||0),off:G.off,run:G.run,en:G.en?{yr:G.en.yr,k:G.en.k}:null};})()`);
  const change = prevOff !== st.off ? { from: prevOff, to: st.off } : null; prevOff = st.off;
  trace.push({ q, bytes: Buffer.byteLength(payload, "utf8"), sha256: hash(payload), rng, off: st.off, change, elections: (bot.m.elections || []).filter(e => e.q === q).map(e => ({ office: e.office, yr: e.yr, won: !!e.won })), en: st.en });
};
snap(0);
for (let q = 1; q <= job.q; q++) {
  const t0 = performance.now();
  try { s.quarter(bot, q - 1); } catch (e) { bot.exception("strategy " + job.strategy, e); }
  bot.tick(); stepsMs += performance.now() - t0;
  if (bot.crashed || bot.errors.length) throw Error("P bot error at q=" + q + ": " + JSON.stringify(bot.errors.map(e => e.actual)));
  snap(q);
}
const ev = bot.m.elections || [], won = ev.filter(e => e.won), lost = ev.filter(e => !e.won);
const st = bot.g.run(`(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return {held:c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),age:plAge(),cash:Math.round(G.cash||0),off:G.off,run:G.run};})()`);
const stats = g => { const o = {}; for (const k of Object.keys(g)) o[k] = { calls: g[k].calls, hits: g[k].hits, evicted: g[k].evicted, peak: g[k].peak }; return o; };
const result = { arm: "P", job, root: ROOT, runtime: process.version, v8: process.versions.v8, trace, qEnd: job.q,
  summary: { ...st, q: bot.g.run("G.n.q"), elections: ev.length, won: won.length, lost: lost.length, wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), errors: bot.errors.length },
  timings: { totalMs: +(performance.now() - tAll).toFixed(1), stepsMs: +stepsMs.toFixed(1) }, cacheStats: stats(bot.g.__pStats), at: new Date().toISOString() };
if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(path.resolve(out), JSON.stringify(result, null, 1) + "\n"); }
console.log(JSON.stringify({ arm: "P", job: job.id || job.strategy, runtime: process.version, totalMs: result.timings.totalMs, traceHash: hash(JSON.stringify(trace)), summary: result.summary }));
