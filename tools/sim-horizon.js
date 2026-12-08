"use strict";
// Does the world stay coherent for 200, 400 and 800 quarters (50, 100, 200 years)? Idle worlds (the player does nothing, so nothing here is steered) are advanced with the
// game's own tick() and sampled every 40 quarters. For each sample the script records the national economy, the federal ledger, party control, the people (tenure and
// ideology of the House, size of the pool), history bounds, the stored save size and the time per quarter, then compares the quarters 0-200, 200-400 and 400-800 bands so that
// a slow deterioration (drift, runaway, collapse, unbounded growth) shows as a difference between bands rather than as a single bad number.
//   node tools/sim-horizon.js [quarters=800] [seeds=6] [--json]
const path = require("path"), { newGame } = require(path.join(__dirname, "..", "tests", "harness"));
const Q = +process.argv[2] || 800, N = +process.argv[3] || 6, asJson = process.argv.includes("--json");
const STATES = ["OH", "TX", "CA", "NE", "VT", "AL", "FL", "NY", "WY", "MI", "GA", "WA"];
const SAMPLE = `(()=>{const n=G.n,F=G.F,H=G.USH||[],ideo=H.filter(m=>m.p=='D'),ro=H.filter(m=>m.p=='R'),avg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:0,sd=(a,f)=>{const m=avg(a,f);return Math.sqrt(avg(a,x=>(f(x)-m)**2))};
 const S=Object.values(G.S);const res=S.map(s=>s.res/Math.max(1,s.tot)),u=S.map(s=>s.u);
 return {q:n.q,inf:n.inf,u:n.u,r:n.r,gap:n.gap,mood:n.mood,dpt:F?F.dpt:null,deficit:F?(F.out.tot-F.rev.tot)/Math.max(1,F.gdp||1):null,
  pres:G.prs.p,presId:G.prs.id,gov:G.gov.p,ush:G.ld.USH?G.ld.USH.maj:null,uss:G.ld.USS?G.ld.USS.maj:null,
  tenure:avg(H,m=>m.yrs||0),maxTenure:Math.max(0,...H.map(m=>m.yrs||0)),ideoD:avg(ideo,m=>m.ideo),ideoR:avg(ro,m=>m.ideo),ideoSd:sd(H,m=>m.ideo),dShare:H.length?ideo.length/H.length:0,
  pool:Object.keys(G.pool||{}).length,alog:(G.al&&G.al.ev||[]).length+(G.al&&G.al.arc||[]).length,news:(G.news||[]).length,bills:G.bills.length,done:G.done.length,arch:(G.arch||[]).length,
  worstRes:Math.min(...res),worstU:Math.max(...u),bestU:Math.min(...u),stored:saveStored().length}})()`;
const rows = [];
for (let i = 0; i < N; i++) {
  const cfg = { st: STATES[i % STATES.length], pt: i % 2 ? "R" : "D", sd: 601 + i * 23 }, g = newGame(cfg.st, cfg.pt, cfg.sd); g.run("render=function(){}");
  const samples = []; let t0 = Date.now(), crashed = null;
  for (let q = 1; q <= Q && !crashed; q++) {
    try { g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1"); } catch (e) { crashed = `q${q}: ${String(e.message).slice(0, 120)}`; break; }
    if (q % 40 === 0) { const s = JSON.parse(g.run("JSON.stringify(" + SAMPLE + ")")); s.msPerQ = Math.round((Date.now() - t0) / 40); t0 = Date.now(); samples.push(s); }
  }
  rows.push({ cfg, samples, crashed });
}
const band = (samples, a, b) => samples.filter(s => s.q > a && s.q <= b);
const mean = (xs) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN, f = (x, d = 2) => Number.isFinite(x) ? x.toFixed(d) : "n/a";
const out = { quarters: Q, careers: [] }, issues = [];
for (const r of rows) {
  const c = { cfg: r.cfg, crashed: r.crashed, bands: {} };
  for (const [a, b] of [[0, 200], [200, 400], [400, 800]]) { if (b > Q + 1 && a >= Q) continue; const S = band(r.samples, a, b); if (!S.length) continue;
    c.bands[`${a}-${b}`] = { inf: mean(S.map(s => s.inf)), u: mean(S.map(s => s.u)), r: mean(S.map(s => s.r)), dpt: mean(S.map(s => s.dpt)), tenure: mean(S.map(s => s.tenure)), maxTenure: Math.max(...S.map(s => s.maxTenure)), ideoSd: mean(S.map(s => s.ideoSd)),
      dShare: mean(S.map(s => s.dShare)), worstRes: Math.min(...S.map(s => s.worstRes)), worstU: Math.max(...S.map(s => s.worstU)), pool: Math.max(...S.map(s => s.pool)), alog: Math.max(...S.map(s => s.alog)), news: Math.max(...S.map(s => s.news)), arch: Math.max(...S.map(s => s.arch)),
      stored: Math.max(...S.map(s => s.stored)), msPerQ: mean(S.map(s => s.msPerQ)), presChanges: new Set(S.map(s => s.presId)).size }; }
  const last = r.samples[r.samples.length - 1]; if (last) { c.final = last; c.presParty = r.samples.map(s => s.pres).join(""); c.ushParty = r.samples.map(s => s.ush).join(""); }
  const B = Object.values(c.bands); const early = B[0], late = B[B.length - 1], tag = `${r.cfg.st}/${r.cfg.pt}/${r.cfg.sd}`;
  if (r.crashed) issues.push(`${tag}: ${r.crashed}`);
  if (early && late && B.length > 1) {
    if (late.dpt > 260) issues.push(`${tag}: federal debt ${f(late.dpt, 0)}% of GDP in the last band (limit 260)`);
    if (Math.abs(late.inf - early.inf) > 2.5) issues.push(`${tag}: mean inflation drifts ${f(early.inf)} -> ${f(late.inf)}`);
    if (Math.abs(late.u - early.u) > 3) issues.push(`${tag}: mean unemployment drifts ${f(early.u)} -> ${f(late.u)}`);
    if (late.ideoSd < .6 * early.ideoSd) issues.push(`${tag}: House ideology spread collapses ${f(early.ideoSd)} -> ${f(late.ideoSd)}`);
    if (late.ideoSd > 1.6 * early.ideoSd) issues.push(`${tag}: House ideology spread explodes ${f(early.ideoSd)} -> ${f(late.ideoSd)}`);
    if (late.pool > 4 * Math.max(1, early.pool) && late.pool > 3000) issues.push(`${tag}: the people pool keeps growing ${early.pool} -> ${late.pool}`);
    if (late.alog > 6000 || late.news > 400) issues.push(`${tag}: history not bounded (almanac ${late.alog}, news ${late.news})`);
    if (late.msPerQ > 3 * Math.max(10, early.msPerQ)) issues.push(`${tag}: a quarter slows ${f(early.msPerQ, 0)} -> ${f(late.msPerQ, 0)} ms`);
    if (late.stored > 4.9e6) issues.push(`${tag}: stored save ${(late.stored / 1e6).toFixed(2)} MB exceeds browser storage`);
    if (late.maxTenure > 70) issues.push(`${tag}: a House member has served ${f(late.maxTenure, 0)} years`);
  }
  out.careers.push(c);
}
out.issues = issues;
if (asJson) console.log(JSON.stringify(out, null, 1));
else {
  for (const c of out.careers) { console.log(`${c.cfg.st}/${c.cfg.pt}/${c.cfg.sd}${c.crashed ? "  CRASHED " + c.crashed : ""}  president party by sample: ${c.presParty}  House majority: ${c.ushParty}`);
    for (const [k, b] of Object.entries(c.bands)) console.log(`  q${k.padEnd(8)} infl ${f(b.inf)} unemp ${f(b.u)} rate ${f(b.r)} debt ${f(b.dpt, 0)}% tenure ${f(b.tenure, 1)}y(max ${f(b.maxTenure, 0)}) ideoSd ${f(b.ideoSd)} Dshare ${f(b.dShare)} pool ${b.pool} almanac ${b.alog} store ${(b.stored / 1e6).toFixed(2)}MB ${f(b.msPerQ, 0)}ms/q`); }
  console.log(issues.length ? "ISSUES:\n- " + issues.join("\n- ") : `no coherence issues in ${N} worlds x ${Q} quarters`);
}
process.exit(issues.length ? 1 : 0);
