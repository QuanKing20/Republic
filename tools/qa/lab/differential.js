"use strict";
// State, party and ideology differential audit.
//
// Two questions this answers with measurements rather than impressions:
//   1. Do natural careers diverge across states and parties, or does every state produce the same arc?
//   2. Do world-only elections (no player) follow each state's real political lean, and by how much?
//
// The careers use the same entry points as the interface (newGame, inboxAct, sxDo, setRun, fund, tick) through
// tools/qa/play/bot.js. The two parties file *their own* agendas, so a comparison is not measuring one script
// run twice. Every career is seeded, so a rerun reproduces the numbers exactly.
//
//   node tools/qa/lab/differential.js --states=all --seeds=1 --q=40
//   node tools/qa/lab/differential.js --states=TX,CA,OH --parties=D,R --seeds=2 --q=40 --out=qa-report/differential.json
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");
const { load } = require("../../../tests/harness.js");

// Agendas are ordinary bill text the parser accepts, chosen to match each party's coalition.
const AGENDA = {
  D: ["Spend $120 million on schools.", "Increase the minimum wage by $1.", "Spend $90 million on health care.", "Spend $80 million on roads. Raise sales tax by 0.1 points."],
  R: ["Cut income tax by 0.5 points.", "Cut sales tax by 0.3 points.", "Loosen business regulation by 1 point. Spend $40 million on housing.", "Spend $80 million on roads. Raise sales tax by 0.1 points."],
};
const TITLE = { D: ["Schools Investment Act", "Living Wage Act", "Health Access Act", "Roads and Transit Act"], R: ["Income Tax Cut Act", "Sales Tax Relief Act", "Housing Supply Act", "Roads and Transit Act"] };

const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const sd = a => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
const r1 = x => x == null ? null : +x.toFixed(1);

/** One natural career: citizen -> seat -> re-election, filing only its party's bills once in office. */
function career(st, pt, seed, q) {
  const S = STRATEGIES.grassroots, out = { st, pt, seed, q, first: null, elections: [], finalOff: null, laws: 0, filed: 0, errors: 0 };
  let b;
  try { b = new Bot({ st, pt, sd: seed, start: S.start, se: "comp" }, { label: `diff-${st}-${pt}-${seed}` }); } catch (e) { out.errors = 1; return out; }
  for (let i = 0; i < q && !b.crashed; i++) {
    // campaign work (same sequence for both parties: the difference is the district, the party and the record)
    b.answerInbox(it => { const ok = it.opts.filter(o => !(it.lk || []).includes(o)); return ok.find(o => ["yes", "y", "go", "accept", "mend", "reach", "call", "ok", "swap"].includes(o)) || ok[0] || null; });
    b.answerStories(it => { for (const p of ["speak", "pet", "coal", "press", "walk", "vol", "cap", "pledge", "story", "plan", "disc", "expl", "g1", "g2", "ed", "door", "meet", "fund", "party", "adv", "paper", "proj", "inc", "end", "hit", "pos"]) if (it.opts.includes(p)) return p; return it.opts.find(o => o !== "ign") || it.opts[0]; });
    const s = b.state();
    if (s.off < 0) {
      b.call("crew", "(()=>{try{const c=(G.me.crew&&G.me.crew.offer)||null;if(typeof crewHire==\"function\"&&c&&c.length)crewHire(0)}catch(e){throw e}})()");
      // Ballot access is played where a player plays it now: the petition drive spends a slot;
      // the declaration follows once the game itself says the office is legal.
      if (!s.camp && s.q >= 6) b.call("ballot", "(()=>{if(!legal('seat').ok&&G.cap>=1)balDrive('seat')})()");
      if (!s.camp && s.q >= 8 && i % 2 === 0) b.call("declare", "(()=>{if(legal('seat').ok&&avail('seat',NEXTY()).ok&&filingOpen())setRun('seat')})()");
      if (s.camp) b.call("campaign", "(()=>{for(const f of [()=>adBuy(\"rec\",1),()=>fieldBuy(1),()=>outreach(),()=>prepDebate()])try{if(G.cap>=1)f()}catch(e){throw e}})()");
    } else {
      const ag = AGENDA[pt], ti = TITLE[pt], k = (Math.floor(i / 3) + seed) % ag.length;
      if (i % 3 === 0) { b.file(ag[k], ti[k]); out.filed++; }
      if (s.cap > 0) b.negotiate(1);
    }
    if (s.cap > 0 && s.off >= 0) b.act("fund", "(()=>{try{fund()}catch(e){throw e}})()");
    // snapshot the general-election matchup before the quarter resolves it
    const match = b.call("match", "(()=>{const C=G.camp;if(!C||C.dead||C.ph!='gen'||!C.nom)return null;const me=G.me,o=C.nom[me.p=='D'?'R':'D'];if(!o)return null;return{p:o.p,nm:o.nm,yrs:o.yrs||0,ideo:o.ideo,sc:!!o.sc,cash:Math.round(o.cash||0),nid:Math.round((C.cs&&C.cs[o.id]||{}).nid||0)}})()");
    b.tick();
    const en = b.call("en", "G.en&&G.en.fr&&G.en.fr.length?G.en:null");
    if (en && !out.first && en.k === "seat") {
      const f = en.fr[en.fr.length - 1], mine = pt === "D" ? f.D : f.R, o = pt === "D" ? f.R : f.D;
      out.first = { yr: en.yr, share: +(+mine).toFixed(1), other: +(+o).toFixed(1), won: en.w === b.cfg.nm, match };
    }
    if (en && en.k === "seat" && !out.elections.some(e => e.yr === en.yr)) out.elections.push({ yr: en.yr, won: en.w === b.cfg.nm, share: +(+((pt === "D" ? en.fr[en.fr.length - 1].D : en.fr[en.fr.length - 1].R))).toFixed(1) });
  }
  b.finish();
  out.finalOff = b.lastOff; out.laws = b.m.bills.enacted; out.errors = b.errors.length;
  out.office = b.m.office; out.lean = b.call("lean", "G.S[G.home].lean"); out.dstLean = b.call("dst", "(G.me.dst&&G.me.dst.dl)||null");
  out.districts = b.call("dist", "G.leg.filter(m=>!m.P).map(m=>m.dl)");
  return out;
}

/** World-only: no player action, 40 quarters. Collects the presidential map and the governors. */
function world(st, seed, q) {
  const g = load(); g.run(`newGame(${JSON.stringify({ st, pt: "D", sd: seed, start: "office", se: "comp" })})`);
  for (let i = 0; i < q; i++) g.run("tick(1)");
  return g.run(`(()=>{const S=G.S[G.home];return{st:G.home,lean:S.lean,mood:+S.mood.toFixed(2),u:+S.u.toFixed(1),pov:+S.pov.toFixed(1),h:+S.h.toFixed(1),
    P:G.P?{yr:G.P.yr,w:G.n.pp,homeD:G.P.res[G.home],homeWin:G.P.res[G.home]>50?"D":"R",eD:G.P.eD,eR:G.P.eR,eI:G.P.eI}:null,
    gov:{p:G.gov.p,nm:G.gov.nm},stateSen:{D:G.sen.filter(m=>!m.P&&m.p=="D").length,R:G.sen.filter(m=>!m.P&&m.p=="R").length},
    house:{D:G.leg.filter(m=>!m.P&&m.p=="D").length,R:G.leg.filter(m=>!m.P&&m.p=="R").length}}})()`);
}

/** Aggregate natural careers into state and party effects. */
function analyse(runs) {
  const byStateParty = {}, byState = {}, byParty = {};
  for (const r of runs) {
    const k = r.st + "/" + r.pt, g = byStateParty[k] = byStateParty[k] || { st: r.st, pt: r.pt, n: 0, wins: 0, shares: [], finals: [], laws: 0, firstYears: [] };
    g.n++; if (r.first && r.first.won) { g.wins++; g.firstYears.push(r.first.yr); } if (r.first) g.shares.push(r.first.share); g.finals.push(r.finalOff); g.laws += r.laws;
    const s = byState[r.st] = byState[r.st] || { st: r.st, n: 0, shares: { D: [], R: [] }, wins: { D: 0, R: 0 }, leans: [] };
    s.n++; if (r.first) s.shares[r.pt].push(r.first.share); if (r.first && r.first.won) s.wins[r.pt]++; if (r.lean != null) s.leans.push(r.lean);
    const p = byParty[r.pt] = byParty[r.pt] || { pt: r.pt, n: 0, wins: 0, shares: [], laws: 0 };
    p.n++; if (r.first && r.first.won) p.wins++; if (r.first) p.shares.push(r.first.share); p.laws += r.laws;
  }
  const states = Object.values(byState).map(s => ({ st: s.st, n: s.n, lean: mean(s.leans), D: mean(s.shares.D), R: mean(s.shares.R), gap: mean(s.shares.D) != null && mean(s.shares.R) != null ? mean(s.shares.D) - mean(s.shares.R) : null, winD: s.wins.D, winR: s.wins.R }));
  const all = runs.filter(r => r.first);
  const vsLean = st => { const x = states.filter(s => s[st] != null && s.lean != null), n = x.length; if (n < 3) return null; const mx = mean(x.map(s => s.lean)), my = mean(x.map(s => s[st])); const num = x.reduce((a, s) => a + (s.lean - mx) * (s[st] - my), 0), den = Math.sqrt(x.reduce((a, s) => a + (s.lean - mx) ** 2, 0) * x.reduce((a, s) => a + (s[st] - my) ** 2, 0)); return den ? +(num / den).toFixed(3) : null; };
  const shares = all.map(r => r.first.share);
  return {
    careers: runs.length, withFirstRace: all.length,
    byParty: Object.fromEntries(Object.entries(byParty).map(([k, p]) => [k, { n: p.n, wins: p.wins, winRate: p.n ? +(p.wins / p.n).toFixed(2) : null, avgShare: r1(mean(p.shares)), laws: p.laws }])),
    states: states.sort((a, b) => a.st.localeCompare(b.st)),
    spread: { min: shares.length ? Math.min(...shares) : null, max: shares.length ? Math.max(...shares) : null, sd: r1(sd(shares)), mean: r1(mean(shares)) },
    // A correlation near zero means the state's lean did not move that party's first race: the district mirror cancelled it.
    leanCorrelation: { D: vsLean("D"), R: vsLean("R") },
    partyGap: { mean: r1(mean(states.filter(s => s.gap != null).map(s => s.gap))), sd: r1(sd(states.filter(s => s.gap != null).map(s => s.gap))) },
    similarCareers: (() => { const sig = {}; for (const r of runs) { const k = `${r.first ? r.first.yr : "-"}|${r.first && r.first.won}|${r.finalOff}|${r.laws}`; sig[k] = (sig[k] || 0) + 1; } return Object.entries(sig).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => ({ arc: k, careers: n })); })(),
  };
}

function table(a) {
  const L = [`Differential audit: ${a.careers} natural careers (${a.withFirstRace} reached a first general election). First-race share ${a.spread.min}-${a.spread.max}%, mean ${a.spread.mean}, sd ${a.spread.sd}.`];
  L.push("party: " + Object.entries(a.byParty).map(([k, p]) => `${k} ${p.wins}/${p.n} won (${p.winRate}), mean ${p.avgShare}%`).join("; "));
  L.push(`lean correlation of the first-race share: D ${a.leanCorrelation.D}, R ${a.leanCorrelation.R} (near 0 = the state's lean did not reach the race)`);
  L.push(`within-state D-R gap: mean ${a.partyGap.mean} points, sd ${a.partyGap.sd}`);
  L.push("most common career arcs (first year | won | final office | laws): " + a.similarCareers.map(x => `${x.arc} x${x.careers}`).join("; "));
  L.push("| State | Lean | D share | R share | D-R | D wins | R wins |", "|---|---|---|---|---|---|---|");
  for (const s of a.states) L.push(`| ${s.st} | ${r1(s.lean)} | ${r1(s.D)} | ${r1(s.R)} | ${r1(s.gap)} | ${s.winD} | ${s.winR} |`);
  return L.join("\n");
}

function cli() {
  const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.includes("=")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v] }));
  const g = load(); g.run(`newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 1, start: "office", se: "comp" })})`);
  const all = g.run("Object.keys(G.S)");
  const states = !opt.states || opt.states === "all" ? all : opt.states.split(",").filter(s => all.includes(s));
  const parties = (opt.parties || "D,R").split(",").filter(p => p === "D" || p === "R");
  const seeds = +(opt.seeds || 1), q = +(opt.q || 40);
  const runs = [], worlds = [];
  for (const st of states) {
    for (let seed = 1; seed <= seeds; seed++) for (const pt of parties) runs.push(career(st, pt, seed, q));
    worlds.push(world(st, 11, q));
  }
  const a = analyse(runs);
  a.world = worlds;
  a.worldFollow = (() => {
    const w = worlds.filter(x => x.P && x.P.homeD != null), right = w.filter(x => (x.lean > 0 && x.P.homeWin === "D") || (x.lean < 0 && x.P.homeWin === "R")).length;
    return { states: w.length, homeStateWinnerMatchesLean: right, rate: w.length ? +(right / w.length).toFixed(2) : null };
  })();
  const text = table(a) + `\nWorld-only probe: ${a.worldFollow.states} states, home-state winner followed the lean in ${a.worldFollow.homeStateWinnerMatchesLean} (${a.worldFollow.rate}).`;
  console.log(text);
  if (opt.out) { const fs = require("node:fs"), path = require("node:path"); fs.mkdirSync(path.dirname(opt.out), { recursive: true }); fs.writeFileSync(opt.out, JSON.stringify({ at: new Date().toISOString(), analysis: a, runs }, null, 1) + "\n"); console.log("wrote " + opt.out); }
}
if (require.main === module) cli();
module.exports = { career, world, analyse, table, AGENDA, TITLE };
