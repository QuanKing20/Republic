"use strict";
// ============================================================================================================
// Milestone 14: the criminal-justice system, one per state (s.jx). Loaded after fiscal.js; stepS calls jxPre/jxStep.
//   offender pool -> offences (violent / property / drug, per 100k) -> police clearance -> arrests -> courts (capacity, backlog,
//   conviction rate) -> sentencing (prison share, length) -> prison population vs beds -> releases and recidivism -> the pool.
//   Prevention, rehabilitation, police numbers, sentencing law, drug policy and prison construction each act on a different link,
//   so they differ in speed and in side effects. Outputs feed the state ledger (costs), the economy (victimisation losses, investment),
//   politics (mood) and the record (court-ordered releases, crime waves).
// REAL BASELINE (rounded U.S. approximations, starting conditions only): ~2.3 officers per 1,000 residents, ~3.1 people incarcerated per
//   1,000, violent / property offence rates of ~390 / ~2,100 per 100k, ~46% of violent offences cleared, 3-year re-arrest near 55%.
// SIMULATION ASSUMPTIONS (fictional behaviour tuned for plausibility, documented in DEVELOPMENT.md): police elasticity -0.30, prevention
//   elasticity -0.07 (slow), incapacitation -0.12 tanh, rehabilitation cuts recidivism by at most about a third, overcrowding raises it,
//   long sentences are mildly criminogenic. Dollars are model dollars on this game's state budget (justice ~ 70% of "other spending").
// ============================================================================================================
const JK={v:{n:"violent crime",o:390,len:3.0,cl:.50,pr:.55},p:{n:"property crime",o:2100,len:1.2,cl:.18,pr:.22},d:{n:"drug offences",o:600,len:1.0,cl:.60,pr:.15}},JCR=.65,JPO=2.3,JSH={p:.38,c:.17,k:.32,r:.06,v:.07},JCN=["v","p","d"];
const jsm=s=>.78+((s.id.charCodeAt(0)*7+s.id.charCodeAt(1)*13)%50)/100,jsum=o=>JCN.reduce((a,c)=>a+o[c],0),jpp=s=>s.pop*10; // jpp: population in units of 100,000
// helpers for NPC bills and state agendas: a number scaled to this state's own starting budgets, and how pressing crime and crowding are
const JLAW_=["jus","prison","sent","mand","decrim","divert"],jb=(s,k,f)=>+(((s.jx||jxInit(s)).b0[k])*f).toFixed(1),jxRise=s=>{const J=s.jx;return J&&J.V0?cl((J.O.v/J.V0-1)*6,0,1.2):0},jxCrowdN=s=>{const J=s.jx;return J&&J.cap?cl(jsum(J.inm)/J.cap-.9,0,1):0};
function jxInit(s){const J0=.7*s.oth,m=jsm(s),pp=jpp(s),J={b0:{p:JSH.p*J0,c:JSH.c*J0,r:JSH.r*J0,v:JSH.v*J0},k0:JSH.k*J0,m,pov0:s.pov,u0:s.u,h0:s.h,po:JPO,off:6,O:{},A:{},clr:{},inm:{},bl:0,pend:0,cr:JCR,oc:.96,rr0:.55,rr:.55,pf:1,dc:0,vc:0,ho:[],ord:0,over:0,rel:0,adm:0,len:1,div:0,q0:G.n.q};
 for(const c of JCN){J.O[c]=JK[c].o*m;J.clr[c]=JK[c].cl;J.A[c]=J.O[c]*J.clr[c]*pp;J.inm[c]=J.A[c]*JCR*JK[c].pr*JK[c].len}
 J.inm0=jsum(J.inm);J.cap=J.inm0/.96;J.cap0=J.cap;J.cpi0=J.k0*s.pop*1e6/J.inm0;J.co=J.b0.p*1000/JPO;J.A0=jsum(J.A);J.pp0=pp;J.V0=J.O.v;J.P0=J.O.p;J.vc0=J.O.v*15000/1e5+J.O.p*2500/1e5;J.vc=J.vc0;
 J.b={...J.b0};J.pf=1;s.jx=J;return J}
// model dollars per person for a policy "unit": an officer, a bed
const jxOfficer=s=>(s.jx||jxInit(s)).co,jxBed=s=>4*(s.jx||jxInit(s)).cpi0;
const jxX=X=>X.jx||(X.jx={b:{p:0,c:0,r:0,v:0},sen:{v:1,p:1,d:1},mand:{v:0,p:0,d:0},div:{v:0,p:0,d:0},dec:0,beds:0});
// Called before the economy runs: crime and fear of crime already in the system weigh on investment and household budgets.
function jxPre(s,X){const J=s.jx||jxInit(s);X.inv+=cl(.05*(J.pf-1),-.03,.05);X.co=(X.co||0)-.5*(J.vc-J.vc0)}
function jxStep(s,n){const J=s.jx||jxInit(s),X=(s.px&&s.px.jx)||jxX({}),pp=jpp(s),real=G&&G.S&&G.S[s.id]===s,q=.25;
 const b={};for(const k of["p","c","r","v"])b[k]=Math.max(.1*J.b0[k],J.b0[k]+X.b[k]);J.b=b;
 // police: hiring and attrition take years
 J.po+=.12*(JPO*b.p/J.b0.p-J.po);const poR=J.po/JPO;
 // structural pressure on offending: poverty, joblessness, housing stress (relative to this state's own starting point)
 const pv=Math.pow(s.pov/J.pov0,.55),ue=Math.pow(Math.max(.5,s.u)/J.u0,.3),hs=Math.pow(s.h/J.h0,.1),inmT=jsum(J.inm),inmR=inmT/J.inm0;
 // recidivism: rehabilitation per inmate, overcrowding, sentence length, joblessness, diversion
 const rf=(b.r/J.b0.r)/Math.max(.5,inmR*pp/J.pp0),lenW=JCN.reduce((a,c)=>a+J.inm[c]*X.sen[c]*(1+.15*X.mand[c]),0)/Math.max(1,inmT);
 let rr=J.rr0*(rf>=1?1-.32*(1-Math.exp(-1.6*(rf-1))):1+.12*(1-rf));rr*=(1+.25*Math.max(0,J.oc-1))*(1+.03*(s.u-J.u0))*(1+.06*Math.max(0,lenW-1))*(1-.2*J.div);J.rr=cl(rr,.2,.9);
 // the pool of active offenders (per 1,000) moves slowly toward what structure, prevention, incapacitation and recidivism imply
 const tgt=6*pv*ue*hs*Math.pow(b.v/J.b0.v,-.07)*(1+.55*(J.rr/J.rr0-1)*.45)*(1-.12*Math.tanh(inmR*pp/J.pp0-1));J.off+=.06*(tgt-J.off);
 const pool=Math.pow(J.off/6,.9),crimeIdx=.6*J.O.v/J.V0+.4*J.O.p/J.P0;
 // clearance depends on detectives' workload; offences on pool, police presence and certainty of being caught
 const cw=Math.min(1.4,Math.max(.6,Math.pow(poR/Math.max(.5,crimeIdx),.45))),cert=Math.pow(cw,-.25);
 const T={v:J.m*390*pool*pv*Math.pow(ue,.8)*Math.pow(poR,-.3)*cert,p:J.m*2100*pool*Math.pow(ue,1.5)*Math.pow(pv,.5)*hs*Math.pow(poR,-.35)*cert,
  d:J.m*600*Math.pow(pv,.6)*Math.pow(b.r/J.b0.r,-.1)*(1-.7*X.dec)*Math.pow(poR,.5)};
 for(const c of JCN){J.O[c]+=.35*(T[c]-J.O[c]);J.clr[c]=JK[c].cl*(c=="d"?Math.pow(poR,.3):cw)}
 // courts: capacity follows the courts budget; arrests that cannot be processed become backlog, and delay lowers convictions
 let ar=0;const A={};for(const c of JCN){A[c]=J.O[c]*J.clr[c]*pp;ar+=A[c]}J.A=A;
 const capC=J.A0*1.04*(pp/J.pp0)*(b.c/J.b0.c),proc=Math.min(J.pend+ar*q,capC*q);J.pend=Math.max(0,J.pend+ar*q-proc);J.bl=J.pend/Math.max(1,capC);J.cr=JCR*(1-.35*Math.min(1,J.bl/.5));
 // sentencing, admissions, releases
 let adm=0,rel=0,dvc=0;J.ho=J.ho||[];
 for(const c of JCN){const sh=cl(JK[c].pr*(1+.22*X.mand[c])*(1-X.div[c])*(c=="d"?1-.85*X.dec:1),0,.95),len=Math.max(.2,JK[c].len*X.sen[c]*(1+.15*X.mand[c])),a=A[c]*J.cr*sh,out=J.inm[c]/len*(1+2.2*Math.max(0,J.oc-1.05));
  J.inm[c]=Math.max(0,J.inm[c]+q*(a-out));adm+=a;rel+=out;dvc+=A[c]*J.cr*JK[c].pr*X.div[c]}
 J.adm=adm;J.rel=rel;J.div=cl(dvc/Math.max(1,A.v*0+jsum(A)*J.cr*.25),0,1);J.len=lenW;
 const inm=jsum(J.inm);J.oc=inm/Math.max(1,J.cap);
 // court-ordered release when prisons stay far beyond capacity
 J.over=J.oc>1.4?(J.over||0)+1:0;
 if(J.over>=6){const f=.18;for(const c of JCN)J.inm[c]*=1-f;J.over=0;J.ord=G.n.q;if(real){const t=`A federal judge orders ${sn(s.id)} to cut its prison population`;news(t,`Prisons held ${Math.round(J.oc*100)}% of capacity for a year and a half. Roughly ${Math.round(inm*f).toLocaleString("en-US")} prisoners are released early under supervision.`);alog("crisis",`${sn(s.id)}: a court orders early release of about ${Math.round(inm*f).toLocaleString("en-US")} prisoners from overcrowded prisons.`,{w:2,st:s.id})}}
 // costs: prisons cost money per inmate (less when crowded), diversion costs a quarter of that
 const cpi=J.cpi0*(1-.2*Math.min(1,Math.max(0,J.oc-1))),corr=jsum(J.inm)*cpi/(s.pop*1e6),dv=dvc*.25*J.cpi0/(s.pop*1e6);J.dc=corr+dv-J.k0+(X.dec?0:0);J.corr=corr;
 // outcomes: victimisation losses, perceived crime (lags the real thing), mood
 J.vc=J.O.v*15000/1e5+J.O.p*2500/1e5;const idx=.6*J.O.v/J.V0+.4*J.O.p/J.P0;J.pf+=.15*(idx-J.pf);J.sf=100/J.pf;
 s.mood=cl(s.mood-.5*(J.pf-1),-3,3);
 J.h=J.h||[];J.h.push([Math.round(J.O.v),Math.round(J.O.p),Math.round(J.O.d),Math.round(inm),+J.oc.toFixed(2),+J.rr.toFixed(2),+J.po.toFixed(2),+J.bl.toFixed(2)]);if(J.h.length>60)J.h.shift();
 // crime waves and falls become news for the home state only
 if(real&&s.id==G.home&&G.n.q%4==0&&J.h.length>=9){const a=J.h[J.h.length-9],d=(J.O.v-a[0])/a[0];if(Math.abs(d)>.12&&(!J.wv||G.n.q-J.wv>=12)){J.wv=G.n.q;const t=d>0?`Violent crime in ${sn(s.id)} is up ${Math.round(d*100)}% in two years`:`Violent crime in ${sn(s.id)} is down ${Math.round(-d*100)}% in two years`;news(t,jxWhy(s));alog("state",`${t}.`,{w:2,st:s.id})}}
 return J}
// the "why", always from the live numbers
function jxWhy(s){const J=s.jx;if(!J)return"";const po=J.po/JPO,bits=[];
 bits.push(`${f1(J.po)} officers per 1,000 residents (${po>=1?"+":""}${Math.round((po-1)*100)}% vs. the start) clear ${Math.round(J.clr.v*100)}% of violent offences`);
 bits.push(`${Math.round(J.rr*100)}% of released prisoners are re-arrested within three years (rehabilitation funding per inmate ${f2((J.b.r/J.b0.r)/Math.max(.5,jsum(J.inm)/J.inm0*jpp(s)/J.pp0))}× the starting level${J.oc>1.05?`, prisons ${Math.round(J.oc*100)}% full`:""})`);
 bits.push(J.bl>.15?`courts carry a backlog of ${f1(J.bl*12)} months, so ${Math.round((1-J.cr/JCR)*100)}% fewer cases end in conviction`:`courts keep up with arrests`);
 bits.push(`poverty ${f1(s.pov)}% and unemployment ${f1(s.u)}% set the pressure on offending`);return bits.join("; ")+"."}
function jxBrief(s){const J=s.jx;if(!J)return"No data yet.";const h=J.h||[],a=h.length>=9?h[h.length-9]:h[0]||[J.O.v,J.O.p,J.O.d,jsum(J.inm),J.oc],V=J.O.v,dv=a[0]?(V-a[0])/a[0]:0,inm=jsum(J.inm);
 return`Violent crime is ${Math.round(V)} per 100,000 residents${Math.abs(dv)>.02?`, ${dv>0?"up":"down"} ${Math.round(Math.abs(dv)*100)}% in two years`:", about where it was two years ago"}. Prisons hold ${Math.round(inm).toLocaleString("en-US")} people in ${Math.round(J.cap).toLocaleString("en-US")} beds (${Math.round(J.oc*100)}%${J.oc>1.25?", dangerously crowded":J.oc>1.05?", crowded":""}), and ${Math.round(J.rr*100)}% of those released are back within three years. ${J.bl>.25?"Courts are falling behind: cases wait months for a hearing. ":""}${J.pf>1.12?"Residents feel less safe than they did.":J.pf<.92?"Residents feel safer than they did.":""}`}
// ---------------------------------------------------------------------------------------------------- provisions
const jusN={police:"policing",courts:"the courts, prosecutors and public defenders",rehab:"rehabilitation, treatment and re-entry programmes",prev:"violence prevention and youth programmes"},JCAT={v:"violent crime",p:"property crime",d:"drug offences"};
const jusCat=c=>/\b(violent|assault|murder|homicide|robbery|rape|armed)\b/.test(c)?"v":/\b(property|theft|burglary|larceny|fraud|shoplift\w*|vandal\w*)\b/.test(c)?"p":/\b(drug|narcotic\w*|marijuana|cannabis|possession|opioid\w*)\b/.test(c)?"d":null;
PROV.jus={sup:"full",stat:(s,p)=>p.d,lean:p=>({police:.55,courts:.05,rehab:-.45,prev:-.5})[p.k]*(p.d>0?1:-1),
 desc:(p,s)=>p.n?`${p.d>0?"hire":"cut"} ${Math.abs(p.n).toLocaleString("en-US")} police officers (about ${usd(Math.abs(p.d)*s.pop*1e6)} a year)`:`${p.d>0?"increase":"cut"} funding for ${jusN[p.k]} by ${usd(Math.abs(p.d))} per person a year`,
 val:(p,x,s)=>{const J=s.jx||jxInit(s);x.jb=x.jb||{police:0,courts:0,rehab:0,prev:0};const key={police:"p",courts:"c",rehab:"r",prev:"v"}[p.k],nv=x.jb[p.k]+p.d,base=J.b0[key];
  if(nv<-.9*base)return`cannot cut ${jusN[p.k]} by more than 90% of its starting budget ($${f2(base)} per person)`;if(nv>3*base)return`${jusN[p.k]} cannot grow beyond four times its starting budget ($${f2(base)} per person) in one bill`;x.jb[p.k]=nv;return null},
 tk(s,it,X){const J=jxX(X),p=it.p,k={police:"p",courts:"c",rehab:"r",prev:"v"}[p.k];J.b[k]+=p.d;X.cost+=p.d},
 msg:(p,s,A,B)=>jxMsg(A,B)};
PROV.prison={sup:"full",stat:(s,p)=>p.beds>0?p.beds*jxBed(s)/((p.len||8)/4)/(s.pop*1e6):0,lean:p=>p.beds>0?.5:-.45,
 desc:p=>p.beds>0?`build ${p.beds.toLocaleString("en-US")} new prison beds (ready after two years)`:`close ${Math.abs(p.beds).toLocaleString("en-US")} prison beds`,
 val:(p,x,s)=>{const J=s.jx||jxInit(s);x.pb=(x.pb||0)+p.beds;if(x.pb>.6*J.cap0)return"a bill may add at most 60% of the current prison capacity";if(x.pb<-.5*J.cap0)return"a bill may close at most half of the current prison capacity";return null},
 tk(s,it,X){if(it.p.beds>0)X.cost+=it.p.beds*jxBed(s)/((it.p.len||8)/4)/(s.pop*1e6)},
 on(s,it){const J=s.jx||jxInit(s);if(it.p.beds<0&&!it.rt.ap){J.cap=Math.max(1,J.cap+it.p.beds);it.rt.ap=1}},
 off(s,it){const J=s.jx||jxInit(s),p=it.p;if(p.beds<0){if(it.rt.ap){J.cap-=p.beds;it.rt.ap=0}}else if(it.end!=null&&G.n.q>=it.end&&!it.rt.done){J.cap+=p.beds;it.rt.done=1;if(G&&G.S&&G.S[s.id]===s)alog("state",`${sn(s.id)}: ${p.beds.toLocaleString("en-US")} new prison beds open.`,{w:1,st:s.id})}},
 msg:(p,s,A,B)=>p.beds>0?`New beds open after two years and cost ${usd(p.beds*jxBed(s))} to build (spread over construction). ${jxMsg(A,B)}`:`Closing beds saves nothing on its own: prisoners stay unless sentences or admissions fall, so crowding rises. ${jxMsg(A,B)}`};
PROV.sent={sup:"full",stat:()=>0,lean:p=>p.m>1?.5:-.5,desc:p=>`${p.m>1?"lengthen":"shorten"} sentences for ${JCAT[p.cat]} by ${Math.round(Math.abs(p.m-1)*100)}%`,
 val:(p,x)=>{x.sn=x.sn||{v:1,p:1,d:1};const nv=x.sn[p.cat]*p.m;if(nv<.4||nv>2)return"sentences for one category may change by at most 60% down or 100% up";x.sn[p.cat]=nv;return null},
 tk(s,it,X){const J=jxX(X);J.sen[it.p.cat]*=it.p.m},msg:(p,s,A,B)=>`${p.m>1?"Longer":"Shorter"} sentences change how long people stay (so prison numbers move slowly over years), not how many are caught. ${jxMsg(A,B)}`};
PROV.mand={sup:"full",stat:()=>0,lean:p=>p.rm?-.5:.55,desc:p=>`${p.rm?"end":"impose"} mandatory minimum sentences for ${JCAT[p.cat]}`,val:(p,x)=>{x.mm=x.mm||{};if(x.mm[p.cat])return"one mandatory-minimum provision per category per bill";x.mm[p.cat]=1;return null},
 tk(s,it,X){const J=jxX(X);J.mand[it.p.cat]+=it.p.rm?-1:1},msg:(p,s,A,B)=>`Mandatory minimums send more convicted people to prison for longer and remove judges’ discretion; ending them does the reverse. ${jxMsg(A,B)}`};
PROV.decrim={sup:"partial",note:"decriminalisation only: legal sale and taxation of drugs are not modeled",stat:()=>0,lean:()=>-.6,desc:()=>"decriminalise possession of drugs and marijuana",val:(p,x)=>x.dc?"only once per bill":(x.dc=1,null),
 tk(s,it,X){jxX(X).dec=1},msg:(p,s,A,B)=>`Drug possession stops generating arrests and prison admissions. Treatment funding decides whether use falls. ${jxMsg(A,B)}`};
PROV.divert={sup:"full",stat:()=>0,lean:()=>-.35,desc:p=>`divert non-violent ${p.cats.map(c=>JCAT[c].replace("offences","offence")).join(" and ")} cases to drug courts, treatment and probation`,val:(p,x)=>x.dv?"only once per bill":(x.dv=1,null),
 tk(s,it,X){const J=jxX(X);for(const c of it.p.cats)J.div[c]=Math.max(J.div[c],.5)},msg:(p,s,A,B)=>`Half of eligible convictions go to supervised treatment at a quarter of the cost of a prison place, and those people re-offend less. ${jxMsg(A,B)}`};
function jxMsg(A,B){const a=A.jx,b=B.jx;if(!a||!b)return"";const dv=Math.round((b.O.v-a.O.v)/a.O.v*100),dp=Math.round((jsum(b.inm)-jsum(a.inm))/Math.max(1,jsum(a.inm))*100);
 return`Over two years: violent crime ${dv>=0?"+":""}${dv}% vs. no bill, prison population ${dp>=0?"+":""}${dp}%, prisons ${Math.round(b.oc*100)}% full, re-arrest rate ${Math.round(b.rr*100)}%. Effects on crime build slowly: the pool of active offenders changes over years.`}
// ---------------------------------------------------------------------------------------------------- parser (plain English -> provisions)
PARSERS.unshift(function justice(c,ctx){const{cur}=ctx,pol=/\b(police|policing|officers?|sheriffs?|law enforcement|detectives?)\b/.test(c),crt=/\b(courts?|judges?|prosecutors?|public defenders?|courtrooms?)\b/.test(c),
  reh=/\b(rehabilitat\w*|re-?entry|drug treatment|addiction (?:treatment|services)|substance (?:abuse|use)|in-prison (?:education|job training|training|programs?)|parole supervision|inmate (?:education|training))\b/.test(c),
  prv=/\b(violence (?:prevention|reduction|interruption)|youth (?:programs?|jobs|mentoring|centers?)|after-school|summer jobs|crisis response|community safety|mental health crisis)\b/.test(c),
  pri=/\b(prisons?|jails?|correctional|penitentiar\w*)\b/.test(c)&&/\b(beds?|cells?|capacity|build|construct\w*|close|closure|expand)\b/.test(c),
  sen=/\b(sentenc\w*|mandatory minimums?|prison terms?|three strikes)\b/.test(c),dec=/\b(decriminali[sz]\w*)\b/.test(c)&&/\b(drugs?|marijuana|cannabis|possession)\b/.test(c),lgl=/\b(legali[sz]\w*)\b/.test(c)&&/\b(drugs?|marijuana|cannabis)\b/.test(c),
  dvt=/\b(diversion|drug courts?|alternatives? to (?:prison|incarceration)|probation|treatment instead)\b/.test(c);
 if(lgl)return{why:"legal, taxed sale of drugs is not modeled; “decriminalize drug possession” is"};
 if(!(pol||crt||reh||prv||pri||sen||dec||dvt))return null;
 if(/\b(repeal|rescind|revoke|amend|modify|revise|replace)\b/.test(c)&&/\b(act|law|statute|ordinance)\b/.test(c))return null;
 if(/\b(tax|taxes|wage|rent|tariff)\b/.test(c)&&!(sen||pri))return null;
 if(cur.$fed)return{why:"criminal justice is run by the states: police, courts, prisons and sentencing are state responsibilities, so Congress cannot legislate them here"};
 const J=cur.jx||jxInit(cur),a=money(c),n=c.match(/(\d[\d.]*)\s*(thousand|k)?\s*(?:new\s+|more\s+|additional\s+|extra\s+)?(?:police\s+|prison\s+|jail\s+)?(officers?|beds?|cells?|judges?|inmates|prisoners|spaces)/),
  cnt=n?+n[1]*(n[2]?1e3:1):null,dn=ctx.dn,pp=cur.pop*1e6;
 if(dec)return{P:[{t:"decrim"}],W:[]};
 if(sen){const cat=jusCat(c);if(/mandatory minimum/.test(c)){if(!cat)return{why:"name the offence category for the mandatory minimum (violent, property or drug offences)"};return{P:[{t:"mand",cat,rm:dn?1:0}],W:[]}}
  const pc=pctOf(c);if(!cat)return{why:"name the offence category for the sentencing change (violent, property or drug offences)"};if(!pc||!pc.v)return{why:"give the sentencing change as a percentage, e.g. “reduce sentences for drug offences by 30%”"};return{P:[{t:"sent",cat,m:+(dn?1-pc.v/100:1+pc.v/100).toFixed(3)}],W:[]}}
 if(dvt){const cats=/\bdrug\b/.test(c)&&!/\b(property|theft)\b/.test(c)?["d"]:/\b(property|theft)\b/.test(c)&&!/\bdrug\b/.test(c)?["p"]:["p","d"];return{P:[{t:"divert",cats}],W:[]}}
 if(pri){if(cnt==null)return{why:"say how many prison beds to build or close (e.g. “build 3,000 prison beds”)"};const close=/\b(close|closure|shut|downsize|reduce)\b/.test(c)||dn;return{P:[{t:"prison",beds:Math.round(close?-cnt:cnt),len:close?undefined:8}],W:[]}}
 const k=reh?"rehab":prv?"prev":pol&&!crt?"police":crt&&!pol?"courts":pol?"police":null;if(!k)return null;if(!(ctx.hv||/\b(hire|recruit|train|staff)\b/.test(c)))return{why:"say whether to increase or cut funding"};
 const per=period(c);if(per.bad)return{why:per.bad};let d,nn;
 if(k=="police"&&cnt!=null&&/officers?/.test(n[3])){d=cnt*jxOfficer(cur)/pp;nn=Math.round(cnt)}else if(k=="courts"&&cnt!=null&&/judges?/.test(n[3])){d=cnt*8*jxOfficer(cur)/pp}
 else if(a!=null)d=a*per.m/pp;else return{why:`give an amount for ${jusN[k]} (e.g. “$80 million a year” ${k=="police"?"or “hire 2,000 officers”":""})`};
 d=+(dn?-d:d).toFixed(3);if(!d)return{why:"amount is too small to matter"};const p={t:"jus",k,d};if(nn)p.n=dn?-nn:nn;return{P:[p],W:[]}});
