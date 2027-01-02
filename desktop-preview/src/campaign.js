"use strict";
// Milestone 6: permanent political identities, real elections, campaign management and the career ladder.
// People keep one id for life. A defeated or retired politician moves to G.pool (still resolvable by who()) and can come back.
const SCL={seat:1,ss:1.5,ush:2.5,uss:4,gov:4,pres:15},KN={seat:"State legislative seat",ss:"State Senate",ush:"U.S. House",uss:"U.S. Senate",gov:"Governor",pres:"President"},TIER={seat:0,ss:1,ush:1,uss:2,gov:2,pres:3};
const pool=()=>G.pool||(G.pool={}),Y0=()=>2027+Math.floor(G.n.q/4),sgn=p=>p=="D"?1:-1,kn=k=>k=="seat"?"legislative seat":KN[k],/* "the governor’s race", "the presidential race", "the U.S. Senate race": the office as an adjective, for sentences about a contest */
kr=k=>({seat:"state legislative",gov:"governor’s",pres:"presidential"})[k]||KN[k],kl=k=>k=="gov"?"governor":k=="pres"?"president":kn(k),PN=p=>p=="D"?"Democratic":p=="R"?"Republican":"Independent";
// ---- identities
function tierOf(m){const c=chOf(m);return m.now=="President"?3:m.now=="Governor"?2:c=="USS"?2:c=="SS"||c=="USH"?1:0}
function retire(m,how,t,now){if(!m||m.P||!m.id)return;tlLeave(m,chOf(m));if(typeof mdEvent=="function")mdEvent(m,how,chOf(m));m.hi=Math.max(m.hi||0,tierOf(m),now=="Governor"?2:now=="President"?3:0);if(m.fw==null&&chOf(m))m.fw=firstYr(m);m.lv=chOf(m)||m.lv;m.out={q:G.n.q,how};if(now)m.now=now;else delete m.now;pool()[m.id]=m;chron(m,t||how);IX=null}
function reinstate(m){delete pool()[m.id];delete m.out;delete m.now;IX=null;return m}
function mkExec(now,p,dl){const e=Object.assign(nmem(dl,p),{now,yrs:2+Math.floor(rnd()*6),tm:1,amb:.55+rnd()*.4,hi:now=="President"?3:2});lifeSet(e);pool()[e.id]=e;return e}
// Somebody new who is put straight into a seat (a successor, a new district): the year they first won any office and the year they took this seat are both kept, as seatIn does.
// Without the second, their earlier local service was counted against the state's term limit and they were barred after one term.
function seatNew(m,ch,why){if(!m||m.P)return m;if(m.fw==null)m.fw=careerYear()-Math.floor(m.yrs||0);m.mv=Y0();if(why)chron(m,why);return m}
// Careers saved before 2026-12-29 kept no date for them. Ids are given in order, so anybody with a higher id was created later: the earliest seat won by somebody created after this one is the year this one was
// seated. Everybody made when a career begins comes first: Congress has 1000 to 1534, the state senate one id a seat from 1535, then the governor, the President, the cabinets, the courts and, for a citizen's
// career, the member for their district (35 at most). Nobody below that line is a newcomer, whatever their record says: a member from the start can have won another seat later. Draws nothing.
const firstNew=()=>1535+(G.sen||[]).length+35;
function seatDates(){const lo=firstNew(),later=m=>m&&!m.P&&m.id>=lo&&m.id<50000,L=[...CHALL.flatMap(members),...Object.values(G.pool||{})].filter(m=>later(m)&&m.mv!=null&&/^(?:Elected to|Took the)/.test(((m.car||[])[0]||{}).t||""));
 for(const c of CHALL)for(const m of members(c))if(later(m)&&m.mv==null){m.mv=Math.min(Y0(),...L.filter(x=>x.id>m.id).map(x=>x.mv));if(m.fw==null)m.fw=careerYear()-Math.floor(m.yrs||0)}}
function heir(o,ch){const ap=ch=='USS'&&o.st==G.home&&G.gov&&G.gov!==o&&!G.gov.P?G.gov.p:o.p,f=freshFor(ch,o.dl,ap,o.st);if(ap!=o.p)f.appt=1;if(o.st!==undefined)f.st=o.st;if(o.dist!==undefined)f.dist=o.dist;if(o.cls!==undefined)f.cls=o.cls;const sc=calSeatClass(o,ch);if(sc!==undefined)f.calClass=sc;return seatNew(f,ch,`Took the ${CHN[ch]} seat ${o.nm} left`)}
// Strategic entry, for the unknown candidate used when nobody on the rung below wants the race: a seat that favors a
// party draws that party's experienced figures, while a hopeless seat draws novices (Bond, Fleisher and Talbert 1997;
// UC Davis 2010 Congressional Election Study). Quality therefore follows party-seat fit, not a flat random draw.
function freshFor(ch,dl,p,st=ch=="SS"?G.home:undefined){const fit=cl((p=="D"?dl:-dl)/DSIG,-1,1),qual=cl(.32+.48*fit+rnd()*.25,0,1),yrs=Math.round(qual*qual*7),hi=fit>.45&&rnd()<.4?1:0;
 const entrant=ch=="SH"?Object.assign(mem(h0(),G.pid++,p,{...distBuild(h0().lean,1,G.home)[0],dl}),{dl,yrs,hi,q:.25+rnd()*.6}):Object.assign(nmem(dl,p,undefined,st),{yrs,hi,q:.25+rnd()*.6,ideo:ideoFor(p||(dl>0?"D":"R"),dl)});return typeof generationMember==="function"?generationMember(entrant,ch):entrant}
function enthrone(w,now){/* by identity first, then by id: a copy of the person (a story copy, a saved-game relink) must still leave the seat they held */let c=chOf(w);if(!c&&w.id)c=CHALL.find(x=>members(x).some(o=>o.id===w.id))||"";if(c){tlLeave(w,c);const L=members(c);let j=L.indexOf(w);if(j<0)j=L.findIndex(o=>o.id===w.id);if(j>=0)L[j]=heir(L[j],c)}if(w.fw==null&&c)w.fw=2027+Math.floor((G.n.q+1)/4)-(w.yrs||0);/* years in the chambers stop counting here, so the first win is kept */w.lv=c||w.lv;w.hi=Math.max(w.hi||0,now=="President"?3:2);w.now=now;delete w.out;pool()[w.id]=w;IX=null}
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
 return v.filter(m=>m.out&&!m.now&&m.mv!=Y0()&&!contested(m)&&ageOf(m)>=MINAGE[MDCH[ch]||"seat"]&&!((ch=="SH"||ch=="SS")&&tlBar(m,ch)))}
// A party's own view of a person: ideological fit, appetite, resources, offices held — and, for the player, the record they
// have actually built (laws passed, years served). A first-time candidate starts where they used to (0.3) and can grow it.
const primScore=(m,p)=>Math.abs(m.ideo)*(m.ideo*sgn(p)<0?.9:.2)+(m.amb==null?.5:m.amb)*.5+(m.P?cl(.3+recLaws((G.me.acc||[]).length)*.67+(G.yrs||0)*.02,0,.8):(m.cash||30)/100)+(m.hi||0)*.2+hn(m.id,G.n.q)*.7;
// ---- NPC chamber elections: incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries
function challenger(m,ch,dl){const p=m.p=="D"?"R":"D",ex=mdChallenger(ch,p,m);if(ex){ex.w.cq=Y0();return ex}const cb=comebacks(p,ch,m.st);if(cb.length&&rnd()<.22){const c=cb[0];c.q=.45+c.amb*.4;return{w:c,back:1}}return{w:freshFor(ch,dl,p,m.st)}}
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
const retirePr=(m,add=0)=>{const a=ageOf(m),b=mdRetire(m,add);if(a>=90||typeof cnLast=="function"&&cnLast(m))return 1;return a>=AGE_FORCE?Math.max(b,cl((a-AGE_FORCE+4)*.05,0,.9)):b};
// The player's endorsement in a colleague's own race: it moves them up the line for the party's nomination and counts a little in the primary (less than having held office before, see primScore).
// The race they ran is written on the endorsement (d.ran), so it is settled as won or lost instead of "no result".
const ENPRIM=.08,enOf=m=>m&&m.id&&(G.dl||[]).find(d=>d.k==="endorse"&&d.by==="me"&&d.st==="open"&&d.mid===m.id&&(d.yr==null||d.yr===Y0())),nomLine=m=>m.amb*(1+m.yrs/10)*(enOf(m)?1.25:1);
function nominee(ch,p,s,out){const c=[],bad=x=>x.P||x.mv==Y0()||x==out||contested(x),home=s.st==G.home;
 const low=ch=="SS"?[["SH",G.leg]]:ch=="USH"&&home?[["SH",G.leg],["SS",G.sen]]:ch=="USS"&&home?[["USH",G.USH.filter(m=>m.st==G.home)],["SS",G.sen]]:[];
 for(const[lc,L]of low){const q=L.filter(m=>!bad(m)&&m.p==p&&m.yrs>=2&&mdWants(m,MDCH[ch])&&eligible(m,MDCH[ch])).sort((a,b)=>nomLine(b)-nomLine(a)||a.id-b.id)[0];if(q){q.q=q.q||.4+q.amb*.4;c.push({w:q,from:{ch:lc}})}}
 const cb=comebacks(p,ch,s.st);if(cb.length&&rnd()<.3){cb[0].q=.45+cb[0].amb*.4;c.push({w:cb[0],back:1})}
 c.push({w:freshFor(ch,s.dl,p,s.st)});if(rnd()<.5)c.push({w:freshFor(ch,s.dl,p,s.st)});
 const w=c.map(x=>[x,primScore(x.w,p)+(x.w.rising && ageOf(x.w)<35 ? .12 : 0)+(enOf(x.w)?ENPRIM:0)]).sort((a,b)=>b[1]-a[1])[0][0];
 for(const x of c){const d=enOf(x.w);if(d&&d.ran!=="nov")d.ran=x===w?"nov":"prim"}return w}
// A promotion creates a vacancy in the source chamber too. Refresh that chamber once after the move.
function seatIn(M,i,w,s,ch){const o=w.w,sc=calSeatClass(M[i],ch);if(o&&!o.P&&!o.out&&!w.from&&o.fw==null)o.fw=careerYear()-(o.yrs||0);let vacated=null;if(w.from){const L=members(w.from.ch),j=L.indexOf(o);if(j>=0){tlLeave(o,w.from.ch);L[j]=heir(o,w.from.ch);vacated=w.from.ch}chron(o,`Moved up from the ${CHN[w.from.ch]}`)}
 if(pool()[o.id])reinstate(o);o.mv=Y0();M[i]=noUndef(Object.assign(o,s));if(sc!==undefined)o.calClass=sc;else delete o.calClass;IX=null;chron(o,w.back?`Comeback: won the ${CHN[ch]} seat`:`Elected to the ${CHN[ch]}`);if(vacated&&vacated!==ch)organize(vacated)}
// Years served are counted as they pass, at the end of each year and before any election: a term is two years in the U.S. House, six in the Senate and two or four in a state chamber.
// (Until 2026-12-28 every re-election added two years, so a senator with eighteen years of service was shown, and retired, as one with six.)
function servTick(){for(const c of CHALL)for(const m of members(c))if(!m.P)m.yrs=(m.yrs||0)+1}
// Elections to Congress follow the country as well as the district (docs/research/house-districts.md): a midterm costs the President's party (natTide, the same number the player's own race uses), and
// every election has a national swing of its own. Fixed by the career and the year, so nothing is drawn from the random stream. Only careers that opened with the real districts (G.hd) have it.
// The whole national part, the economy included, levels off near USCAP points of the vote: the House has not moved by more than 74 seats at once since the war.
const USSWING=1,USCAP=5;
// Coattails: for each point of the two-party vote that the Democratic nominee for President stands above (or below) 50%, points of the vote for Congress. Pure.
const COATK=.34,coatOf=res=>{if(!res||!res.st)return 0;let d=0,r=0;for(const[k,x]of Object.entries(res.st)){const w=G.S[k]?G.S[k].pop:.7;d+=w*x.V.D;r+=w*x.V.R}return d+r>0?COATK*(100*d/(d+r)-50):0};
function congTide(ch,yr=Y0(),coat=0){if(!G.hd||ch!=="USH"&&ch!=="USS")return 0;const td=natTide(G.n,yr),z=[1,2,3,4].reduce((a,i)=>a+hn(careerSalt()+i*97,yr*7+i)-.5,0)*Math.sqrt(3);
 const sg=td.pp==="D"?1:-1,econ=sg*G.n.mood*3.5,all=econ-sg*td.s*TWS.ush+z*USSWING+coat;return +(USCAP*Math.tanh(all/USCAP)-econ).toFixed(2)}
// Who is leaving is settled before the election quarter begins (leaveKeep, called first by tick), so the last word on the cards is what happens; a majority that changes on election night cannot change it.
let LEAVE=null;const LVK={SH:"seat",SS:"ss",USH:"ush",USS:"uss"};
const leaveKeep=()=>{LEAVE=null;if(G.n.q%4!==2)return;const yr=Y0(),L=new Map();for(const ch of CHALL.concat(["USH","USS"]).filter((c,i,A)=>A.indexOf(c)===i))for(const m of members(ch))if(!m.P&&(ch==="SH"||ch==="SS"||m.st===G.home))L.set(m.id,!willRun(m,LVK[ch],yr,G.home));LEAVE={yr,L}};
const leaving=(m,ch)=>LEAVE&&LEAVE.yr===Y0()&&LEAVE.L.has(m.id)?LEAVE.L.get(m.id):!willRun(m,LVK[ch],Y0(),G.home);
function chamberRace(ch,mood,ps,filt,coat=0){const M=members(ch),t={D:0,R:0},ev=[];const ct=congTide(ch,Y0(),coat),nt=ct?[["National tide",ct]]:[];let ret=0,def=0,back=0,up=0;
 for(let i=0;i<M.length;i++){const m=M[i];const op=m.P&&typeof ltOpen=="function"&&ltOpen(m,ch);if((m.P&&!op)||(filt&&!filt(m)))continue;const d=m.p=="D",s=op?ltSeatOf(m,ch):{st:m.st,dist:m.dist,cls:m.cls,dl:m.dl},mo=mood(op?Object.assign({p:m.p},s):m),pr=op?1:retirePr(m),dead=op?false:diesIn(m),lead=G.ld[ch]&&(G.ld[ch].lead==m.id||G.ld[ch].min==m.id);
  /* a retiring player's seat is an open seat like any other: a real race on the district's lean and the tide; the person the player backed may win the primary and gets a little in November (lastterm.js) */
  const tlo=!dead&&tlOut(m,ch);const go=rnd()<pr/* in the player's own state the decision is the one the cards already told (willRun): a rival "on the ballot" is on it, one who is leaving leaves. The draw is still taken, so other states keep their order */,leave=!op&&(m.st===G.home||ch==="SH"||ch==="SS")?leaving(m,ch):go;if(op||leave||dead||tlo||m.rt===Y0()){const a=nominee(ch,"D",s,m),b=nominee(ch,"R",s,m),bk=op?ltBackPrimary(m,a,b):null,ex=bk?[["Outgoing member’s endorsement",(m.p=="D"?1:-1)*bk.pts]]:[],x=vs({dl:s.dl,ci:a.w.ideo,oi:b.w.ideo,mood:mo,ps,sD:a.w.cash||30,sR:b.w.cash||30,ex:[...ex,...nt]}),w=x.sh>50?a:b;
   if(op){ret++;ltOpenDone(m,w,bk);seatIn(M,i,w,s,ch);if(w.w.p!=m.p)t[w.w.p]++;continue}
   const why=dead||tlo?"":mdLeave(m)[2];retire(m,dead?"died":"retired",dead?`Died in office (${CHN[ch]})`:tlo?`Term-limited out of the ${CHN[ch]}`:`Retired from the ${CHN[ch]}`);if(why)m.out.why=why;ret++;seatIn(M,i,w,s,ch);if(w.w.p!=m.p)t[w.w.p]++;if(w.from)up++;if(w.back)back++;
   if(dead)ev.push([`${m.nm} dies in office`,`${m.nm} (${m.p}), ${nn(Math.max(1,servedHere(m)),"year")} in the ${CHN[ch]}${lead?" and a party leader":""}, dies at ${ageOf(m)}. ${w.w.nm} (${w.w.p}) wins the vacant seat${w.from?`, moving up from the ${CHN[w.from.ch]}`:w.back?" in a comeback":""}.`]);else if(m.yrs>=(ch=="USH"&&m.st!==G.home?16:8)||lead)ev.push([lead?`${m.nm}, ${CHN[ch]} leader, steps aside`:m.yrs>=20?`${m.nm} ends a ${servedYrs(m,1)}-year career in the ${CHN[ch]}`:[`${m.nm} retires`,`${m.nm} will not seek re-election`,`${m.nm} retires from the ${CHN[ch]}`,`${m.nm} calls it a career after ${nn(Math.max(1,servedYrs(m,1)),"year")}`][Math.floor(hn(m.id,G.n.q)*4)],`${m.nm} (${m.p}), ${nn(Math.max(1,servedHere(m)),"year")} in the ${CHN[ch]}${lead?" and a party leader":""}, does not seek re-election. ${why?why+" ":""}${w.w.nm} (${w.w.p}) wins the open seat${w.from?`, moving up from the ${CHN[w.from.ch]}`:w.back?" in a comeback":""}.`]);continue}
  const c=challenger(m,ch,s.dl),x=vs({dl:s.dl,ci:d?m.ideo:c.w.ideo,oi:d?c.w.ideo:m.ideo,mood:mo,ps,iD:d,iR:!d,sD:d?m.cash:c.w.cash||30,sR:d?c.w.cash||30:m.cash,ex:[...(m.sc?[["Scandal",d?-3:3]]:[]),["Challenger quality",(d?-1:1)*((c.w.q||.5)-.5)*4],...(ownPts(m,ch)?[["Personal following",ownPts(m,ch)]]:[]),...nt]});
  const lost=d?x.sh<=50:x.sh>=50;m.sc=0;m.cash=20+rnd()*30;
  if(lost){retire(m,"defeated",`Lost the ${CHN[ch]} seat to ${c.w.nm}`);seatIn(M,i,c,s,ch);t[c.w.p]++;def++;if(c.back)back++;
   if(m.yrs>=8||lead||c.back)ev.push([c.back?`Comeback: ${c.w.nm} unseats ${m.nm}`:`${m.nm} loses the ${CHN[ch]} seat`,`${c.w.nm} (${c.w.p}) defeats ${m.nm} (${m.p}), ${servedMem(m)}${lead?" and party leader":""}${c.back?`; ${c.w.nm} had lost the seat earlier and ran again`:""}.`])}
  }
 IX=null;return{t,ev:ev.slice(0,3),ret,def,back,up}}
// ---- executives are people too
// ---- The Vice President: one computer-run person chosen with each President from the President's party. G.vp holds the person's id (optional: older saves lack it until the first quarter after loading,
// because loading never creates people). The person breaks Senate ties and takes over when a President leaves. There is no player role. Made on the story random stream, so other seeds stay stable.
const vpOf=()=>{const id=G.vp;return id!=null&&G.pool?G.pool[id]||null:null};
const vpName=()=>{const v=vpOf();return v?`Vice President ${v.nm} (${v.p})`:"The Vice President"};
function vpMake(pr,quiet){if(!pr||!G.sx||!G.sx.pid)return null;const old=vpOf();
 const m=sxRng(()=>{const x=Object.assign(sxPerson(0,pr.p,"US"),{now:"Vice President",hi:2,yrs:2+Math.floor(hs(G.sx.pid,7)*8),amb:.3,cmp:.55,vp:1});bornAt(x,45+Math.floor(hs(x.id,5)*18));lifeSet(x);x.ideo=cl(((pr.ideo||0)+x.ideo)/2,-1,1);return x});
 G.pool[m.id]=m;G.vp=m.id;chron(m,"Chosen as Vice President");
 if(old&&old!==pr&&old.id!==m.id){old.out={q:G.n.q,how:"left"};delete old.now;chron(old,"Left the vice presidency")}
 if(!quiet)alog("exec",`${m.nm} (${m.p}) is chosen Vice President.`,{w:1,ids:[m.id],lv:"F"});return m}
function vpEnsure(){if(G.prs&&!vpOf())vpMake(G.prs,true)}
// A computer-run President can die in office, with the same age hazard as members of Congress (about 1% a year at 70, scaled to a quarter), and the Vice President takes the oath and serves out the term.
// It never fires in an election year, never for the player, and never while a live presidential race names the President. The roll uses hn, never rnd(), so worlds in which nobody dies stay seed-identical.
function presExit(){const p=G.prs;if(!p||p.P||!p.id||Y0()%4===0||contested(p)||(G.camp&&!G.camp.dead&&G.camp.k==="pres"))return;const a=ageOf(p);if(a<50)return;const an=Math.min(.5,.0014*Math.exp(.088*(a-50))),q4=1-Math.pow(1-an,.25);if(!(hn(p.id,G.n.q+31)<q4))return;
 const v=vpOf(),w=v&&v.p===p.p&&v.id!=null?v:mkExec("President",p.p,h0().lean);w.hi=3;news(`President ${p.nm} dies`,`President ${p.nm} (${p.p}) died in office at ${a}. ${w.nm} (${w.p}), the Vice President, took the oath of office and will serve out the term.`,undefined,p);alog("exec",`President ${p.nm} dies in office at ${a}; ${w.nm} succeeds.`,{w:3,ids:[p.id,w.id],lv:"F"});setExec("pres",w,"died")}

// ---- The Lieutenant Governor: the home state's first in line. 45 states have one (Arizona's first, created by Proposition 131 in 2022, takes office in January 2027); Oregon and Wyoming pass the office to the Secretary of State and Maine, New Hampshire and West Virginia to the President of the Senate
// (all fifty constitutions, read 2026-12-28; links in docs/research/lieutenant-governors.md). One computer-run person is chosen with each governor, from the governor's party (in about half the states the two are elected separately; that is a documented simplification).
// G.lt holds the id (optional: older saves lack it until the first quarter after loading, because loading never creates people). Made on the story stream; the death roll uses hn, never rnd().
// Seventeen states elect the lieutenant governor on a separate ballot, so the two can belong to different parties (Ballotpedia, "Lieutenant Governor (state executive office)", and MultiState, "How Lieutenant Governors Are Selected", Dec 2025, both give the count of 17; the names come from the Connecticut OLR report 2015-R-0021, https://www.cga.ct.gov/2015/rpt/2015-R-0021.htm, which listed 18 including South Carolina, since moved to a joint ticket). In those states the successor is the lieutenant governor whatever the party.
// Game: about 7 in 100 separately elected lieutenant governors are of the other party (counted: 0 of the 17 in late 2026, 2 of 17 before the 2024 elections; see docs/research/legislative-procedure.md), drawn from hn(governor id), never rnd(). Everywhere else the lieutenant governor runs with the governor and shares the party.
const SEPLG=new Set(["AL","AR","CA","DE","GA","ID","LA","MS","MO","NV","NC","OK","RI","TX","VT","VA","WA"]),ltSep=st=>SEPLG.has(st||G.home),ltOther=g=>ltSep()&&(g.p==="D"||g.p==="R")&&hn((g.id||1)+Math.round(((g.ideo||0)+2)*1e4),53)<.07;
const LTNONE={OR:"Secretary of State",WY:"Secretary of State",ME:"President of the Senate",NH:"President of the Senate",WV:"President of the Senate"};
// How long the successor stays. Most states: to the end of the term. These ten call an election for the rest of it when the vacancy comes early enough
// (docs/research/lieutenant-governors.md has the clause, link and date for each). g = the next general election, t = quarters into the term, n = quarters in a term, q = quarter of the year (0-2).
const GVVAC={GA:()=>true,OR:()=>true,WY:()=>true,NJ:()=>true,                // the next general election (New Jersey also votes in odd years)
 ME:v=>v.g>v.y||v.q===0,                                                   // more than 90 days before the June primary, so in the election year only the first quarter counts
 NH:v=>v.t<v.n-4,WV:v=>v.t<v.n-4,                                          // before the last year of the term
 TN:v=>v.t<6,UT:v=>v.t<4,                                                  // the first eighteen months; the first year
 WA:v=>v.t<8&&v.g<v.y0+2};                                                 // a general election within two years of the start of the term
const GVACT=new Set(["NH","WV","WY"]);                                       // the constitution says the successor acts as governor rather than becoming governor
// The year of an early election for the rest of the term, or 0. Careers on the original calendar (no G.cal) keep the elections they were promised.
function gvEarly(st){if(!GVVAC[st]||!calOn())return 0;const y=Y0(),q=G.n.q%4;let r=y,l=y-1,g=q<3?y:y+1;while(!govRegC(st,r))r++;while(!govRegC(st,l))l--;while(g%2&&st!=="NJ")g++;
 return g<r&&GVVAC[st]({g,y,q,y0:l+1,t:(y-l-1)*4+q,n:(r-l)*4})?g:0}
// Called once at every change outside a regular election: sets the early election if the state's rule calls for one, and says in words how long the successor serves.
// The entry is removed once that election has been held (campElection); `died` is set when a governor dies in the very quarter of an early election, which still goes ahead.
function gvVacant(died){const st=G.home,g=died&&G.n.q%4===3&&govRest(st,Y0())?Y0():gvEarly(st),act=GVACT.has(st);if(g)G.gvx={st,yr:g};else delete G.gvx;
 return g?`will ${act?"act as":"serve as"} governor until voters choose someone in November ${g} for the rest of the term`:act?"will act as governor for the rest of the term":"will serve out the term"}
const ltTitle=st=>LTNONE[st||G.home]||"Lieutenant Governor", ltOf=()=>{const id=G.lt;return id!=null&&G.pool?G.pool[id]||null:null};
// The person is made on a stream of their own (G.lr) with ids from 80000 (G.ltn): the story stream and its id counter are left alone, so adding lieutenant governors does not change any other seed.
function ltPerson(dl,p){const keep=R,p0=G.pid;R=(G.lr!=null?G.lr:0x2f6e2b1)|0;try{const m=nmem(dl,p,undefined,undefined,(G.ltn||79999)+1);G.pid=p0;m.id=G.ltn=(G.ltn||79999)+1;G.lr=R;return m}finally{R=keep}}
function ltMake(g,quiet){if(!g)return null;const old=ltOf(),T=ltTitle();
 const oth=ltOther(g),lp=oth?(g.p==='D'?'R':'D'):g.p;const m=(()=>{const x=Object.assign(ltPerson(0,lp),{now:T,hi:2,yrs:2+Math.floor(hs(g.id||1,11)*8),amb:.4,cmp:.5,lt:1,gv:g.id||0});bornAt(x,42+Math.floor(hs(x.id,5)*20));lifeSet(x);if(!oth)x.ideo=cl(((g.ideo||0)+x.ideo)/2,-1,1);return x})();
 G.pool[m.id]=m;G.lt=m.id;chron(m,"Became "+T);
 if(old&&old.id!==m.id){old.out={q:G.n.q,how:"left"};delete old.now;chron(old,"Left the office of "+T)}
 if(!quiet)alog("exec",`${m.nm} (${m.p}) becomes ${T} of ${sn(G.home)}.`,{w:1,ids:[m.id],st:G.home});return m}
function ltEnsure(){const g=G.gov;if(!g)return;const l=ltOf();if(l&&LTNONE[G.home]&&l.now==="Lieutenant Governor")l.now=ltTitle();/* West Virginia had the wrong title before 2026-12-28 */if(l&&l.gv===(g.id||0))return;if(!l&&G.ltv!=null&&G.n.q-G.ltv<4)return;ltMake(g,true);G.ltv=null}
function govDies(g){const a=ageOf(g),l=ltOf(),w=l&&(l.p===g.p||ltSep())?l:mkExec("Governor",g.p,h0().lean),T=ltTitle();w.hi=Math.max(w.hi||0,2);const was=l===w,span=gvVacant(1);
 news(`Governor ${g.nm} dies`,`Governor ${g.nm} (${g.p}) of ${sn(G.home)} died in office at ${a}. ${w.nm} (${w.p}), the ${was?T+(w.p!==g.p?", elected separately and of the other party,":""):"new appointee"}, ${GVACT.has(G.home)?"takes over":"took the oath of office"} and ${span}.`,undefined,g);
 alog("exec",`Governor ${g.nm} dies in office at ${a}; ${w.nm} succeeds.`,{w:3,ids:[g.id,w.id],st:G.home});setExec("gov",w,"died");if(was){G.lt=null;G.ltv=G.n.q}return w}
function govExit(){const g=G.gov;if(!g||g.P||!g.id||contested(g)||(G.camp&&!G.camp.dead&&G.camp.k==="gov"))return;const a=ageOf(g);if(a<50)return;const an=Math.min(.5,.0014*Math.exp(.088*(a-50))),q4=1-Math.pow(1-an,.25);if(!(hn(g.id,G.n.q+37)<q4))return;govDies(g)}
// A governor who wins the presidency (or a seat in Congress, for the player) leaves the state to whoever is next in line, as at a death, and the state is told who it is and why.
function govRises(g,to="the presidency"){const span=gvVacant();const l=ltOf(),n=l&&(l.p===g.p||ltSep())?l:mkExec("Governor",g.p,h0().lean),T=ltTitle(),was=l===n,you=!!g.P;gzMark(g);n.hi=Math.max(n.hi||0,2);n.tm=1;n.gn=(n.gn||0)+1;if(!G.pool[n.id])G.pool[n.id]=n;enthrone(n,"Governor");chron(n,"Became governor");if(was){G.lt=null;G.ltv=G.n.q}G.gov=n;
 news(`${n.nm} becomes governor of ${sn(G.home)}`,`${you?"You leave":`Governor ${g.nm} (${g.p}) leaves`} the governor’s office for ${to}. ${n.nm} (${n.p}), the ${was?T+(n.p!==g.p?", elected separately and of the other party,":""):"new appointee"}, takes over and ${span}.`,undefined,n);
 alog("exec",`${n.nm} becomes governor of ${sn(G.home)} as ${g.nm} leaves for ${to}.`,{w:3,ids:[n.id,...(you?[]:[g.id])],st:G.home})}
function setExec(k,w,why){const old=k=="gov"?G.gov:G.prs,now=k=="gov"?"Governor":"President";if(k=="gov"&&w&&!w.P&&G.prs&&w!==G.gov&&(G.prs===w||G.prs.id===w.id)&&w.id)w=mkExec("Governor",w.p,h0().lean);/* the President cannot also be governor: the party fields someone else */
 if(old===w){if(!w.P){w.tm=(w.tm||1)+1;if(k=="pres")w.pt=presTerms(w)+1;if(k=="gov")w.gn=(w.gn||0)+1;chron(w,`Re-elected ${now.toLowerCase()}`)}return}
 if(k=="gov"&&old)gzMark(old);
 if(old&&!old.P){retire(old,w&&why?why:"defeated",`${now==="Governor"?"Governor":"President"} until ${Y0()}`)}
 if(w&&!w.P){w.tm=1;if(k=="pres")w.pt=presTerms(w)+1;if(k=="gov")w.gn=(w.gn||0)+1;enthrone(w,now);chron(w,`Became ${now.toLowerCase()}`)}
 alExec(k,w,old);if(k=="gov")G.gov=w;else{G.prs=w;if(w&&w!==old)vpMake(w,old&&old.P)}if(k=="pres"&&w&&G.gov===w)govRises(w);IX=null;
 // A player installed in an executive office answers to the state or the nation from that moment, exactly as a win at the
 // polls does (career.js applyContest). Without this a caller that sets G.off and then installs the player left a
 // governor reading their old legislative district until an election, and a save taken then did not load the same.
 if(w&&w===G.me&&(k==="gov"?G.off===1:G.off===2))refreshDist()}
// eligibility: constitutional age, executive term limits (two terms as governor in a row; two elected presidential terms for life), one executive office at a time
// Minimum ages by state, read in each state constitution and, for Idaho and Nevada legislators, Kansas governors and Massachusetts, in statute or the state's candidate guide (docs/research/candidacy.md, 2026-12-28). A state that only asks for a qualified voter is 18; Vermont sets no age for governor, and the game uses 18.
const GOVAGE={AZ:25,CA:18,IL:25,KS:25,LA:25,MA:18,MN:25,MT:25,NV:25,OH:18,OK:31,RI:18,SD:21,VT:18,WA:18,WI:18};
const LEGAGE=Object.fromEntries("AZ:25,25 CA:18,18 CO:25,25 CT:18,18 DE:24,27 FL:21,21 HI:18,18 ID:21,21 IL:21,21 KS:18,18 KY:24,30 LA:18,18 MA:18,18 MI:21,21 MN:21,21 MO:24,30 MT:18,18 NE:21,21 NV:21,21 NH:18,30 NJ:21,30 NY:18,18 ND:18,18 OH:18,18 OR:21,21 RI:18,18 SD:21,21 TN:21,30 TX:21,26 UT:25,25 VT:18,18 VA:21,21 WA:18,18 WV:18,25 WI:18,18".split(" ").map(x=>{const[a,b]=x.split(":");return[a,b.split(",").map(Number)]}));
// lower house, then state senate; the states not listed all use 21 and 25
const legAge=(k,st)=>(LEGAGE[st]||[21,25])[k==="ss"?1:0];
// State legislative term limits in force (years in a chamber: [lower, upper]). Every number and rule below was checked in the constitution or statute of its state, opened 2026-12-28
// (docs/research/term-limits.md). Nebraska has one chamber (game: lower chamber).
const TLIM={AZ:[8,8],AR:[12,12],CA:[12,12],CO:[8,8],FL:[8,8],LA:[12,12],ME:[8,8],MI:[12,12],MO:[8,8],MT:[8,8],NE:[8,8],NV:[12,12],ND:[8,8],OH:[8,8],OK:[12,12],SD:[8,8]};
// How a limit is counted and when it lifts (docs/research/term-limits.md). TLBACK: years out before a former member may return, in the states that limit consecutive service. Ohio, Arkansas, Colorado and
// Nebraska say four; Arizona and Louisiana say one full term; Montana counts any sixteen years; Florida, Maine and South Dakota name no wait and get one term (a simplification). A state that is not
// listed has a lifetime limit. TLBOTH: one total across both chambers, so moving to the other chamber does not start a new count. TLFULL: a term that would take the member past the limit is barred
// too; elsewhere someone below the limit when a term begins may finish it. TLRUN: any break restarts a count that has not reached the limit (Arkansas counts consecutive years).
const TLBACK={OH:4,AR:4,CO:4,NE:4,MT:8,LA:4,AZ:2,FL:2,ME:2,SD:2},TLBOTH=new Set(["AR","CA","MI","OK"]),TLFULL=new Set(["CA","MI","OK","ND","MO"]),TLRUN=new Set(["AR"]);
// n years served when a term in chamber ch begins: does the limit bar that term?
const tlHit=(n,lim,ch)=>n>=lim-.01||TLFULL.has(G.home)&&n+tlLen(G.home,ch)>lim+.01;
const tlimOf=(st,ch)=>(TLIM[st]||[])[ch=="SH"?0:ch=="SS"?1:2]||0;
// Other politicians follow the same limit as the player (tlState). A term counts to its end in January, so an election in year y counts the term that is ending. A member's stretch runs from the year
// they won the seat (m.mv); one who was already in office when the career began has only their years served (m.yrs, which servTick
// raises at the end of every year, before the election), so only the years still to come before election y are added.
// m.tly={chamber:{y,e}} is what they had served, and the election at which they left, the last time they gave up a state seat (optional field; written by tlLeave, home state only).
const tlLen=(st,ch)=>ch=="SH"?(CAL_LOW4[st]?4:2):CAL_UP2.includes(st)?2:4;
const tlHere=(m,ch,y)=>m.mv!=null?Math.max(0,y-m.mv):(m.yrs||0)+Math.max(0,y-2026-Math.floor((G.n.q+1)/4));
const tlPast=(m,ch,y)=>{const back=TLBACK[G.home]||0;let n=0;for(const c of TLBOTH.has(G.home)?["SH","SS"]:[ch]){const t=(m.tly||{})[c];if(t&&(!back||y-t.e<back)&&(!TLRUN.has(G.home)||m.mv===t.e||t.y>=tlimOf(G.home,c)))n+=t.y}return n};
const tlYears=(m,ch,y=Y0())=>tlHere(m,ch,y)+tlPast(m,ch,y);
// A member seated before the career began has a round number of years that need not match whole terms, so the test for a term that would pass the limit waits for members elected in the game;
// they leave at the limit itself. Without this a third of North Dakota's legislature left at one election.
const tlOut=(m,ch,y=Y0())=>{const lim=tlimOf(G.home,ch);if(!lim||m.P)return false;const n=tlYears(m,ch,y);return m.mv==null?n>=lim-.01:tlHit(n,lim,ch)};
function tlLeave(m,ch){if(!m||m.P||ch!="SH"&&ch!="SS"||!tlimOf(G.home,ch))return;const y=Y0(),t=(m.tly||{})[ch],back=TLBACK[G.home]||0;(m.tly=m.tly||{})[ch]={y:tlHere(m,ch,y)+(t&&(!back||y-t.e<back)&&!TLRUN.has(G.home)?t.y:0),e:y}}
// Someone outside chamber ch who has already used up its limit (one total for both chambers where the state counts them together).
const tlBar=(m,ch,y=Y0())=>{const lim=tlimOf(G.home,ch);if(!lim||m.P)return false;const c=chOf(m);return tlHit(tlPast(m,ch,y)+(TLBOTH.has(G.home)&&(c=="SH"||c=="SS")&&c!=ch?tlHere(m,c,y):0),lim,ch)};
const MINAGE={get seat(){return legAge("seat",typeof G!=="undefined"&&G&&G.home)},get ss(){return legAge("ss",typeof G!=="undefined"&&G&&G.home)},ush:25,uss:30,get gov(){return GOVAGE[typeof G!=="undefined"&&G&&G.home]||30},pres:35},plAge=()=>ageOf({...G.me,yrs:G.yrs});
// Governors' terms (Ballotpedia, "States with gubernatorial term limits", read 2026-12-04): thirteen states set no limit; the others limit consecutive terms, which the game
// simplifies to two in a row everywhere (docs/research/candidacy.md). The same rule applies to the player and to every NPC governor.
const GVNL=new Set(["CT","ID","IL","IA","MA","MN","NH","NY","TX","UT","VT","WA","WI"]),
 GVLIFE=new Set(["AR","CA","DE","LA","MI","MS","MO","NV","ND","OK"]), // two terms in a lifetime (each constitution, docs/research/term-limits.md; Louisiana since the vote of November 3, 2026 on Amendment 4)
 // terms a governor may serve in a row: none in 13 states; Virginia bars succeeding oneself; everywhere else two.
 // Indiana and Oregon constitutions: no more than eight years in any twelve (two terms, then one term out); Montana (constitution, CI-64) and Wyoming (statute): eight in sixteen (two terms, then two out); Kentucky: out for the next term. GVGAP = years out after a second consecutive term.
 GVGAP={IN:4,OR:4,KY:4,TN:4,NE:4,MT:8,WY:8},
 govCap=st=>GVNL.has(st)?99:st=="VA"?1:2,govLife=st=>GVLIFE.has(st),
 // An ex-governor who left after a second consecutive term waits out the gap (m.gz is set whenever a governor leaves office). The states count from the end of the old term to the start of the new one,
 // January to January, so the wait is measured to the next race for governor, never to the day of filing: counted in quarters it read "one more year" through the whole filing season of the very race
 // the law opens again (docs/research/candidacy.md). govGapYr = the first race open to that person, 0 when the next one already is.
 govGapYr=(m,st)=>{const g=GVGAP[st];if(!g||!m||!m.gz||(m.gz.tm||1)<govCap(st)||m.gz.st!=st)return 0;const left=2027+Math.floor(m.gz.q/4);let y=Y0();while(!govUpC(st,y))y++;if(y-left>=g)return 0;while(y-left<g||!govUpC(st,y))y++;return y},
 govGapLeft=(m,st)=>{const y=govGapYr(m,st);return y?y-Y0():0},
 gzMark=m=>{if(m)m.gz={q:G.n.q,tm:m.tm||1,st:G.home}},
 // has this person already used up the governorship in this state? A sitting governor is barred at the consecutive cap; in a lifetime-limit state anyone who has won twice is barred for good.
 govBar=(m,st)=>{const n=govCap(st);if(n>=99)return false;if(m.now=="Governor"&&(m.tm||1)>=n)return true;if(govLife(st)&&(m.gn||0)>=2)return true;return false};
function eligible(m,k,hd){if(!m)return false;if(m.P||m===G.me)return !eligP(k);if(m.jlv)return false;/* judges and justices do not run for office: a sitting justice cannot also hold a legislative or executive seat */const age=ageOf(m);if(age<MINAGE[k]&&MDCH[chOf(m)]!==k&&!(k==="gov"&&m===G.gov))return false;/* a member already seated keeps the seat */if(m.out&&m.out.how=="died"||(age>COMEBACK_AGE&&!m.now&&!chOf(m)))return false;
 if(k=="ss"&&chOf(m)!="SS"&&tlBar(m,"SS"))return false;
 if(k=="pres"){if(presTerms(m)>=2||(m===G.prs&&(m.tm||1)>=2))return false}
 if(k=="gov"){if(m===G.prs)return false;if(m===G.gov&&(m.tm||1)>=govCap(G.home))return false;if(m.now=="Governor"&&m!==G.gov)return false;if(/^Governor of /.test(m.now||""))return false;/* the sitting governor of another state cannot also run for this one */if(govLife(G.home)&&(m.gn||0)>=2)return false;if(govGapLeft(m,G.home))return false}
 return true}
const yNow=()=>Y0()+(G.n.q%4)/4;
// The player's position against the limit of chamber ch for a term won in the election of year y: years served when that term would begin (the January after the election, not election day),
// and, once barred, whether the bar is for life or the first year in which the state lets them back. G.me.tls = {office:{y,l}} is the current unbroken stretch in each state chamber and the
// quarter it was last served (optional field; tlGuess works it out for a career saved before it existed). Pure.
// A term runs to its end in January, but the clock counts a quarter when it is played: the quarter in which a career opens in the State House, or in which a special election seats the player, is never
// ticked. Without it eight full years read as 7.75 and the wait after the limit never began. tlOpen adds it for a career that opened in the House; tlServe adds it for every new stretch.
const tlOpen=o=>o===0&&!G.me.cit&&(G.me.hy||{})[0]?.25:0,tlLeft=y=>Math.max(0,y-2026-(G.n.q+1)/4); // tlLeft: from the end of this quarter to the January after the election of year y
const tlOffs=ch=>TLBOTH.has(G.home)?[0,3]:[ch=="SS"?3:0];
// What G.me.tls would hold for an older career: total years by office (G.me.hy), the present run in office and the last quarter in office (G.me.sv). Pure. extra = a quarter just served, not yet in sv.
function tlGuess(extra=0){const hy=G.me.hy||{},sv=G.me.sv||{},run=sv.run!=null?sv.run/4+extra:99,back=TLBACK[G.home]||0,t={};
 for(const o of[0,3]){if(!hy[o])continue;const here=G.off==o;t[o]={y:back&&here?Math.min(hy[o]+tlOpen(o),run+(run>=hy[o]?tlOpen(o):0)):hy[o]+tlOpen(o),l:here?G.n.q:G.off<0&&sv.lq!=null?sv.lq-1:G.n.q-(sv.run||0)-1}}return t}
// A race already filed for in a career saved before the count was corrected (an Ohio representative could file for a fifth term) goes ahead: the filing was accepted under the rule the player was shown.
// G.me.tlg remembers it as chamber and year; the term it wins is the last one.
const tlFiled=(ch,y)=>{if(G.me.tlg)return G.me.tlg===ch+y;const C=G.camp;return !G.me.tls&&!!C&&!!C.fl&&!C.dead&&!C.out&&C.yr===y&&tlKey(C.k)===ch&&(G.off==(ch=="SS"?3:0))};
function tlState(ch,y=NEXTY()){const lim=tlimOf(G.home,ch);if(!lim)return null;const me=G.me,offs=tlOffs(ch),back=TLBACK[G.home]||0,here=offs.includes(G.off),st=me.tls||tlGuess(),
  last=Math.max(...offs.map(o=>st[o]?st[o].l:-1e9)),free=back&&!here&&last>-1e9?2027+(last+1)/4+back:null; // l is the last quarter served; the seat is empty from the quarter after it
 // Just seated after a long enough break (the quarter of the election night, before tlServe has counted a quarter of the new term): the years of the earlier stretch no longer count.
 const sum=offs.reduce((a,o)=>a+(st[o]?st[o].y:0),0),now=here&&me.tls&&G.n.q-last>1&&(back&&G.n.q+1-last>back*4||TLRUN.has(G.home)&&sum<lim-.01)?0:sum;let n=now;if(here)n+=tlLeft(y);
 if(free!=null&&(y+1>=free-.01||TLRUN.has(G.home)&&now<lim-.01))n=0;
 const over=tlHit(n,lim,ch);return{lim,yrs:n,now,over,bar:over&&!tlFiled(ch,y),life:!back,free:over&&free!=null?Math.ceil(free-1.01):null,both:TLBOTH.has(G.home)}}
// one quarter in office (sim.js tick): a stretch restarts after a break long enough to lift the limit
function tlServe(){if(G.off!=0&&G.off!=3||!tlimOf(G.home,G.off==0?"SH":"SS"))return;const me=G.me,ch=G.off==0?"SH":"SS",back=TLBACK[G.home]||0;
 if(!me.tls){const C=G.camp,filed=C&&tlFiled(ch,C.yr),g=me.tls=tlGuess(.25);if(filed&&tlState(ch,C.yr).over)me.tlg=ch+C.yr;if(me.tlg||g[G.off]&&g[G.off].y>tlimOf(G.home,ch))me.tlo=1;if(g[G.off])return}
 const t=me.tls,s=t[G.off],add=.25+((!s||G.n.q-s.l>1)&&(G.n.q-1)%4!=3?.25:0);
 if(!s)t[G.off]={y:add,l:G.n.q};
 else{const all=tlOffs(ch).map(o=>t[o]).filter(Boolean),last=Math.max(...all.map(x=>x.l));if(back&&(G.n.q-last>back*4||TLRUN.has(G.home)&&G.n.q-last>1&&all.reduce((a,x)=>a+x.y,0)<tlimOf(G.home,ch)-.01))for(const x of all)x.y=0;s.y+=add;s.l=G.n.q}}
const tlKey=k=>k=="ss"||k=="seat"&&G.off==3?"SS":k=="seat"&&(G.off<=2)?"SH":"";
// True when waiting cannot lift the bar: a term limit reached, the Twenty-Second Amendment, a lifetime governor limit. Rules, not message text.
function eligPerm(k){const me=G.me;if(tooYoung(k))return false;
 const own=tlKey(k),T=own?tlState(own):null;
 if(T&&T.bar&&(T.life||G.off==(own=="SS"?3:0)))return true;
 if(k=="pres"&&(presTerms(me)>=2||(G.off==2&&(me.tm||1)>=2)))return true;
 if(k=="gov"&&govLife(G.home)&&((me.gn||0)>=2||(G.off==1&&(me.tm||1)>=govCap(G.home))))return true;
 return false}
// Someone already in the office is old enough for it: a career begun before the state ages were corrected is not put out of its own seat.
// The player's own minimum. A career begun before the state ages were corrected (G.cal below 3) keeps the game's earlier age wherever the law asks for more, so nobody is barred mid-career
// from a race that was open to them the day before; where the law asks for less, the law counts at once.
const AGEOLD={seat:21,ss:25},plMin=k=>typeof G!=="undefined"&&G&&G.me&&!(G.cal>=3)&&AGEOLD[k]?Math.min(AGEOLD[k],MINAGE[k]):MINAGE[k];
// The House and the Senate ask for the age on the day the member is sworn in, in the January after the election, not on the day of filing or of the vote (docs/research/candidacy.md).
const agIn=k=>k=="ush"||k=="uss",ageAt=(k,yr=NEXTY())=>plAge()+(agIn(k)?yr+1-careerYear():0);
const tooYoung=k=>ageAt(k)<plMin(k)&&{seat:0,gov:1,pres:2,ss:3,ush:4,uss:5}[k]!==G.off;
function eligP(k){const me=G.me;if(tooYoung(k))return agIn(k)?`you must be ${plMin(k)} by the time you would be sworn in (January ${NEXTY()+1}) to run for ${kn(k)}`:`you must be ${plMin(k)} to run for ${kn(k)}`;
 {const own=tlKey(k),T=own?tlState(own):null;
  if(T&&T.bar)return`${sn(G.home)} limits ${T.both?"state legislators":own=="SH"&&G.home!="NE"?"state representatives":"state senators"} to ${T.lim} years in office${T.both?`${T.life?"":" in a row"}, counting both chambers together`:T.life?" in a lifetime":G.home=="MT"?" in any sixteen years":" in a row"}, and ${T.yrs<T.lim-.01?`another ${tlLen(G.home,own)==2?"two":"four"}-year term would take you past that`:tlOffs(own).includes(G.off)?T.now>=T.lim-.01?"you have already served that long":"you will have served that long when this term ends":T.free?`you have served that long. You may run for the seat again in ${T.free}`:"you have served that long"}`}
 if(k=="pres"&&presTerms(me)>=2)return"the Twenty-Second Amendment bars a third presidential term";
 if(k=="pres"&&G.off==2&&(me.tm||1)>=2)return"you have served two terms as President";
 if(k=="gov"&&G.off==1&&(me.tm||1)>=govCap(G.home))return govCap(G.home)==1?"Virginia does not let a governor succeed themself":`your state limits governors to ${govLife(G.home)?"two terms":"two consecutive terms"}`;
 if(k=="gov"&&govLife(G.home)&&(me.gn||0)>=2)return"your state limits governors to two terms in a lifetime";
 if(k=="gov"&&G.off!=1&&govGapLeft(me,G.home))return`${sn(G.home)} makes a governor wait after two terms in a row. You may run for governor again in ${govGapYr(me,G.home)}`
 if(k=="gov"&&G.off==2)return"a sitting President cannot also be governor";return""}
function hopeScore(m){return m.amb*(1+m.yrs/10)+(m.hi||0)*.4+(m.cash||30)/120-(m.sc?.6:0)}
function hopefuls(k,p,n,generate=true){const out=[],add=x=>{if(x&&!x.P&&x.p==p&&x.aff!='I'&&!out.includes(x)&&!(k=="gov"&&(x.hi||0)>=3)/* no former President has ever become a governor (docs/research/npc-character.md) */&&!(k=="gov"&&x.st&&x.st!==G.home)/* states ask years of residence of a governor, seven in Pennsylvania (docs/research/residency.md) */&&eligible(x,k))out.push(x)};
 if(k=="gov"){[...G.leg,...G.sen,...G.USH.filter(m=>m.st==G.home),...G.USS.filter(m=>m.st==G.home)].forEach(m=>{if(m.yrs>=3&&mdWants(m,"gov"))add(m)})}
 else{G.USS.forEach(m=>{if(m.yrs>=4&&mdWants(m,k))add(m)});add(G.gov)}
 Object.values(pool()).forEach(m=>{if(m.p==p&&m.amb>.5&&(k=="pres"?(m.hi||0)>=2:(m.hi||0)>=1||m.yrs>=3)&&!(m.out&&m.out.q>=G.n.q-1))add(m)});
 if(k=="gov"&&out.some(m=>m===G.gov)&&(G.gov.tm||1)>=govCap(G.home))out.splice(out.indexOf(G.gov),1);
 out.sort((a,b)=>hopeScore(b)-hopeScore(a)||a.id-b.id);const l=out.slice(0,n);
 while(generate&&l.length<2){const o=Object.assign(nmem(k=="gov"?G.S[G.home].lean:0,p),{yrs:3+Math.floor(rnd()*8),hi:k=="pres"?2:0,amb:.6+rnd()*.35,out:{q:G.n.q-8,how:"outsider"},lv:"USS",st:k=="pres"?pick(Object.keys(G.S).filter(s=>s!=G.home)):undefined,q:.4+rnd()*.5});
  o.job=k=="pres"?pick(["governor of "+(o.st||"Texas"),"senator from "+(o.st||"Ohio"),"former cabinet secretary","billionaire businessperson","big-city mayor"]):pick(["mayor of "+pick([TOWN(),TOWN()]),"county executive","business owner","state attorney"]);pool()[o.id]=o;l.push(o)}
 return l}
function campInit(){G.pool=G.pool||{};G.hq=G.hq||{mgr:0,pol:0,fld:0,com:0};G.cid=G.cid||0;cbcReset();
 for(const k of["gov","prs"]){const e=G[k];if(e&&!e.P&&!e.id){const n=Object.assign(nmem(0,e.p),{nm:nmFace(e.nm,G.pid-1,k=="gov"?G.home:"US"),ideo:e.ideo,int:e.int,now:k=="gov"?"Governor":"President",yrs:2+Math.floor(rnd()*6),tm:1,amb:.55+rnd()*.4,hi:k=="gov"?2:3});G.pool[n.id]=n;G[k]=n}else if(e&&e.id&&!e.P){if(G.pool[e.id])G[k]=G.pool[e.id];else G.pool[e.id]=e}}
 G.me.eff=G.me.eff||{};G.me.acc=G.me.acc||[];IX=null;const f=x=>x?(x.id===0?G.me:who(x.id)||x):x,rb=C=>{C.seat=f(C.seat);for(const p of['D','R'])C.hop[p]=C.hop[p].map(f);C.nom.D=f(C.nom.D);C.nom.R=f(C.nom.R);C.ind=f(C.ind);if(C.ind&&C.cs&&!C.dead&&!C.res&&!C.cs[C.ind.id])restoreIndependentStock(C)};
 if(G.camp){
  const C=G.camp;rb(C);
  if(C.cs&&!C.dead&&!C.res&&C.ph==="prim"){
   const rival=G.me.crew?.riv;
   for(const m of C.hop[G.me.p]||[]){
    const star=G.me.rs?.[m.id];
    if((star?.out==="rival"&&star.yr===C.yr)||(rival?.m?.id===m.id&&rival.run===C.yr))initLateStock(C,m)
   }
  }
 }
 if(G.cst)for(const k in G.cst)rb(G.cst[k]);const r=G.me.crew&&G.me.crew.riv;if(r&&r.m)r.m=f(r.m)}

// ---- independents keep their own identity (aff "I", their own label); only their legislative caucus follows a party
function caucus(w,C){const sup=Math.abs(w.ideo)<.15?(G.n.pp||"D"):w.ideo<0?"D":"R";w.aff="I";w.ind=1;w.cau=sup;w.p=sup;if(!w.pl)w.pl=C&&C.indN||"Independent";chron(w,`Won as an independent and caucuses with the ${PN(sup)}s`);
 // Joining a caucus is not a personal interaction with the player.
 IX=null}
