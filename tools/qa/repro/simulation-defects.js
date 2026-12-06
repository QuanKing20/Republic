"use strict";
// Independent reproductions of the three simulation defects PR #104 assigned to Claude 1 (Claude 2 QA lane, issue #65).
// Read-only evidence: each check runs the real functions in the test harness on a fixed seed and prints a measured result.
// Exit status 1 while a defect is still present, 0 once it is repaired, so the owner of src/ can use these as the acceptance test and then
// move them into tests/. Not part of `npm test` on purpose (they would fail until the repair is made).
//   node tools/qa/repro/simulation-defects.js [--only=fed|budget|titles]
const { newGame } = require("../../../tests/harness");
const only = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const fresh = () => { const g = newGame("OH", "D", 42); g.run("render=function(){}"); for (let i = 0; i < 4; i++) g.run("tick(1)"); return g; };
const results = [];

// 1. macro.js natStep reads G.fed before fedTick() replaces the chair, so in the quarter of a transition the OUTGOING chair sets the rate.
function fed() {
  const run = patched => fresh().run(`(()=>{const n=G.n;natInit(n);G.fed.hawk=0.9;G.fed.end=n.q;const old=G.fed.nm;n.r=3;n.inf=2;n.gap=0;
    ${patched ? "natStep=eval('('+natStep.toString().replace('const F=G.F,f=G.fed;fedTick();','const F=G.F;fedTick();const f=G.fed;')+')');" : ""}
    natStep(n);return{changed:G.fed.nm!==old,newHawk:G.fed.hawk,r:n.r}})()`);
  const cur = run(false), ctl = run(true), diff = cur.r - ctl.r, expect = 0.15 * 0.6 * (0.9 - cur.newHawk);
  results.push({ id: "fed-chair-stale-capture", file: "src/macro.js:17,28", present: Math.abs(diff) > 1e-9, measured: { newChairHawk: cur.newHawk, rateWithOutgoingChair: +cur.r.toFixed(4), rateWithNewChair: +ctl.r.toFixed(4), difference: +diff.toFixed(4), analytic: +expect.toFixed(4) },
    note: "Transition quarter only; the rate target uses 0.6*hawk of the chair who has just left office." });
}
// 2. economy.js: a negative reserve is cut against spending at most 25% and then set to 0, so the part of the hole the cap cannot cover disappears.
function budget() {
  const g = fresh(), rows = [0.1, 0.5, 1, 3, 8].map(q => g.run(`(()=>{const s=JSON.parse(JSON.stringify(G.S[G.home]));s.res=-${q}*((s.tot||1)/4);const before=s.res,sp0=Object.values(s.sp).reduce((a,b)=>a+b,0);stepS(s,G.n);
    const sp1=Object.values(s.sp).reduce((a,b)=>a+b,0);const saved=sp0-sp1;return{deficitQuarters:${q},reserveBefore:Math.round(before),reserveAfter:Math.round(s.res),cutPct:+(100*(1-sp1/sp0)).toFixed(1),quarterlySavingFromCut:Math.round(saved/4)}})()`));
  const big = rows.filter(r => r.cutPct >= 24.9), distinct = new Set(big.map(r => r.reserveAfter)).size;
  results.push({ id: "state-budget-capped-cuts-erase-deficit", file: "src/economy.js:16", present: big.length >= 2 && distinct === 1 && big.every(r => r.reserveAfter === 0), measured: rows,
    note: "Deficits of 0.5, 1, 3 and 8 quarters of spending all end with reserve 0 and the same 25% cut: the uncovered remainder is neither borrowed nor carried." });
}
// 3. fiscal.js recentTitles: `it.st=='active'&&it.p.t!='mw'||true` is always true, so the minimum-wage exemption it encodes can never apply.
function titles() {
  const r = fresh().run(`(()=>{const h=h0();h.laws=h.laws||[];const save=h.laws;const out={};
    for(const [k,age,mw] of [['minimumWage5y',20,true],['other5y',20,false]]){h.laws=[{st:'active',fed:false,q:G.n.q-age,title:mw?'Raise the minimum wage':'Expand school funding',items:[{st:'active',p:{t:mw?'mw':'edu'}}]}];out[k]=recentTitles(false).has(h.laws[0].title)}
    h.laws=save;out.deadClause=/\\|\\|true\\)/.test(recentTitles.toString());return out})()`);
  results.push({ id: "fiscal-recent-titles-always-true", file: "src/fiscal.js:57", present: r.deadClause, measured: r,
    note: "Intent must be decided by the owner of fiscal.js: either every law in force blocks a repeat (drop the dead `every`) or min-wage laws older than 3 years may be re-proposed (then the clause must be live). Current behaviour is the first." });
}
const all = { fed, budget, titles };
for (const [k, f] of Object.entries(all)) if (!only || only === k) f();
for (const r of results) console.log((r.present ? "DEFECT PRESENT " : "repaired       ") + r.id + " (" + r.file + ")\n  " + r.note + "\n  " + JSON.stringify(r.measured));
process.exitCode = results.some(r => r.present) ? 1 : 0;
