"use strict";
function tick(sim){const n=G.n,S=G.S,h=S[G.home];
 // An older save may already contain the barred campaign. Leave import
 // untouched and retire it before the first advance, even on election eve.
 const prior=G.camp;
 if(prior&&!prior.dead&&prior.yr===NEXTY()&&chamberLimit(contestOffice(prior),prior.yr)){
  campStaffEnd();G.camp=null;G.run="none";
  news("Campaign closed at the term limit","The limit in this chamber prevents another term. You can still pursue a different office if eligible.")
 }
 n.q++;if(G.off>=0){G.yrs+=.25;const hy=G.me.hy||(G.me.hy={});hy[G.off]=(hy[G.off]||0)+.25}distSync();if(n.q>=16&&G.ra==null&&typeof reappNews=="function")reappNews();if(n.q>=20&&G.rc==null&&typeof reappEV=="function")reappEV();svTick();wrTick();
 natStep(n);
 for(const id in S){const s=S[id];
  if(rnd()<rPower(s.risk,3)*.02){const da=2+2*rnd(),dk=pick(typeof hazOf=="function"?hazOf(id):["Hurricane","Wildfire","Flood","Tornado outbreak"]);s.sh+=da;if(G.ex)exDisaster(id,dk,da);news(`${dk} hits ${sn(id)}`,`Business closures lift joblessness about ${f1(s.sh)} points until rebuilding catches up; repair costs strain the state budget.`)}
  s.pend=s.pend.filter(x=>x.due>n.q||(ap(s,x.p),false));if(s.laws)sched(s,n.q);stepS(s,n);s.hist.push([s.u,s.w,s.pop,s.pov,s.h,s.res,s.rv,s.tot]);if(s.hist.length>60)s.hist.shift()}
 agg();fedPolitics();fedStep();natAgg();procTick();officeTick();econEvents();worldTick();exTick();ctTick();sxTick();
 if(h.cutq>.01){h.cutn=(h.cutn||0)+1;const k=h.cutn,pc=f1(h.cutq*100);
  if(k==1)news(`${G.home} budget shortfall forces cuts`,`Commitments exceeded revenue and the reserve ran dry, so the balanced-budget rule cut programs ${pc}%. Weaker programs feed back into jobs, poverty and housing.`);
  else if(k%4==0)news(`${G.home} budget cuts enter ${aAn(k)} ${k}th quarter`,`The reserve is still empty and programs were cut another ${pc}% this quarter. Agencies report longer waits, and the cuts keep weighing on jobs, poverty and housing.`)}
 else if(h.cutn){if(h.cutn>=3)news(`${G.home} budget back in balance`,`After ${h.cutn} quarters of automatic cuts, revenue again covers commitments and programs stop shrinking.`);h.cutn=0}
 if(!G.sto.some(s=>s.k=="scandal"&&s.st=="open")&&rnd()<.09){const en=mdEnemies(),pool=CHALL.flatMap(c=>members(c).filter(m=>!m.P&&!m.sc).map(m=>[m,c,(1.3-m.int)*(.5+m.rsk)*(FEDQ(c)?.5:1)*(1+Math.min(2,.5*(en[m.id]||0)))])),T=pool.reduce((a,x)=>a+x[2],0);let r=rnd()*T;for(const x of pool){r-=x[2];if(r<=0){scandal(x[0],x[1],en[x[0].id]||0);break}}}
 if(n.q%4==0)for(const id in S){if(id==G.home||rnd()>.12)continue;const s=S[id],b=genBill(s,-s.lean/45+gs()*.3,{id:-1,p:s.lean>0?"D":"R"},null,null,"S");if(!b)continue;if(b.p.some(p=>p.t=="mw"&&p.d>0)&&s.mw>=14)continue;if(!alBg(id,s,b))continue;if(b.p.some(p=>p.t=="mw"))news(`${sn(id)} adopts: ${b.t}`,b.p.map(p=>D(p,s)).join("; ")+".")}
 const yr=2027+Math.floor(n.q/4);
 if(n.q%4==3){const o=h.hist[h.hist.length-5]||h.hist[0];news(`${yr} in review: ${sn(G.home)}`,`Unemployment ${f1(o[0])}% to ${f1(h.u)}%, pay $${f1(o[1])}k to $${f1(h.w)}k (inflation ${f1(n.inf)}%), poverty ${f1(o[3])}% to ${f1(h.pov)}%, housing ratio ${f2(o[4])} to ${f2(h.h)}. ${h.why.u}`);if(yr%2==0||calOdd(G.home,yr))elect(yr)}
 if(G.me.cit&&G.off>=0&&!G.me.held){G.me.held=1;try{grSworn()}catch(e){}}
 campTick();
 lbills();G.cap=slotMax();if(!sim)sv("A",1)}
const seatUp=(o,yr)=>(o==0&&seatUpC(G.home,"SH",yr,G.me))||(o==4&&yr%2==0)||(o==3&&seatUpC(G.home,"SS",yr,G.me))||(o==5&&((members("USS").find(m=>m.P)||{}).cls==clsOf(yr)));
function driftDist(){const seen=new Set(),f=m=>{if(!m||seen.has(m)||m.dl==null||!m.ar||(m.dst&&m.dst.sw))return;seen.add(m);const t=DK.find(k=>k.k==m.ar);if(!t)return;m.dl=cl(m.dl+t.tr*.7+(rnd()-.5)*.5,-85,85);if(m.dst)m.dst.dl=m.dl};for(const c of CHALL)members(c).forEach(f);f(G.me)}
// After a presidential election, say what the new balance of power means for laws and nominees, and whether it changed (G.rg remembers the last one; optional, absent in older saves).
function govMeaning(yr){if(yr%4!==0||!G.prs||!G.ld.USH||!G.ld.USS)return;const P=G.prs.p,H=G.ld.USH.maj,S=G.ld.USS.maj,uni=P===H&&P===S,reg=uni?"u"+P:"d",prev=G.rg;G.rg=reg;
 const nm=x=>x=="D"?"Democrats":"Republicans",opp=nm(P=="D"?"R":"D"),mine=G.me.p===P,side=H!==P&&S!==P?"both chambers of Congress":H!==P?"the House":"the Senate";
 if(uni)news(prev&&prev!==reg?`${nm(P)} take unified control of Washington`:`${nm(P)} keep control of the White House and Congress`,`${nm(P)} now hold the White House, the House and the Senate. Their bills reach the President’s desk more often and fewer are vetoed, and nominees face a friendly Senate. ${opp} can slow a bill but cannot stop it by themselves. ${mine?"Your party sets the agenda, and voters will hold it responsible for what passes.":"Your party is in the opposition: it can slow bills but must bargain or wait for the next election."}`);
 else news(prev&&prev!==reg?"Divided government returns":"Divided government continues",`${nm(P)} hold the White House but ${opp} control ${side}. Bills need votes from the other party, more of them end in a veto, and a Senate the President’s party does not control can refuse nominees. ${mine?"Your party holds the White House, so voters will judge it on what Washington manages to do.":`Your party controls ${side} and can block what the President sends.`}`)}
function elect(yr){driftDist();const maj0=Object.fromEntries(CHALL.map(ch=>[ch,G.ld[ch]&&G.ld[ch].maj])),chair0=Object.fromEntries(CHALL.map(ch=>[ch,(G.cm[ch]||[]).filter(c=>c.chair==G.me.id).map(c=>c.nm)]));const h=G.S[G.home],n=G.n,me=G.me,mood=.6*h.mood+.4*n.mood,out=[],held=G.off,up0=seatUp(held,yr),C0=G.camp&&G.camp.yr==yr&&!G.camp.dead?G.camp:null,ran=C0?C0.k:G.run=="none"||sitOut(yr)?"none":"seat";
 const R=campElection(yr,out,mood);
 if(ran!="seat"&&G.off==held&&held!=1&&held!=2&&held>=0&&up0){const capped=ran==="none"&&chamberLimit(held===0?"seat":held===3?"ss":"",yr);
 G.off=-1;out.push([capped?"Your term limit was reached":ran=="none"?"You leave office":"You are out of office",capped?`The ${capped}-year limit prevented another term in this chamber. A successor was chosen.`:ran=="none"?"You did not seek re-election, so your term ended and a successor was chosen. You can run again at the next election.":"Your seat was on the ballot while you ran for another office, so you no longer hold it."])}
 // A sitting officeholder keeps a default re-election run; anyone who ends the election out of office (a defeated
 // incumbent or a challenger who lost) has no campaign for the next cycle until they declare again.
 G.run=G.off>=0?"seat":"none";if(G.me.nr&&G.me.nr.yr<=yr)delete G.me.nr;if(G.me.gr)G.me.gr.sig=0;G.me.pet={};G.me.fld={};G.E=out;IX=null;syncSeat();prunePool();officeStaffing();/* the office budget and staff end with the seat, not a quarter later; a new officeholder starts with the office's first quarter of budget, not $0 until the next quarter */
 const t=R.SH.t,L=G.leg.filter(act),d=L.filter(m=>m.p=="D").length;
 if(!R.SH.none)news(`${yr} state legislative elections`,`${seatNet(t.D-t.R)}; the chamber is now D ${d}, R ${L.length-d}. ${nn(R.SH.def,"incumbent")} lost and ${R.SH.ret} retired${R.SH.back?`, with ${nn(R.SH.back,"comeback")}`:""}. Statewide mood ${sg(h.mood)} (real pay ${sg(h.rwg)}%, unemployment change ${sg(h.du*4)} points a year) favored the ${(G.gov.p=="D")==(mood>0)?"Democrats":"Republicans"}.`);
 for(const ch of["SS","USH","USS"]){const r=R[ch];if(!r||!G.ld[ch])continue;const L2=G.ld[ch];const sw=r.t.D-r.t.R,side=sw>=0?"Democrats":"Republicans",big=Math.abs(sw)>=Math.max(3,L2.seats.D+L2.seats.R>200?18:3),flipd=maj0[ch]&&L2.maj&&maj0[ch]!==L2.maj;
  news(big&&!flipd?`${side} gain ${Math.abs(sw)} seats in the ${CHN[ch]}`:`${yr} ${CHN[ch]} elections`,`${seatNet(r.t.D-r.t.R)}; ${nn(r.def,"incumbent")} lost, ${r.ret} retired. The ${CHN[ch]} is now D ${L2.seats.D}, R ${L2.seats.R} (${L2.maj=="D"?"Democratic":"Republican"} majority; leader ${nmOf(L2.lead)}).`);r.ev.forEach(e=>news(e[0],e[1]))}
 R.SH.ev.forEach(e=>news(e[0],e[1]));alElect(yr,R);govMeaning(yr);
 // A chamber that changes hands is the biggest result of a legislative election; say so, and say what it means for the player.
 {const PN2=p=>p=="D"?"Democrats":"Republicans";for(const ch of CHALL){const L2=G.ld[ch];if(!L2||!maj0[ch]||L2.maj===maj0[ch])continue;
   news(`${PN2(L2.maj)} take control of the ${CHN[ch]}`,`The ${CHN[ch]} changes hands: ${PN2(maj0[ch])} lose the majority to ${PN2(L2.maj)}, ${L2.seats.D} Democrats to ${L2.seats.R} Republicans. ${nmOf(L2.lead)} is the new leader and committee chairs are reassigned.`);
   if(G.off>=0&&ch===pch()&&G.en&&G.en.pl){const mine=G.me.p===L2.maj,lost=(chair0[ch]||[]).filter(n=>!(G.cm[ch]||[]).some(c=>c.nm===n&&c.chair==G.me.id));G.en.cons=(G.en.cons||"")+` The ${CHN[ch]} has changed hands: ${mine?`your party now holds the majority under ${nmOf(L2.lead)}, so your bills have a better chance of being scheduled`:`${PN2(L2.maj)} now hold the majority under ${nmOf(L2.lead)}, so your bills move only if their leader schedules them or you give their members a reason to`}.${lost.length?` You no longer chair the ${lost.join(" and ")} committee.`:""}`}
   // A governor or president is not on the ballot for the legislature but lives with the result: say what it changes for the office.
   else if((G.off==1&&(ch=="SH"||ch=="SS"))||(G.off==2&&(ch=="USH"||ch=="USS"))){const mine=G.me.p===L2.maj,pres=G.off==2,T=!pres&&G.ex&&G.ex.bud&&(G.ex.bud.st=="draft"||G.ex.bud.st=="talks")?(()=>{try{return bTally().ch[ch]}catch(e){return null}})():null,cf=ch=="USS"?" and confirms your nominees":"";
    post("exec",{key:"swing"+ch+yr,sub:"swing",t:`${PN2(L2.maj)} take control of the ${CHN[ch]}`,body:`The ${CHN[ch]} now has a ${L2.maj=="D"?"Democratic":"Republican"} majority under ${nmOf(L2.lead)}, ${L2.seats.D} Democrats to ${L2.seats.R} Republicans. ${mine?`Its leader is in your party, so your agenda has a friendlier floor.`:`${nmOf(L2.lead)} decides what reaches the floor${cf}, so your bills, ${pres?"budget request":"budget"} and appointments now depend on winning over that caucus.`}${T?` Your open budget draft stands at ${T.y} of ${T.y+T.n} Yeas there (${T.ok?"enough to pass":"short of a majority"}).`:""}`,why:"Chambers are reorganized after each election: new leaders, new committee chairs, and the leader's priorities set what reaches the floor.",opts:[{id:"go",l:"Open the Executive tab"}],tab:"Executive",dl:3,pri:4})}}}
 out.forEach(o=>news(o[0],o[1],o[2]))}
const ngDom=()=>({st:$("st").value,pt:$("pt").value,sd:$("sd").value,se:$("se").value,nm:$("nm").value,ix:+$("ix").value,bg:$("bg").value});
function newGame(c){SVWARN=0;SVFAIL="";c=c&&c.st?c:ngDom();const st=c.st,pt=c.pt;R=+c.sd||(Date.now()%99991);dfReset();
 const S={};RAW.split(",").forEach(a=>{const s=mk(a);S[s.id]=s});const h=S[st],N=SIZES[st][0];
 G={S,home:st,n:{q:0,gap:0,inf:2.5,r:3.8,u:4,h:5,tb:6.6,aw:65,mood:0,pp:"R",rec:0},leg:[],rl:1,off:0,yrs:0,cap:4,bud:8,stf:0,fl:0,met:{},cash:0,news:[],laws:[],floor:[],bid:1,lid:1,run:"seat",P:null,E:null,cal:2};settleStart();
 // districts: the state is a mix of places; the player gets a real one (safe, competitive or uphill for their party), chosen on the setup screen
 const LW=legReal(st,"H",N),PF0=distBuild(h.lean,N,st),PF=LW?legShift(PF0,LW.D):PF0,sg=pt=="D"?1:-1,tgt=({safe:20,up:-10}[c.se])||0;let bi=0,bd=1e9;PF.forEach((x,i)=>{const d=Math.abs(x.dl*sg-tgt)+rnd()*3;if(d<bd){bd=d;bi=i}});const pp=PF.splice(bi,1)[0];
 G.leg.push({id:0,P:1,nm:esc(String(c.nm||"You").trim().slice(0,30)||"You"),p:pt,ideo:Number.isFinite(+c.ix)?+c.ix/100:0,amb:.7,loy:.5+(c.loy||0),int:.6,rsk:.5+(c.rsk||0),yrs:0,cash:0,rel:0,mem:[],cat:"edu",dl:pp.dl,sc:0,ar:pp.ar,dst:{...pp,no:1+Math.floor(rnd()*N)}});
 G.me=G.leg[0];const LP=LW?legParties(PF,LW.D-(pt=="D"?1:0)):null;for(let i=1;i<N;i++)G.leg.push(mem(h,i,LP?LP[i-1]:null,PF[i-1]));
 const gp=rnd()<.5+h.lean/100?"D":"R";G.gov={nm:pick(FN)+" "+pick(LN),p:gp,ideo:(gp=="D"?-.4:.4)+gs()*.15,int:.5};
 initInst();initOffice();campInit();exInit();ctInit();const bg=BGS.find(b=>b.id==c.bg);if(c.app)G.me.app=c.app;G.me.age0=Number.isFinite(c.age)?Math.max(18,Math.min(70,Math.floor(c.age))):40;if(G.me.age0<MINAGE.seat&&c.start!=="organizer")c={...c,start:"citizen"};if(c.pos&&c.pos.length==POLN){G.me.pos=c.pos.slice();G.me.idn=c.idn}if(c.aff=="I"){G.me.aff="I";G.me.ind=1;G.me.pl="Independent";G.me.cau=pt}if(bg){G.me.bg=bg.id;G.me.exp=bg.x;G.me.cat=bg.x;G.me.job=careerBackground(bg,G.me.age0).job;for(const k in bg.g)G.grp[k].rel=bg.g[k]}MN.on=0;DR=null;DRC=0;DFID=0;TTL="";TTLX=0;G.intro=1;if(c.start=="citizen"||c.start=="organizer"){citizenStart(c.start);G.bud=0;G.stf=0}dateCareer(false);G.plat=(c.pri||[]).filter(k=>CATS[k]).slice(0,3);if(c.grp)for(const k in c.grp)if(G.grp[k])G.grp[k].rel=cl(G.grp[k].rel+c.grp[k],-100,100);tab="Office";PRO=null;for(const id in G.S)econBase(G.S[id]);natInit(G.n);fedInit();natAgg();agg();sxInit();vpEnsure();lbills();if(G.me.cit){const t0=STY.out.mk();if(t0)sxAsk(t0,0);grStart()}refreshDist();try{pwRecord()}catch(e){}news("Welcome to "+(STN[st]||st),G.me.cit?`You are a private citizen of the district the ${N}-member ${st=="NE"?"unicameral Legislature":"State House"} counts as its own, and the seat belongs to ${G.leg[0].nm} (${G.leg[0].p}). Nobody has heard of you yet. Build a base, win allies, and run when the filing window opens.`:`You hold a seat in the ${N}-member ${st=="NE"?"unicameral Legislature":"State House"} (a ${st=="NE"?"":SIZES[st][1]+"-member State Senate and "}full Congress also sit). Governor ${G.gov.nm} (${gp}) can veto. Draft a bill, build trust, then advance time.`);render()}
// What the office hands its holder on the day they are sworn in: the end of the seat ends the budget and staff; a new seat starts with at least its first quarter of budget, and an executive office with its standing staff.
function officeStaffing(){if(G.off<0){G.bud=0;G.stf=0;return}if(typeof OFFB!=="undefined")G.bud=Math.max(G.bud||0,OFFB[G.off]||0);if(typeof OFFSTF!=="undefined")G.stf=Math.max(G.stf||0,OFFSTF[G.off]||0)}
const SAVE_VER=11,MIGR={10:g=>{g.cau=g.cau||[]},9:g=>{const G0=G;G=g;g.cmo=g.cmo||{};try{sxInit()}finally{G=G0}},8:g=>{for(const id in g.S)if(!g.S[id].ec)ecInit(g.S[id]);const G0=G;G=g;natInit(g.n);fedInit();G=G0},7:g=>{g.ex=null;g.ct=null},6:g=>{g.pool={};g.hq={mgr:0,pol:0,fld:0,com:0};g.cid=0;g.camp=null;const me=g.me||g.leg.find(m=>m.P);if(me)me.acc=(g.done||[]).concat(g.arch||[]).filter(b=>b.sp&&b.sp.id==0&&b.st=="law").map(b=>({q:b.qn||0,t:b.t,iss:[],ch:b.ch}))},5:g=>{g.stf=0;g.fl=0;g.met={};g.bud=OFFB[g.off]||0;g.cap=Math.min(g.cap||4,4)},4:g=>{},3:g=>{g.floor=[]},2:g=>{g.lid=g.lid||1;for(const id in g.S){const s=g.S[id];s.laws=s.laws||[];if(s.pend&&s.pend.length){s.laws.push({id:g.lid++,title:"Earlier scheduled provisions",q:g.n.q,st:"active",items:s.pend.map(x=>({p:x.p,st:"pending",start:x.due,end:null,rt:{qa:0},out:{}}))});s.pend=[]}}},1:g=>{g.laws=g.laws||[];g.news=g.news||[];g.floor=g.floor||[];for(const id in g.S){const s=g.S[id];s.pend=s.pend||[];s.hist=s.hist||[];s.why=s.why||{};s.mn=s.mn||{}}}};
function migrate(x){if(!x||typeof x!="object"||!x.G||!x.G.S||!x.G.leg||!x.G.n||!x.G.S[x.G.home])return{err:"That save is damaged."};// A missing version is ambiguous, and guessing can erase the current person's history.
 if(!Number.isSafeInteger(x.v)||x.v<1)return{err:"That save has no valid version number. Your current game is untouched."};let v=x.v;if(v>SAVE_VER)return{err:"That save is from a newer version of the game."};for(;v<SAVE_VER;v++)MIGR[v](x.G);const nr=x.R==null||x.R===""?NaN:+x.R;return{G:x.G,R:Number.isFinite(nr)?nr:1}}
let SVWARN=0,SVFAIL=""; // transient UI status, never part of the saved simulation
const saveText=()=>JSON.stringify({app:"republic",v:SAVE_VER,G,R});
// loading is transactional: the new game is built and smoke-tested on the side, and the current career is only replaced when everything works
// A save file is data from outside the game. Beyond the right fields it must have the right SHAPE: every loop over the states, the quarter counter and the office are
// read as trusted by the rest of the game, so a map with an extra key, a negative or fractional quarter or an array in place of the player is refused here, before it can replace a running career.
const plainObj=o=>!!o&&typeof o=="object"&&!Array.isArray(o);
function saveShape(g){if(!plainObj(g.S)||!plainObj(g.me)||!plainObj(g.n))return false;const ks=Object.keys(g.S);if(!ks.length||ks.length>50)return false;for(const k of ks)if(!/^[A-Z]{2}$/.test(k)||!plainObj(g.S[k]))return false;
 return Number.isInteger(g.n.q)&&g.n.q>=0&&g.n.q<=40000&&Number.isInteger(g.off)&&g.off>=-1&&g.off<=5&&g.cap>=0}
function saveCore(g){return!!(g&&typeof g=="object"&&g.S&&g.home&&g.S[g.home]&&g.me&&typeof g.me=="object"&&g.n&&Number.isFinite(g.n.q)&&Array.isArray(g.leg)&&Number.isFinite(g.cap)&&saveShape(g))}
// JSON.parse makes "__proto__" an ordinary own key, which every `for (id in map)` loop then treats as a person, a state or a bill. A game never writes one, so a file that has one is hostile or damaged: the key is dropped (values that merely contain the word are kept).
const parseSave=t=>JSON.parse(t,/__proto__|\\u[0-9a-f]{4}/i.test(t)?(k,v)=>k==="__proto__"?undefined:v:undefined);
// Version 11 predates the optional co-sponsorship ledger. Validate before replacing a live career.
function validObligations(g){
 const id=x=>Number.isSafeInteger(x)&&x>0;
 if(g.obId!==undefined&&(!Number.isSafeInteger(g.obId)||g.obId<0||g.obId===Number.MAX_SAFE_INTEGER))return false;
 if(g.ob===undefined)return true;
 if(!Array.isArray(g.ob))return false;
 const ids=new Set(),open=new Set();
 for(const o of g.ob){
  if(!plainObj(o)||!id(o.id)||!(o.id<=g.obId)||ids.has(o.id)||!id(o.cr)||!(o.db===0||id(o.db))||o.db===o.cr||!id(o.bill))return false;
  if(!["open","lapsed","kept","broken"].includes(o.st)||o.kind!=="cosponsor"||!Number.isSafeInteger(o.q)||o.q<0||o.q>g.n.q)return false;
  for(const q of [o.called,o.end])if(q!==undefined&&(!Number.isSafeInteger(q)||q<o.q||q>g.n.q))return false;
  ids.add(o.id);
  if(o.st==="open"){const pair=o.cr+"/"+o.db;if(open.has(pair))return false;open.add(pair)}
 }
 return true;
}
function saveOk(g){const A=Array.isArray;return!!(saveCore(g)&&validObligations(g)&&A(g.sen)&&A(g.USH)&&A(g.USS)&&A(g.bills)&&A(g.done)&&A(g.inbox)&&g.gov&&g.prs&&g.grp&&Number.isFinite(g.cap)&&Number.isFinite(g.off))}
// JSON writes the player once per place they appear (chamber seat, candidate list, executive office...). After loading, every copy must be the one live object again,
// otherwise votes, campaigns and the chamber read a stale player that no longer changes (this was the source of saved games drifting from the same game played straight through).
function relinkMe(){const me=G.me,seen=new Set(),walk=o=>{if(!o||typeof o!="object"||seen.has(o))return;seen.add(o);for(const k in o){const v=o[k];if(v&&typeof v=="object"){if(v!==me&&v.P&&v.id===0&&v.nm===me.nm&&v.st==null&&v.cls==null&&v.dist==null)o[k]=me;else walk(v)/* a federal or state-senate seat is its own record (it carries st, dist and cls: a state senator has no st but has cls and dist); only plain duplicates of the player are re-linked */}}};walk(G)}
// A higher-office seat is a distinct district record, but seatPlayer() builds it with {...me}, so every object the
// player owns (chronicle car, accomplishments acc, effort eff, votes vr/vs/vu/sv, ...) is one array or object shared by
// the player and the seat. JSON writes it twice, and after loading the player's later changes (pchron, a new law) no
// longer reached the seat: a reloaded career drifted from the one that never quit. Restore the sharing for every
// player-owned object whose two copies are identical. The one field the seat owns on purpose is mem (a seat carries
// no memories of its own); keys the seat overrides are not objects. Unequal copies (a save written after an earlier
// reload had already split them) are two histories and are never merged or discarded.
const SEAT_OWN=new Set(["mem"]);
function relinkSeatCareer(){const me=G.me,ch=pch();if(!ch||ch==="SH")return;const seat=members(ch).find(m=>m.P&&m.id===0);if(!seat||seat===me)return;
 for(const k of Object.keys(me)){if(SEAT_OWN.has(k))continue;const a=me[k],b=seat[k];if(a&&b&&typeof a==="object"&&typeof b==="object"&&a!==b&&JSON.stringify(a)===JSON.stringify(b))seat[k]=a}
}
// A nominee is a person too, and a confirmed one already lives in G.pool (seat() and ctSeat() write them there). JSON
// writes that person once in the pool and again in every nominee record that names them (G.ex.nom[].nm and the chosen
// .cands[] entry), so a loaded game kept a frozen copy there while every later bookkeeping change (a resignation, a
// dismissal, a chronicle entry, a memory) went to the pool record: after one reload the two disagreed on
// out/now/car/mem, and a save written then described one person twice, in two different states. Point every nominee
// record at the pool record, the object the game reads and writes. A candidate who was never confirmed is in no pool
// and keeps its own record: this invents nobody and deletes nobody.
function relinkNominees(){const P=G.pool||{};for(const n of (G.ex&&G.ex.nom)||[]){if(!n)continue;
 if(n.nm&&P[n.nm.id])n.nm=P[n.nm.id];
 if(Array.isArray(n.cands))for(let i=0;i<n.cands.length;i++){const c=n.cands[i];if(c&&P[c.id])n.cands[i]=P[c.id]}
 if(n.nm&&Array.isArray(n.cands)&&n.pick!=null&&n.cands[n.pick]&&n.cands[n.pick].id===n.nm.id)n.cands[n.pick]=n.nm}}
function loadText(t){const oG=G,oR=R,oIX=IX,oDR=DR,back=m=>{G=oG;R=oR;IX=oIX;DR=oDR;msg=m;return false};DR=null;
 try{const x=parseSave(t);if(!x||typeof x!="object")throw 0;const m=migrate(x);if(m.err)return back(m.err);if(!saveCore(m.G))return back("That save is damaged; your current game is untouched.");
  G=m.G;R=m.R;IX=null;if(!G.inst)initInst();if(!G.of)initOffice();campInit();exInit();ctInit();if(!G.sx)sxInit();
  if(!saveOk(G)||!Number.isFinite(R))throw 0;relinkMe();relinkSeatCareer();relinkNominees();dateCareer(true);refreshDist(1);vOf();dt();appr();openI();MN.on=0;dfReset();SVWARN=0;SVFAIL="";if(typeof SB!=="undefined"&&SB.errors)delete SB.errors.A;return true}catch(e){return back("That save could not be read; your current game is untouched.")}}
// Long careers outgrow the browser's ~5 MB localStorage quota (a 35-year save is about 6 MB of JSON), so slots are stored
// packed (src/pack.js) and read back transparently. Reads accept plain JSON too, so saves written before packing still load.
const SAVE_PACK_AT=1500000; // below this a plain save is small enough that packing would only cost time
const saveStored=()=>{const t=saveText();try{return t.length>=SAVE_PACK_AT?(packText(t)||t):t}catch(e){return t}};
const slotRaw=k=>localStorage.getItem("rps"+k);
// plain JSON text of a slot, or null when the slot is empty or its packed data is damaged (callers check slotRaw first)
function slotText(k){const raw=slotRaw(k);return raw==null?null:unpackText(raw)}
function sv(k,q){if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserWrite(k,q);try{localStorage.setItem("rps"+k,saveStored());if(k==="A"){SVWARN=0;SVFAIL=""}try{localStorage.setItem("rpm"+k,JSON.stringify(metaOf()))}catch(e){
 // The slot committed, but its previous label now describes another save.
 // Drop only the derived index. slotMeta can read the committed payload.
 try{localStorage.removeItem("rpm"+k)}catch(ignore){}
}if(!q){msg="Saved to slot "+k+".";render()}return true}catch(e){const full=e&&/quota|storage/i.test((e.name||"")+(e.message||""));const reason=full?"Browser storage is full, so this save did not go through. Use Save & load → Export to keep a file copy of your game.":"Saving is unavailable in this view.";if(k==="A")SVFAIL=reason;if(!q||!SVWARN){SVWARN=1;msg=reason;render()}return false}}
function ld(k){if(typeof SB!=="undefined"&&SB.enabled){MN.on=1;return mnLoad(k)}const raw=slotRaw(k);if(raw==null)msg="That slot is empty.";else{const t=unpackText(raw);if(t==null)msg="That save could not be read; your current game is untouched.";else if(loadText(t))msg="Loaded slot "+k+"."}render()}
function exportSave(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([saveText()],{type:"application/json"}));a.download=`republic-${G.home}-${dt().replace(" ","-")}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
// Both file pickers use the same replacement decision. Ignore reads after navigation or a newer selection.
let importGeneration=0;
function importSave(inp){
 const f=inp.files[0];if(!f)return;
 inp.value="";
 const generation=++importGeneration, career=G;
 // A re-render of the load screen replaces the file input while the read is in flight; only leaving that screen cancels it.
 const current=()=>generation===importGeneration&&career===G&&(inp.isConnected!==false||(MN.on&&MN.v==="load"));
 const fail=reason=>{
  if(!current())return;
  MN.txt=MN.ask=MN.fname=null;MN.on=1;MNU=0;MN.v="load";MN.importError=reason;render();
 };
 // The file limit is in bytes, checked before allocating a string.
 if(f.size>96*1024*1024)return fail("Save files must be 96 MiB or smaller. Your current game is untouched.");
 const failed=()=>fail("That save could not be read. Your current game is untouched.");
 try{
  const r=new FileReader();
  r.onerror=r.onabort=failed;
  r.onload=()=>{
   if(!current())return;
   MNU=0;MN.on=1;MN.importError="";MN.txt=r.result;MN.fname=f.name;
   if(G){MN.v="ask";MN.ask="imp";render()}else impDo();
  };
  r.readAsText(f);
 }catch(e){failed()}
}
// events that need the player stop a multi-quarter advance: a decision with a deadline, a vote or hearing on your business, an emergency, a campaign or court moment
function nqStop(onlyDue=false){
 const all=typeof ST!="undefined"&&ST.nt=="all";
 let best=null;
 for(const i of G.inbox){
  if(!officeInboxItem(i))continue;
  const urgent=(i.pri||0)>=4||i.k=="vote"||i.k=="floor"||i.k=="hear";
  // A previously posted decision can reach its last playable quarter mid-year.
  if(onlyDue){if(!(urgent&&i.due===G.n.q+1))continue}
  else if(!(i.q==G.n.q&&(all||urgent))&&!(urgent&&i.due===G.n.q+1))continue;
  if(!best||inboxOrder(i,best)<0)best=i;
 }
 if(!best)return null;
 return {t:(best.t||best.sub||"something needs your decision")+(best.due===G.n.q+1?" — decide before advancing":"")};
}
/* "Democrats net +3 seats", "Democrats net −1 seat", or no net change */
function seatNet(x){return x==0?"Democrats gain no seats on net":`Democrats net ${x>0?"+":"−"}${nn(Math.abs(x),"seat")}`}
function nq(k){
 if(typeof saveBrowserQueueFull==="function"&&saveBrowserQueueFull()){saveBrowserQueueNotice();return}
 // A year skip should not silently expire an urgent item that is already
 // on its final playable quarter. A deliberate one-quarter advance remains.
 const warning=k>1?nqStop(true):null;
 if(warning){msg=dt()+": advance stopped — "+warning.t+" (0 of "+k+" quarters). Resolve it or advance one quarter to let it expire.";render();return}
 G.intro=0;
 // The digest prepends entries and drops old ones at 40. Its length can stay flat.
 const previous=(G.dig||[])[0],en0=G.en;
 let stop=null,advanced=0;
 try{
  for(let i=0;i<k;i++){
   tick(1);advanced++;
   if(i<k-1){
    if(G.en&&G.en!==en0&&!G.en.seen&&!G.en.none){stop={t:"election night: your result is in"};break}
    if(G.sx&&G.sx.halt){stop=G.sx.halt;break}
    stop=nqStop();if(stop)break;
   }
  }
 }finally{sv("A",1)}
 if(stop){
  msg=dt()+": advance stopped — "+stop.t+" ("+advanced+" of "+k+" quarters).";
 }else{
  const headlines=[];
  for(const entry of G.dig||[]){
   if(entry===previous)break;
   headlines.push(entry.t);
   if(headlines.length===(k>1?4:5))break;
  }
  let count=0,last=0;
  for(const item of G.inbox)if(officeInboxItem(item)){count++;if(item.due===G.n.q+1)last++}
  // The bar counts story decisions and bills awaiting a signature too, so the message must not call the desk clear while it says decisions wait.
  // Same count as officeWork().total without sorting the inbox on every advance.
  let desk=count;try{if(typeof sxOpen==="function"){desk+=sxOpen().filter(s=>s.sc==G.home&&!(s.k==="out"&&G.off>=0)&&sxStatus(s).k=="decide").length}
   desk+=(G.bills||[]).filter(b=>b.st=="exec"&&G.off===(b.lvl=="F"?2:1)).length}catch(e){desk=count}
  const wait=desk>count?(count?" "+desk+" decisions are waiting in all.":desk+(desk===1?" decision is":" decisions are")+" waiting on your desk."):"";
  const inbox=count?count+" item"+(count===1?"":"s")+" in your inbox."+(last?" "+last+" will expire on advance.":"")+wait:wait||"Your inbox is clear.";
  msg=dt()+(k>1?" (after "+k+" quarters)":"")+": "+[...headlines,inbox].join(" ");
 }
 render();
}
function stress(){const live=G,r0=R,dr0=DR;let lo=99,hi=0,rc=0,pp,n,h;
 try{G=JSON.parse(JSON.stringify(live));IX=null;relinkMe();pp=[G.n.pp];
  for(let i=0;i<120;i++){const o=G.n.rec;tick(1);lo=Math.min(lo,G.n.u);hi=Math.max(hi,G.n.u);if(!o&&G.n.rec)rc++;if(G.n.pp!=pp[pp.length-1])pp.push(G.n.pp)}
  n=G.n;h=G.S[G.home];STX=`30 years from this save (your game is untouched): national unemployment ${f1(lo)} to ${f1(hi)}%, ${rc} recessions, inflation ends at ${f1(n.inf)}%, ${G.home} population ${f2(h.pop)}M, presidents ${pp.join(" then ")}.`}
 finally{G=live;R=r0;DR=dr0;IX=null}render()}
function fund(){if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;const a=fundRaise();msg=`Raised ${mny(a)} from donors and allies.`;render()}
function swp(){const me=G.me;me.p=me.p=="D"?"R":"D";CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.p!=me.p)remember(m,'sw',-6*(.5+m.loy),'you switched parties',0)});news(`${me.nm} switches to the ${me.p=="D"?"Democratic":"Republican"} Party`,"Former colleagues call it opportunism and trust drops, most among loyal partisans. The new caucus is wary but welcomes the vote.");render()}
function res(){if(G.off==1)gzMark(G.me);G.off=-1;G.bud=0;G.stf=0;syncSeat();news(G.me.nm+" resigns","You leave office. You can run for a seat again at the next election.");render()}
function an(){const h=G.S[G.home],ch=draftCh(),fed=FEDQ(ch),txt=curDraft(),r=parse(txt,h,fed);
 if(!fed){const FO=["tariff","immig","defense"],t=r.P.filter(p=>FO.includes(p.t));if(t.length){r.P=r.P.filter(p=>!FO.includes(p.t));for(const p of t)r.bad.push({c:D(p,h),why:p.t=="immig"?"only Congress can set immigration levels; a state legislature cannot":p.t=="defense"?"only Congress and the President set defense spending; a state legislature cannot":"only Congress and the President can set tariffs; a state legislature cannot"})}}
 const{A,B}=proj(h,r.P,r.dl,r.title,fed);let rng=null;if(r.P.length){try{rng={lo:proj(h,r.P,r.dl,r.title,fed,.6).B,hi:proj(h,r.P,r.dl,r.title,fed,1.5).B}}catch(e){}}const lines=r.P.map(p=>D(p,h,fed)),net=provFin(r.P,h,fed).reduce((a,x)=>a+x.v,0),prev=DR&&DR.lines?{lines:DR.lines,net:DR.net,title:DR.title}:null;DR={...r,A,B,fed,rng,bid:G.bid,ch,sig:draftSig(),ctx:dfCtx(),txt,lines,net,prev};DRC=0;render();if(typeof document!=="undefined")setTimeout(()=>{const e=document.querySelector(".cp-draft");if(e&&e.scrollIntoView)e.scrollIntoView({block:"start"})},30)}
// A bill's complete normalized provisions (every field that changes what the law does: amounts, levels, groups, start delay, duration), order-independent.
// Two drafts are duplicates only when this is identical; runtime flags are ignored.
const PROVSKIP={o:1,sup:1,st:1,at:1,ver:1,note:1},provSig=P=>P.map(p=>JSON.stringify(Object.keys(p).filter(k=>!PROVSKIP[k]).sort().map(k=>[k,typeof p[k]=="number"?+p[k].toFixed(4):p[k]]))).sort().join("|");
// Two provision lists are the same measure when they match in everything but a dollar amount or rate that differs by at most 1% (a template evaluated in two different quarters, $61.93M
// and $61.96M). A 1% band is a ceiling, not a bucket: no rounding boundary falls between near-identical amounts, and an amendment of 2% or more makes a different bill.
const NEAR_TOL=.01,provNear=(P,Q)=>{if(!P||!Q||P.length!=Q.length)return false;
 const fx=p=>JSON.stringify(Object.keys(p).filter(k=>!PROVSKIP[k]&&typeof p[k]!="number").sort().map(k=>[k,p[k]])),nk=p=>Object.keys(p).filter(k=>!PROVSKIP[k]&&typeof p[k]=="number").sort(),
  cmp=(a,b)=>{const x=fx(a),y=fx(b);if(x!=y)return x<y?-1:1;const u=nk(a),v=nk(b);for(let i=0;i<Math.min(u.length,v.length);i++){if(u[i]!=v[i])return u[i]<v[i]?-1:1;const d=a[u[i]]-b[u[i]];if(d)return d<0?-1:1}return u.length-v.length},
  A=P.slice().sort(cmp),B=Q.slice().sort(cmp);
 return A.every((a,i)=>{const b=B[i];if(fx(a)!=fx(b))return false;const u=nk(a),v=nk(b);return u.length==v.length&&u.every((k,j)=>{if(k!=v[j])return false;const x=a[k],y=b[k];return x==y||x*y>0&&Math.abs(x-y)<=NEAR_TOL*Math.max(Math.abs(x),Math.abs(y))})})};
function intro(){const d=DR;if(!d||!d.P.length)return;const opts=introOpts(),ch=d.ch||opts[0];
 if(!opts.length){msg="You hold no office with lawmaking powers; win a seat first.";return render()}
 if(!opts.includes(ch)){msg=`${G.off<0?"You hold no office, so you cannot introduce bills":`As ${OFFN()} you cannot introduce bills in the ${CHN[ch]}`}: ${FEDQ(ch)?"federal bills need a seat in Congress (or the Presidency)":"state bills need a state office"}.`;return render()}
 if(!dfFresh()){msg=dfSame()?"Time has passed or the law has changed since you analyzed this draft. Analyze it again before you introduce it, so the bill that is filed is the bill you reviewed.":"You changed the draft after analyzing it. Analyze it again before you introduce it, so the bill that is filed is the bill you reviewed.";DRC=0;return render()}
 if(d.bad.length&&!d.acc){msg="This draft has rejected provisions. Correct them, or accept the revised bill (without them) before you introduce it.";return render()}
 if(!canFile())return render();
 // one rule for every way a bill enters a chamber (NPC bills, reintroduction, drafting desk): an identical bill that is live there, as introduced or as amended,
 // including one that has passed and waits for the executive, is refused with its name, whoever sponsors it. A dead, failed or enacted bill may be filed again.
 {const dup=liveTwin(ch,d.P);
  if(dup){const own=dup.sp.id==0&&!dup.req,where=dup.st=="committee"?"in committee":dup.st=="exec"?"on the executive's desk":dup.st=="conference"?"in conference":"in the floor queue";
   msg=own?`You already have “${dup.t}” moving through the ${CHN[ch]}: it is ${where}. Amend that bill, or wait for a decision before filing the same provisions again.`:`“${dup.t}” (bill ${dup.id}) already does exactly this in the ${CHN[ch]}: it is ${where}. Amend that bill, or wait for a decision before filing the same provisions again.`;return render()}}
 G.fl=(G.fl||0)+1;const h=G.S[G.home],ex=G.off==1||G.off==2,me=G.me,ld=G.ld[ch],sid=ex?(ld.maj==me.p?ld.lead:ld.min):0,
  b=mkB(esc(d.title||autoTitle(d.txt||TXT))||"Custom Act",d.P,{id:sid,p:me.p},h,G.bid++);if(d.bad.length)b.drop=d.bad.map(x=>x.c);fileBill(b,ch,ex);if(DFID){G.drafts=(G.drafts||[]).filter(x=>x.id!=DFID);DFID=0}{const x=bx(bv(b,d.P));G.me.eff=G.me.eff||{};x.iss.forEach(k=>G.me.eff[k]=(G.me.eff[k]||0)+1)}DR=null;DRC=0;tab="Legislature";CHV=ch;render()}
