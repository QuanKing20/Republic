"use strict";
// Reputation propagation (experiment REPX) mechanism check: after a legislator career, how much have members heard and how many votes on the player's bills flip?
//   node tools/qa/political/reputation.js [--seeds=3] [--seed0=1700] [--quarters=80]
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? +a.slice(k.length + 3) : d; };
const NS = arg("seeds", 3), S0 = arg("seed0", 1700), Q = arg("quarters", 80), S = STRATEGIES.legislator;
for (let i = 0; i < NS; i++) {
  const sd = S0 + i, b = new Bot({ st: "OH", pt: sd % 2 ? "D" : "R", sd, start: S.start, se: S.se || "comp", age: S.age }, { label: "rep", controlled: false });
  for (let q = 0; q < Q && !b.dead; q++) { try { S.quarter(b, q); } catch (e) {} b.tick(); }
  console.log(JSON.stringify({ sd, ...JSON.parse(b.call("rep", `JSON.stringify((()=>{const ch=pch();const M=members(ch).filter(x=>!x.P);const t0=Date.now();REPX=1;_RP=null;const h=M.map(m=>rpHeard(m));const ms=Date.now()-t0;
   const bl=G.bills.concat(G.done||[]).slice(-40);let n=0,f1=0,f2=0,sum=0;for(const bi of bl){const bb=bv(bi,bi.p);bb.sp=Object.assign({},bb.sp,{id:0});for(const m of M){REPX=0;const v0=V(m,bb);REPX=1;_RP=null;const v1=V(m,bb);REPX=2;_RP=null;const v2=V(m,bb);n++;sum+=v1-v0;if((v0>0)!=(v1>0))f1++;if((v0>0)!=(v2>0))f2++}}REPX=0;
   const hs=h.slice().sort((a,c)=>a-c);return{chamber:ch,members:M.length,broken:G.rep.b,kept:G.rep.k,heardMedian:+hs[hs.length>>1].toFixed(2),heardP10:+hs[Math.floor(hs.length*.1)].toFixed(2),heardP90:+hs[Math.floor(hs.length*.9)].toFixed(2),meanShift:+(sum/n).toFixed(3),flipPct1:+(100*f1/n).toFixed(1),flipPct2:+(100*f2/n).toFixed(1),buildMs:ms}})())`)) }));
}
