// Idle-world probe: plays N years without touching anything and reports what the world did on its own.
// Usage: node tools/world-probe.js [years] [seed] [state] [party]
const { newGame } = require("../tests/harness.js");
const years = +process.argv[2] || 30, seed = +process.argv[3] || 5, st = process.argv[4] || "OH", pt = process.argv[5] || "D";
const g = newGame(st, pt, seed); g.run("G.me.cap=99");
for (let i = 0; i < years * 4; i++) { g.run("tick(1)"); g.run("G.inbox=[];G.cap=4"); }
const A = JSON.parse(g.run("JSON.stringify(G.al)"));
const by = {}; A.ev.forEach(e => by[e.k] = (by[e.k] || 0) + 1);
console.log(`${years} years, seed ${seed}: ${A.ev.length} recorded events`, by);
console.log("legislatures:", Object.values(A.lg).filter(l => l.p == "D").length + " D / " + Object.values(A.lg).filter(l => l.p == "R").length + " R");
const acts = Object.values(A.sa).flat(), kinds = {}; acts.forEach(a => kinds[a.r] = (kinds[a.r] || 0) + 1);
console.log("state actions kept:", acts.length, kinds);
const sts = g.run("JSON.stringify(Object.keys(G.S).map(i=>[i,G.S[i].tx.inc,G.S[i].mw,G.S[i].u,G.S[i].h]))"); const S = JSON.parse(sts);
const f = x => x.reduce((a, b) => a + b, 0) / x.length;
console.log("avg income tax", f(S.map(s => s[1])).toFixed(2), "min wage", f(S.map(s => s[2])).toFixed(2), "unemp", f(S.map(s => s[3])).toFixed(2), "homes/income", f(S.map(s => s[4])).toFixed(2), "range tax", Math.min(...S.map(s => s[1])).toFixed(1) + "-" + Math.max(...S.map(s => s[1])).toFixed(1));
console.log("sample:"); A.ev.filter(e => e.w >= 2).slice(-14).forEach(e => console.log(" ", Math.floor(e.q / 4) + 2027, e.k, e.t));
console.log("fed debt/GDP", g.run("(G.F.debt/G.F.gdp*100).toFixed(0)||'?'"));
