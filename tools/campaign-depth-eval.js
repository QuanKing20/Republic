"use strict";
// Controlled, deterministic fixture for NPC campaign depth: same seeds, same contests, measured on whatever build is checked out.
// Usage: node tools/campaign-depth-eval.js [seeds=40]   (prints one JSON object; compare baseline vs improved checkouts)
const { newGame } = require("../tests/harness.js");
const N = +process.argv[2] || 40;
const KINDS = ["seat", "ss", "ush", "gov"];
const out = { seeds: N, contests: 0, primaries: 0, endorsedPrimaries: 0, endSpread: [], styles: {}, mixedStyle: 0, genContests: 0, err: { open: [], inc: [] }, fav: { n: 0, win: 0 }, cashStand: [] };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))) };
function corr(a, b) { const ma = mean(a), mb = mean(b); let n = 0, da = 0, db = 0; for (let i = 0; i < a.length; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2 } return da && db ? n / Math.sqrt(da * db) : 0 }
for (let seed = 1; seed <= N; seed++) {
  const st = ["OH", "TX", "GA", "CA", "PA", "MI"][seed % 6], p = seed % 2 ? "D" : "R";
  const g = newGame(st, p, seed); g.run("render=function(){}");
  for (const k of KINDS) {
    const r = g.run(`(()=>{const k=${JSON.stringify(k)},yr=Y0()+2,C=buildContest(k,yr,{npc:1});C.ph="prim";
      aiAct(C,.15);if(typeof endMarket=="function")endMarket(C);aiAct(C,.25);
      const prim=[...C.hop.D,...C.hop.R],pair=(C.hop.D.length>1||C.hop.R.length>1);
      const ends=prim.map(c=>cs(C,c).end);primStage(C);aiAct(C,.3);
      const nom=[C.nom.D,C.nom.R].filter(Boolean);if(nom.length<2)return null;
      const sty=nom.map(c=>cs(C,c).st),cash=nom.map(c=>cs(C,c).cash),pre=pollOf(C,{poll:1});
      blitz(C);resolve(C);const open=C.runs===false;
      return{pair,ends,sty,cash,pollSh:pre.sh,res:C.res.V.D*100,open,w:C.res.w}})()`);
    if (!r) continue; out.contests++;
    if (r.pair) { out.primaries++; if (r.ends.some(e => e > 0)) out.endorsedPrimaries++; out.endSpread.push(sd(r.ends)) }
    r.sty.forEach(s => out.styles[s] = (out.styles[s] || 0) + 1); if (r.sty[0] !== r.sty[1]) out.mixedStyle++;
    out.genContests++; (r.open ? out.err.open : out.err.inc).push(r.res - r.pollSh);
    if (Math.abs(r.pollSh - 50) >= 6) { out.fav.n++; if ((r.pollSh > 50) === (r.w === "D")) out.fav.win++ }
    out.cashStand.push([r.cash[0] - r.cash[1], r.pollSh - 50]);
  }
}
const res = { seeds: N, contests: out.contests, primaries: out.primaries,
  endorsedPrimaryRate: +(out.endorsedPrimaries / Math.max(1, out.primaries)).toFixed(3), endorsementSpreadSD: +mean(out.endSpread).toFixed(3),
  styleCounts: out.styles, nomineesWithDifferentStyle: +(out.mixedStyle / Math.max(1, out.genContests)).toFixed(3),
  pollMissSD_open: +sd(out.err.open).toFixed(2), pollMissSD_incumbent: +sd(out.err.inc).toFixed(2), pollMissMean: +mean([...out.err.open, ...out.err.inc]).toFixed(2),
  favoriteWinRate_6pt: +(out.fav.win / Math.max(1, out.fav.n)).toFixed(3), favoriteN: out.fav.n,
  cashFollowsStandingCorr: +corr(out.cashStand.map(x => x[0]), out.cashStand.map(x => x[1])).toFixed(3) };
console.log(JSON.stringify(res, null, 1));
