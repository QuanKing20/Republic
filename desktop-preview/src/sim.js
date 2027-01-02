"use strict";
// The approval record holds the figure at the end of each quarter, as the player last saw it, so "since last quarter" on the Office page and the quarter report are the same number.
const apClose=()=>{const A=G.apH;if(A&&A.length&&pwJob())A[A.length-1]=appr()};
/* careers from before the year of the first win was stored: it is settled as the quarter opens, because somebody who leaves in the middle of a December quarter has not yet been credited with that year */
function fwSettle(){for(const c of CHALL)for(const m of members(c))if(m&&!m.P&&m.id&&m.fw==null)m.fw=firstYr(m)}
function tick(sim){homeKeep();leaveKeep();fwSettle();apClose();const n=G.n,S=G.S,h=S[G.home];if(G.camp&&G.camp.k==="pres")natSnap(G.camp);lastWorkNote(G.camp);
 n.q++;if(G.off>=0){G.yrs+=.25;const hy=G.me.hy||(G.me.hy={});hy[G.off]=(hy[G.off]||0)+.25;tlServe()}distSync();if(n.q>=16&&G.ra==null&&typeof reappNews=="function")reappNews();if(n.q>=20&&G.rc==null&&typeof reappEV=="function")reappEV();svTick();wrTick();
 natStep(n);
 for(const id in S){const s=S[id];
  if(rnd()<rPower(s.risk,3)*.02){const da=2+2*rnd(),dk=pick(typeof hazOf=="function"?hazOf(id):["Hurricane","Wildfire","Flood","Tornado outbreak"]);s.sh+=da;if(G.ex)exDisaster(id,dk,da);news(`${dk} hits ${sn(id)}`,`Business closures lift joblessness about ${f1(s.sh)} points until rebuilding catches up; repair costs strain the state budget.`)}
  s.pend=s.pend.filter(x=>x.due>n.q||(ap(s,x.p),false));if(s.laws)sched(s,n.q);stepS(s,n);s.hist.push([s.u,s.w,s.pop,s.pov,s.h,s.res,s.rv,s.tot]);if(s.hist.length>60)s.hist.shift()}
 agg();fedPolitics();fedStep();natAgg();procTick();if(typeof fbTick=="function")fbTick();if(typeof ltTick=="function")ltTick();if(typeof mcTick=="function")mcTick();officeTick();econEvents();worldTick();exTick();ctTick();sxTick();if(typeof fbCover=="function")fbCover();
 if(h.cutq>.01){h.cutn=(h.cutn||0)+1;const k=h.cutn,pc=f1(h.cutq*100);if(typeof digest=="function"&&(k==1||G.off===1||k%4==0))digest(`${sn(G.home)} ran out of savings, so the balanced-budget rule cut every state program ${pc}% this quarter${h.cutT>h.cutq+.001?`, ${f1(h.cutT*100)}% in all`:""}.`);
  if(k==1)news(`${sn(G.home)} budget shortfall forces cuts`,`Commitments exceeded revenue and the reserve ran dry, so the balanced-budget rule cut programs ${pc}%. Weaker programs feed back into jobs, poverty and housing.`);
  else if(k%4==0)news(`${sn(G.home)} budget cuts enter ${aAn(k)} ${k}th quarter`,`The reserve is still empty and programs were cut another ${pc}% this quarter. Agencies report longer waits, and the cuts keep weighing on jobs, poverty and housing.`)}
 else if(h.cutn){if(h.cutn>=3)news(`${sn(G.home)} budget back in balance`,`After ${h.cutn} quarters of automatic cuts, revenue again covers commitments and programs stop shrinking.`);h.cutn=0}
 if(!G.sto.some(s=>s.k=="scandal"&&s.st=="open")&&rnd()<.09){const en=mdEnemies(),pool=CHALL.flatMap(c=>members(c).filter(m=>!m.P&&!m.sc).map(m=>[m,c,(1.3-m.int)*(.5+m.rsk)*(FEDQ(c)?.5:1)*(1+Math.min(2,.5*(en[m.id]||0)))])),T=pool.reduce((a,x)=>a+x[2],0);let r=rnd()*T;for(const x of pool){r-=x[2];if(r<=0){scandal(x[0],x[1],en[x[0].id]||0);break}}}
 if(n.q%4==0)for(const id in S){if(id==G.home||rnd()>.12)continue;const s=S[id],b=genBill(s,-s.lean/45+gs()*.3,{id:-1,p:s.lean>0?"D":"R"},null,null,"S");if(!b)continue;if(b.p.some(p=>p.t=="mw"&&p.d>0)&&s.mw>=14)continue;if(!alBg(id,s,b))continue;if(b.p.some(p=>p.t=="mw"))news(`${sn(id)} adopts: ${b.t}`,b.p.map(p=>D(p,s)).join("; ")+".")}
 const yr=2027+Math.floor(n.q/4);
 if(n.q%4==3){const o=h.hist[h.hist.length-5]||h.hist[0],N=G.off===2&&n.hist&&n.hist.length>4?n.hist:null;/* a President's year is the nation's, from the national record macro.js keeps */if(N){const a=N[N.length-5],b=N[N.length-1];news(`${yr} in review: the nation`,`Unemployment ${f1(a[4])}% to ${f1(b[4])}%, inflation ${f1(a[3])}% to ${f1(b[3])}%. The economy ${b[2]>=0?"grew":"shrank"} ${f1(Math.abs(b[2]))}% over the year after inflation.`)}else news(`${yr} in review: ${sn(G.home)}`,`Unemployment ${f1(o[0])}% to ${f1(h.u)}%, pay $${f1(o[1])}k to $${f1(h.w)}k (inflation ${f1(n.inf)}%), poverty ${f1(o[3])}% to ${f1(h.pov)}%, a home costs ${f1(o[4])} to ${f1(h.h)} years of income. ${h.why.u}`);servTick();if(yr%2==0||calOdd(G.home,yr))oneNameList(()=>elect(yr))}
 if(G.me.cit&&G.off>=0&&!G.me.held){G.me.held=1;try{grSworn()}catch(e){}}
 campTick();openNotice();seasonTick();rsTick();
 // cards posted earlier in this quarter may be about an office that an election or a special election has just given or taken
 staleInbox();exStale();if(typeof pnMoved=="function")pnMoved();if(typeof wdSettle=="function")wdSettle();
 lbills();G.cap=slotMax();ooPlanRun();if(typeof runFresh=="function")runFresh();/* the comeback cards state how fast signatures come in: stories and elections above may have changed that since the card was written */apClose();workStart(G.camp);if(!sim)sv("A",1)}
const seatUp=(o,yr)=>(o==0&&seatUpC(G.home,"SH",yr,G.me))||(o==4&&yr%2==0)||(o==3&&seatUpC(G.home,"SS",yr,G.me))||(o==5&&((members("USS").find(m=>m.P)||{}).cls==clsOf(yr)));
function driftDist(){const seen=new Set(),f=m=>{if(!m||seen.has(m)||m.dl==null||!m.ar||(m.dst&&m.dst.sw))return;seen.add(m);const t=DK.find(k=>k.k==m.ar);if(!t)return;m.dl=cl(m.dl+t.tr*.7+(rnd()-.5)*.5,-85,85);if(m.dst)m.dst.dl=m.dl};for(const c of CHALL)members(c).forEach(f);f(G.me)}
// After a presidential election, say what the new balance of power means for laws and nominees, and whether it changed (G.rg remembers the last one; optional, absent in older saves).
function govMeaning(yr){if(yr%4!==0||!G.prs||!G.ld.USH||!G.ld.USS)return;const P=G.prs.p,H=G.ld.USH.maj,S=G.ld.USS.maj,uni=P===H&&P===S,reg=uni?"u"+P:"d",prev=G.rg;G.rg=reg;
 const nm=x=>x=="D"?"Democrats":"Republicans",opp=nm(P=="D"?"R":"D"),mine=G.me.p===P,side=H!==P&&S!==P?"both chambers of Congress":H!==P?"the House":"the Senate";
 if(uni)news(prev&&prev!==reg?`${nm(P)} take unified control of Washington`:`${nm(P)} keep control of the White House and Congress`,`${nm(P)} now hold the White House, the House and the Senate. Their bills reach the President’s desk more often and fewer are vetoed, and nominees face a friendly Senate. ${opp} can slow a bill but cannot stop it by themselves. ${mine?"Your party sets the agenda, and voters will hold it responsible for what passes.":"Your party is in the opposition: it can slow bills but must bargain or wait for the next election."}`);
 else news(prev&&prev!==reg?"Divided government returns":"Divided government continues",`${nm(P)} hold the White House but ${opp} control ${side}. Bills need votes from the other party, more of them end in a veto, and a Senate the President’s party does not control can refuse nominees. ${mine?"Your party holds the White House, so voters will judge it on what Washington manages to do.":`Your party controls ${side} and can block what the President sends.`}`)}
function elect(yr){driftDist();const maj0=Object.fromEntries(CHALL.map(ch=>[ch,G.ld[ch]&&G.ld[ch].maj])),chair0=Object.fromEntries(CHALL.map(ch=>[ch,(G.cm[ch]||[]).filter(c=>c.chair==G.me.id).map(c=>c.nm)]));const h=G.S[G.home],n=G.n,me=G.me,mood=.6*h.mood+.4*n.mood,out=[],held=G.off,up0=seatUp(held,yr),C0=G.camp&&G.camp.yr==yr&&!G.camp.dead?G.camp:null,ran=C0?C0.k:G.run=="none"||sitOut(yr)?"none":"seat";
 const ltM=typeof ltMark=="function"&&G.off>=0?ltMark():null;
 const R=campElection(yr,out,mood);
 if(ran!="seat"&&G.off==held&&held!=1&&held!=2&&held>=0&&up0){G.off=-1;closeOfficeItems();if(typeof fundsClose=="function"&&(G.cash||0)>0)fundsClose({st:G.home,yr,id:"ret"+yr},held==4?"ush":held==5?"uss":"seat",false);if(typeof milestone=="function")milestone("left"+G.n.q,ran=="none"?"Left office at the end of your term":"Out of office");out.push([ran=="none"?"You leave office":"You are out of office",ran=="none"?"You did not seek re-election, so your term ended and a successor was chosen. You can run again at the next election.":"Your seat was on the ballot while you ran for another office, so you no longer hold it."])}
 // A sitting officeholder keeps a default re-election run; anyone who ends the election out of office (a defeated
 // incumbent or a challenger who lost) has no campaign for the next cycle until they declare again.
 G.run=G.off>=0?"seat":"none";if(G.me.nr&&G.me.nr.yr<=yr)delete G.me.nr;if(G.me.gr)G.me.gr.sig=0;G.me.pet={};G.me.fld={};G.E=out;IX=null;syncSeat();prunePool();officeStaffing();if(ltM&&G.off<0&&typeof ltExit=="function")ltExit(yr,ltM,null);if(typeof ltLeft=="function")ltLeft(yr,held);if((G.off===1||G.off===2)&&G.off!==held)G.intro=1;/* a first day in office, like the one a career that starts here gets *//* the office budget and staff end with the seat, not a quarter later; a new officeholder starts with the office's first quarter of budget, not $0 until the next quarter */
 const t=R.SH.t,L=G.leg.filter(act),d=L.filter(m=>m.p=="D").length;
 if(!R.SH.none)news(`${yr} state legislative elections`,`${seatNet(t.D-t.R)}; the chamber is now D ${d}, R ${L.length-d}. ${nn(R.SH.def,"incumbent")} lost and ${R.SH.ret} retired${R.SH.back?`, with ${nn(R.SH.back,"comeback")}`:""}. Statewide mood ${sg(h.mood)} (real pay ${sg(h.rwg)}%, unemployment change ${sg(h.du*4)} points a year) favored the ${(G.gov.p=="D")==(mood>0)?"Democrats":"Republicans"}.`);
 for(const ch of["SS","USH","USS"]){const r=R[ch];if(!r||!G.ld[ch])continue;const L2=G.ld[ch];const sw=r.t.D-r.t.R,side=sw>=0?"Democrats":"Republicans",big=Math.abs(sw)>=Math.max(3,L2.seats.D+L2.seats.R>200?18:3),flipd=maj0[ch]&&L2.maj&&maj0[ch]!==L2.maj;
  news(big&&!flipd?`${side} gain ${Math.abs(sw)} seats in the ${CHN[ch]}`:`${yr} ${CHN[ch]} elections`,`${seatNet(r.t.D-r.t.R)}; ${nn(r.def,"incumbent")} lost, ${r.ret} retired. The ${CHN[ch]} is now D ${L2.seats.D}, R ${L2.seats.R} (${L2.maj=="D"?"Democratic":"Republican"} majority; leader ${nmOf(L2.lead)}).`,undefined,who(L2.lead));r.ev.forEach(e=>news(e[0],e[1]))}
 R.SH.ev.forEach(e=>news(e[0],e[1]));alElect(yr,R);govMeaning(yr);
 // A chamber that changes hands is the biggest result of a legislative election; say so, and say what it means for the player.
 {const PN2=p=>p=="D"?"Democrats":"Republicans";for(const ch of CHALL){const L2=G.ld[ch];if(!L2||!maj0[ch]||L2.maj===maj0[ch])continue;
   news(`${PN2(L2.maj)} take control of the ${CHN[ch]}`,`The ${CHN[ch]} changes hands: ${PN2(maj0[ch])} lose the majority to ${PN2(L2.maj)}, ${L2.seats.D} Democrats to ${L2.seats.R} Republicans. ${nmOf(L2.lead)} is the new leader and committee chairs are reassigned.`,undefined,who(L2.lead));
   if(G.off>=0&&ch===pch()&&G.en&&G.en.pl){const mine=G.me.p===L2.maj,lost=(chair0[ch]||[]).filter(n=>!(G.cm[ch]||[]).some(c=>c.nm===n&&c.chair==G.me.id));G.en.cons=(G.en.cons||"")+` The ${CHN[ch]} has changed hands: ${mine?`your party now holds the majority under ${nmOf(L2.lead)}, so your bills have a better chance of being scheduled`:`${PN2(L2.maj)} now hold the majority under ${nmOf(L2.lead)}, so your bills move only if their leader schedules them or you give their members a reason to`}.${lost.length?` You no longer chair the ${lost.join(" and ")} committee.`:""}`}
   // A governor or president is not on the ballot for the legislature but lives with the result: say what it changes for the office.
   else if((G.off==1&&(ch=="SH"||ch=="SS"))||(G.off==2&&(ch=="USH"||ch=="USS"))){const mine=G.me.p===L2.maj,pres=G.off==2,T=!pres&&G.ex&&G.ex.bud&&(G.ex.bud.st=="draft"||G.ex.bud.st=="talks")?(()=>{try{return bTally().ch[ch]}catch(e){return null}})():null,cf=ch=="USS"?" and confirms your nominees":"";
    post("exec",{key:"swing"+ch+yr,sub:"swing",t:`${PN2(L2.maj)} take control of the ${CHN[ch]}`,body:`The ${CHN[ch]} now has a ${L2.maj=="D"?"Democratic":"Republican"} majority under ${nmOf(L2.lead)}, ${L2.seats.D} Democrats to ${L2.seats.R} Republicans. ${mine?`Its leader is in your party, so your agenda has a friendlier floor.`:`${nmOf(L2.lead)} decides what reaches the floor${cf}, so your bills, ${pres?"budget request":"budget"} and appointments now depend on winning over that caucus.`}${T?` Your open budget draft stands at ${T.y} of ${T.y+T.n} Yeas there (${T.ok?"enough to pass":"short of a majority"}).`:""}`,why:"Chambers are reorganized after each election: new leaders, new committee chairs, and the leader's priorities set what reaches the floor.",opts:[{id:"go",l:"Open the Executive tab"}],tab:"Executive",dl:3,pri:4})}}}
 nightChambers(yr,maj0,R);
 out.forEach(o=>news(o[0],o[1],o[2],undefined,o[3]))}
// Election night says who holds the chambers the player works with. Without this a President's midterm showed a governor's race and never said what became of Congress.
function nightChambers(yr,maj0,R){const fed=yr%2===0&&(G.off===2||G.off===4||G.off===5||G.off<0),PNs=p=>p=="D"?"Democrats":"Republicans",up=ch=>R[ch]&&!R[ch].none&&G.ld[ch]&&G.ld[ch].seats,L=(fed?["USH","USS"]:["SH","SS"]).filter(up);if(!L.length)return;
 const one=ch=>{const l=G.ld[ch],o=l.maj=="D"?"R":"D",n=(R[ch].t.D-R[ch].t.R)*(l.maj=="D"?1:-1),was=maj0[ch];return`${l.seats[l.maj]===l.seats[o]?`The ${CHN[ch]} is tied, ${l.seats[o]} to ${l.seats[o]}, and ${PNs(l.maj)} lead it`:`${PNs(l.maj)} ${!was?"hold":was===l.maj?"keep":"take"} the ${CHN[ch]}, ${l.seats[l.maj]} to ${l.seats[o]}`} (${n?`${Math.abs(n)} ${n>0?"more":"fewer"} than before`:"no change"}).`};
 const ex=G.off===1||G.off===2,both=fed?["USH","USS"]:["SH","SS"].filter(c=>G.ld[c]&&G.ld[c].seats),own=both.filter(c=>G.ld[c].maj===G.me.p).length;
 const say=!ex||G.me.p==="I"?"":own===both.length?` Your party decides what comes to a vote${both.length>1?" in both chambers":""}.`:own?" You need the other party to pass a bill in one of the two chambers.":` The other party now decides what comes to a vote${both.length>1?" in both chambers":""}.`;
 const h=fed?"The new Congress":"The new legislature",t=L.map(one).join(" ")+say;
 if(G.en&&!G.en.none)G.en.chs={h,t};else if(ex||G.off===4||G.off===5)moment("chambers"+yr,"Election night "+yr,h,[...L.map(c=>[`${capFirst(CHN[c])}:`,one(c)]),say&&["What it means:",say.trim()]])}
const ngDom=()=>({st:$("st").value,pt:$("pt").value,sd:$("sd").value,se:$("se").value,nm:$("nm").value,ix:+$("ix").value,bg:$("bg").value});
function newGame(c){SVWARN=0;SVFAIL="";c=c&&c.st?c:ngDom();const st=c.st,pt=c.pt;R=+c.sd||(Date.now()%99991);dfReset();
 const S={};RAW.split(",").forEach(a=>{const s=mk(a);S[s.id]=s});const h=S[st],N=SIZES[st][0];
 G={S,home:st,n:{q:0,gap:0,inf:2.5,r:3.8,u:4,h:5,tb:6.6,aw:65,mood:0,pp:"R",rec:0},leg:[],rl:1,off:0,yrs:0,cap:4,bud:8,stf:0,fl:0,met:{},cash:0,news:[],laws:[],floor:[],bid:1,lid:1,run:"seat",P:null,E:null,cal:3,lsn:1,ldx:1,fnm:2};settleStart();G.pws=Math.abs(R|0)%1000003; // poll sampling noise is keyed to this career (the random state at its start), not only to state, name and quarter
 cashInit();
 // districts: the state is a mix of places; the player gets a real one (safe, competitive or uphill for their party), chosen on the setup screen
 const LW=legReal(st,"H",N),PF0=distBuild(h.lean,N,st),PF=LW?legShift(PF0,LW.D):PF0,sg=pt=="D"?1:-1,tgt=({safe:20,up:-10}[c.se])||0;let bi=0,bd=1e9;PF.forEach((x,i)=>{const d=Math.abs(x.dl*sg-tgt)+rnd()*3;if(d<bd){bd=d;bi=i}});const pp=PF.splice(bi,1)[0];
 G.leg.push({id:0,P:1,nm:esc(String(c.nm||"You").trim().slice(0,30)||"You"),p:pt,ideo:Number.isFinite(+c.ix)?+c.ix/100:0,amb:.7,loy:.5+(c.loy||0),int:.6,rsk:.5+(c.rsk||0),yrs:0,cash:0,rel:0,mem:[],cat:"edu",dl:pp.dl,sc:0,ar:pp.ar,dst:{...pp,no:1+Math.floor(rnd()*N)}});
 G.me=G.leg[0];const LP=LW?legParties(PF,LW.D-(pt=="D"?1:0)):null;for(let i=1;i<N;i++)G.leg.push(mem(h,i,LP?LP[i-1]:null,PF[i-1]));
 const gp=rnd()<.5+h.lean/100?"D":"R";G.gov={nm:newName(),p:gp,ideo:(gp=="D"?-.4:.4)+gs()*.15,int:.5};
 initInst();initOffice();campInit();if(G.prs&&!G.prs.P)G.prs.tm=G.prs.pt=2; /* the President of January 2027 is in a second term, so 2028 is an open seat (docs/research/first-presidential-election.md) */ exInit();ctInit();const bg=BGS.find(b=>b.id==c.bg);if(c.app)G.me.app=c.app;G.me.age0=Number.isFinite(c.age)?Math.max(18,Math.min(70,Math.floor(c.age))):40;if(G.me.age0<MINAGE.seat&&c.start!=="organizer")c={...c,start:"citizen"};if(c.pos&&c.pos.length==POLN){G.me.pos=c.pos.slice();G.me.idn=c.idn}if(c.aff=="I"){G.me.aff="I";G.me.ind=1;G.me.pl="Independent";G.me.cau=pt}if(bg){G.me.bg=bg.id;G.me.exp=bg.x;G.me.cat=bg.x;G.me.job=careerBackground(bg,G.me.age0).job;for(const k in bg.g)G.grp[k].rel=bg.g[k]}MN.on=0;DR=null;DRC=0;DFID=0;TTL="";TTLX=0;G.intro=1;if(c.start=="citizen"||c.start=="organizer"){citizenStart(c.start,c.pri);G.bud=0;G.stf=0}dateCareer(false);G.plat=(c.pri||[]).filter(k=>CATS[k]).slice(0,3);if(c.grp)for(const k in c.grp)if(G.grp[k])G.grp[k].rel=cl(G.grp[k].rel+c.grp[k],-100,100);tab="Office";PRO=null;for(const id in G.S)econBase(G.S[id]);natInit(G.n);fedInit();natAgg();agg();sxInit();vpEnsure();ltEnsure();lbills();if(G.me.cit){const t0=STY.out.mk();if(t0)sxAsk(t0,0);grStart()}refreshDist();try{pwRecord()}catch(e){}news("Welcome to "+(STN[st]||st),G.me.cit?`You are a private citizen${G.me.dst?" of "+distSay(G.me.dst):""}, one of the districts of the ${N}-member ${st=="NE"?"unicameral Legislature":loHouse(st)}. ${G.leg[0].nm} (${G.leg[0].p}) holds its seat. Few people there know your name yet. Build a base, win allies, and run when the filing window opens.`:`You hold a seat in the ${N}-member ${st=="NE"?"unicameral Legislature":loHouse(st)} (a ${st=="NE"?"":SIZES[st][1]+"-member State Senate and "}full Congress also sit). Governor ${G.gov.nm} (${gp}) can veto. Draft a bill, build trust, then advance time.`,undefined,G.gov);render()}
// What the office hands its holder on the day they are sworn in: the end of the seat ends the budget and staff; a new seat starts with at least its first quarter of budget, and an executive office with its standing staff.
function officeStaffing(){if(G.off<0){G.bud=0;G.stf=0;return}if(typeof OFFB!=="undefined")G.bud=Math.max(G.bud||0,OFFB[G.off]||0);if(typeof OFFSTF!=="undefined")G.stf=Math.max(G.stf||0,OFFSTF[G.off]||0)}
const SAVE_VER=11,MIGR={10:g=>{g.cau=g.cau||[]},9:g=>{const G0=G;G=g;g.cmo=g.cmo||{};try{sxInit()}finally{G=G0}},8:g=>{for(const id in g.S)if(!g.S[id].ec)ecInit(g.S[id]);const G0=G;G=g;natInit(g.n);fedInit();G=G0},7:g=>{g.ex=null;g.ct=null},6:g=>{g.pool={};g.hq={mgr:0,pol:0,fld:0,com:0};g.cid=0;g.camp=null;const me=g.me||g.leg.find(m=>m.P);if(me)me.acc=(g.done||[]).concat(g.arch||[]).filter(b=>b.sp&&b.sp.id==0&&b.st=="law").map(b=>({q:b.qn||0,t:b.t,iss:[],ch:b.ch}))},5:g=>{g.stf=0;g.fl=0;g.met={};g.bud=OFFB[g.off]||0;g.cap=Math.min(g.cap||4,4)},4:g=>{},3:g=>{g.floor=[]},2:g=>{g.lid=g.lid||1;for(const id in g.S){const s=g.S[id];s.laws=s.laws||[];if(s.pend&&s.pend.length){s.laws.push({id:g.lid++,title:"Earlier scheduled provisions",q:g.n.q,st:"active",items:s.pend.map(x=>({p:x.p,st:"pending",start:x.due,end:null,rt:{qa:0},out:{}}))});s.pend=[]}}},1:g=>{g.laws=g.laws||[];g.news=g.news||[];g.floor=g.floor||[];for(const id in g.S){const s=g.S[id];s.pend=s.pend||[];s.hist=s.hist||[];s.why=s.why||{};s.mn=s.mn||{}}}};
function migrate(x){if(!x||typeof x!="object"||(x.app!=null&&x.app!=="federalis"&&x.app!=="republic")||!x.G||!x.G.S||!x.G.leg||!x.G.n||!x.G.S[x.G.home])return{err:"That save is damaged. Your current game is safe."};// A missing version is ambiguous, and guessing can erase the current person's history.
 // The original {G,R} snapshot has neither marker; a current one is restored as it is, with its retired people (ported from main's save-safety work).
 const bare=!Object.hasOwn(x,"app")&&!Object.hasOwn(x,"v")&&x.G.pool&&x.G.hq&&x.G.ct&&x.G.ex;
 if(!bare&&(!Number.isSafeInteger(x.v)||x.v<1))return{err:"That save has no valid version number. Your current game is untouched."};let v=bare?SAVE_VER:x.v;if(v>SAVE_VER)return{err:"That save is from a newer version of the game. Your current game is safe."};
 // A current save already has its institutions; rebuilding them would erase bills, replace retired people or generate a new executive and court.
 if(v===SAVE_VER&&(!Number.isFinite(x.R)||!saveInstitutions(x.G)))return{err:"That save is damaged: some of its records are missing. Your current game is safe."};
 if(v===SAVE_VER)relinkShared(x.G,x.sh);
 for(const ch of ["USH","USS"])if(x.G.cm&&Array.isArray(x.G.cm[ch]))for(const c of x.G.cm[ch])if(c&&COMN[ch][c.id])c.nm=COMN[ch][c.id]; /* older careers show the real committee names too */
 for(;v<SAVE_VER;v++)MIGR[v](x.G);return{G:x.G,R:x.R==null||!Number.isFinite(+x.R)?1:+x.R}}
function saveInstitutions(g){const rec=o=>!!o&&typeof o=="object"&&!Array.isArray(o);
 if(!g.inst||!g.of||!Array.isArray(g.floor)||!["pool","hq","ct","ex","sx","act","cm","ld","ap"].every(k=>rec(g[k])))return false;
 if(!Object.keys(SIZES).every(id=>Number.isFinite(g.ap[id])))return false;
 return CHALL.every(ch=>ch==="SS"&&!g.sen?.length||g.cm[ch]&&g.ld[ch])}
let SVWARN=0,SVFAIL=""; // transient UI status, never part of the saved simulation
// JSON writes an object that two parts of the game share (an opponent who also sits in the chamber, a bill's text and its
// saved version) once per place, so a loaded career used to hold separate copies that drifted apart. The save therefore also
// lists what was shared: [first place, other place, ...], each place a path of keys. Older saves have no list and older builds ignore it.
function saveShared(g){const first=new Map(),out=[],path=n=>{const p=[];for(;n.up;n=n.up)p.push(n.k);return p.reverse()};
 const walk=(o,up,arr)=>{for(const k of Object.keys(o)){const v=o[k];if(!v||typeof v!="object")continue;const f=first.get(v);
  if(!f){const n={up,k:arr?+k:k,row:null};first.set(v,n);walk(v,n,Array.isArray(v))}
  else{if(!f.row)out.push(f.row=[path(f)]);f.row.push([...path(up),arr?+k:k])}}};
 const root={up:null};first.set(g,{up:null,row:null});walk(g,root,false);return out}
// Rejoin on load, only where the two copies still say the same thing: an edited or already split save keeps both histories.
function relinkShared(g,rows){if(!Array.isArray(rows))return;
 const at=p=>{if(!Array.isArray(p)||!p.length)return null;let o=g;for(let i=0;i<p.length-1;i++){if(!o||typeof o!="object"||!Object.hasOwn(o,p[i]))return null;o=o[p[i]]}
  const k=p[p.length-1];return o&&typeof o=="object"&&Object.hasOwn(o,k)&&o[k]&&typeof o[k]=="object"?{o,k,v:o[k]}:null};
 for(const r of rows){if(!Array.isArray(r))continue;const a=at(r[0]);if(!a)continue;let t=null;
  for(let i=1;i<r.length;i++){const b=at(r[i]);if(!b||b.v===a.v)continue;if(t===null)t=JSON.stringify(a.v);if(JSON.stringify(b.v)===t)b.o[b.k]=a.v}}}
// One place builds what is written, for the direct path and for the browser's save worker (save-browser.js).
// The mark stays the first name, so a career saved here still opens in every copy sent before the rename. Both marks are read.
const saveSnap=()=>({app:"republic",v:SAVE_VER,G,R,sh:saveShared(G)});
const saveText=()=>JSON.stringify(saveSnap());
// loading is transactional: the new game is built and smoke-tested on the side, and the current career is only replaced when everything works
// A save file is data from outside the game. Beyond the right fields it must have the right SHAPE: every loop over the states, the quarter counter and the office are
// read as trusted by the rest of the game, so a map with an extra key, a negative or fractional quarter or an array in place of the player is refused here, before it can replace a running career.
const plainObj=o=>!!o&&typeof o=="object"&&!Array.isArray(o);
function saveShape(g){if(!plainObj(g.S)||!plainObj(g.me)||!plainObj(g.n))return false;
 // Check the full map after migration. A missing non-home state can silently
 // remove its presidential electors even when the home chamber still loads.
 const ids=Object.keys(SIZES);
 if(Object.keys(g.S).length!==ids.length||!ids.every(id=>Object.hasOwn(g.S,id)&&plainObj(g.S[id])&&g.S[id].id===id))return false;
 return Number.isInteger(g.n.q)&&g.n.q>=0&&g.n.q<=40000&&Number.isInteger(g.off)&&g.off>=-1&&g.off<=5&&g.cap>=0}
function saveCore(g){return!!(g&&typeof g=="object"&&g.S&&g.home&&g.S[g.home]&&g.me&&typeof g.me=="object"&&g.n&&Number.isFinite(g.n.q)&&Array.isArray(g.leg)&&Number.isFinite(g.cap)&&saveShape(g))}
// JSON.parse makes "__proto__" an ordinary own key, which every `for (id in map)` loop then treats as a person, a state or a bill. A game never writes one, so a file that has one is hostile or damaged: the key is dropped (values that merely contain the word are kept).
const parseSave=t=>JSON.parse(t,/__proto__|\\u[0-9a-f]{4}/i.test(t)?(k,v)=>k==="__proto__"?undefined:v:undefined);
// Version 11 predates the optional co-sponsorship ledger. Validate before replacing a live career.
// The kind of a debt is only a label. Any plain word is accepted: until 2026-12-28 only "cosponsor" was, and a career in which the player owed a favor for a vote could not be opened again.
function validObligations(g){
 const id=x=>Number.isSafeInteger(x)&&x>0;
 if(g.obId!==undefined&&(!Number.isSafeInteger(g.obId)||g.obId<0||g.obId===Number.MAX_SAFE_INTEGER))return false;
 if(g.ob===undefined)return true;
 if(!Array.isArray(g.ob))return false;
 const ids=new Set(),open=new Set();
 for(const o of g.ob){
  if(!plainObj(o)||!id(o.id)||!(o.id<=g.obId)||ids.has(o.id)||!id(o.cr)||!(o.db===0||id(o.db))||o.db===o.cr||!id(o.bill))return false;
  if(!["open","lapsed","kept","broken"].includes(o.st)||typeof o.kind!=="string"||!/^[a-z]{2,24}$/.test(o.kind)||!Number.isSafeInteger(o.q)||o.q<0||o.q>g.n.q)return false;
  for(const q of [o.called,o.end])if(q!==undefined&&(!Number.isSafeInteger(q)||q<o.q||q>g.n.q))return false;
  ids.add(o.id);
  if(o.st==="open"){const pair=o.cr+"/"+o.db;if(open.has(pair))return false;open.add(pair)}
 }
 return true;
}
// News, laws, conversations and the rest of the office desk have been in every save since the office arrived (version 5), and migration or initOffice adds them to older ones,
// so a save without them here is damaged. It used to load, replace the career in progress and stop with an error on the next quarter.
const saveDesk=g=>["news","laws","sto","arch","ms","con"].every(k=>Array.isArray(g[k]))&&plainObj(g.sal);
// ID 0 belongs only to the player. A legislative office has one marked seat,
// while citizens, former officials and executives have none.
function validSeatRosters(g){
 const sizes=SIZES[g.home],seen=new Set(),office=OFFCH[g.off];
 if(!sizes||g.me.id!==0||!g.me.P)return false;
 function valid(members,size,ch){
  if(!Array.isArray(members))return false;
  // Before fbc6565e8 Wyoming had 30 senators. Keep these careers playable.
  const legacy=g.home==="WY"&&ch==="SS"&&members.length===30;
  if(members.length!==size&&!legacy)return false;
  let seated=false;
  for(const m of members){
   if(!plainObj(m)||!Number.isSafeInteger(m.id)||m.id<0||seen.has(m.id))return false;
   if((m.id===0)!==!!m.P)return false;
   if(m.P){if(m.nm!==g.me.nm)return false;seated=true}
   seen.add(m.id);
  }
  return seated===(ch===office);
 }
 return valid(g.leg,sizes[0],"SH")&&valid(g.sen,sizes[1],"SS")&&valid(g.USH,435,"USH")&&valid(g.USS,100,"USS");
}
function saveOk(g){const A=Array.isArray;return!!(saveCore(g)&&saveDesk(g)&&validSeatRosters(g)&&validObligations(g)&&A(g.sen)&&(SIZES[g.home][1]===0||g.sen.length>0)&&A(g.USH)&&A(g.USS)&&A(g.bills)&&A(g.done)&&A(g.inbox)&&g.gov&&g.prs&&g.grp&&Number.isFinite(g.cap)&&Number.isFinite(g.off))}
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
// Accepting a neighborhood volunteer puts the story's volunteer object on
// the active roster. JSON splits it into two copies. Only reunite identical
// records from accepted offers, never replace a different historical record.
function relinkCrewStories(){
 const leaders=G.me.crew?.ld,stories=G.sx?.st;
 if(!Array.isArray(leaders)||!leaders.length||!Array.isArray(stories))return;
 for(const story of stories){
  if(story?.k!=="crw"||story.d?.kd!=="back"||!story.used?.["0:brun"])continue;
  const v=story.d.vol;
  if(!v?.m?.id)continue;
  const leader=leaders.find(l=>l?.m?.id===v.m.id);
  if(leader&&JSON.stringify(leader)===JSON.stringify(v))story.d.vol=leader;
 }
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
  G=m.G;R=m.R;IX=null;cashInit();if(!G.inst)initInst();if(!G.of)initOffice();campInit();exInit();ctInit();if(!G.sx)sxInit();
  if(!saveOk(G)||!Number.isFinite(R))throw 0;relinkMe();if(!(x.v===SAVE_VER&&Array.isArray(x.sh)&&x.sh.length))relinkSeatCareer();/* a save with its own list of shared records was already joined exactly; guessing from equal copies would join records the running game keeps apart */relinkCrewStories();relinkNominees();if(typeof qrToldAll==="function")qrToldAll();whyFresh(G);dateCareer(true);seatDates();refreshDist(1);vOf();dt();appr();openI();MN.on=0;dfReset();SVWARN=0;SVFAIL="";return true}catch(e){return back("That save could not be read; your current game is untouched.")}}
// Long careers outgrow the browser's ~5 MB localStorage quota (a 35-year save is about 6 MB of JSON), so slots are stored
// packed (src/pack.js) and read back transparently. Reads accept plain JSON too, so saves written before packing still load.
const SAVE_PACK_AT=1500000; // below this a plain save is small enough that packing would only cost time
const saveStored=()=>{const t=saveText();try{return t.length>=SAVE_PACK_AT?(packText(t)||t):t}catch(e){return t}};
const slotRaw=k=>localStorage.getItem("rps"+k);
// plain JSON text of a slot, or null when the slot is empty or its packed data is damaged (callers check slotRaw first)
function slotText(k){const raw=slotRaw(k);return raw==null?null:unpackText(raw)}
// File and rollback storage (no IndexedDB): the same promise as saveBrowserKeepEarlier. A different career never silently replaces the autosave; the stored one
// is first copied to the first empty manual slot or kept slot (R1-R8). Returns false when it cannot be kept, and then the autosave is left as it was.
function svKeepEarlier(){
 try{
  const cid=typeof careerIdOf==="function"?careerIdOf(G,true):null;
  const raw=localStorage.getItem("rpsA");if(raw==null)return true;
  let meta=null;try{meta=JSON.parse(localStorage.getItem("rpmA")||"null")}catch(e){}
  if(!meta){const t=unpackText(raw);if(t==null)return true;meta=saveMetaFrom(t,null)}
  if(meta.bad||(cid&&meta.careerId===cid))return true;
  const label=Object.assign({},meta,{kept:1,keptWhen:dt(),keptFrom:"autosave"});
  for(const k of ["1","2","3",...(typeof SB_KEPT!=="undefined"?SB_KEPT:[])]){
   if(localStorage.getItem("rps"+k)!==null||localStorage.getItem("rpm"+k)!==null)continue;
   localStorage.setItem("rps"+k,raw);try{localStorage.setItem("rpm"+k,JSON.stringify(label))}catch(e){try{localStorage.removeItem("rpm"+k)}catch(_){}}
   msg="Your earlier career, "+meta.nm+", was kept automatically in "+(/^R/.test(k)?"a kept slot":"slot "+k)+". Find it under Load career.";return true;
  }
  return false;
 }catch(e){return false}
}
function sv(k,q){if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserWrite(k,q);if(k==="A"&&!svKeepEarlier()){const reason="Your earlier career could not be kept (storage may be full), so the autosave was not replaced. Use Save & load → Export to keep a file copy, then free some space.";SVFAIL=reason;SVWARN=1;if(!q){msg=reason;render()}return false}try{localStorage.setItem("rps"+k,saveStored());if(k==="A"){SVWARN=0;SVFAIL=""}try{localStorage.setItem("rpm"+k,JSON.stringify(metaOf()))}catch(e){
 // The slot committed, but its previous label now describes another save.
 // Drop only the derived index. slotMeta can read the committed payload.
 try{localStorage.removeItem("rpm"+k)}catch(ignore){}
}if(!q){msg="Saved to slot "+k+".";render()}return true}catch(e){const full=e&&/quota|storage/i.test((e.name||"")+(e.message||""));const reason=full?"Browser storage is full, so this save did not go through. Use Save & load → Export to keep a file copy of your game.":"Saving is unavailable in this view.";if(k==="A")SVFAIL=reason;if(!q||!SVWARN){SVWARN=1;msg=reason;render()}return false}}
function ld(k){if(typeof SB!=="undefined"&&SB.enabled){MN.on=1;return mnLoad(k)}const raw=slotRaw(k);if(raw==null)msg="That slot is empty.";else{const t=unpackText(raw);if(t==null)msg="That save could not be read; your current game is untouched.";else if(loadText(t))msg="Loaded slot "+k+"."}render()}
function exportSave(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([saveText()],{type:"application/json"}));a.download=`federalis-${G.home}-${dt().replace(" ","-")}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
// Both file pickers use the same replacement decision. Ignore reads after navigation or a newer selection.
let importGeneration=0;
function importSave(inp){
 const f=inp.files[0];if(!f)return;
 inp.value="";
 const generation=++importGeneration, career=G;
 const current=()=>generation===importGeneration&&career===G&&inp.isConnected!==false;
 const fail=reason=>{
  if(!current())return;
  MN.txt=MN.ask=MN.fname=null;MN.on=1;MNU=0;MN.v="load";MN.importError=reason;MN.bad={nm:f.name,for:reason};render();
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
let QREP=null; // the report of the last advance: drawn from here, never saved, never changes the career
// ---- advancing with decisions open: say what the ordinary rule will do with them, and let the player choose.
// Small items (letters, notices, group chatter that costs nothing) never trigger this; votes, requests and urgent decisions do.
let ADV=null;
// What advancing k quarters will settle on its own. Each item is described once: after the player advances anyway, the item is marked (it.bd) and the bar stays quiet about it.
function advBrief(k=1){const v=[],a=[],g=[],o=[],st=[],ln=[],pv=[],yr=k>1;
 for(const it of G.inbox){if(it.st!="open"||it.bd||!officeInboxItem(it)||it.due>G.n.q+Math.max(1,k))continue;
  if(it.k=="vote"||it.k=="floor")v.push(it);else if(it.k=="ask")a.push(it);else if(it.k=="grp"||it.k=="ecn")g.push(it);else if(it.k=="priv"&&(it.sub=="tell"||it.sub=="worse"))pv.push(it);
  else if(it.k=="camp"&&(it.sub=="season"||it.sub=="behind"))continue;
  else if(yr&&(it.k=="sto"||it.k=="sx"))st.push(it);else if(yr&&it.k=="con")ln.push(it);
  else if(yr&&((it.pri||0)>=4||it.k=="sign"||it.k=="hear"||it.k=="obj"))o.push(it)}
 // A single quarter stops only for what the player would notice: a vote, a person who asked, a group. A year also names story decisions and sums up letters.
 // A vote cast "as you would vote yourself" and a polite endorsement request lapse at no cost the player would notice, so on their own they never stop the advance; they are named only when something else does.
 const free=i=>i.k=="ask"&&(i.sub=="hello"||i.sub=="gap"),mild=i=>i.k=="ask"&&i.sub=="endorse"||free(i),a2=a.filter(i=>!mild(i)),bl=deskOpen(),all=[...pv,...v,...a,...g,...o,...st],n=bl.length+pv.length+a2.length+g.length+o.length+st.length;if(!n)return null;const pl=(c,w)=>c+" "+w+(c==1?"":"s"),P=[];
 // a bill nobody decided is settled by the Constitution's clock, not by the player: say so before time moves (congress.js unsgStep)
 {const nm=L=>L.slice(0,3).map(b=>"“"+b.t+"”").join(", ")+(L.length>3?` and ${L.length-3} more`:""),dead=bl.filter(b=>pocketEnd(b,G.n.q)),law=bl.filter(b=>!pocketEnd(b,G.n.q));
  if(law.length)P.push(nm(law)+" will become law without your signature");if(dead.length)P.push(nm(dead)+" will die unsigned, because this Congress is ending")}
 if(pv.length){const w=who(pv[0].mid);P.push((w?w.nm:"someone")+", who told you something in confidence, will hear nothing from you")}
 if(v.length)P.push(pl(v.length,"vote")+" will be cast as you would vote yourself");
 {const m=a.filter(i=>!free(i)),h=a.filter(free);if(m.length)P.push(pl(m.length,"request")+" will lapse and "+(m.length==1?"the person who asked":"the people who asked")+" will remember");if(h.length)P.push(h.length==1?"one visitor will go away without seeing you, and will not hold it against you":h.length+" visitors will go away without seeing you, and will not hold it against you")}
 if(g.length)P.push(pl(g.length,"group request")+" will lapse, and "+(g.length==1?"the group":"the groups")+" will read "+(g.length==1?"it":"them")+" as a snub");
 if(st.length)P.push((st.length==1?"this story decision":"these story decisions")+" will pass without you: "+st.slice(0,3).map(i=>advQ(i)).join("; ")+(st.length>3?" and "+(st.length-3)+" more":""));
 if(o.length)P.push(pl(o.length,"other decision")+" will be settled by the ordinary rule");
 if(ln.length)P.push(pl(ln.length,"constituent letter")+" will go unanswered");
 return{sig:[...bl.map(b=>"b"+b.id),...all,...ln.map(i=>i)].map(i=>i.id??i).join(","),ids:[...all,...ln].map(i=>i.id),txt:P.join("; ")+(yr?" over the next "+k+" quarters. Matters that arrive later in the year will be handled by your staff":"")+".",ls:P,n}}
// A matter's title in quotation marks; a bill's name inside it takes single ones.
function advQ(i){return"“"+String(i.t||"a decision").replace(/[.!?]$/,"").replace(/“/g,"‘").replace(/”/g,"’")+"”"}
function advBar(){if(!ADV||!G||MN.on)return"";const br=advBrief(ADV.k);if(!br||br.sig!==ADV.sig||ADV.go)return"";
 const its=br.ids.map(id=>G.inbox.find(i=>i.id===id)).filter(Boolean),face=its.map(i=>i.mid!=null&&who(i.mid)).filter(Boolean).filter((m,i,A)=>A.indexOf(m)===i).slice(0,3),bl=deskOpen(),tot=its.length+bl.length,nm=[...bl,...its].slice(0,2).map(i=>advQ(i)),more=tot-nm.length;// bills on the desk count too: they are not inbox matters
 return`<div class="adv-ask" role="alertdialog" aria-label="Matters are waiting">${face.length?`<span class="adv-faces">${face.map(m=>portrait(m,64)).join("")}</span>`:""}<div class="adv-t"><b>${tot===1?"One matter is":tot+" matters are"} still waiting for your answer</b><p>${esc(nm.join(more>0?", ":" and "))}${more>0?esc(" and "+more+" more"):""}.</p>${br.ls&&br.ls.length>1?`<div class="adv nx adv-ls" role="status"><span>If you advance now:</span><ul>${br.ls.map(x=>`<li>${esc(x)}.</li>`).join("")}</ul></div>`:`<p class="adv nx" role="status">If you advance now: ${esc(br.txt)}</p>`}</div><div class="adv-go"><button onclick="advReview()" class="big">Review first</button><button class="s" onclick="advGo()">Advance anyway</button></div></div>`}
function advGo(){if(!ADV)return;const k=ADV.k,br=advBrief(k);if(br)for(const it of G.inbox)if(br.ids.includes(it.id))it.bd=1;ADV.go=1;nq(k);ADV=null}
function advReview(){ADV=null;tab="Office";PRO=null;const b=deskOpen()[0];if(b&&typeof dkSel==="function"){DKS="b"+b.id;DKQ=(G.pws||0)+":"+G.n.q}render()}
function nq(k){
 if(epOver()){render();return} // the career is over (ending.js)
 if(typeof saveBrowserQueueFull==="function"&&saveBrowserQueueFull()){saveBrowserQueueNotice();return}
 if(!(ADV&&ADV.go)){const br=advBrief(k);if(br){ADV={sig:br.sig,k};render();return}}
 // A year skip should not silently expire an urgent item that is already
 // on its final playable quarter. A deliberate one-quarter advance remains.
 const warning=k>1?nqStop(true):null;
 if(warning){msg=dt()+": advance stopped — "+warning.t+" (0 of "+k+" quarters). Resolve it or advance one quarter to let it expire.";render();return}
 G.intro=0;epiStart();
 // The digest prepends entries and drops old ones at 40. Its length can stay flat.
 const previous=(G.dig||[])[0],en0=G.en;
 const QS0=typeof qrSnap==="function"?qrSnap():null;
 let stop=null,advanced=0;
 try{
  for(let i=0;i<k;i++){
   tick(1);advanced++;
   if(epiAfter())break;
   if(i<k-1){
    if(G.en&&G.en!==en0&&!G.en.seen&&!G.en.none){stop={t:G.en.myShare!=null?"election night: your result is in":"election night: the results are in"};break}
    if(G.sx&&G.sx.halt){stop=G.sx.halt;break}
    stop=nqStop();if(stop)break;
    // a bill never becomes law or dies on the player's desk inside a year skip without a chance to decide it
    {const w=deskOpen();if(w.length){stop={t:w.length==1?`“${w[0].t}” is on your desk for a signature`:`${w.length} bills are on your desk for a signature`};break}}
   }
  }
 }finally{sv("A",1)}
 if(epOver()){msg="";render();epFocus("ep-h");return}
 if(stop){
  msg=dt()+": advance stopped — "+stop.t+" ("+advanced+" of "+k+" quarters).";
  try{const hl=[];for(const entry of G.dig||[]){if(entry===previous)break;hl.push(entry.t);if(hl.length===4)break}
   QREP=typeof qrBuild==="function"&&advanced>0?qrBuild(QS0,advanced,0,hl,msg):null;if(QREP)QREP.stop=stop.t.replace(/^./,c=>c.toUpperCase())+" ("+advanced+" of "+k+" quarters)."}catch(e){QREP=null}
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
  // The desk's own count, so the message, the bar and the list never disagree.
  let desk=count;try{desk=officeWork().total}catch(e){desk=count}
  const wait=desk>count?(count?" "+desk+" decisions are waiting in all.":desk+(desk===1?" decision is":" decisions are")+" waiting on your desk."):"";
  const inbox=count?count+" item"+(count===1?"":"s")+" in your inbox."+(last?" "+last+" will expire on advance.":"")+wait:wait||"Your inbox is clear.";
  msg=dt()+(k>1?" (after "+k+" quarters)":"")+": "+[...headlines,inbox].join(" ");
  try{QREP=typeof qrBuild==="function"?qrBuild(QS0,k,desk,headlines,msg):null}catch(e){QREP=null}
 }
 if(k===1&&typeof showQuarterFirst==="function"&&showQuarterFirst())return;
 render();
 if(QREP&&QREP.g===G)setTimeout(()=>{const b=document.getElementById("qr-ok");if(b)b.focus({preventScroll:true})},60);
}
function stress(){const live=G,r0=R,dr0=DR;let lo=99,hi=0,rc=0,pp,n,h;
 try{G=JSON.parse(JSON.stringify(live));cashInit();IX=null;relinkMe();pp=[G.n.pp];
  for(let i=0;i<120;i++){const o=G.n.rec;tick(1);lo=Math.min(lo,G.n.u);hi=Math.max(hi,G.n.u);if(!o&&G.n.rec)rc++;if(G.n.pp!=pp[pp.length-1])pp.push(G.n.pp)}
  n=G.n;h=G.S[G.home];STX=`30 years from this save (your game is untouched): national unemployment ${f1(lo)} to ${f1(hi)}%, ${rc} recessions, inflation ends at ${f1(n.inf)}%, ${G.home} population ${f2(h.pop)}M, presidents ${pp.join(" then ")}.`}
 finally{G=live;R=r0;DR=dr0;IX=null}render()}
function fund(){if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;const a=fundRaise();msg=`Raised ${mny(a)} from donors and allies.`;render();}
function swp(){const me=G.me;me.p=me.p=="D"?"R":"D";CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.p!=me.p)remember(m,'sw',-6*(.5+m.loy),'you switched parties',0)});news(`${me.nm} switches to the ${me.p=="D"?"Democratic":"Republican"} Party`,"Former colleagues call it opportunism and trust drops, most among loyal partisans. The new caucus is wary but welcomes the vote.",undefined,me);render()}
function res(){if(G.off==1)gzMark(G.me);G.off=-1;closeOfficeItems();G.bud=0;G.stf=0;syncSeat();news(G.me.nm+" resigns","You leave office. You can run for a seat again at the next election.",undefined,G.me);render()}
function an(){if(dfBare())return dfAskText();const h=G.S[G.home],ch=draftCh(),fed=FEDQ(ch),txt=curDraft(),r=parse(txt,h,fed);
 if(!fed){const FO=["tariff","immig","defense"],t=r.P.filter(p=>FO.includes(p.t));if(t.length){r.P=r.P.filter(p=>!FO.includes(p.t));for(const p of t)r.bad.push({c:D(p,h),why:p.t=="immig"?"only Congress can set immigration levels; a state legislature cannot":p.t=="defense"?"only Congress and the President set defense spending; a state legislature cannot":"only Congress and the President can set tariffs; a state legislature cannot"})}}
 const{A,B}=proj(h,r.P,r.dl,r.title,fed);let rng=null;if(r.P.length){try{rng={lo:proj(h,r.P,r.dl,r.title,fed,.6).B,hi:proj(h,r.P,r.dl,r.title,fed,1.5).B}}catch(e){}}const lines=r.P.map(p=>D(p,h,fed)),net=provFin(r.P,h,fed).reduce((a,x)=>a+x.v,0),prev=DR&&DR.lines?{lines:DR.lines,net:DR.net,title:DR.title}:null;DR={...r,A,B,fed,rng,bid:G.bid,ch,sig:draftSig(),ctx:dfCtx(),txt,lines,net,prev};DRC=0;render();if(typeof document!=="undefined")setTimeout(()=>{const e=document.querySelector(".df-bad")||document.querySelector(".cp-draft");if(e&&e.scrollIntoView)e.scrollIntoView({block:"start"})},30)}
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
 {const gone=ownTwin(ch,d.P);
  if(gone&&!liveTwin(ch,d.P)){msg=`You already have “${gone.t}” ${gone.st=="exec"?"on the executive's desk":gone.st=="conference"?"in conference":`in the ${CHN[gone.ch]}`}. Wait for a decision on it before filing the same provisions again, or change what this bill does.`;return render()}
  const dup=liveTwin(ch,d.P);
  if(dup){const own=dup.sp.id==0&&!dup.req,where=dup.st=="committee"?"in committee":dup.st=="exec"?"on the executive's desk":dup.st=="conference"?"in conference":"in the floor queue";
   msg=own?`You already have “${dup.t}” moving through the ${CHN[ch]}: it is ${where}. Amend that bill, or wait for a decision before filing the same provisions again.`:`“${dup.t}” (bill ${dup.id}) already does exactly this in the ${CHN[ch]}: it is ${where}. Amend that bill, or wait for a decision before filing the same provisions again.`;return render()}}
 G.fl=(G.fl||0)+1;const h=G.S[G.home],ex=G.off==1||G.off==2,me=G.me,ld=G.ld[ch],sid=ex?(ld.maj==me.p?ld.lead:ld.min):0,
  b=mkB(esc(d.title||autoTitle(d.txt||TXT))||"Custom Act",d.P,{id:sid,p:me.p},h,G.bid++);if(d.bad.length)b.drop=d.bad.map(x=>x.c);fileBill(b,ch,ex);sessWarn(b);if(DFID){G.drafts=(G.drafts||[]).filter(x=>x.id!=DFID);DFID=0}{const x=bx(bv(b,d.P));G.me.eff=G.me.eff||{};x.iss.forEach(k=>G.me.eff[k]=(G.me.eff[k]||0)+1)}DR=null;DRC=0;tab="Legislature";CHV=ch;
 if(ex){const C=cmte(ch,b.cm);msg=`${nmOf(sid)} filed your “${b.t}” in the ${CHN[ch]}. It goes first to the ${C.nm} Committee.${(t=>t?" "+t:"")(sessLate(b.lvl))}`;const s=G.sx&&(G.sx.st||[]).find(s=>s.k==="pag"&&s.open&&s.d.res==="bill");if(s)sxLog(s,`You sent “${b.t}” to the ${CHN[ch]}.`)}render()}
