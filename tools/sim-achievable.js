"use strict";
// What can the player actually pass right now? A read-only probe of the legislative gates a player can see before filing (committee chair and members,
// floor count in each chamber, the executive's veto test) over a wide pool of ordinary bills. Used to tell apart:
//   - legitimate difficulty (hostile chamber, hostile executive: nothing in the pool clears every gate);
//   - a mechanic or a QA-bot limit (a majority exists for some bill but the career never files one).
// It never writes to the game: it compares the saved game and the RNG state before and after every scan and fails loudly if either moved.
//   node tools/sim-achievable.js [--quick] [--json]
const { Bot } = require("./qa/play/bot.js"), { STRATEGIES, BILLS } = require("./qa/play/strategies.js");
const quick = process.argv.includes("--quick"), asJson = process.argv.includes("--json");

const AREAS = [["sales tax", "sales tax"], ["income tax", "income tax"], ["corporate tax", "corporate tax"]];
const POOL = [];
for (const [n, k] of AREAS) for (const v of ["cut", "raise"]) for (const d of ["0.3", "1"]) POOL.push([`${v === "cut" ? "Cut" : "Raise"} ${n} ${d}`, `${v === "cut" ? "Cut" : "Raise"} ${k} by ${d} points.`]);
for (const a of ["schools", "roads", "health care", "housing", "public safety"]) for (const m of [40, 150]) POOL.push([`${a} ${m}`, `Spend $${m} million on ${a}.`]);
for (const d of ["raise", "cut"]) POOL.push([`Minimum wage ${d}`, `${d === "raise" ? "Increase" : "Decrease"} the minimum wage by $1.`]);
POOL.push(["Rent cap", "Cap rent increases at 3%."], ["Child credit", "Create a $1,000 child tax credit."], ["Deregulation", "Loosen business regulation by 1 point."], ["Regulation", "Tighten business regulation by 1 point."]);
for (const [t, x] of BILLS) POOL.push([t, x]);

// one scan: for each pool bill and each chamber the player can introduce in, the gates a player can read before filing
const SCAN = `(()=>{const h=G.S[G.home],out={q:G.n.q,off:G.off,me:G.me.p,rows:[]},seen=new Set(),chs0=introOpts(),pool=__qaData.pool;
 for(const [title,text] of pool){for(const ch of chs0){const fed=FEDQ(ch);let r;try{r=parse(text,h,fed)}catch(e){continue}if(!r.P.length||r.bad.length)continue;
  const sig=ch+"|"+provSig(r.P);if(seen.has(sig))continue;seen.add(sig);
  const b=mkB(title,r.P,{id:0,p:G.me.p},h,-1);b.lvl=fed?"F":"S";b.ch=ch;b.org=ch;b.ver={};
  const bb=bv(b,b.p),need=c=>{const M=members(c);return Math.floor(M.length/2)+1},yes=c=>members(c).filter(m=>m.P||vote(m,bb)>0).length;
  const g=dfGate(b,ch),home=yes(ch)>=need(ch),o=oth(ch),second=o?yes(o)>=need(o):true,x=exOf(b),veto=vetoes(x,b,bb);
  out.rows.push({t:title,ch,committee:g?g.ok&&g.y>=g.need:null,floor:home,second,exec:!veto,all:(g?g.ok&&g.y>=g.need:true)&&home&&second&&!veto})}}
 return out})()`;

function scan(bot) {
  const before = bot.g.run("saveText()"), r0 = bot.g.run("R"), o = bot.g.run("JSON.stringify(" + SCAN + ")", { pool: POOL });
  const after = bot.g.run("saveText()"), r1 = bot.g.run("R");
  if (before !== after || r0 !== r1) throw new Error("the achievable-legislation scan changed the game (state or rnd)");
  return JSON.parse(o);
}

const RUNS = quick
  ? [["legislator", "OH", "D", 7], ["legislator", "TX", "R", 12]]
  : [["legislator", "OH", "D", 7], ["legislator", "OH", "R", 8], ["legislator", "TX", "R", 12], ["legislator", "TX", "D", 14], ["legislator", "CA", "D", 13], ["legislator", "CA", "R", 15], ["legislator", "PA", "R", 16], ["legislator", "FL", "D", 17]];
const out = { runs: [] };
for (const [s, st, pt, sd] of RUNS) {
  const S = STRATEGIES[s], bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp" }, { label: "ach", controlled: S.controlled }); if (S.setup) S.setup(bot);
  const rows = []; let nothing = 0, inOffice = 0;
  for (let i = 0; i < (quick ? 16 : 40) && !bot.crashed; i++) {
    try { S.quarter(bot, i) } catch (e) { }
    bot.tick();
    const sc = scan(bot); if (sc.off < 0) continue; inOffice++;
    const all = sc.rows.filter(r => r.all), byGate = { committee: 0, floor: 0, second: 0, exec: 0 };
    for (const r of sc.rows) { if (r.committee === false) byGate.committee++; if (!r.floor) byGate.floor++; if (!r.second) byGate.second++; if (!r.exec) byGate.exec++; }
    rows.push({ q: sc.q, off: sc.off, pool: sc.rows.length, achievable: all.length, blocked: byGate, example: all.slice(0, 2).map(r => r.t + " (" + r.ch + ")") });
    if (!all.length) nothing++;
  }
  const q = rows.map(r => r.achievable).sort((a, b) => a - b);
  out.runs.push({ career: `${s} ${st} ${pt} seed ${sd}`, quartersInOffice: inOffice, quartersWithNoAchievableBill: nothing, medianAchievable: q[q.length >> 1] ?? null, pool: rows[0] ? rows[0].pool : null, firstRows: rows.slice(0, 3), worst: rows.filter(r => !r.achievable).slice(0, 3), filed: bot.m && bot.m.bills ? { tried: bot.m.bills.tried, filed: bot.m.bills.filed } : null, enacted: bot.g.run("(G.me.acc||[]).length") });
}
if (asJson) console.log(JSON.stringify(out, null, 1));
else for (const r of out.runs) console.log(`${r.career}: in office ${r.quartersInOffice}q; no achievable bill in ${r.quartersWithNoAchievableBill}q; median achievable ${r.medianAchievable}/${r.pool}; filed ${JSON.stringify(r.filed)}; enacted ${r.enacted}`);
