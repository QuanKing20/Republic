// Per-official political history (experiment switch HXS, not saved: 0 = off, 1 = on).
// Optional field `hx` on a non-player official, created lazily, never at load, with no random numbers:
//   ap = tenure approval estimate (0-100), vn/ab/pb = votes cast, missed and cast against the party majority (decayed, so the record stays
//   bounded and recent), s = quarters in which an ethics probe opened (at most 3). Laws carried come from the almanac (npcLaws), promises
//   kept or broken from `kept`/`wb`; nothing is stored twice. Approval moves toward a target built from the conditions the official governs
//   under, the fit with the district, laws, attendance, promises and any open probe, and it is what the electoral and profile text reads.
const HXD=.97; // per-quarter decay of vote counts (half-life about 23 quarters)
const hxOn=()=>typeof HXS!="undefined"&&HXS===1;
function hxOf(m,make){if(!m||m.P)return null;if(!m.hx&&make)m.hx={ap:50,pf:0,vn:0,ab:0,pb:0,s:[],on:0,q0:G.n.q};return m.hx||null}
// Two numbers. `ap` is the tenure approval a voter would report: it includes the economy under the official's party and the fit with the
// district. `pf` is conduct only (laws, probe, attendance, promises, breaking with the party where the district leans the other way, in points): the election model already prices the economy, the tide and
// ideology fit as their own terms, so only `pf` may enter a race or the same fact would be counted twice.
function hxParts(m,fed){const pp=fed?G.n.pp:(G.gov&&G.gov.p),mood=fed?G.n.mood||0:((G.S[G.home]||{}).mood||0),h=m.hx;
 const econ=pp?(m.p===pp?1:-1)*cl(mood,-1,1)*8:0,dist=Math.abs(cl(-(m.dl||0)/40,-1,1)-(m.ideo||0)),fit=cl(8*(.6-dist),-8,8),
  laws=3*cl((typeof npcLaws=="function"?npcLaws()[m.id]:0)||0,0,2),sc=m.sc?-15:0,rate=h.vn>3?h.ab/h.vn:0,att=-cl(rate*30,0,6),
  pr=1.5*Math.min(3,m.kept||0)-2*Math.min(3,m.wb||0),opp=(m.p=="D")===((m.dl||0)<0),br=h.vn>8?h.pb/h.vn:.1,bk=cl(8*(br-.1),-2,3)*(opp?1:-.5);
 return{ap:cl(50+econ+fit+laws+sc+att+pr+bk,5,95),pf:(laws+sc+att+pr+bk)/10}}
function hxTick(){if(!hxOn()||!G.me)return;for(const ch of["SH","SS","USH","USS"]){const M=members(ch),fed=FEDQ(ch);if(!M)continue;
  for(const m of M){if(!m||m.P)continue;const h=hxOf(m,true);h.vn*=HXD;h.ab*=HXD;h.pb*=HXD;
   if(m.sc&&!h.on){h.on=1;h.s.push(G.n.q);if(h.s.length>3)h.s.shift()}else if(!m.sc)h.on=0;
   const P=hxParts(m,fed);h.ap=+(h.ap+.15*(P.ap-h.ap)).toFixed(1);h.pf=+(h.pf+.25*(P.pf-h.pf)).toFixed(2);h.vn=+h.vn.toFixed(2);h.ab=+h.ab.toFixed(2);h.pb=+h.pb.toFixed(2)}}}
// a roll call: attendance and breaks with the party majority (Present counts as attending; Not Voting as missed)
function hxVote(M){if(!hxOn())return;const pm={};for(const m of M){if(!pm[m.p])pm[m.p]=[0,0];if(m.v===1)pm[m.p][0]++;else if(m.v===0)pm[m.p][1]++}
 for(const m of M){if(m.P)continue;const h=hxOf(m,true);h.vn++;if(m.v===3)h.ab++;else if(m.v===0||m.v===1){const t=pm[m.p]||[0,0],maj=t[0]>t[1]?1:t[1]>t[0]?0:-1;if(maj>=0&&m.v!==maj)h.pb++}}}
// conduct as electoral points for the official: +/-2, with an open probe taken out for an incumbent (mdVuln already counts it)
function hxRec(m,inc){const h=hxOf(m,false);if(!h)return null;let v=h.pf||0;if(inc&&m.sc)v+=1.5;return +cl(v,-2,2).toFixed(2)}
function hxFav(c){if(!hxOn()||!c||c.P||!c.hx)return 0;return Math.round((c.hx.ap-50)/5)}
// plain-language summary for a profile; empty until there is something to say
function hxLine(m){const h=hxOf(m,false);if(!h||G.n.q-h.q0<4)return"";const bits=[`Tenure approval about ${Math.round(h.ap)}%`];
 if(h.vn>8)bits.push(`missed ${Math.round(100*h.ab/h.vn)}% of recent votes, broke with the party on ${Math.round(100*h.pb/h.vn)}%`);
 const L=Math.round(((typeof npcLaws=="function"?npcLaws()[m.id]:0)||0)*10)/10;if(L>=.5)bits.push("carried recent legislation");
 if(m.wb)bits.push(`broke their word ${m.wb===1?"once":m.wb+" times"}`);if(h.s.length)bits.push(`an ethics probe opened in ${qlab(h.s[h.s.length-1])}`);
 return bits.join("; ")+"."}
