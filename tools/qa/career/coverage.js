"use strict";
// Career coverage and win-rate instrument (career-coverage audit, 2026-12-14).
// Plays natural careers (no state edits) and records, per career: the first quarter each office was held, every election the player stood in
// (office, result, vote share and the poll before it, whether the player was the incumbent, the viability the game showed at the declaration,
// laws and years in office), and the obstacle funnel for each rung. One JSON line per career.
//   node tools/qa/career/coverage.js --strategies=ascender,climber --seeds=9000:9012 --q=60 --design=balanced|legacy --se=comp --age=45 --out=file.jsonl
const fs = require("node:fs");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const STS = ["OH", "TX", "CA", "PA", "GA", "WI", "NC", "MI", "VA", "AZ", "NY", "FL"];

/** one career -> record (pure function of the spec: seeds drive everything) */
function career(spec) {
  const S = STRATEGIES[spec.strategy]; if (!S) throw new Error("unknown strategy " + spec.strategy);
  // design: "balanced" crosses state and party (seed index i: state i%12, party by (i div 12)%2). The older "legacy" rule (state sd%12, party sd%2) ties every
  // even seed to a Democrat in one set of states and every odd seed to a Republican in the other, so party and state effects cannot be told apart.
  const i = spec.sd - (spec.base || 0), bal = spec.design !== "legacy";
  const st = spec.st || STS[(bal ? i : spec.sd) % STS.length], pt = spec.pt || (bal ? (Math.floor(i / STS.length) % 2 ? "R" : "D") : (spec.sd % 2 ? "R" : "D")), se = spec.se || S.se || "comp";
  const b = new Bot({ st, pt, sd: spec.sd, start: S.start, se, ...(spec.age || S.age ? { age: spec.age || S.age } : {}) }, { label: `${spec.strategy}/${st}/${pt}/${spec.sd}` });
  const rec = { strategy: spec.strategy, st, pt, sd: spec.sd, se, age: spec.age || S.age || null, q: spec.q, reach: {}, races: [], decl: [], errors: 0 };
  let lastCamp = null, seenEn = null;
  for (let i = 0; i < spec.q && !b.dead && !b.crashed; i++) {
    try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); }
    // what the game shows at the moment a campaign is open: office sought, rating, funds, laws, years held
    const c = b.call("camp", `(()=>{const C=G.camp;if(!C||C.dead)return null;let v=0;try{v=viab(C.k).s}catch(e){}return{k:C.k,yr:C.yr,v,cash:G.cash,laws:(G.me.acc||[]).length,inc:G.off>=0&&(C.k=="seat"||C.k==({3:"ss",4:"ush",5:"uss",1:"gov",2:"pres"}[G.off])),off:G.off}})()`);
    if (c && (!lastCamp || lastCamp.k !== c.k || lastCamp.yr !== c.yr)) { lastCamp = c; rec.decl.push({ q: b.q, k: c.k, yr: c.yr, v: +c.v.toFixed(2), cash: Math.round(c.cash), laws: c.laws, inc: c.inc, from: c.off }); }
    b.tick();
    if (b.crashed) break;
    const s = b.state(), lvl = s.off;
    if (!(lvl in rec.reach)) rec.reach[lvl] = s.q;
    const en = b.call("en", "G.en&&G.en.pl&&G.en.mine?{yr:G.en.yr,k:G.en.k,w:G.en.w===G.me.nm,sh:G.en.myShare,po:G.en.myPoll}:null");
    if (en && (!seenEn || seenEn.yr !== en.yr || seenEn.k !== en.k)) { seenEn = en; const d = [...rec.decl].reverse().find(x => x.yr === en.yr && (x.k === en.k || x.k === "seat")); rec.races.push({ yr: en.yr, k: en.k, won: en.w, sh: +(+en.sh).toFixed(1), po: +(+en.po).toFixed(1), v: d ? d.v : null, inc: d ? d.inc : null, laws: d ? d.laws : null, q: s.q }); }
    b.call("close", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  }
  rec.errors = b.errors.length; rec.endQ = b.q; rec.finalOff = b.state().off;
  return rec;
}
module.exports = { career, STS };

if (require.main === module) {
  const a = Object.fromEntries(process.argv.slice(2).map(x => { const m = x.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2]] : [x, ""]; }));
  const [s0, s1] = String(a.seeds || "9000:9004").split(":").map(Number), q = +(a.q || 60), out = a.out;
  const shard = (a.shard || "0/1").split("/").map(Number);
  for (const strategy of String(a.strategies || "ascender").split(",")) for (let sd = s0; sd < s1; sd++) {
    if ((sd - s0) % shard[1] !== shard[0]) continue;
    let r; try { r = career({ strategy, sd, q, se: a.se || undefined, age: a.age ? +a.age : undefined, base: s0, design: a.design }); } catch (e) { r = { strategy, sd, error: String(e && e.message || e) }; }
    const line = JSON.stringify(r); if (out) fs.appendFileSync(out, line + "\n"); else console.log(line);
  }
}
