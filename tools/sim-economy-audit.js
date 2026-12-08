"use strict";
// Does the idle (current-law) economy keep believable orders of magnitude against public benchmarks? Idle worlds are advanced with the game's own tick(); at fixed quarters the
// federal ledger, the national indicators and a sample of state finances are printed beside the real figures (docs/research/economy-audit.md lists the sources).
//   node tools/sim-economy-audit.js [seeds=4] [--json]
const path = require("path"), { newGame } = require(path.join(__dirname, "..", "tests", "harness"));
const N = +process.argv[2] || 4, asJson = process.argv.includes("--json"), AT = [0, 8, 20, 40, 80, 160, 320];
const PROBE = `(()=>{const F=G.F,n=G.n,S=Object.values(G.S),av=f=>S.reduce((a,s)=>a+f(s),0)/S.length,g=F.gdp||1;return {q:n.q,rev:100*F.rev.tot/g,out:100*F.out.tot/g,def:100*(F.out.tot-F.rev.tot)/g,int:100*F.out.int/g,def_:100*F.out.def/g,ss:100*F.out.ss/g,mc:100*F.out.mc/g,debt:F.dpt,
  avgRate:100*F.out.int/Math.max(1,F.debt||F.dpt*g/100),u:n.u,inf:n.inf,r:n.r,gg:n.gg,
  stRevPct:av(s=>100*s.rv*s.pop/Math.max(1,s.ec&&s.ec.gdp||1)),stRes:av(s=>s.res/Math.max(1,s.tot)),stU:av(s=>s.u),poverty:av(s=>s.pov),house:av(s=>s.h)}})()`;
const rows = [];
for (let i = 0; i < N; i++) { const g = newGame(["OH", "TX", "CA", "NE"][i % 4], i % 2 ? "R" : "D", 801 + i * 17); g.run("render=function(){}"); const out = [];
  for (let q = 0; q <= Math.max(...AT); q++) { if (q) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1"); if (AT.includes(q)) out.push(JSON.parse(g.run("JSON.stringify(" + PROBE + ")"))); } rows.push(out); }
const mean = (k, j) => rows.reduce((a, r) => a + r[j][k], 0) / rows.length, f = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : "n/a";
const KEYS = [["rev", "federal revenue % GDP", "17.3 (1974-2023 avg; CBO)"], ["out", "federal outlays % GDP", "21.1 (avg), 23.1 (2024)"], ["def", "deficit % GDP", "3.8 (avg), 6.4 (2024)"], ["int", "net interest % GDP", "3.1 (2024), 1.9 (1974-2023 avg)"], ["debt", "debt held by public % GDP", "98 (2024); CBO 156 in 2055"],
  ["avgRate", "interest / debt %", "3.3 (2024 avg rate on debt)"], ["u", "unemployment %", "5.7 (1948-2024 avg)"], ["inf", "inflation %", "3.5 (1948-2024), 2.5 (1990-2024)"], ["r", "policy rate %", "4.6 (1954-2024), 3.0 (2000-2024)"], ["gg", "real growth %/yr", "3.1 (1948-2024), 2.1 (2008-2024)"], ["stRes", "state reserves / spending", "0.13 (NASBO median rainy-day fund)"], ["stU", "state unemployment %", "5.7"]];
if (asJson) console.log(JSON.stringify({ at: AT, rows }, null, 1)); else { console.log("quarter".padEnd(26) + AT.map(q => String(q).padStart(7)).join("") + "   real benchmark"); for (const [k, label, real] of KEYS) console.log(label.padEnd(26) + AT.map((_, j) => f(mean(k, j), k === "stRes" ? 2 : 1).padStart(7)).join("") + "   " + real); }
