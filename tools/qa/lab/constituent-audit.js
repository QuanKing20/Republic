"use strict";
// Constituency audit: what constituent letters actually say in a real career, and whether the office answers them.
// Every figure comes from the game after real (simulated) play through the interface functions; no state is edited.
// Usage:
//   node tools/qa/lab/constituent-audit.js --strategies=legislator,cautious --st=OH --pt=D --seeds=3,8,12 --q=40
//   node tools/qa/lab/constituent-audit.js --json > constituents.json
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

const READ = `(()=>G.inbox.filter(i=>i.k=='con').map(i=>({cid:i.cid,q:i.q,law:i.lawId!=null,body:i.body,title:i.t,st:i.st,res:i.res||""})))()`;

function run(spec) {
  const S = STRATEGIES[spec.strategy];
  if (!S) throw new Error("unknown strategy " + spec.strategy);
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${spec.strategy}/${spec.st}/${spec.pt}/${spec.sd}` });
  if (S.setup) S.setup(bot);
  for (let i = 0; i < (spec.q || 40) && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + spec.strategy, e); }
    bot.tick();
  }
  const letters = bot.call("letters", READ) || [];
  const repeat = bot.call("repeat", "(()=>{const m={};for(const i of G.inbox.filter(x=>x.k=='con'))m[i.cid]=(m[i.cid]||0)+1;return m})()") || {};
  const marked = new Set(), dup = [];
  let prev = {};
  for (const x of letters) { if (prev[x.cid] === x.body) dup.push({ cid: x.cid, body: x.body }); prev[x.cid] = x.body; }
  const distinct = new Set(letters.map(x => x.body)).size;
  const answered = letters.filter(x => x.st === "done").length;
  const ignored = letters.filter(x => x.st === "expired").length;
  // a letter is about a law when it asks for an amendment or when it quotes a judged law's result
  const LAWQ = / was meant to help with | was supposed to fix | passed, but I cannot tell yet whether it reached | was not your bill, but it did what it promised | and it did not: |I cannot tell whether the two are connected|nobody has explained why|People ask me what changed/;
  const law = letters.filter(x => x.law || LAWQ.test(x.body)).length;
  return {
    strategy: spec.strategy, st: spec.st, pt: spec.pt, sd: spec.sd, quarters: bot.m.quarters,
    letters: letters.length, distinct, dup, answered, ignored, law,
    lawShare: letters.length ? +(law / letters.length).toFixed(2) : 0,
    repeat,
    samples: letters.filter(x => x.law || LAWQ.test(x.body)).slice(0, 4).map(x => ({ title: x.title, body: x.body })),
    errors: bot.errors.map(e => e.actual.slice(0, 160)),
  };
}

const seeds = list(opt.seeds, "3,8,12").map(Number);
const states = list(opt.st, "OH");
const parties = list(opt.pt, "D");
const strategies = list(opt.strategies, "legislator,cautious,statesman");
const rows = [];
for (const strategy of strategies) for (const st of states) for (const pt of parties) for (const sd of seeds) {
  if (opt.verbose) console.error(`running ${strategy} ${st} ${pt} ${sd}...`);
  rows.push(run({ strategy, st, pt, sd, q: +(opt.q || 40) }));
}
if (opt.json) console.log(JSON.stringify(rows, null, 2));
else {
  const line = (a, w) => String(a).padEnd(w).slice(0, w);
  console.log(["strategy", "seed", "letters", "distinct", "repeats", "about a law", "answered", "ignored", "errors"].map((h, i) => line(h, [16, 5, 8, 9, 8, 12, 9, 8, 40][i])).join(" "));
  for (const r of rows) console.log([line(r.strategy, 16), line(r.sd, 5), line(r.letters, 8), line(r.distinct, 9), line(r.dup.length, 8), line(r.law + " (" + Math.round(r.lawShare * 100) + "%)", 12), line(r.answered, 9), line(r.ignored, 8), line(r.errors.length, 40)].join(" "));
  const t = rows.reduce((a, r) => ({ letters: a.letters + r.letters, distinct: a.distinct + r.distinct, dup: a.dup + r.dup.length, law: a.law + r.law, answered: a.answered + r.answered, errors: a.errors + r.errors.length }), { letters: 0, distinct: 0, dup: 0, law: 0, answered: 0, errors: 0 });
  console.log(`\ntotal: ${t.letters} letters, ${t.distinct} distinct, ${t.dup} consecutive repeats, ${t.law} about a law (${t.letters ? Math.round(100 * t.law / t.letters) : 0}%), ${t.answered} answered, ${t.errors} errors`);
  if (rows.some(r => r.samples.length)) { console.log("\nsamples that name a law:"); for (const s of rows.flatMap(r => r.samples).slice(0, 4)) console.log("- " + s.title + "\n  " + s.body); }
}
