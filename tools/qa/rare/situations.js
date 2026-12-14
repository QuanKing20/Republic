"use strict";
// Situation tokens: a fixed, explorer-independent vocabulary describing what a player has actually met in a career.
// A token is a short string such as "el:seat:L:close" (lost a close State House race) or "sx:chr@off0" (a story kind met while holding a given office).
// Tokens are derived only from reads of the game state after each quarter, so every arm of an experiment is scored by the same ruler.
const BAND = (v, cuts, names) => { for (let i = 0; i < cuts.length; i++) if (v < cuts[i]) return names[i]; return names[cuts.length]; };

/** one in-game read (JSON-safe, no side effects, no rnd()) */
const READ = `(()=>{const o={q:G.n.q,off:G.off,run:G.run,cash:G.cash,me:G.me.p};const t=(f,d)=>{try{return f()}catch(e){return d}};
 o.ap=t(()=>appr(),null);o.nid=Math.round(G.me.nid||0);o.fav=Math.round(G.me.fav||0);o.laws=(G.me.acc||[]).length;o.rb=(G.rep||{}).b||0;o.rk=(G.rep||{}).k||0;o.lost=G.me.lost||0;
 o.un=t(()=>G.S[G.home].u,null);o.debt=t(()=>G.F.debt/G.F.gdp,null);
 o.gp=t(()=>G.gov&&G.gov.p,null);o.pch=t(()=>pch(),null);
 o.maj=t(()=>{const M=members(pch());let a=0;for(const m of M)if(m.p==G.me.p)a++;return a/M.length},null);
 o.camp=t(()=>G.camp&&!G.camp.dead?G.camp.k+':'+G.camp.ph:null,null);
 o.en=t(()=>G.en&&G.en.yr?{yr:G.en.yr,k:G.en.k,mine:!!G.en.mine,w:G.en.w==G.me.nm,sh:G.en.myShare,pl:!!G.en.pl}:null,null);
 o.inb=t(()=>[...new Set(G.inbox.filter(i=>i.q==G.n.q).map(i=>i.k))],[]);
 o.sx=t(()=>[...new Set(G.sx.st.filter(s=>s.open).map(s=>s.k))],[]);
 o.bs=t(()=>{const c={};for(const b of G.bills)if(b.sp&&b.sp.id==0&&!b.req)c[b.st]=(c[b.st]||0)+1;return c},{});
 o.dn=t(()=>{const c={};for(const b of G.done.concat(G.arch||[]))if(b.sp&&b.sp.id==0&&!b.req){const k=b.st=='law'?'law':'dead:'+String(b.why||b.end||'').replace(/[0-9.,$%]+/g,'#').slice(0,40);c[k]=(c[k]||0)+1}return c},{});
 o.cr=t(()=>G.ex.cr.length,0);o.ct=t(()=>G.ct.pend.length,0);o.cau=t(()=>!!(G.cau&&G.cau.me),false);o.mt=!!t(()=>G.me.al&&G.me.al.mt,false);
 return o})()`;

const read = bot => { const s = bot.call("situations", READ); return s || null; };

/** tokens implied by one reading (cur) and the previous one (prev, may be null) */
function tokens(cur, prev) {
  const T = new Set(), off = cur.off, o = "@o" + off;
  if (prev && prev.off !== off) { T.add(`off:${prev.off}>${off}`); if (off < 0) T.add("out:lost-seat"); if (prev.off < 0 && off >= 0) T.add("out:comeback"); if (off >= 0 && prev.off >= 0 && off > prev.off) T.add("off:climb"); }
  T.add("at:" + off); T.add("run:" + (cur.camp || "none").split(":")[0] + o);
  if (cur.camp && (!prev || prev.camp !== cur.camp)) T.add("camp:" + cur.camp + o);
  // government configuration seen from the player's seat
  if (off >= 0 && cur.gp) { const uni = cur.gp === cur.me ? "U" : "D", mj = cur.maj == null ? "?" : cur.maj > 0.5 ? "maj" : cur.maj > 0.4 ? "near" : "min"; T.add(`cfg:${uni}:${mj}${o}`); }
  if (cur.ap != null) T.add(`ap:${BAND(cur.ap, [25, 35, 45, 55, 65, 75], ["vlow", "low", "mlow", "mid", "mhigh", "high", "vhigh"])}${o}`);
  if (cur.un != null) T.add("un:" + BAND(cur.un, [3.5, 5, 7, 9], ["boom", "ok", "soft", "slump", "crisis"]));
  if (cur.debt != null) T.add("debt:" + BAND(cur.debt, [.5, .8, 1.1, 1.5], ["low", "mid", "high", "vhigh", "crisis"]));
  T.add("cash:" + BAND(cur.cash, [0, 5e3, 5e4, 5e5], ["debt", "poor", "ok", "rich", "flush"]) + o);
  T.add("laws:" + BAND(cur.laws, [1, 3, 6, 12], ["0", "1-2", "3-5", "6-11", "12+"]) + o);
  T.add("rep:" + BAND(cur.rb - cur.rk, [-3, 0, 3, 8], ["kept++", "kept", "even", "broken", "broken++"]) + o);
  if (cur.mt) T.add("mentor" + o); if (cur.cau) T.add("caucus" + o);
  if (cur.cr) T.add("crisis:exec" + o); if (cur.ct) T.add("court:pending" + o);
  for (const k of cur.inb || []) T.add(`inb:${k}${o}`);
  for (const k of cur.sx || []) { T.add(`sx:${k}${o}`); T.add(`sx:${k}`); }
  for (const k of Object.keys(cur.bs || {})) T.add(`bst:${k}${o}`);
  const pd = (prev && prev.dn) || {};
  for (const [k, n] of Object.entries(cur.dn || {})) if (n > (pd[k] || 0)) { T.add(`bill:${k}`); T.add(`bill:${k}${o}`); }
  // an election the player contested has just been decided
  const e = cur.en;
  if (e && e.mine && e.pl && (!prev || !prev.en || prev.en.yr !== e.yr || prev.en.k !== e.k)) {
    const sh = e.sh == null ? 50 : e.sh, b = BAND(sh, [40, 47, 50, 53, 60, 70], ["rout", "lost", "lost-close", "won-close", "won", "won-big", "landslide"]);
    T.add(`el:${e.k}:${e.w ? "W" : "L"}`); T.add(`el:${e.k}:${b}`); T.add(`el:${b}@lost${cur.lost}`);
    if (e.pl === false) T.add("el:unopposed");
  }
  return T;
}
/** coarse behaviour cell used by the quality-diversity archive */
function cell(cur) {
  const e = cur.en, last = e && e.mine ? (e.w ? (e.sh < 53 ? "wc" : "w") : "l") : "n";
  const cfg = cur.off < 0 ? "x" : cur.gp === cur.me ? "U" : "D";
  return [cur.off, Math.min(5, Math.floor(cur.q / 12)), last, cfg, cur.laws < 1 ? 0 : cur.laws < 3 ? 1 : 2, cur.ap == null ? 1 : cur.ap < 40 ? 0 : cur.ap < 60 ? 1 : 2, cur.camp ? 1 : 0].join("|");
}
module.exports = { READ, read, tokens, cell, BAND };
