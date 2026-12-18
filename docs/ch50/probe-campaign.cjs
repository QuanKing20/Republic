"use strict";
// CH50 read-only probe of campaign decision gates around the first FL/TX divergences.
const path = require("node:path"), ROOT = path.resolve(__dirname, "../..");
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies"));
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot"));
const { DesktopBot } = require(path.join(ROOT, "tools/qa/play/desktop-bot"));
const cases = { FL: ["networker", "FL", "R", 174, 42], TX: ["networker", "TX", "R", 122, 58] };
const out = {};
const code = `JSON.stringify((()=>{
  const gates={};
  for(const k of ["gov","uss","ush","ss"]){try{gates[k]={avail:avail(k,NEXTY()),legal:legal(k),viab:viab(k).s,eligP:eligP(k)}}catch(e){gates[k]={err:String(e)}}}
  return {q:G.n.q,off:G.off,run:G.run,cash:G.cash,cap:G.cap,R, filingOpen:filingOpen(), camp:G.camp?{k:G.camp.k,ph:G.camp.ph,yr:G.camp.yr,dead:!!G.camp.dead}:null, gates, laws:(G.me.acc||[]).length, trk:G.trk};
})())`;
for (const [key, [strategy, st, pt, sd, n]] of Object.entries(cases)) {
  const S = STRATEGIES[strategy], arms = {};
  for (const [arm, P] of [["bot", Bot], ["desktop", DesktopBot]]) {
    const b = new P({ st, pt, sd, start: S.start, se: S.se || "comp" }, { label: "ch50-camp" });
    for (let i = 0; i < n; i++) { S.quarter(b, i); b.tick(); }
    arms[arm] = JSON.parse(b.g.run(code));
  }
  out[key] = arms;
}
console.log(JSON.stringify(out, null, 2));
