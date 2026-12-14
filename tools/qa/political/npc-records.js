"use strict";
// NPC record audit: how candidate records (laws carried, scandal, promises) relate to who wins elections between non-player candidates.
//   node tools/qa/political/npc-records.js [--quarters=80] [--seeds=4] [--seed0=900] [--states=OH,TX,CA] [--strategies=idle,climber] [--npr=0|1|2] [--out=...]
const fs = require("node:fs"), path = require("node:path");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const Q = +arg("quarters", 80), NS = +arg("seeds", 4), S0 = +arg("seed0", 900), NPR = +arg("npr", 0), HXS = +arg("hxs", 0), PRS = +arg("prs", 0), OUT = arg("out", "qa-report/political");
const STATES = arg("states", "OH,TX,CA").split(","), STR = arg("strategies", "idle,climber").split(",");
const rows = [];
for (const strat of STR) for (const st of STATES) for (let i = 0; i < NS; i++) {
  const sd = S0 + i, S = STRATEGIES[strat], b = new Bot({ st, pt: sd % 2 ? "D" : "R", sd, start: S.start, se: S.se || "comp", age: S.age }, { label: "npc", controlled: false });
  if (b.dead) continue;
  if (NPR) b.call("npr", `NPR=${NPR}`);
  if (HXS) b.call("hxs", `HXS=${HXS}`);
  if (PRS) b.call("prs", `PRS=${PRS}`);
  b.call("hook", `(()=>{const o=resolve;globalThis.__NL=[];resolve=function(C){const r=o(C);try{const D=C.nom.D,R=C.nom.R;if(D&&R&&!D.P&&!R.P&&C.k!="pres"){const a=npcRec(D,C.seat===D),c=npcRec(R,C.seat===R);__NL.push({k:C.k,rd:a,rr:c,inc:C.seat===D?1:C.seat===R?-1:0,w:r.w,sh:r.sh==null?null:r.sh,sc:(D.sc?1:0)-(R.sc?1:0),ld:(D.yrs||0)-(R.yrs||0),gl:(D.loy||0)-(R.loy||0),gi:(D.int||0)-(R.int||0),ga:(D.amb||0)-(R.amb||0),ge:(D.ideo||0)-(R.ideo||0)})}}catch(e){}return r}})()`);
  for (let q = 0; q < Q && !b.dead && !b.crashed; q++) { try { S.quarter(b, q); } catch (e) {} b.tick(); }
  const L = b.call("log", "JSON.stringify(globalThis.__NL||[])");
  for (const r of JSON.parse(L || "[]")) rows.push({ strat, st, sd, ...r });
}
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "npc-races.json"), JSON.stringify(rows));
const corr = (x, y) => { const n = x.length; if (n < 3) return null; const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let a = 0, c = 0, d = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); c += (x[i] - mx) ** 2; d += (y[i] - my) ** 2 } return c && d ? +(a / Math.sqrt(c * d)).toFixed(3) : null };
const ok = rows.filter(r => r.sh != null);
console.log("NPC races", rows.length, "| corr(D share, record gap D-R):", corr(ok.map(r => r.sh), ok.map(r => r.rd - r.rr)), "| corr(share, years gap):", corr(ok.map(r => r.sh), ok.map(r => r.ld)));
const gap = ok.filter(r => Math.abs(r.rd - r.rr) >= .5);
console.log("races with a record gap >= .5:", gap.length, "| better record won %:", gap.length ? Math.round(100 * gap.filter(r => (r.rd > r.rr) === (r.w === "D")).length / gap.length) : null);
console.log("stereotype check, corr(D share, D-R trait gap): loyalty", corr(ok.map(r => r.sh), ok.map(r => r.gl)), "integrity", corr(ok.map(r => r.sh), ok.map(r => r.gi)), "ambition", corr(ok.map(r => r.sh), ok.map(r => r.ga)));
const inc = ok.filter(r => r.inc); console.log("incumbent re-election %:", inc.length ? Math.round(100 * inc.filter(r => (r.inc > 0) === (r.w === "D")).length / inc.length) : null, "n", inc.length);
const by = {}; for (const r of ok) { (by[r.k] = by[r.k] || []).push(r) }
for (const k in by) { const a = by[k], i = a.filter(r => r.inc); console.log(k.padEnd(5), "n", a.length, "inc win%", i.length ? Math.round(100 * i.filter(r => (r.inc > 0) === (r.w === "D")).length / i.length) : "-", "mean |gap|", +(a.reduce((s, r) => s + Math.abs(r.rd - r.rr), 0) / a.length).toFixed(2)); }
