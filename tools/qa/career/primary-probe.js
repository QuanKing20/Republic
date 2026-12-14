"use strict";
// Bounded probe (election-balance review, 2026-12-14). Plays the `legislator` strategy and records, for every State House contest in which the
// player is the incumbent, how many candidates sought the player's own party nomination. A value above 1 means the incumbent faced a primary challenger.
//   node tools/qa/career/primary-probe.js [--q=48] [--se=safe,comp]     (12 careers of 48 quarters take about 45 seconds)
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const a = Object.fromEntries(process.argv.slice(2).map(x => { const m = x.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2]] : [x, ""]; }));
const Q = +(a.q || 48), SE = String(a.se || "safe,comp").split(","), SPEC = [["OH", "D", 9800], ["TX", "R", 9801], ["PA", "D", 9802], ["GA", "R", 9803], ["NC", "D", 9804], ["WI", "R", 9805]];
const S = STRATEGIES.legislator, out = [];
for (const se of SE) for (const [st, pt, sd] of SPEC) {
  const b = new Bot({ st, pt, sd, start: S.start, se, age: 45 }, { label: "probe" }), seen = {};
  for (let i = 0; i < Q && !b.dead && !b.crashed; i++) {
    try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); }
    const c = b.call("c", `(()=>{const C=G.camp;if(!C||C.dead||C.k!="seat")return null;const me=G.me,p=me.p,L=C.hop[p];return{yr:C.yr,inc:C.seat===me,n:L.length,dl:+C.dl.toFixed(0),won:C.prim&&C.prim[p]?C.prim[p].win===me.id:null}})()`);
    if (c) seen[c.yr] = { ...(seen[c.yr] || {}), ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null)) };
    b.tick(); b.call("close", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  }
  out.push({ se, st, pt, sd, seen });
}
let line = "";
for (const se of SE) { let inc = 0, ch = 0; for (const c of out.filter(x => x.se === se)) for (const y in c.seen) { if (!c.seen[y].inc) continue; inc++; if (c.seen[y].n > 1) ch++; } line += `${se}: ${ch} of ${inc} incumbent contests had a primary challenger\n`; }
console.log(line.trim()); if (a.out) require("node:fs").writeFileSync(a.out, JSON.stringify(out));
