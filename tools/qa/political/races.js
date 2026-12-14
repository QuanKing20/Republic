"use strict";
// Race audit: for every election the player contests, record the player's share and the career facts a voter could see (approval, laws,
// name recognition, endorsements) to measure what advancement actually depends on.
//   node tools/qa/political/races.js [--quarters=80] [--seeds=4] [--seed0=900] [--states=OH,TX,CA] [--strategies=a,b] [--out=qa-report/political]
const fs = require("node:fs"), path = require("node:path");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const Q = +arg("quarters", 80), NS = +arg("seeds", 4), S0 = +arg("seed0", 900), OUT = arg("out", "qa-report/political");
const ELX = +arg("elx", 0), NPR = +arg("npr", 0), HXS = +arg("hxs", 0), PRS = +arg("prs", 0);
const STATES = arg("states", "OH,TX,CA").split(","), STR = arg("strategies", "climber,networker,statesman,legislator,strategist").split(",");
const races = [];
for (const strat of STR) for (const st of STATES) for (let i = 0; i < NS; i++) {
  const sd = S0 + i, S = STRATEGIES[strat], b = new Bot({ st, pt: sd % 2 ? "D" : "R", sd, start: S.start, se: S.se || "comp", age: S.age }, { label: "races", controlled: false });
  if (b.dead) continue;
  if (ELX) b.call("elx", `ELX=${ELX}`);
  if (NPR) b.call("npr", `NPR=${NPR}`);
  if (HXS) b.call("hxs", `HXS=${HXS}`);
  if (PRS) b.call("prs", `PRS=${PRS}`);
  b.call("hook", `(()=>{const o=termsOf;termsOf=function(C,x){const r=o(C,x);if(r.D&&r.R&&(r.D.P||r.R.P)){globalThis.__LT=globalThis.__LT||{};globalThis.__LT[C.k]=r.x.P.map(p=>[p[0],+p[1].toFixed(2)])}return r}})()`);
  const seen = new Set();
  for (let q = 0; q < Q && !b.dead && !b.crashed; q++) {
    try { S.quarter(b, q); } catch (e) {}
    const r = b.call("race", `(()=>{const e=G.en;if(!e||!e.pl||!e.mine)return null;return JSON.stringify({yr:e.yr,k:e.k,w:e.w,me:G.me.nm,share:e.myShare,poll:e.myPoll,appr:appr(),acc:(G.me.acc||[]).length,nid:Math.round(G.me.nid!=null?G.me.nid:fame()),yrs:G.yrs,rb:(G.rep||{}).b||0,rk:(G.rep||{}).k||0,off:G.off,lt:(globalThis.__LT||{})[e.k]||null})})()`);
    if (r) { const x = JSON.parse(r), key = x.yr + x.k; if (!seen.has(key)) { seen.add(key); races.push({ strat, st, sd, q, ...x, won: x.w === x.me ? 1 : 0 }); } }
    b.tick();
  }
}
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "races.json"), JSON.stringify(races, null, 1));
const by = {};
for (const r of races) { const k = r.k; (by[k] = by[k] || []).push(r); }
const avg = (a, f) => a.length ? +(a.reduce((s, r) => s + f(r), 0) / a.length).toFixed(2) : null;
console.log("office   races  won%   share  appr  laws  nid");
for (const k in by) { const a = by[k]; console.log(k.padEnd(8), String(a.length).padEnd(6), String(Math.round(100 * avg(a, r => r.won))).padEnd(6), String(avg(a, r => r.share)).padEnd(6), String(avg(a, r => r.appr)).padEnd(5), String(avg(a, r => r.acc)).padEnd(5), avg(a, r => r.nid)); }
const corr = (x, y) => { const n = x.length; if (n < 3) return null; const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxx && syy ? +(sxy / Math.sqrt(sxx * syy)).toFixed(2) : null; };
const ok = races.filter(r => typeof r.share === "number");
console.log("n races with share:", ok.length, "| corr(share vs): approval", corr(ok.map(r => r.share), ok.map(r => r.appr)), "laws", corr(ok.map(r => r.share), ok.map(r => r.acc)), "name recognition", corr(ok.map(r => r.share), ok.map(r => r.nid)), "years in office", corr(ok.map(r => r.share), ok.map(r => r.yrs)), "broken", corr(ok.map(r => r.share), ok.map(r => r.rb)));
