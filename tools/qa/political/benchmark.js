"use strict";
// Political-realism benchmark: scripted careers (tools/qa/play) measured against published base rates, by comparable population.
//   node tools/qa/political/benchmark.js [--quarters=80] [--seeds=6] [--out=qa-report/political] [--strategies=a,b] [--states=OH,TX]
// Populations: seat type (safe / competitive / uphill) and chamber role (majority / minority) are reported separately, because published rates
// describe all incumbents, not competitive-seat incumbents. Strategy bots are not human players: they show how the rules treat a play style.
const fs = require("node:fs"), path = require("node:path");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const Q = +arg("quarters", 80), NS = +arg("seeds", 6), OUT = arg("out", "qa-report/political");
const STR = arg("strategies", "legislator,strategist,cautious,networker").split(","), STATES = arg("states", "OH,TX,CA,NY").split(","), SEATS = arg("seats", "safe,comp,up").split(",");
const cause = w => { w = String(w || ""); return /Stalled in/.test(w) ? "committee: never acted on" : /refused|declined|no momentum/i.test(w) ? "committee: chair" : /voted .* against reporting|failed to report/i.test(w) ? "committee: markup vote" : /Veto/.test(w) ? "veto" : /lost its sponsor/.test(w) ? "sponsor left" : /floor|Yeas|Nays|cloture|failed/i.test(w) ? "floor" : /Became law/.test(w) ? "law" : "other"; };
const rows = [];
for (const strat of STR) for (const seat of SEATS) for (const st of STATES) for (let i = 0; i < NS; i++) {
  const sd = +arg("seed0", 41) + i, S = STRATEGIES[strat], b = new Bot({ st, pt: sd % 2 ? "D" : "R", sd, start: S.start, se: seat }, { label: "bm", controlled: false });
  if (b.dead) continue;
  for (let q = 0; q < Q && !b.dead; q++) { try { S.quarter(b, q); } catch (e) {} b.tick(); }
  const m = b.m, bills = JSON.parse(b.g.run(`JSON.stringify([...G.bills,...(G.done||[])].filter(b=>b.sp&&b.sp.id==0&&!b.req).map(b=>({st:b.st,why:b.why,maj:G.ld[b.org]?b.sp.p==G.ld[b.org].maj:null,org:b.org})))`));
  rows.push({ strat, seat, st, sd, el: (m.elections || []).filter(e => e.office == "seat").map(e => e.won ? 1 : 0), bills, fed: (m.office || []).some(o => o.off >= 4) ? 1 : 0 });
}
const pct = (a, b) => b ? +(100 * a / b).toFixed(1) : null, out = { quarters: Q, seeds: NS, groups: {} };
for (const r of rows) {
  const k = r.strat + "/" + r.seat, g = out.groups[k] = out.groups[k] || { careers: 0, races: 0, won: 0, bills: 0, law: 0, maj: { n: 0, law: 0 }, min: { n: 0, law: 0 }, causes: {}, fed: 0 };
  g.careers++; g.races += r.el.length; g.won += r.el.reduce((a, b) => a + b, 0); g.fed += r.fed;
  for (const b of r.bills) { if (b.st == "law" || b.st == "dead") { g.bills++; const c = b.st == "law" ? "law" : cause(b.why); g.causes[c] = (g.causes[c] || 0) + 1; if (c == "law") g.law++; const R = b.maj ? g.maj : g.min; R.n++; if (c == "law") R.law++ } }
}
for (const k in out.groups) { const g = out.groups[k]; g.reelect = pct(g.won, g.races); g.enact = pct(g.law, g.bills); g.enactMaj = pct(g.maj.law, g.maj.n); g.enactMin = pct(g.min.law, g.min.n) }
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "benchmark.json"), JSON.stringify(out, null, 1));
console.log("group".padEnd(22), "careers races reelect% bills enact% maj% min%  causes");
for (const k of Object.keys(out.groups).sort()) { const g = out.groups[k]; console.log(k.padEnd(22), String(g.careers).padEnd(7), String(g.races).padEnd(5), String(g.reelect).padEnd(8), String(g.bills).padEnd(5), String(g.enact).padEnd(7), String(g.enactMaj).padEnd(5), String(g.enactMin).padEnd(5), JSON.stringify(g.causes)) }
