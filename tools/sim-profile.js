"use strict";
// Where does a quarter go? Wraps the top-level phases of tick() with a wall-clock timer (inclusive time) while a natural career is played through the game's
// own entry points, then prints the table. The wrappers only time; they change neither state nor the RNG (the run is compared with an unwrapped twin: same saved game).
//   node tools/sim-profile.js [strategy=statesman] [state=OH] [party=D] [seed=7] [quarters=80] [--json]
const { Bot } = require("./qa/play/bot.js"), { STRATEGIES } = require("./qa/play/strategies.js");
const a = process.argv.slice(2).filter(x => !x.startsWith("--")), asJson = process.argv.includes("--json");
const [strategy = "statesman", st = "OH", pt = "D", sdA = "7", qA = "80"] = a, sd = +sdA, Q = +qA;
const PLAYER = ["an", "intro", "talk", "cvAct", "proj", "parse", "whipN", "dfGate", "fund", "outreach", "adBuy", "fieldBuy", "prepDebate", "inboxAct", "ready", "avail", "legal", "setRun", "pollOf", "shareOf", "termsOf", "appr", "standing", "saveText", "loadText"];
const PHASES = [...PLAYER, "svTick", "wrTick", "natStep", "stepS", "agg", "fedPolitics", "fedStep", "natAgg", "procTick", "officeTick", "econEvents", "worldTick", "exTick", "ctTick", "sxTick", "campTick", "lbills", "elect", "enTick", "alAgenda", "jxTick", "frTick", "cauTick", "grTick", "ooTick"];

function play(wrap) {
  const S = STRATEGIES[strategy], bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "prof", controlled: S.controlled }); if (S.setup) S.setup(bot);
  if (wrap) bot.g.ctx.__now = () => performance.now();
  if (wrap) bot.g.run(`(()=>{globalThis.__T={};globalThis.__TN={};for(const n of __qaData.phases){let f;try{f=eval(n)}catch(e){continue}if(typeof f!="function")continue;
    const w=function(...x){const t=__now();try{return f.apply(this,x)}finally{__T[n]=(__T[n]||0)+(__now()-t);__TN[n]=(__TN[n]||0)+1}};try{globalThis.__W=globalThis.__W||{};globalThis.__W[n]=w;(0,eval)(n+"=globalThis.__W['"+n+"']")}catch(e){}}})()`, { phases: PHASES });  let tickMs = 0;
  for (let i = 0; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { } const t = process.hrtime.bigint(); bot.tick(); tickMs += Number(process.hrtime.bigint() - t) / 1e6; }
  return { bot, tickMs };
}
const wrapped = play(true);
const T = wrapped.bot.g.run("JSON.stringify({T:globalThis.__T||{},N:globalThis.__TN||{}})"), { T: tm, N: tn } = JSON.parse(T);
const rows = Object.entries(tm).filter(([k]) => !PLAYER.includes(k)).map(([k, v]) => ({ phase: k, ms: +v.toFixed(0), calls: tn[k], perCall: +(v / tn[k]).toFixed(2), share: +(100 * v / wrapped.tickMs).toFixed(1) })).sort((x, y) => y.ms - x.ms);
const prow = Object.entries(tm).filter(([k]) => PLAYER.includes(k)).map(([k, v]) => ({ call: k, ms: +v.toFixed(0), calls: tn[k], perCall: +(v / tn[k]).toFixed(2) })).sort((x, y) => y.ms - x.ms);
const out = { career: `${strategy} ${st} ${pt} seed ${sd}`, quarters: wrapped.bot.q, tickMsTotal: Math.round(wrapped.tickMs), msPerQuarter: +(wrapped.tickMs / Math.max(1, wrapped.bot.q)).toFixed(1), phases: rows, playerFacing: prow };
if (asJson) console.log(JSON.stringify(out, null, 1));
else { console.log(`  player-facing calls (strategy side): ` + prow.slice(0, 8).map(r => `${r.call} ${r.ms}ms/${r.calls} (${r.perCall}/call)`).join(", ")); console.log(`${out.career}: ${out.quarters} quarters, ${out.tickMsTotal} ms in tick (${out.msPerQuarter} ms/quarter)`); for (const r of rows.slice(0, 14)) console.log(`  ${r.phase.padEnd(12)} ${String(r.ms).padStart(7)} ms  ${String(r.share).padStart(5)}%  ${String(r.calls).padStart(5)} calls  ${r.perCall} ms/call`); }
if (wrapped.bot.crashed) console.error("crashed:", JSON.stringify((wrapped.bot.errors || []).slice(0, 2)).slice(0, 600));
