"use strict";
// NPC-law audit: what laws the legislature passes without the player, whether they get the same measured verdict
// as the player's own, and what that verdict does to the sponsor, the player's recorded vote, the press and the
// public's agenda. Every figure comes from real (simulated) play through the game's own functions.
// Usage:
//   node tools/qa/lab/npc-law-audit.js --strategies=legislator,cautious --seeds=3,8,12 --q=40
//   node tools/qa/lab/npc-law-audit.js --json > npc-laws.json
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

const NPCW = /was not your bill, but it did what it promised|and it did not: |I cannot tell whether the two are connected|nobody has explained why|People ask me what changed|Whoever wrote it should answer/;
const READ = `(()=>{const N=G.nlaws||[],nj=N.filter(r=>r.lg&&r.lg[6]);
 const kind=r=>{try{const s=lgStory(r);return s&&s.v?s.v.k:null}catch(e){return null}};
 const con=G.inbox.filter(i=>i.k=="con"),ids=new Set(N.map(r=>r.id)),
  letter=n=>({q:G.n.q,title:n.t,body:n.body}),
  npcL=con.filter(i=>ids.has(i.lawId)||/was not your bill, but it did what it promised|and it did not: |I cannot tell whether the two are connected|nobody has explained why|People ask me what changed|Whoever wrote it should answer/.test(i.body||""));
 const moved=N.filter(r=>{const m=r.sp&&r.sp.id!=null?who(r.sp.id):null,hit=m&&(m.car||[]).some(c=>String(c.t||"").startsWith("The "+r.t+" "));return !!hit}).length;
 return JSON.stringify({laws:N.length,reviewed:N.filter(r=>r.done).length,good:nj.filter(r=>kind(r)=="good").length,
  bad:nj.filter(r=>kind(r)=="bad").length,mixed:nj.filter(r=>kind(r)=="mixed").length,thin:nj.filter(r=>kind(r)=="thin").length,
  letters:con.length,npcLetters:npcL.length,
  votesKept:N.filter(r=>r.mine).length,sponsorMoves:moved,
  votePubs:G.pub.filter(p=>p.k=="review"&&/voted for the|voted against the/.test(p.t||"")).length,
  news:(G.news||[]).filter(x=>/ six quarters on$/.test(x.h||"")).length,
  archive:(G.al&&G.al.ev||[]).filter(e=>/looks to be (working|backfiring)/.test(e.t||"")).length,
  sal:+( (G.sal.wel||0)+(G.sal.hou||0)+(G.sal.edu||0)+(G.sal.hlt||0)+(G.sal.inf||0) ).toFixed(2),
  samples:npcL.slice(0,3).map(letter)})})()`;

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
  const H = ["strategy", "seed", "laws", "reviewed", "good", "bad", "mixed", "thin", "letters", "about NPC laws", "votes kept", "sponsor moves", "press", "errors"];
  const W = [14, 5, 6, 9, 5, 5, 6, 5, 8, 15, 11, 14, 6, 30];
  console.log(H.map((h, i) => line(h, W[i])).join(" "));
  for (const r of rows) console.log([line(r.strategy, 14), line(r.sd, 5), line(r.laws, 6), line(r.reviewed, 9), line(r.good, 5), line(r.bad, 5), line(r.mixed, 6), line(r.thin, 5),
    line(r.letters, 8), line(r.npcLetters, 15), line(r.votesKept, 11), line(r.sponsorMoves, 14), line(r.news, 6), line(r.errors.length, 30)].join(" "));
  const t = rows.reduce((a, r) => { for (const k of ["laws", "reviewed", "good", "bad", "mixed", "thin", "letters", "npcLetters", "votesKept", "sponsorMoves", "votePubs", "news", "archive", "errors"]) a[k] = (a[k] || 0) + (k === "errors" ? r.errors.length : (r[k] || 0)); return a; }, {});
  console.log(`\ntotal: ${t.laws} laws without the player, ${t.reviewed} reviewed, ${t.good} working / ${t.bad} backfiring / ${t.mixed} mixed / ${t.thin} inconclusive, ${t.npcLetters} of ${t.letters} letters about them, ${t.votesKept} with a recorded vote, ${t.sponsorMoves} sponsors moved, ${t.votePubs} vote judgements, ${t.news} follow-up stories, ${t.archive} history entries, ${t.errors} errors`);
  if (rows.some(r => (r.samples || []).length)) { console.log("\nsamples:"); for (const s of rows.flatMap(r => r.samples || []).slice(0, 3)) console.log("- " + s.title + "\n  " + s.body); }
}
