"use strict";
// Strategy audit: do different play styles face real tradeoffs, or does one style dominate every outcome?
//   --betray=1 is a CONTROLLED scenario: every open commitment the player made is broken at the end of each quarter (a habitual betrayer); --repx=N, --agy=N switch the experiments.
//   node tools/qa/political/strategies.js [--quarters=80] [--seeds=3] [--seed0=500] [--states=OH,TX,CA] [--strategies=a,b] [--out=qa-report/political]
// Per strategy: highest office reached, re-election, laws, deals kept/broken, cash, approval. Uncontrolled bots only (see tools/qa/play/strategies.js).
const fs = require("node:fs"), path = require("node:path");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const Q = +arg("quarters", 80), NS = +arg("seeds", 3), S0 = +arg("seed0", 500), OUT = arg("out", "qa-report/political");
const STATES = arg("states", "OH,TX,CA").split(","), STR = arg("strategies", "idle,legislator,climber,networker,cautious,chaos,statesman,strategist").split(",");
const rows = [];
for (const strat of STR) for (const st of STATES) for (let i = 0; i < NS; i++) {
  const sd = S0 + i, S = STRATEGIES[strat], b = new Bot({ st, pt: sd % 2 ? "D" : "R", sd, start: S.start, se: S.se || "comp", age: S.age }, { label: "audit", controlled: false });
  if (+arg("elx", 0)) b.call("elx", `ELX=${+arg("elx", 0)}`);
  if (+arg("repx", 0)) b.call("repx", `REPX=${+arg("repx", 0)}`);
  if (+arg("agy", 0)) b.call("agy", `AGY=${+arg("agy", 0)}`);
  if (b.dead) continue;
  for (let q = 0; q < Q && !b.dead && !b.crashed; q++) { try { S.quarter(b, q); } catch (e) {} if (+arg("betray", 0)) b.call("betray", `G.dl.filter(d=>d.st=="open"&&d.by=="me").forEach(d=>closeDeal(d,false,"controlled scenario"))`); b.tick(); }
  const m = b.m, x = b.call("audit", `JSON.stringify({acc:(G.me.acc||[]).length,dl:G.dl.reduce((a,d)=>(a[d.st]=(a[d.st]||0)+1,a),{}),off:G.off,cash:G.cash,ap:typeof appr=="function"?appr():null,wb:G.me.wb||0,rk:(G.rep||{}).k||0,rb:(G.rep||{}).b||0})`);
  const o = x ? JSON.parse(x) : {}, el = (m.elections || []);
  rows.push({ strat, st, sd, top: Math.max(-1, ...(m.office || []).map(z => z.off), o.off ?? -1), el: el.length, won: el.filter(e => e.won).length, laws: o.acc || 0, kept: o.rk || 0, broken: o.rb || 0, cash: o.cash || 0, ap: o.ap, crashed: b.crashed ? 1 : 0 });
}
const avg = (a, f) => a.length ? +(a.reduce((s, r) => s + f(r), 0) / a.length).toFixed(2) : null, out = { quarters: Q, seed0: S0, strategies: {} };
for (const s of STR) { const r = rows.filter(x => x.strat === s); if (!r.length) continue;
  out.strategies[s] = { careers: r.length, topOffice: avg(r, x => x.top), federal: +(100 * r.filter(x => x.top >= 4).length / r.length).toFixed(0), reelect: r.reduce((a, x) => a + x.el, 0) ? +(100 * r.reduce((a, x) => a + x.won, 0) / r.reduce((a, x) => a + x.el, 0)).toFixed(0) : null, laws: avg(r, x => x.laws), kept: avg(r, x => x.kept), broken: avg(r, x => x.broken), cash: avg(r, x => x.cash), approval: avg(r, x => x.ap || 0), crashed: r.reduce((a, x) => a + x.crashed, 0) }; }
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "strategies.json"), JSON.stringify({ out, rows }, null, 1));
const corr = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxx && syy ? +(sxy / Math.sqrt(sxx * syy)).toFixed(2) : null; };
const el = rows.filter(r => r.el > 0);
out.corr = { brokenVsReelect: corr(el.map(r => r.broken), el.map(r => r.won / r.el)), brokenVsLaws: corr(rows.map(r => r.broken), rows.map(r => r.laws)), keptVsLaws: corr(rows.map(r => r.kept), rows.map(r => r.laws)), n: rows.length };
console.log("strategy".padEnd(11), "n  top  fed%  reel%  laws  kept  broken  cash  appr crash");
for (const s in out.strategies) { const v = out.strategies[s]; console.log(s.padEnd(11), String(v.careers).padEnd(2), String(v.topOffice).padEnd(4), String(v.federal).padEnd(5), String(v.reelect).padEnd(6), String(v.laws).padEnd(5), String(v.kept).padEnd(5), String(v.broken).padEnd(7), String(v.cash).padEnd(5), String(v.approval).padEnd(5), v.crashed); }
console.log("corr (player promises, across careers):", JSON.stringify(out.corr));
