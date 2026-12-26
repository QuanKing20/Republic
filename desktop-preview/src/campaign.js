"use strict";
// Milestone 6: permanent political identities, real elections, campaign management and the career ladder.
// People keep one id for life. A defeated or retired politician moves to G.pool (still resolvable by who()) and can come back.
const SCL={seat:1,ss:1.5,ush:2.5,uss:4,gov:4,pres:15},KN={seat:"State legislative seat",ss:"State Senate",ush:"U.S. House",uss:"U.S. Senate",gov:"Governor",pres:"President"},TIER={seat:0,ss:1,ush:1,uss:2,gov:2,pres:3};
const pool=()=>G.pool||(G.pool={}),Y0=()=>2027+Math.floor(G.n.q/4),sgn=p=>p=="D"?1:-1,kn=k=>k=="seat"?"legislative seat":KN[k],/* "the governor’s race", "the presidential race", "the U.S. Senate race": the office as an adjective, for sentences about a contest */
kr=k=>({seat:"state legislative",gov:"governor’s",pres:"presidential"})[k]||KN[k],kl=k=>k=="gov"?"governor":k=="pres"?"president":kn(k),PN=p=>p=="D"?"Democratic":p=="R"?"Republican":"Independent";
// ---- identities
function tierOf(m){const c=chOf(m);return m.now=="President"?3:m.now=="Governor"?2:c=="USS"?2:c=="SS"||c=="USH"?1:0}
function retire(m,how,t,now){if(!m||m.P||!m.id)return;if(typeof mdEvent=="function")mdEvent(m,how,chOf(m));m.hi=Math.max(m.hi||0,tierOf(m),now=="Governor"?2:now=="President"?3:0);m.lv=chOf(m)||m.lv;m.out={q:G.n.q,how};if(now)m.now=now;else delete m.now;pool()[m.id]=m;chron(m,t||how);IX=null}
function reinstate(m){delete pool()[m.id];delete m.out;delete m.now;IX=null;return m}
function mkExec(now,p,dl){const e=Object.assign(nmem(dl,p),{now,yrs:2+Math.floor(rnd()*6),tm:1,amb:.55+rnd()*.4,hi:now=="President"?3:2});pool()[e.id]=e;return e}
function heir(o,ch){const ap=ch=='USS'&&o.st==G.home&&G.gov&&G.gov!==o&&!G.gov.P?G.gov.p:o.p,f=freshFor(ch,o.dl,ap);if(ap!=o.p)f.appt=1;if(o.st!==undefined)f.st=o.st;if(o.dist!==undefined)f.dist=o.dist;if(o.cls!==undefined)f.cls=o.cls;const sc=calSeatClass(o,ch);if(sc!==undefined)f.calClass=sc;return f}
// Strategic entry, for the unknown candidate used when nobody on the rung below wants the race: a seat that favors a
// party draws that party's experienced figures, while a hopeless seat draws novices (Bond, Fleisher and Talbert 1997;
// UC Davis 2010 Congressional Election Study). Quality therefore follows party-seat fit, not a flat random draw.
function freshFor(ch,dl,p){const fit=cl((p=="D"?dl:-dl)/DSIG,-1,1),qual=cl(.32+.48*fit+rnd()*.25,0,1),yrs=Math.round(qual*qual*7),hi=fit>.45&&rnd()<.4?1:0;
 const entrant=ch=="SH"?Object.assign(mem(h0(),G.pid++,p,{...distBuild(h0().lean,1,G.home)[0],dl}),{dl,yrs,hi,q:.25+rnd()*.6}):Object.assign(nmem(dl,p),{yrs,hi,q:.25+rnd()*.6,ideo:ideoFor(p||(dl>0?"D":"R"),dl)});return typeof generationMember==="function"?generationMember(entrant,ch):entrant}
function enthrone(w,now){/* by identity first, then by id: a copy of the person (a story copy, a saved-game relink) must still leave the seat they held */let c=chOf(w);if(!c&&w.id)c=CHALL.find(x=>members(x).some(o=>o.id===w.id))||"";if(c){const L=members(c);let j=L.indexOf(w);if(j<0)j=L.findIndex(o=>o.id===w.id);if(j>=0)L[j]=heir(L[j],c)}w.lv=c||w.lv;w.hi=Math.max(w.hi||0,now=="President"?3:2);w.now=now;delete w.out;pool()[w.id]=w;IX=null}
function prunePool(){const p=pool(),keep=m=>(m.hi||0)>=2||m.now||(m.mem||[]).some(e=>Math.abs(e.w)>1)||m.rv;for(const id in p){const m=p[id];if(m.out&&m.out.q<G.n.q-28&&!keep(m)){m.mem=[];m.pz=1;if(m.car&&m.car.length>3)m.car=m.car.slice(-3)}} // people keep one id for life: long-retired ones are shrunk, never deleted
 IX=null;CHALL.forEach(c=>members(c).forEach(m=>{if(m.fd!=null&&!who(m.fd))delete m.fd}))}
const former=()=>Object.values(pool()).filter(m=>m.out&&!m.now&&m.out.how!="candidate"&&m.out.how!="outsider").sort((a,b)=>(b.hi||0)-(a.hi||0)||b.out.q-a.out.q);
// The former officeholders who want a seat back, best first. The scan of the whole pool (thousands of people late in a career) is kept for the quarter and
// race kind, because the election code asks for the same list hundreds of times while a race runs. It is keyed by the quarter alone: someone who retires
// later in the same quarter cannot pass `out.q < q - 1`, and a person taken back into office is dropped by the live checks below.
let CBCQ=-1,CBCM=new Map();
const cbcReset=()=>{CBCQ=-1;CBCM=new Map()};
// A federal race looks at the former officials of its own state, so the pool is scanned once per party and chamber into one base list,
// and each state's race reads that list. State chambers do not test the state at all (the existing rule), so they share one list.
function comebacks(p,ch,st){if(CBCQ!==G.n.q||(CBCM.g&&CBCM.g!==G)){CBCQ=G.n.q;CBCM=new Map();CBCM.g=G}
 const fed=FEDQ(ch),k=p+"|"+ch+"|"+(fed?st:"*");let v=CBCM.get(k);
 if(!v){const bk=p+"|"+ch+"|#";let base=CBCM.get(bk);
  if(!base){base=Object.values(pool()).filter(m=>m.p==p&&m.out&&!m.now&&m.out.q<G.n.q-1&&m.out.how!="candidate"&&m.out.how!="outsider"&&m.out.how!="died"&&ageOf(m)<=COMEBACK_AGE&&(m.out.how=="defeated"||m.amb>.7)&&m.lv&&FEDQ(m.lv)==fed&&mdWants(m,MDCH[ch]||ch)).sort((a,b)=>b.amb-a.amb||a.id-b.id);CBCM.set(bk,base)}
  v=fed?base.filter(m=>m.st==st):base;CBCM.set(k,v)}
 return v.filter(m=>m.out&&!m.now&&m.mv!=Y0()&&!contested(m)&&ageOf(m)>=MINAGE[MDCH[ch]||"seat"])}
// A party's own view of a person: ideological fit, appetite, resources, offices held — and, for the player, the record they
// have actually built (laws passed, years served). A first-time candidate starts where they used to (0.3) and can grow it.
const primScore=(m,p)=>Math.abs(m.ideo)*(m.ideo*sgn(p)<0?.9:.2)+(m.amb==null?.5:m.amb)*.5+(m.P?cl(.3+(G.me.acc||[]).length*.1+(G.yrs||0)*.02,0,.8):(m.cash||30)/100)+(m.hi||0)*.2+hn(m.id,G.n.q)*.7;
// ---- NPC chamber elections: incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries
function challenger(m,ch,dl){const p=m.p=="D"?"R":"D",ex=mdChallenger(ch,p,m);if(ex){ex.w.cq=Y0();return ex}const cb=comebacks(p,ch,m.st);if(cb.length&&rnd()<.22){const c=cb[0];c.q=.45+c.amb*.4;return{w:c,back:1}}return{w:freshFor(ch,dl,p)}}
// Reserve the incumbent and live candidates in the player's current election until the count. Eliminated primary contenders are released.
const contested=m=>{const C=G.camp;if(!m||m.P||!C||C.dead||C.yr!=Y0())return false;
 const same=x=>!!(x&&!x.P&&(x===m||(m.id!=null&&x.id===m.id)));
 if(same(C.seat)||same(C.ind))return true;
 if(C.ph==="prim")return [...(C.hop?.D||[]),...(C.hop?.R||[])].some(same);
 return same(C.nom?.D)||same(C.nom?.R)};
// Old age (research: docs/research/long-horizon.md). ageOf() uses each saved birth year, so the rules below act on it: nobody starts a comeback or a new candidacy
// past COMEBACK_AGE, members past 85 are pressed to retire, and the chance of dying in office follows a Gompertz-like annual hazard (about 2% at 80, 5% at 90, 11% at 100;
// real members of Congress die in office at roughly a third of that, they are healthier than their cohort). Death is a retirement with how "died": the person keeps their id and stays in G.pool.
const COMEBACK_AGE=78,AGE_FORCE=85;
const diesIn=m=>{const a=ageOf(m);if(a<62)return false;const an=Math.min(.5,.0014*Math.exp(.088*(a-50))),two=1-(1-an)*(1-an);return hn(m.id,G.n.q+7)<two};
const retirePr=m=>{const a=ageOf(m),b=mdRetire(m);if(a>=90)return 1;return a>=AGE_FORCE?Math.max(b,cl((a-AGE_FORCE+4)*.05,0,.9)):b};
function nominee(ch,p,s,out){const c=[],bad=x=>x.P||x.mv==Y0()||x==out||contested(x),home=s.st==G.home;
 const low=ch=="SS"?[["SH",G.leg]]:ch=="USH"&&home?[["SH",G.leg],["SS",G.sen]]:ch=="USS"&&home?[["USH",G.USH.filter(m=>m.st==G.home)],["SS",G.sen]]:[];
 for(const[lc,L]of low){const q=L.filter(m=>!bad(m)&&m.p==p&&m.yrs>=2&&mdWants(m,MDCH[ch])&&eligible(m,MDCH[ch])).sort((a,b)=>b.amb*(1+b.yrs/10)-a.amb*(1+a.yrs/10)||a.id-b.id)[0];if(q){q.q=q.q||.4+q.amb*.4;c.push({w:q,from:{ch:lc}})}}
 const cb=comebacks(p,ch,s.st);if(cb.length&&rnd()<.3){cb[0].q=.45+cb[0].amb*.4;c.push({w:cb[0],back:1})}
 c.push({w:freshFor(ch,s.dl,p)});if(rnd()<.5)c.push({w:freshFor(ch,s.dl,p)});
 return c.map(x=>[x,primScore(x.w,p)+(x.w.rising && ageOf(x.w)<35 ? .12 : 0)]).sort((a,b)=>b[1]-a[1])[0][0]}
// A promotion creates a vacancy in the source chamber too. Refresh that chamber once after the move.
function seatIn(M,i,w,s,ch){const o=w.w,sc=calSeatClass(M[i],ch);let vacated=null;if(w.from){const L=members(w.from.ch),j=L.indexOf(o);if(j>=0){L[j]=heir(o,w.from.ch);vacated=w.from.ch}chron(o,`Moved up from the ${CHN[w.from.ch]}`)}
 if(pool()[o.id])reinstate(o);o.mv=Y0();M[i]=noUndef(Object.assign(o,s));if(sc!==undefined)o.calClass=sc;else delete o.calClass;IX=null;chron(o,w.back?`Comeback: won the ${CHN[ch]} seat`:`Elected to the ${CHN[ch]}`);if(vacated&&vacated!==ch)organize(vacated)}
function chamberRace(ch,mood,ps,filt){const M=members(ch),t={D:0,R:0},ev=[];let ret=0,def=0,back=0,up=0;
 for(let i=0;i<M.length;i++){const m=M[i];if(m.P||(filt&&!filt(m)))continue;const d=m.p=="D",s={st:m.st,dist:m.dist,cls:m.cls,dl:m.dl},mo=mood(m),pr=retirePr(m),dead=diesIn(m),lead=G.ld[ch]&&(G.ld[ch].lead==m.id||G.ld[ch].min==m.id);
  const tlo=!dead&&tlOut(m,ch);if(rnd()<pr||dead||tlo){const a=nominee(ch,"D",s,m),b=nominee(ch,"R",s,m),x=vs({dl:s.dl,ci:a.w.ideo,oi:b.w.ideo,mood:mo,ps,sD:a.w.cash||30,sR:b.w.cash||30,ex:[]}),w=x.sh>50?a:b;
   retire(m,dead?"died":"retired",dead?`Died in office (${CHN[ch]})`:tlo?`Term-limited out of the ${CHN[ch]}`:`Retired from the ${CHN[ch]}`);ret++;seatIn(M,i,w,s,ch);if(w.w.p!=m.p)t[w.w.p]++;if(w.from)up++;if(w.back)back++;
   if(dead)ev.push([`${m.nm} dies in office`,`${m.nm} (${m.p}), ${m.yrs} year${m.yrs==1?"":"s"} in the ${CHN[ch]}${lead?" and a party leader":""}, dies at ${ageOf(m)}. ${w.w.nm} (${w.w.p}) wins the vacant seat${w.from?`, moving up from the ${CHN[w.from.ch]}`:w.back?" in a comeback":""}.`]);else if(m.yrs>=(ch=="USH"&&m.st!==G.home?16:8)||lead)ev.push([lead?`${m.nm}, ${CHN[ch]} leader, steps aside`:m.yrs>=20?`${m.nm} ends a ${m.yrs}-year career in the ${CHN[ch]}`:[`${m.nm} retires`,`${m.nm} will not seek re-election`,`${m.nm} retires from the ${CHN[ch]}`,`${m.nm} calls it a career after ${m.yrs} year${m.yrs==1?"":"s"}`][Math.floor(hn(m.id,G.n.q)*4)],`${m.nm} (${m.p}), ${m.yrs} year${m.yrs==1?"":"s"} in the ${CHN[ch]}${lead?" and a party leader":""}, does not seek re-election. ${w.w.nm} (${w.w.p}) wins the open seat${w.from?`, moving up from the ${CHN[w.from.ch]}`:w.back?" in a comeback":""}.`]);continue}
  const c=challenger(m,ch,s.dl),x=vs({dl:s.dl,ci:d?m.ideo:c.w.ideo,oi:d?c.w.ideo:m.ideo,mood:mo,ps,iD:d,iR:!d,sD:d?m.cash:c.w.cash||30,sR:d?c.w.cash||30:m.cash,ex:[...(m.sc?[["Scandal",d?-3:3]]:[]),["Challenger quality",(d?-1:1)*((c.w.q||.5)-.5)*4]]});
  const lost=d?x.sh<=50:x.sh>=50;m.sc=0;m.cash=20+rnd()*30;
  if(lost){retire(m,"defeated",`Lost the ${CHN[ch]} seat to ${c.w.nm}`);seatIn(M,i,c,s,ch);t[c.w.p]++;def++;if(c.back)back++;
   if(m.yrs>=8||lead||c.back)ev.push([c.back?`Comeback: ${c.w.nm} unseats ${m.nm}`:`${m.nm} loses the ${CHN[ch]} seat`,`${c.w.nm} (${c.w.p}) defeats ${m.nm} (${m.p}), a ${m.yrs}-year member${lead?" and party leader":""}${c.back?`; ${c.w.nm} had lost the seat earlier and ran again`:""}.`])}
  else m.yrs+=2}
 IX=null;return{t,ev:ev.slice(0,3),ret,def,back,up}}
// ---- executives are people too
// ---- The Vice President: one computer-run person chosen with each President from the President's party. G.vp holds the person's id (optional: older saves lack it until the first quarter after loading,
// because loading never creates people). The person breaks Senate ties and takes over when a President leaves. There is no player role. Made on the story random stream, so other seeds stay stable.
const vpOf=()=>{const id=G.vp;return id!=null&&G.pool?G.pool[id]||null:null};
const vpName=()=>{const v=vpOf();return v?`Vice President ${v.nm} (${v.p})`:"The Vice President"};
function vpMake(pr,quiet){if(!pr||!G.sx||!G.sx.pid)return null;const old=vpOf();
 const m=sxRng(()=>{const x=Object.assign(sxPerson(0,pr.p),{now:"Vice President",hi:2,yrs:2+Math.floor(hs(G.sx.pid,7)*8),amb:.3,cmp:.55,vp:1});bornAt(x,45+Math.floor(hs(x.id,5)*18));x.ideo=cl(((pr.ideo||0)+x.ideo)/2,-1,1);return x});
 G.pool[m.id]=m;G.vp=m.id;chron(m,"Chosen as Vice President");
 if(old&&old!==pr&&old.id!==m.id){old.out={q:G.n.q,how:"left"};delete old.now;chron(old,"Left the vice presidency")}
 if(!quiet)alog("exec",`${m.nm} (${m.p}) is chosen Vice President.`,{w:1,ids:[m.id],lv:"F"});return m}
function vpEnsure(){if(G.prs&&!vpOf())vpMake(G.prs,true)}
// A computer-run President can die in office, with the same age hazard as members of Congress (about 1% a year at 70, scaled to a quarter), and the Vice President takes the oath and serves out the term.
// It never fires in an election year, never for the player, and never while a live presidential race names the President. The roll uses hn, never rnd(), so worlds in which nobody dies stay seed-identical.
function presExit(){const p=G.prs;if(!p||p.P||!p.id||Y0()%4===0||contested(p)||(G.camp&&!G.camp.dead&&G.camp.k==="pres"))return;const a=ageOf(p);if(a<50)return;const an=Math.min(.5,.0014*Math.exp(.088*(a-50))),q4=1-Math.pow(1-an,.25);if(!(hn(p.id,G.n.q+31)<q4))return;
 const v=vpOf(),w=v&&v.p===p.p&&v.id!=null?v:mkExec("President",p.p,h0().lean);w.hi=3;news(`President ${p.nm} dies`,`President ${p.nm} (${p.p}) died in office at ${a}. ${w.nm} (${w.p}), the Vice President, took the oath of office and will serve out the term.`);alog("exec",`President ${p.nm} dies in office at ${a}; ${w.nm} succeeds.`,{w:3,ids:[p.id,w.id],lv:"F"});setExec("pres",w,"died")}

// ---- The Lieutenant Governor: the home state's first in line. 45 states have one (Arizona's first, created by Proposition 131 in 2022, takes office in January 2027); Oregon and Wyoming pass the office to the Secretary of State and Maine and New Hampshire to the President of the Senate
// (NCSL/NLGA summaries, to verify). One computer-run person is chosen with each governor, from the governor's party (in about half the states the two are elected separately; that is a documented simplification).
// G.lt holds the id (optional: older saves lack it until the first quarter after loading, because loading never creates people). Made on the story stream; the death roll uses hn, never rnd().
// Seventeen states elect the lieutenant governor on a separate ballot, so the two can belong to different parties (Ballotpedia, "Lieutenant Governor (state executive office)", and MultiState, "How Lieutenant Governors Are Selected", Dec 2025, both give the count of 17; the names come from the Connecticut OLR report 2015-R-0021, https://www.cga.ct.gov/2015/rpt/2015-R-0021.htm, which listed 18 including South Carolina, since moved to a joint ticket). In those states the successor is the lieutenant governor whatever the party.
// Game: about 7 in 100 separately elected lieutenant governors are of the other party (counted: 0 of the 17 in late 2026, 2 of 17 before the 2024 elections; see docs/research/legislative-procedure.md), drawn from hn(governor id), never rnd(). Everywhere else the lieutenant governor runs with the governor and shares the party.
const SEPLG=new Set(["AL","AR","CA","DE","GA","ID","LA","MS","MO","NV","NC","OK","RI","TX","VT","VA","WA"]),ltSep=st=>SEPLG.has(st||G.home),ltOther=g=>ltSep()&&(g.p==="D"||g.p==="R")&&hn((g.id||1)+Math.round(((g.ideo||0)+2)*1e4),53)<.07;
const LTNONE={OR:"Secretary of State",WY:"Secretary of State",ME:"President of the Senate",NH:"President of the Senate"};
const ltTitle=st=>LTNONE[st||G.home]||"Lieutenant Governor", ltOf=()=>{const id=G.lt;return id!=null&&G.pool?G.pool[id]||null:null};
// The person is made on a stream of their own (G.lr) with ids from 80000 (G.ltn): the story stream and its id counter are left alone, so adding lieutenant governors does not change any other seed.
function ltPerson(dl,p){const keep=R,p0=G.pid;R=(G.lr!=null?G.lr:0x2f6e2b1)|0;try{const m=nmem(dl,p);G.pid=p0;m.id=G.ltn=(G.ltn||79999)+1;G.lr=R;return m}finally{R=keep}}
function ltMake(g,quiet){if(!g)return null;const old=ltOf(),T=ltTitle();
 const oth=ltOther(g),lp=oth?(g.p==='D'?'R':'D'):g.p;const m=(()=>{const x=Object.assign(ltPerson(0,lp),{now:T,hi:2,yrs:2+Math.floor(hs(g.id||1,11)*8),amb:.4,cmp:.5,lt:1,gv:g.id||0});bornAt(x,42+Math.floor(hs(x.id,5)*20));if(!oth)x.ideo=cl(((g.ideo||0)+x.ideo)/2,-1,1);return x})();
 G.pool[m.id]=m;G.lt=m.id;chron(m,"Became "+T);
 if(old&&old.id!==m.id){old.out={q:G.n.q,how:"left"};delete old.now;chron(old,"Left the office of "+T)}
 if(!quiet)alog("exec",`${m.nm} (${m.p}) becomes ${T} of ${sn(G.home)}.`,{w:1,ids:[m.id],st:G.home});return m}
function ltEnsure(){const g=G.gov;if(!g)return;const l=ltOf();if(l&&l.gv===(g.id||0))return;if(!l&&G.ltv!=null&&G.n.q-G.ltv<4)return;ltMake(g,true);G.ltv=null}
function govDies(g){const a=ageOf(g),l=ltOf(),w=l&&(l.p===g.p||ltSep())?l:mkExec("Governor",g.p,h0().lean),T=ltTitle();w.hi=Math.max(w.hi||0,2);const was=l===w;
 news(`Governor ${g.nm} dies`,`Governor ${g.nm} (${g.p}) of ${sn(G.home)} died in office at ${a}. ${w.nm} (${w.p}), the ${was?T+(w.p!==g.p?", elected separately and of the other party,":""):"new appointee"}, took the oath of office and will serve out the term.`);
 alog("exec",`Governor ${g.nm} dies in office at ${a}; ${w.nm} succeeds.`,{w:3,ids:[g.id,w.id],st:G.home});setExec("gov",w,"died");if(was){G.lt=null;G.ltv=G.n.q}return w}
function govExit(){const g=G.gov;if(!g||g.P||!g.id||contested(g)||(G.camp&&!G.camp.dead&&G.camp.k==="gov"))return;const a=ageOf(g);if(a<50)return;const an=Math.min(.5,.0014*Math.exp(.088*(a-50))),q4=1-Math.pow(1-an,.25);if(!(hn(g.id,G.n.q+37)<q4))return;govDies(g)}
function setExec(k,w,why){const old=k=="gov"?G.gov:G.prs,now=k=="gov"?"Governor":"President";if(k=="gov"&&w&&!w.P&&G.prs&&w!==G.gov&&(G.prs===w||G.prs.id===w.id)&&w.id)w=mkExec("Governor",w.p,h0().lean);/* the President cannot also be governor: the party fields someone else */
 if(old===w){if(!w.P){w.tm=(w.tm||1)+1;if(k=="pres")w.pt=(w.pt||0)+1;if(k=="gov")w.gn=(w.gn||0)+1;chron(w,`Re-elected ${now.toLowerCase()}`)}return}
 if(k=="gov"&&old)gzMark(old);
 if(old&&!old.P){retire(old,w&&why?why:"defeated",`${now==="Governor"?"Governor":"President"} until ${Y0()}`)}
 if(w&&!w.P){w.tm=1;if(k=="pres")w.pt=(w.pt||0)+1;if(k=="gov")w.gn=(w.gn||0)+1;enthrone(w,now);chron(w,`Became ${now.toLowerCase()}`)}
 alExec(k,w,old);if(k=="gov")G.gov=w;else{G.prs=w;if(w&&w!==old)vpMake(w,old&&old.P)}if(k=="pres"&&w&&G.gov===w)G.gov=mkExec("Governor",w.p,h0().lean);IX=null;
 // A player installed in an executive office answers to the state or the nation from that moment, exactly as a win at the
 // polls does (career.js applyContest). Without this a caller that sets G.off and then installs the player left a
 // governor reading their old legislative district until an election, and a save taken then did not load the same.
 if(w&&w===G.me&&(k==="gov"?G.off===1:G.off===2))refreshDist()}
// eligibility: constitutional age, executive term limits (two terms as governor in a row; two elected presidential terms for life), one executive office at a time
// Minimum age for governor by state (Wikipedia, "Age of candidacy laws in the United States", wikitext read 2026-12-25; to verify against each constitution). Vermont has none (18 used, the age of majority). Default 30.
const GOVAGE={AZ:25,CA:18,IL:25,KS:25,MA:25,MN:25,MT:25,NV:25,OH:18,OK:31,RI:18,SD:21,VT:18,WI:18};
// State legislative term limits in force (years in a chamber: [lower, upper]); Wikipedia "Term limits in the United States" (read 2026-12-25) citing NCSL: limits repealed or struck
// down in ID, UT, MA, WA, WY, OR; Illinois limits only Senate leaders; Nebraska is unicameral (game: lower chamber). Montana's 8 years run within any 16-year period and
// California, Michigan, Oklahoma, Nevada, Arkansas and Louisiana count the years across chambers: the game counts years in the current chamber (documented simplification).
const TLIM={AZ:[8,8],AR:[12,12],CA:[12,12],CO:[8,8],FL:[8,8],LA:[12,12],ME:[8,8],MI:[12,12],MO:[8,8],MT:[8,8],NE:[8,8],NV:[12,12],ND:[8,8],OH:[8,8],OK:[12,12],SD:[8,8]};
const tlimOf=(st,ch)=>(TLIM[st]||[])[ch=="SH"?0:ch=="SS"?1:2]||0;
// years completed in the chamber at an election: from the year the member took the seat when known, else the years they have served
const tlYears=m=>m.mv!=null?Y0()-m.mv:(m.yrs||0);
const tlOut=(m,ch)=>{const lim=tlimOf(G.home,ch);return !!lim&&!m.P&&tlYears(m)>=lim};
const MINAGE={seat:21,ss:25,ush:25,uss:30,get gov(){return GOVAGE[typeof G!=="undefined"&&G&&G.home]||30},pres:35},plAge=()=>ageOf({...G.me,yrs:G.yrs});
// Governors' terms (Ballotpedia, "States with gubernatorial term limits", read 2026-12-04): thirteen states set no limit; the others limit consecutive terms, which the game
// simplifies to two in a row everywhere (docs/research/candidacy.md). The same rule applies to the player and to every NPC governor.
const GVNL=new Set(["CT","ID","IL","IA","MA","MN","NH","NY","TX","UT","VT","WA","WI"]),
 GVLIFE=new Set(["AR","CA","DE","MI","MS","MO","NV","ND","OK"]), // two terms in a lifetime (Ballotpedia, "States with gubernatorial term limits": nine states have a lifetime limit)
 // terms a governor may serve in a row: none in 13 states; Virginia bars succeeding oneself; everywhere else two.
 // Indiana and Oregon constitutions: no more than eight years in any twelve (two terms, then one term out); Montana (constitution, CI-64) and Wyoming (statute): eight in sixteen (two terms, then two out); Kentucky: out for the next term. GVGAP = years out after a second consecutive term.
 GVGAP={IN:4,OR:4,KY:4,TN:4,NE:4,MT:8,WY:8},
 govCap=st=>GVNL.has(st)?99:st=="VA"?1:2,govLife=st=>GVLIFE.has(st),
 // an ex-governor who left office after a second consecutive term must sit out the gap before running again (m.gz is set whenever a governor leaves office)
 govGapLeft=(m,st)=>{const g=GVGAP[st];if(!g||!m||!m.gz||(m.gz.tm||1)<govCap(st)||m.gz.st!=st)return 0;return Math.max(0,g-Math.floor((G.n.q-m.gz.q)/4))},
 gzMark=m=>{if(m)m.gz={q:G.n.q,tm:m.tm||1,st:G.home}},
 // has this person already used up the governorship in this state? A sitting governor is barred at the consecutive cap; in a lifetime-limit state anyone who has won twice is barred for good.
 govBar=(m,st)=>{const n=govCap(st);if(n>=99)return false;if(m.now=="Governor"&&(m.tm||1)>=n)return true;if(govLife(st)&&(m.gn||0)>=2)return true;return false};
function eligible(m,k,hd){if(!m)return false;if(m.P||m===G.me)return !eligP(k);if(m.jlv)return false;/* judges and justices do not run for office: a sitting justice cannot also hold a legislative or executive seat */const age=ageOf(m);if(age<MINAGE[k])return false;if(m.out&&m.out.how=="died"||(age>COMEBACK_AGE&&!m.now&&!chOf(m)))return false;
 if(k=="pres"){if((m.pt||0)>=2||(m===G.prs&&(m.tm||1)>=2))return false}
 if(k=="gov"){if(m===G.prs)return false;if(m===G.gov&&(m.tm||1)>=govCap(G.home))return false;if(m.now=="Governor"&&m!==G.gov)return false;if(/^Governor of /.test(m.now||""))return false;/* the sitting governor of another state cannot also run for this one */if(govLife(G.home)&&(m.gn||0)>=2)return false;if(govGapLeft(m,G.home))return false}
 return true}
const yNow=()=>Y0()+(G.n.q%4)/4;
// Election results settle at the start of Q4. Credit the outgoing quarter
// when testing a completed term, including a former member's recorded tenure.
// Only a sitting member accrues time between today and the ballot.
function chamberLimit(k,year=NEXTY()){
 const off=k==="seat"?0:k==="ss"?3:-1;
 if(off<0)return 0;
 const limit=tlimOf(G.home,off===0?"SH":"SS"),years=G.me.hy?.[off]||0;
 const remaining=G.off===off?Math.max(0,year+.75-yNow()):0;
 return limit&&years+remaining+.25>=limit?limit:0
}
// True when waiting cannot lift the bar: a term limit reached, the Twenty-Second Amendment, a lifetime governor limit. Rules, not message text.
function eligPerm(k){k=balKey(k);const me=G.me;if(plAge()<MINAGE[k])return false;
 if(chamberLimit(k))return true;
 if(k=="pres"&&((me.pt||0)>=2||(G.off==2&&(me.tm||1)>=2)))return true;
 if(k=="gov"&&govLife(G.home)&&((me.gn||0)>=2||(G.off==1&&(me.tm||1)>=govCap(G.home))))return true;
 return false}
function eligP(k){k=balKey(k);const me=G.me;if(plAge()<MINAGE[k])return`you must be ${MINAGE[k]} to run for ${kn(k)}`;
 {const lim=chamberLimit(k);
  if(lim)return`${G.home} limits state ${k=="seat"?"representatives":"senators"} to ${lim} years in office, and you will have served that long by the election`}
 if(k=="pres"&&(me.pt||0)>=2)return"the Twenty-Second Amendment bars a third presidential term";
 if(k=="pres"&&G.off==2&&(me.tm||1)>=2)return"you have served two terms as President";
 if(k=="gov"&&G.off==1&&(me.tm||1)>=govCap(G.home))return govCap(G.home)==1?"Virginia does not let a governor succeed themself":`your state limits governors to ${govLife(G.home)?"two terms":"two consecutive terms"}`;
 if(k=="gov"&&govLife(G.home)&&(me.gn||0)>=2)return"your state limits governors to two terms in a lifetime";
 if(k=="gov"&&G.off!=1&&govGapLeft(me,G.home)){const g=govGapLeft(me,G.home);return`after two consecutive terms ${kn(k)} must sit out ${g} more year${g==1?"":"s"} in ${G.home}`}
 if(k=="gov"&&G.off==2)return"a sitting President cannot also be governor";return""}
function hopeScore(m){return m.amb*(1+m.yrs/10)+(m.hi||0)*.4+(m.cash||30)/120-(m.sc?.6:0)}
function hopefuls(k,p,n,generate=true){const out=[],add=x=>{if(x&&!x.P&&x.p==p&&x.aff!='I'&&!out.includes(x)&&eligible(x,k))out.push(x)};
 if(k=="gov"){[...G.leg,...G.sen,...G.USH.filter(m=>m.st==G.home),...G.USS.filter(m=>m.st==G.home)].forEach(m=>{if(m.yrs>=3&&mdWants(m,"gov"))add(m)})}
 else{G.USS.forEach(m=>{if(m.yrs>=4&&mdWants(m,k))add(m)});add(G.gov)}
 Object.values(pool()).forEach(m=>{if(m.p==p&&m.amb>.5&&(k=="pres"?(m.hi||0)>=2:(m.hi||0)>=1||m.yrs>=3)&&!(m.out&&m.out.q>=G.n.q-1))add(m)});
 if(k=="gov"&&out.some(m=>m===G.gov)&&(G.gov.tm||1)>=govCap(G.home))out.splice(out.indexOf(G.gov),1);
 out.sort((a,b)=>hopeScore(b)-hopeScore(a)||a.id-b.id);const l=out.slice(0,n);
 while(generate&&l.length<2){const o=Object.assign(nmem(k=="gov"?G.S[G.home].lean:0,p),{yrs:3+Math.floor(rnd()*8),hi:k=="pres"?2:0,amb:.6+rnd()*.35,out:{q:G.n.q-8,how:"outsider"},lv:"USS",st:k=="pres"?pick(Object.keys(G.S).filter(s=>s!=G.home)):undefined,q:.4+rnd()*.5});
  o.job=k=="pres"?pick(["governor of "+(o.st||"Texas"),"senator from "+(o.st||"Ohio"),"former cabinet secretary","billionaire businessperson","big-city mayor"]):pick(["mayor of "+pick([TOWN(),TOWN()]),"county executive","business owner","state attorney"]);pool()[o.id]=o;l.push(o)}
 return l}
function campInit(){G.pool=G.pool||{};G.hq=G.hq||{mgr:0,pol:0,fld:0,com:0};G.cid=G.cid||0;cbcReset();
 for(const k of["gov","prs"]){const e=G[k];if(e&&!e.P&&!e.id){const n=Object.assign(nmem(0,e.p),{nm:e.nm,ideo:e.ideo,int:e.int,now:k=="gov"?"Governor":"President",yrs:2+Math.floor(rnd()*6),tm:1,amb:.55+rnd()*.4,hi:k=="gov"?2:3});G.pool[n.id]=n;G[k]=n}else if(e&&e.id&&!e.P){if(G.pool[e.id])G[k]=G.pool[e.id];else G.pool[e.id]=e}}
 G.me.eff=G.me.eff||{};G.me.acc=G.me.acc||[];IX=null;const f=x=>x?(x.id===0?G.me:who(x.id)||x):x,rb=C=>{C.seat=f(C.seat);for(const p of['D','R'])C.hop[p]=C.hop[p].map(f);C.nom.D=f(C.nom.D);C.nom.R=f(C.nom.R);C.ind=f(C.ind);if(C.ind&&C.cs&&!C.dead&&!C.res&&!C.cs[C.ind.id])restoreIndependentStock(C)};if(G.camp)rb(G.camp);if(G.cst)for(const k in G.cst)rb(G.cst[k]);const r=G.me.crew&&G.me.crew.riv;if(r&&r.m)r.m=f(r.m)}

// ---- independents keep their own identity (aff "I", their own label); only their legislative caucus follows a party
function caucus(w,C){const sup=Math.abs(w.ideo)<.15?(G.n.pp||"D"):w.ideo<0?"D":"R";w.aff="I";w.ind=1;w.cau=sup;w.p=sup;if(!w.pl)w.pl=C&&C.indN||"Independent";chron(w,`Won as an independent and caucuses with the ${PN(sup)}s`);
 // Joining a caucus is not a personal interaction with the player.
 IX=null}
