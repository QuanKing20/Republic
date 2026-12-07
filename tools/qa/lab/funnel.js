"use strict";
// Career progression bottlenecks. Every quarter, for each office the player could move up to, the game's own answers (age, term limits, filing window,
// petition signatures, fee, viability) are classified into ONE binding obstacle, in the order a player meets them. Counting these over many careers shows
// where careers actually stall: not "the climber never reached the Senate" but "in 62% of rung-quarters the player was waiting for the election window".
const ORDER = ["AGE", "RESIDENCY", "TERM_LIMIT", "ELIGIBILITY", "WINDOW", "SIGNATURES", "FILING_FEE", "OTHER_REQUIREMENT", "VIABILITY", "NONE"];
const EXPLAIN = { AGE: "below the minimum age", RESIDENCY: "residency or citizenship rule", TERM_LIMIT: "term limit", ELIGIBILITY: "legally ineligible", WINDOW: "waiting for the election / filing window", SIGNATURES: "petition signatures missing", FILING_FEE: "filing fee not yet raised", OTHER_REQUIREMENT: "another filing requirement", VIABILITY: "legally fileable, with viability below Competitive", NONE: "nothing blocks the run: could declare now" };
const NEXT = { "-1": ["seat"], 0: ["ss", "ush", "gov"], 3: ["uss", "ush", "gov"], 4: ["uss", "gov", "pres"], 5: ["pres"], 1: ["uss", "pres"] };
const OFFN = { seat: "State House", ss: "State Senate", ush: "U.S. House", uss: "U.S. Senate", gov: "Governor", pres: "President" };

/** one rung's binding obstacle from the game's own readouts */
function blocker(r) {
  if (r.elig) { const e = String(r.elig); return /must be \d+|minimum age|too young/i.test(e) ? "AGE" : /term|consecutive|two terms|limit/i.test(e) ? "TERM_LIMIT" : /resident|citizen/i.test(e) ? "RESIDENCY" : "ELIGIBILITY"; }
  const bad = (r.items || []).filter(i => !i.ok);
  if (bad.find(i => /age/i.test(i.t))) return "AGE"; if (bad.find(i => /resident|citizen/i.test(i.t))) return "RESIDENCY";
  if (!r.ok || r.open === false) return "WINDOW";
  if (bad.find(i => /signature/i.test(i.t))) return "SIGNATURES"; if (bad.find(i => /fee/i.test(i.t))) return "FILING_FEE";
  if (bad.length) return "OTHER_REQUIREMENT"; return r.v < 0.65 ? "VIABILITY" : "NONE";
}
/** in-game code that reads the rungs reachable from the current office */
const READ = `(()=>{const N=__qaData.N,o={off:G.off,q:G.n.q,camp:G.camp&&!G.camp.dead?G.camp.k:null,rungs:{}};for(const k of N[G.off]||[]){let a={},l={items:[]},e="",v=0;try{a=avail(k,NEXTY())}catch(x){}try{l=legal(k)}catch(x){}try{e=eligP(k)||""}catch(x){}try{v=viab(k).s}catch(x){}o.rungs[k]={ok:!!a.ok,open:filingOpen(),elig:e,v,items:(l.items||[]).map(i=>({t:i.t,ok:!!i.ok}))}}return o})()`;
/** add this quarter to the career's funnel record m.funnel */
function record(m, o) {
  if (!o) return; m.funnel = m.funnel || {};
  for (const [k, r] of Object.entries(o.rungs)) {
    const f = m.funnel[k] = m.funnel[k] || { q: 0, blockers: {}, ready: null, declared: null }, b = blocker(r); f.q++; f.blockers[b] = (f.blockers[b] || 0) + 1;
    if (f.ready == null && (b === "NONE" || b === "VIABILITY")) f.ready = o.q; if (f.declared == null && o.camp === k) f.declared = o.q;
  }
}
/** many careers -> {byRung, byStrategy, summary lines} (natural careers only; controlled scenarios skip the ladder by design) */
function aggregate(runs) {
  const nat = runs.filter(r => !r.controlled && r.metrics && r.metrics.funnel), by = {}, strat = {};
  for (const r of nat) { const s = strat[r.spec.strategy] = strat[r.spec.strategy] || { careers: 0, rungs: {} }; s.careers++;
    for (const [k, f] of Object.entries(r.metrics.funnel)) { const g = by[k] = by[k] || { quarters: 0, blockers: {}, careers: 0, ready: 0, declared: 0, readyAt: [] }; g.careers++; g.quarters += f.q; if (f.ready != null) { g.ready++; g.readyAt.push(f.ready); } if (f.declared != null) g.declared++; for (const [b, n] of Object.entries(f.blockers)) g.blockers[b] = (g.blockers[b] || 0) + n;
      const sr = s.rungs[k] = s.rungs[k] || { quarters: 0, blockers: {}, careers: 0, ready: 0, declared: 0 }; sr.careers++; sr.quarters += f.q; if (f.ready != null) sr.ready++; if (f.declared != null) sr.declared++; for (const [b, n] of Object.entries(f.blockers)) sr.blockers[b] = (sr.blockers[b] || 0) + n; } }
  const totals = {}; let all = 0; for (const g of Object.values(by)) for (const [b, n] of Object.entries(g.blockers)) { totals[b] = (totals[b] || 0) + n; all += n; }
  const dominant = Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([b, n]) => ({ blocker: b, pct: all ? +(100 * n / all).toFixed(1) : 0, why: EXPLAIN[b] }));
  const lines = []; if (all) { const top = dominant.filter(d => d.blocker !== "NONE").slice(0, 3); lines.push(`Across ${nat.length} natural careers, the obstacle between a player and the next office was: ` + dominant.slice(0, 5).map(d => `${d.blocker} ${d.pct}%`).join(", ") + ".");
    if (top[0]) lines.push(`Dominant bottleneck: ${top[0].blocker} (${top[0].why}), ${top[0].pct}% of all rung-quarters.`);
    for (const [k, g] of Object.entries(by)) { const med = g.readyAt.sort((a, b) => a - b)[Math.floor(g.readyAt.length / 2)]; lines.push(`${OFFN[k] || k}: ${g.ready} of ${g.careers} careers were ever able to declare${med != null ? " (median first quarter " + med + ")" : ""}, ${g.declared} did.`); } }
  return { byRung: by, byStrategy: strat, dominant, summary: { dominant: dominant[0] ? dominant[0].blocker : null, lines }, careers: nat.length };
}
const table = f => { const rows = ["| Office | Careers | Rung-quarters | " + ORDER.join(" | ") + " | Able to declare | Declared |", "|---|---|---|" + ORDER.map(() => "---").join("|") + "|---|---|"];
  for (const [k, g] of Object.entries(f.byRung)) rows.push(`| ${OFFN[k] || k} | ${g.careers} | ${g.quarters} | ` + ORDER.map(b => g.quarters ? Math.round(100 * (g.blockers[b] || 0) / g.quarters) + "%" : "").join(" | ") + ` | ${g.ready} | ${g.declared} |`); return rows.join("\n"); };
const READ_DATA = { N: NEXT }; // bound as __qaData when READ runs, never spliced into the code
module.exports = { record, aggregate, blocker, READ, READ_DATA, table, ORDER, EXPLAIN, NEXT, OFFN };
