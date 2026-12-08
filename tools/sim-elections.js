"use strict";
// Do elections in all 50 states follow each state's own calendar and produce believable competition? Idle worlds (nobody plays) are advanced with the game's own
// tick() and every quarter a snapshot of each state's governor, legislature party and U.S. House delegation is compared with the one before it.
// Checks (the real figures are in docs/research/elections-audit.md):
//   calendar  - a governor or a legislature changes hands only in a year when that office is on the ballot (calendar.js govUpC/chUpC), and in the election quarter
//   fit       - the share of time each state's legislature and governor spend in Democratic hands rises with the state's lean (rank correlation)
//   churn     - governors' elections: incumbent re-election, party turnover; legislatures: share of chambers changing hands per election
//   delegation- U.S. House delegations track the state lean
//   node tools/sim-elections.js [quarters=160] [seeds=3] [--json]
const path = require("path"), { newGame } = require(path.join(__dirname, "..", "tests", "harness"));
const Q = +process.argv[2] || 160, N = +process.argv[3] || 3, asJson = process.argv.includes("--json");
const SNAP = `(()=>{const o={q:G.n.q,y:2027+Math.floor(G.n.q/4),st:{}};for(const id in G.S){if(id==G.home)continue;const s=G.S[id],L=alLeg(id,0)||null,gv=who((G.sx.gv||{})[id]);
 o.st[id]={lean:s.lean,L:L?L.p:null,gv:gv?gv.id:null,gp:gv?gv.p:null,gtr:gv?(gv.tr||0):0,del:G.USH.filter(m=>m.st==id).reduce((a,m)=>a+(m.p=="D"?1:0),0)+"/"+G.USH.filter(m=>m.st==id).length}}return o})()`;
function rank(a) { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = []; o.forEach(([, i], k) => r[i] = k); return r; }
function spearman(x, y) { const rx = rank(x), ry = rank(y), n = x.length, mx = (n - 1) / 2; let c = 0, vx = 0, vy = 0; for (let i = 0; i < n; i++) { c += (rx[i] - mx) * (ry[i] - mx); vx += (rx[i] - mx) ** 2; vy += (ry[i] - mx) ** 2 } return c / Math.sqrt(vx * vy || 1); }
const out = { quarters: Q, seeds: N, issues: [], gov: { elections: 0, offCalendar: 0, retained: 0, partyChange: 0, byState: {} }, leg: { elections: 0, flips: 0, offCalendar: 0 }, fit: [], deleg: [] };
for (let i = 0; i < N; i++) {
  const sd = 701 + i * 31, g = newGame(["OH", "TX", "CA"][i % 3], i % 2 ? "R" : "D", sd); g.run("render=function(){}");
  let prev = JSON.parse(g.run("JSON.stringify(" + SNAP + ")")); const dem = {}, demG = {}, n = {}, lean = {}, delD = {};
  for (let q = 1; q <= Q; q++) {
    g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
    const cur = JSON.parse(g.run("JSON.stringify(" + SNAP + ")")), y = cur.y, calOn = g.run("!!G.cal");
    for (const id in cur.st) { const a = prev.st[id], b = cur.st[id]; if (!a) continue;
      n[id] = (n[id] || 0) + 1; lean[id] = b.lean; if (b.L === "D") dem[id] = (dem[id] || 0) + 1; if (b.gp === "D") demG[id] = (demG[id] || 0) + 1;
      const [dd, tt] = b.del.split("/").map(Number); if (tt) delD[id] = (delD[id] || 0) + dd / tt;
      if (a.gv !== b.gv && a.gv && b.gv) { const up = g.run(`govUpC(${JSON.stringify(id)},${y})`), eq = cur.q % 4 === 3; const how = g.run(`((who(${a.gv})||{}).out||{}).how||''`); if (how === 'resigned') { out.gov.vacancies = (out.gov.vacancies || 0) + 1; continue; } out.gov.elections++; if (calOn && (!up || !eq)) { out.gov.offCalendar++; (out.gov.byState[id] = out.gov.byState[id] || []).push(`${y}q${cur.q % 4}`); } if (a.gp !== b.gp) out.gov.partyChange++; }
      else if (a.gv && a.gv === b.gv && b.gtr > a.gtr) { out.gov.elections++; out.gov.retained++; const up = g.run(`govUpC(${JSON.stringify(id)},${y})`); if (calOn && !up) { out.gov.offCalendar++; (out.gov.byState[id] = out.gov.byState[id] || []).push(`${y}q${cur.q % 4}r`); } }
      if (a.L && b.L && a.L !== b.L) { out.leg.flips++; const up = g.run(`chUpC(${JSON.stringify(id)},"SH",${y})||chUpC(${JSON.stringify(id)},"SS",${y})`); if (calOn && !up) out.leg.offCalendar++; } }
    prev = cur;
  }
  const ids = Object.keys(n), ln = ids.map(id => lean[id]), dl = ids.map(id => (dem[id] || 0) / n[id]), dg = ids.map(id => (demG[id] || 0) / n[id]), dd = ids.map(id => (delD[id] || 0) / n[id]);
  out.fit.push({ sd, legislature: +spearman(ln, dl).toFixed(2), governor: +spearman(ln, dg).toFixed(2), delegation: +spearman(ln, dd).toFixed(2), alwaysD: ids.filter(id => dl[ids.indexOf(id)] === 1).length, alwaysR: ids.filter(id => dl[ids.indexOf(id)] === 0).length, swing: ids.filter(id => dl[ids.indexOf(id)] > 0 && dl[ids.indexOf(id)] < 1).length });
}
const yrs = N * Q / 4, G_ = out.gov;
out.summary = { govElectionsPerYear: +(G_.elections / yrs).toFixed(1), govIncumbentRetained: +(100 * G_.retained / Math.max(1, G_.elections)).toFixed(0) + "%", govPartyChange: +(100 * G_.partyChange / Math.max(1, G_.elections)).toFixed(0) + "%", govOffCalendar: G_.offCalendar, govVacancies: G_.vacancies || 0, legFlipsPerYear: +(out.leg.flips / yrs).toFixed(1), legFlipsOffCalendar: out.leg.offCalendar };
const bad = (c, t) => { if (c) out.issues.push(t) };
bad(G_.offCalendar > 0, `${G_.offCalendar} governor changes or re-elections outside the state's election year/quarter (${Object.entries(G_.byState).slice(0, 8).map(([k, v]) => k + ":" + v.slice(0, 2).join(",")).join(" ")})`);
bad(out.leg.offCalendar > 0, `${out.leg.offCalendar} legislatures changed hands in a year with no election`);
for (const f of out.fit) { bad(f.legislature < .5, `seed ${f.sd}: legislature control follows state lean weakly (rho ${f.legislature})`); bad(f.governor < .3, `seed ${f.sd}: governors follow state lean weakly (rho ${f.governor})`); bad(f.delegation < .6, `seed ${f.sd}: U.S. House delegations follow state lean weakly (rho ${f.delegation})`); }
if (asJson) console.log(JSON.stringify(out, null, 1)); else { console.log(JSON.stringify(out.summary)); for (const f of out.fit) console.log(JSON.stringify(f)); console.log(out.issues.length ? "ISSUES:\n- " + out.issues.join("\n- ") : "no election issues"); }
process.exit(out.issues.length ? 1 : 0);
