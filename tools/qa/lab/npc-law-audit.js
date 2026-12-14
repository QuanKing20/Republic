"use strict";
// NPC-law audit: what laws the legislature passes without the player, whether they get the same measured verdict
// as the player's own, and what that verdict does to the sponsor, the player's recorded vote, the press and the
// public's agenda. Every figure comes from real (simulated) play through the game's own functions.
// The verdict is read from the SIX-QUARTER ledger entry, which is the entry the review actually read; a later
// twelve-quarter entry is a different reading and is reported separately, never mixed into the decision counts.
// Usage:
//   node tools/qa/lab/npc-law-audit.js --strategies=legislator,cautious --seeds=3,8,12 --q=40
//   node tools/qa/lab/npc-law-audit.js --json > npc-laws.json
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

const READ = `(()=>{const N=G.nlaws||[],nj=N.filter(r=>r.lg&&r.lg[6]);
 // the verdict as it stood when the review read the ledger: the six-quarter entry on its own
 const V6=r=>{try{const t=lgStory(Object.assign({},r,{lg:{6:r.lg[6]}}));return t&&t.v?t.v.k:null}catch(e){return null}};
 const V12=r=>r.lg[12]?(()=>{try{return lgStory(r).v.k}catch(e){return null}})():null;
 const con=G.inbox.filter(i=>i.k=="con"),ids=new Set(N.map(r=>r.id)),
  letter=n=>({q:G.n.q,title:n.t,body:n.body}),
  npcL=con.filter(i=>ids.has(i.lawId)||/was not your bill, but it did what it promised|and it did not: |I cannot tell whether the two are connected|nobody has explained why|People ask me what changed|Whoever wrote it should answer/.test(i.body||""));
 const moved=N.filter(r=>{const m=r.sp&&r.sp.id!=null?who(r.sp.id):null,hit=m&&(m.car||[]).some(c=>String(c.t||"").startsWith("The "+r.t+" "));return !!hit}).length;
 // the record an inconclusive review now leaves: a press line and a history entry, with no standing change
 const nw=(G.news||[]).filter(x=>/ six quarters on$/.test(x.h||"")),
  unproven=nw.filter(x=>/record cannot|Nothing here shows|No measure moved/.test(x.b||"")).length,
  unprovenHist=(G.al&&G.al.ev||[]).filter(e=>/the record cannot (yet )?say what the/.test(e.t||"")).length,
  unprovenNote=N.filter(r=>{const m=r.sp&&r.sp.id!=null?who(r.sp.id):null;return m&&(m.mem||[]).some(x=>String(x.t||"").startsWith("the record could not show what their "+r.t))}).length;
 return JSON.stringify({laws:N.length,reviewed:N.filter(r=>r.done).length,
  good:nj.filter(r=>V6(r)=="good").length,bad:nj.filter(r=>V6(r)=="bad").length,mixed:nj.filter(r=>V6(r)=="mixed").length,
  hint:nj.filter(r=>V6(r)=="hint").length,flat:nj.filter(r=>V6(r)=="flat").length,thin:nj.filter(r=>V6(r)=="thin").length,
  good12:nj.filter(r=>V12(r)=="good").length,
  unproven,unprovenHist,unprovenNote,
  letters:con.length,npcLetters:npcL.length,
  votesKept:N.filter(r=>r.mine).length,sponsorMoves:moved,
  votePubs:G.pub.filter(p=>p.k=="review"&&/voted for the|voted against the/.test(p.t||"")).length,
  news:N.filter(r=>(G.news||[]).some(x=>x.h===r.t+" six quarters on")).length,
  archive:(G.al&&G.al.ev||[]).filter(e=>/looks to be (working|backfiring)/.test(e.t||"")).length,
  sal:+((G.sal.wel||0)+(G.sal.hou||0)+(G.sal.edu||0)+(G.sal.hlt||0)+(G.sal.inf||0)).toFixed(2),
  twelve:N.filter(r=>r.done12).length,
  held:(G.al&&G.al.ev||[]).filter(e=>/twelve quarters on, the .* still looks to be/.test(e.t||"")).length,
  reversed:(G.al&&G.al.ev||[]).filter(e=>/twelve quarters on, the .* turned the other way/.test(e.t||"")).length,
  faded:(G.al&&G.al.ev||[]).filter(e=>/has faded into the normal swing/.test(e.t||"")).length,
  unclear:(G.al&&G.al.ev||[]).filter(e=>/went in both directions, so the early result/.test(e.t||"")).length,
  twelveCar:N.filter(r=>{const m=r.sp&&r.sp.id!=null?who(r.sp.id):null;return m&&(m.car||[]).some(c=>/at twelve quarters$/.test(String(c.t||"")))}).length,
  samples:npcL.slice(0,2).map(letter)})})()`;

function run(spec) {
  const S = STRATEGIES[spec.strategy];
  if (!S) throw new Error("unknown strategy " + spec.strategy);
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${spec.strategy}/${spec.st}/${spec.pt}/${spec.sd}` });
  if (S.setup) S.setup(bot);
  for (let i = 0; i < (spec.q || 40) && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + spec.strategy, e); }
    bot.tick();
  }
  const r = JSON.parse(bot.call("npc", READ) || "{}");
  return { strategy: spec.strategy, st: spec.st, pt: spec.pt, sd: spec.sd, quarters: bot.m.quarters, ...r, errors: bot.errors.map(e => e.actual.slice(0, 160)) };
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
  const H = ["strategy", "seed", "laws", "reviewed", "good", "bad", "mixed", "hint", "flat", "thin", "recorded", "letters", "about NPC laws", "votes kept", "sponsor moves", "press", "errors"];
  const W = [14, 5, 6, 9, 5, 5, 6, 5, 5, 5, 9, 8, 15, 11, 14, 6, 30];
  console.log(H.map((h, i) => line(h, W[i])).join(" "));
  for (const r of rows) console.log([line(r.strategy, 14), line(r.sd, 5), line(r.laws, 6), line(r.reviewed, 9), line(r.good, 5), line(r.bad, 5), line(r.mixed, 6), line(r.hint, 5), line(r.flat, 5), line(r.thin, 5),
    line(r.unprovenHist, 9), line(r.letters, 8), line(r.npcLetters, 15), line(r.votesKept, 11), line(r.sponsorMoves, 14), line(r.news, 6), line(r.errors.length, 30)].join(" "));
  const t = rows.reduce((a, r) => { for (const k of ["laws", "reviewed", "good", "bad", "mixed", "hint", "flat", "thin", "good12", "unproven", "unprovenHist", "unprovenNote", "letters", "npcLetters", "votesKept", "sponsorMoves", "votePubs", "news", "archive", "twelve", "held", "reversed", "faded", "unclear", "twelveCar", "errors"]) a[k] = (a[k] || 0) + (k === "errors" ? r.errors.length : (r[k] || 0)); return a; }, {});
  console.log(`\ntotal: ${t.laws} laws without the player, ${t.reviewed} reviewed -> ${t.good} working / ${t.bad} backfiring / ${t.mixed} mixed / ${t.hint} one signal / ${t.flat} no visible effect / ${t.thin} inconclusive; of the ${t.thin + t.flat + t.hint + t.mixed} reviews without a consequence ${t.unprovenHist} left a history entry and ${t.unprovenNote} a sponsor note (the press line is in a rolling buffer and may have been replaced); ${t.npcLetters} of ${t.letters} letters about them, ${t.votesKept} with a recorded vote, ${t.sponsorMoves} sponsors moved, ${t.votePubs} vote judgements, ${t.archive} history entries; twelve-quarter checks ${t.twelve}, ${t.held} held / ${t.reversed} reversed / ${t.faded} faded / ${t.unclear} unclear, ${t.twelveCar} sponsors answered them; ${t.errors} errors`);
  if (rows.some(r => (r.samples || []).length)) { console.log("\nsamples:"); for (const s of rows.flatMap(r => r.samples || []).slice(0, 3)) console.log("- " + s.title + "\n  " + s.body); }
}
