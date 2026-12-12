// World preview for the career setup (issue #55). Everything shown is read from the very world the career will start in: the setup builds it on the side with the same
// `newGame` the real start uses (same seed, state, party, seat and start), reads facts from it and puts everything back. Nothing is invented for decoration, and when a
// preview cannot be built the setup says "unavailable" rather than showing a number. Rendering never changes the running game or consumes its `rnd()` stream.
const WP={memo:{},n:0};
const wpKey=c=>[c.st,c.pt,c.aff||"",c.se,c.start,c.sd].join("|");
// The globals a new game replaces. The running career (if any) is restored exactly as it was.
function wpSnap(){return{G,R,tab,msg,PRO,SXV,sel,TTL,TTLX,TXT,DR,DRC,DFID,ICH,CHV,CD,IX,on:MN.on,rn:typeof render=="function"?render:null}}
function wpBack(s){G=s.G;R=s.R;tab=s.tab;msg=s.msg;PRO=s.PRO;SXV=s.SXV;sel=s.sel;TTL=s.TTL;TTLX=s.TTLX;TXT=s.TXT;DR=s.DR;DRC=s.DRC;DFID=s.DFID;ICH=s.ICH;CHV=s.CHV;CD=s.CD;IX=s.IX;MN.on=s.on;if(s.rn)render=s.rn}
const wpSide=(a,p)=>a.filter(m=>m&&m.p==p).length;
function wpRead(c){const me=G.me,st=G.home,S=G.S[st],d=me.dst||{},
 yr=calNext("seat",calSeatM("seat",NEXTY()))||NEXTY(),holder=G.off>=0?null:G.leg.find(m=>!m.P&&m.dst&&m.dst.no===d.no)||G.leg[0],
 ss=G.sen||[],ush=(G.USH||[]).filter(m=>m.st==st);
 return{st,pt:c.pt,start:c.start,seat:{nm:d.nm,ar:d.ar,dl:Math.round(d.dl*10)/10,inc:d.inc,no:d.no},
  holder:holder&&holder.id?{nm:holder.nm,p:holder.p,yrs:holder.yrs||0}:null,
  house:{n:G.leg.length,D:wpSide(G.leg,"D"),R:wpSide(G.leg,"R")},senate:{n:ss.length,D:wpSide(ss,"D"),R:wpSide(ss,"R")},gov:{nm:G.gov.nm,p:G.gov.p},
  usHouse:{n:ush.length,D:wpSide(ush,"D"),R:wpSide(ush,"R")},
  econ:{u:+S.u,pov:+S.pov},next:{yr,day:elDay(yr),qs:Math.max(0,(yr-Y0())*4-(G.n.q%4)),open:filingOpen()&&yr==NEXTY()},
  slots:G.cap,budget:G.bud,staff:G.stf,cash:G.cash,nid:Math.round(pwNid()),org:G.me.oo?Math.round(G.me.oo.org):null,sig:G.me.cit?grSigNeed():null,cit:G.me.cit||0}}
// Build the world for a setup configuration. Returns null if it cannot be built.
function wpWorld(c){if(!c||!+c.sd)return null;const key=wpKey(c);if(key in WP.memo)return WP.memo[key];const s=wpSnap();let out=null;
 try{render=function(){};newGame(c);out=wpRead(c)}catch(e){out=null}finally{wpBack(s)}
 if(Object.keys(WP.memo).length>40)WP.memo={};WP.memo[key]=out;WP.n++;return out}
const wpPct=(a,n)=>n?Math.round(a/n*100):0;
// A seat bar: Democratic share against Republican share of a chamber, with the counts spoken out.
function wpBar(c,nm){if(!c||!c.n)return"";const d=wpPct(c.D,c.n),r=wpPct(c.R,c.n);return`<div class="wpb"><span>${nm}</span><div class="bar2" role="img" aria-label="${nm}: ${c.D} Democrats, ${c.R} Republicans${c.n-c.D-c.R>0?", "+(c.n-c.D-c.R)+" others":""}"><i class="d" style="width:${d}%"></i><i class="r" style="width:${r}%"></i></div><b>${c.D}–${c.R}</b></div>`}
// What you actually hold on the first day of one way of beginning, and the first election you could face.
function wpStartLine(c,start){const w=wpWorld({...c,start});if(!w)return`<small class="wpl">Preview unavailable${+c.sd?"":" until a world seed is set"}.</small>`;
 const q=w.next.qs,when=`${w.next.yr} (${q} quarter${q==1?"":"s"} away)`;
 return start=="office"?`<small class="wpl">First day: ${w.slots} slots a quarter, a $${w.budget}k office budget, no staff. Your seat, ${esc(w.seat.nm)}, is next contested in ${when}.</small>`
  :`<small class="wpl">First day: ${w.slots} slots a quarter, $${w.cash}k raised, ${w.nid}% name recognition${w.org?`, a volunteer base of ${w.org}`:""}. ${w.sig} signatures are needed to file; the seat is next contested in ${when}.</small>`}
// The landscape of the chosen state and seat, from the preview world.
function wpLandscape(c){const w=wpWorld(c);if(!w&&!+c.sd)return`<div class="wpc"><div class="kk">Political landscape</div><p class="m">No world seed is set, so the world is drawn when you begin and cannot be previewed. Set a seed on the last step to see it first.</p></div>`;if(!w)return`<div class="wpc"><div class="kk">Political landscape</div><p class="m">A preview of this world could not be built, so no figures are shown.</p></div>`;
 const lean=w.seat.dl*(c.pt=="D"?1:-1),side=lean>=0?"your party":"the other party";
 return`<div class="wpc"><div class="kk">The world you would start in <small class="m">· seed ${esc(String(c.sd))}</small></div>
 <div class="wph"><div><small>${c.start=="office"?"Your seat":"Your home district"}</small><b>${esc(w.seat.nm)}</b><small>${esc(w.seat.ar)} · leans ${Math.abs(lean).toFixed(1)} points toward ${side}</small></div>
 <div><small>Governor</small><b>${esc(w.gov.nm)} (${w.gov.p})</b></div>
 <div><small>${w.holder?"Seat held by":"Next election"}</small><b>${w.holder?esc(w.holder.nm)+" ("+w.holder.p+")":esc(w.next.day)}</b>${w.holder?`<small>${w.holder.yrs} years in office · election ${esc(w.next.day)}</small>`:""}</div></div>
 ${wpBar(w.house,"State House")}${w.senate.n?wpBar(w.senate,"State Senate"):""}${w.usHouse.n?wpBar(w.usHouse,"U.S. House delegation"):""}
 <p class="m" style="margin:8px 0 0">State economy: unemployment ${w.econ.u.toFixed(1)}%, poverty ${w.econ.pov.toFixed(1)}%. The same seed, state, party, seat and start always produce this world; change any of them and these figures change.</p></div>`}
// The next election for the player's office; empty when it cannot be told. Used on the main menu and stored with each save.
function nxLine(){try{if(!G||!G.me)return"";const k={0:"seat",3:"ss",4:"ush",5:"uss",1:"gov",2:"pres"}[G.off]||"seat",y=k=="seat"?calNext("seat",calSeatM("seat",NEXTY())):calNext(k);return y?elDay(y):""}catch(e){return""}}
