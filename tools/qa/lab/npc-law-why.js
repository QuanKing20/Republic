"use strict";
// Why is an NPC law's six-quarter verdict inconclusive? For every reviewed home-state law this prints the
// verdict, the evidence score, each deduction the ledger applied, and the raw signal counts. Real simulated
// play through the game's own functions; nothing is stubbed.
// Usage: node tools/qa/lab/npc-law-why.js [--seeds=3,8,12] [--q=40]
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

const READ = `(()=>{const N=G.nlaws||[],nj=N.filter(r=>r.lg&&r.lg[6]);
 const rows=nj.map(r=>{let s=null;try{s=lgStory(r)}catch(e){}const e=r.lg[6],ev=e.ev||{};
  return {t:r.t,iss:(r.iss||[]).join(","),v:s&&s.v?s.v.k:null,n:ev.n==null?null:ev.n,why:ev.why||[],
   ov:((e.cx&&e.cx.ov)||[]).length,matched:e.cx?e.cx.matched:null,impl:e.cx?e.cx.impl:null,
   g:s&&s.g?s.g.length:0,b:s&&s.b?s.b.length:0,pre:!!r.pt,bv:!!r.bv,scope:r.scope||"S",
   du:e.du,dp:e.dp,dh:e.dh,lgk:Object.keys(r.lg||{}).join("/")}});
 return JSON.stringify(rows)})()`;

function run(spec) {
  const S = STRATEGIES[spec.strategy];
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${spec.strategy}/${spec.st}/${spec.pt}/${spec.sd}` });
  if (S.setup) S.setup(bot);
  for (let i = 0; i < (spec.q || 40) && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + spec.strategy, e); }
    bot.tick();
  }
  return { strategy: spec.strategy, sd: spec.sd, rows: JSON.parse(bot.call("npc", READ) || "[]"), errors: bot.errors.map(e => e.actual.slice(0, 120)) };
}

const seeds = list(opt.seeds, "3,8,12").map(Number);
const strategies = list(opt.strategies, "legislator,cautious,statesman");
const all = [];
for (const strategy of strategies) for (const sd of seeds) all.push(run({ strategy, st: "OH", pt: "D", sd, q: +(opt.q || 40) }));

const rows = all.flatMap(r => r.rows.map(x => ({ ...x, strat: r.strategy, sd: r.sd })));
const K = { good: "working", bad: "backfiring", mixed: "mixed", hint: "one signal", flat: "no visible effect", thin: "INCONCLUSIVE (thin)", early: "too early", null: "no story" };
const by = {};
for (const r of rows) { const k = K[r.v] || String(r.v); (by[k] = by[k] || []).push(r); }
console.log(`reviewed laws: ${rows.length} across ${all.length} careers; errors ${all.reduce((a, r) => a + r.errors.length, 0)}`);
for (const k of Object.keys(by).sort((a, b) => by[b].length - by[a].length)) console.log(`  ${String(by[k].length).padStart(3)} ${k}`);

const whyCount = {};
for (const r of by["INCONCLUSIVE (thin)"] || []) for (const w of r.why) {
  const key = w.replace(/\d+/g, "N").replace(/\(.*\)/, "(...)").trim();
  whyCount[key] = (whyCount[key] || 0) + 1;
}
console.log("\nreasons given by thin verdicts (a law can give several):");
for (const k of Object.keys(whyCount).sort((a, b) => whyCount[b] - whyCount[a])) console.log(`  ${String(whyCount[k]).padStart(3)} ${k}`);

const evd = {};
for (const r of by["INCONCLUSIVE (thin)"] || []) evd[r.n] = (evd[r.n] || 0) + 1;
console.log("\nevidence score of thin verdicts:", JSON.stringify(evd));
console.log("matched law record:", JSON.stringify(rows.reduce((a, r) => { const k = String(r.matched); a[k] = (a[k] || 0) + 1; return a; }, {})));
console.log("baseline present:", rows.filter(r => r.bv).length, "of", rows.length, "| pre-trend present:", rows.filter(r => r.pre).length);
const ovd = {}; for (const r of rows) ovd[r.ov] = (ovd[r.ov] || 0) + 1;
console.log("other laws in the window (count of laws):", JSON.stringify(ovd));
console.log("verdict vs overlaps:");
for (const k of Object.keys(by)) { const a = by[k]; const o = a.reduce((t, r) => t + r.ov, 0) / a.length; const n = a.reduce((t, r) => t + (r.n || 0), 0) / a.length; console.log(`  ${k.padEnd(22)} n=${a.length} mean overlaps ${o.toFixed(2)} mean evidence ${n.toFixed(2)} mean signals good ${(a.reduce((t, r) => t + r.g, 0) / a.length).toFixed(2)} bad ${(a.reduce((t, r) => t + r.b, 0) / a.length).toFixed(2)}`); }
if (opt.dump) for (const r of rows) console.log(JSON.stringify(r));
