"use strict";
// Primary-challenge pilot study (2026-12-14). Plays bot careers with the experiment switch PCX off (the shipped rule) or on and records, for every
// State House / Senate contest in which the player is the incumbent: whether the player's own nomination was contested, who won it, the general result
// and the named terms behind the chance. Bounded: one career is about 4 seconds of CPU.
//   node tools/qa/career/pcx-study.js --seeds=12000-12023 --pcx=0,1 --strategy=legislator --q=56 --out=file.json
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const a = Object.fromEntries(process.argv.slice(2).map(x => { const m = x.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2]] : [x, ""]; }));
const Q = +(a.q || 56), STRAT = String(a.strategy || "legislator").split(","), PCXS = String(a.pcx || "0,1").split(",").map(Number);
const [s0, s1] = String(a.seeds || "12000-12011").split("-").map(Number), SE = String(a.se || "safe,comp").split(",");
const SPEC = [["OH", "D"], ["TX", "R"], ["PA", "D"], ["GA", "R"], ["NC", "D"], ["WI", "R"]];
const out = [];
for (let sd = s0; sd <= s1; sd++) for (const se of SE) for (const sn of STRAT) for (const px of PCXS) {
  const [st, pt] = SPEC[sd % SPEC.length], S = STRATEGIES[sn];
  const b = new Bot({ st, pt, sd, start: S.start, se, age: 45 }, { label: "pcx" }), seen = {};
  b.call("flag", `PCX=${px}`);
  for (let i = 0; i < Q && !b.dead && !b.crashed; i++) {
    try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); }
    const c = b.call("c", `(()=>{const C=G.camp;if(!C||C.dead||C.k!="seat")return null;const me=G.me,p=me.p,L=C.hop[p],pr=C.prim&&C.prim[p];
      return{yr:C.yr,inc:C.seat===me,n:L.length,out:C.out||null,pw:pr?(pr.win===me.id?1:0):null,pcx:C.pcx||null,appr:appr(),laws:(me.acc||[]).length,brk:G.rep.b,kept:G.rep.k}})()`);
    if (c) seen[c.yr] = { ...(seen[c.yr] || {}), ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null)) };
    b.tick(); b.call("close", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  }
  const g = b.call("fin", `({off:G.off,run:G.run,yrs:G.yrs,errs:0})`);
  out.push({ sd, se, st, pt, sn, px, seen, fin: g, errors: b.errors.length });
}
if (a.out) require("node:fs").writeFileSync(a.out, JSON.stringify(out));
const sum = {};
for (const r of out) { const k = `${r.sn} pcx${r.px} ${r.se}`, s = sum[k] = sum[k] || { inc: 0, ch: 0, lost: 0 }; for (const y in r.seen) { const c = r.seen[y]; if (!c.inc) continue; s.inc++; if (c.n > 1) s.ch++; if (c.pw === 0 || c.out === "primary") s.lost++; } }
console.log(JSON.stringify(sum, null, 1));
