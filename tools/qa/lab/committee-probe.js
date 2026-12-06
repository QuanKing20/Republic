"use strict";
// BL-042: committee rosters keep members who have left the chamber for about two quarters after an election. Does that change anything a player can see?
// stepCommittee resolves every roster id with who(), which falls back to the retired-people pool, so a departed member still votes on whether a bill is reported.
// This probe wraps stepCommittee in a copy of the game and, at the moment of each committee decision, asks the same vote model with and without the departed
// members. It reads and compares; it does not change a result. Natural careers, nothing injected.
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");
const INSTALL = `(()=>{globalThis.__cp={decisions:0,withDeparted:0,departed:0,flips:0,rosterSizes:0,examples:[]};const orig=stepCommittee;
 stepCommittee=function(b){try{const ch=b.ch,C=cmte(ch,b.cm),all=C.mem.map(who).filter(Boolean),inC=new Set(members(ch).map(m=>m.id)),here=all.filter(m=>inC.has(m.id)||m.P),gone=all.length-here.length;
  if(!b.hn||b.hd&&G.n.q<b.hd||b.age>8){/* hearings, delays and stalls are not the vote */}
  else if(b.hn){const P=b.ver[ch]||b.p,y1=yesN(all,b,P),n1=Math.floor(all.length/2)+1,y2=yesN(here,b,P),n2=Math.floor(here.length/2)+1;__cp.decisions++;__cp.rosterSizes+=all.length;
   if(gone>0){__cp.withDeparted++;__cp.departed+=gone;if((y1>=n1)!==(y2>=n2)){__cp.flips++;if(__cp.examples.length<3)__cp.examples.push({q:G.n.q,bill:b.t,ch,committee:C.nm,roster:all.length,gone,withThem:y1+"/"+all.length,without:y2+"/"+here.length})}}}}catch(e){}
  return orig.apply(this,arguments)}})()`;
function probe(cfgs, q, strategy) {
  const S = STRATEGIES[strategy || "climber"], tot = { careers: cfgs.length, decisions: 0, withDeparted: 0, departed: 0, flips: 0, examples: [] };
  for (const c of cfgs) { const b = new Bot({ st: c[0], pt: c[1], sd: c[2], start: S.start, se: S.se || "comp" }, { label: "cprobe" }); b.g.run(INSTALL);
    for (let i = 0; i < q && !b.crashed; i++) { try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); } b.tick(); }
    const r = JSON.parse(b.g.run("JSON.stringify(__cp)")); tot.decisions += r.decisions; tot.withDeparted += r.withDeparted; tot.departed += r.departed; tot.flips += r.flips; tot.examples.push(...r.examples.map(x => ({ career: c.join("/"), ...x }))); }
  return tot;
}
module.exports = { probe, INSTALL };
