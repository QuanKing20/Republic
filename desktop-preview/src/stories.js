"use strict";
// Story templates for the engine in story.js. Every template reads real simulation numbers to spawn, every option changes the real
// simulation (jobs, reserves, agencies, laws, relationships), and the cast are persistent entities that remember what the player did.
const sxDraft=txt=>{TTL="";DFID=0;TXT=txt;ICH=introOpts()[0]||"";DR=null;tab="Draft";return`The drafting desk is open with “${txt}”. Nothing changes until a bill passes.`},
 sxJobs=(st,i,d)=>{if(CXW)CXW.push({jobs:d,st});const s=G.S[st],z=s.ec.ind[i],emp=Math.max(1000,s.pop*1e6*s.ls*(1-s.u/100)*z.sh),f=Math.max(.05,1+d/emp);z.f=cl(z.f*rPower(f,1/.35),30,200)},
 sxPay=(st,M)=>{const s=G.S[st];s.res-=M/s.pop},sxRes=st=>G.S[st].res*G.S[st].pop,
 sxAct=s=>s.act.filter(a=>a.r&&a.id!=="ign").length;
// the main reason an industry in a state is struggling, from the same numbers the economy uses
function sxDrv(st,i){const s=G.S[st],z=s.ec.ind[i],r=IND[i],n=G.n,m=s.mw/(s.w*1000/2080*.8);
 return[["labor",Math.max(0,m-.45)*3*r[7]*4,`the wage floor is ${Math.round(m*100)}% of the median wage and ${r[1].toLowerCase()} employs many low-wage workers`],["rates",Math.max(0,n.mr-6.8)*.5*r[6],`mortgage and business borrowing rates are ${f1(n.mr)}%`],
 ["trade",Math.max(0,n.tf)*.12*(r[9]+r[13]*3),`tariffs and retaliation (${f1(n.tf)} points) cost export orders and raise input costs`],["reg",Math.max(0,s.reg-5.5)*.5*r[8],`regulation sits at ${f1(s.reg)} out of 10`],
 ["tax",Math.max(0,s.tx.corp-7)*.3+Math.max(0,s.ftx.corp-21)*.15,`corporate taxes take ${f1(s.tx.corp)}% at the state level and ${f1(s.ftx.corp)}% federally`],["demand",Math.max(0,1-z.d)*5,`demand for ${r[1].toLowerCase()} is ${Math.round((1-z.d)*100)}% below normal`]].sort((a,b)=>b[1]-a[1])[0]}
// laws enacted since the story began that address its cause: the firm judges the state by what it actually did
function sxRelief(st,drv,q0){const s=G.S[st];let r=0;for(const L of s.laws||[]){if(L.q<q0||L.st=="repealed"||L.fed&&L.ord)continue;for(const it of L.items){if(it.st!="active"&&it.st!="pending")continue;const p=it.p;
  if(drv=="labor"&&(p.t=="mw"&&p.d<0||p.t=="cmw"&&p.d<0))r+=.3;else if(drv=="tax"&&p.t=="tax"&&p.k=="corp"&&p.d<0)r+=.1*Math.min(4,-p.d)+.05;else if(drv=="reg"&&p.t=="reg"&&p.d<0)r+=.09*Math.min(4,-p.d)+.04;
  else if((drv=="demand"||drv=="rates"||drv=="trade")&&(p.t=="sp"&&p.d>0&&(p.k=="inf"||p.k=="edu")||p.t=="housing"))r+=.12}}return Math.min(.6,r)}
// Plants and what states pay for them (docs/research/plant-deals.md): over 543 real deals the middle one promised 810 jobs and the average 1,487, for about $66,000 a job in the middle deal and $120,000 on average.
// SITE$ is what one job costs in public money: what a rival governor starts from and adds by ambition, the governor's plain and big offers, and what a legislator's backing adds. unit is the money per job that moves the company by .3.
const SITE$={low:18000,amb:66000,bid:40000,max:75000,back:22000,unit:44000},siteM=(jobs,per)=>Math.round(jobs*per/1e6),
 siteJobs=u=>{const z=4.91*(Math.pow(u,.14)-Math.pow(1-u,.14)),n=cl(810*Math.exp(1.1*z),150,8000);return n>=2000?Math.round(n/100)*100:Math.round(n/10)*10};
function sxSite(st,b,bid,jobs){const s=G.S[st],i=b.ind,z=s.ec.ind[i],r=IND[i];return .9*(z.m-r[4])/r[4]-.3*(s.tx.corp-6)/3-.25*(s.reg-5)/3+.3*(s.ec.dm.edu-.45)/.1+.3*(s.sp.inf/s.b.inf-1)*3-.5*(s.w/G.n.aw-1)+(st==b.st?.25:0)+Math.min(1.2,.3*(bid*1e6/Math.max(100,jobs)/SITE$.unit))}
const PLGOV=()=>G.off==1,PLLEG=()=>[0,3,4,5].includes(G.off),sxWho=(s,r)=>sxEnt(s.cast[r]);
// Fictional Michigan auto supply contracts. Stable geography without another RNG draw.
function sxAutoBrief(st,i,b){
 if(st!=="MI"||IND[i][0]!=="mfg")return "";
 const sites=["Detroit assembly lines need a new tooling order","Flint suppliers face a gap between truck contracts","Lansing parts makers are waiting on a model changeover"];
 return sites[Number(b.id.slice(1))%sites.length]+". ";
}
// Reserve the ceiling at signing. Only jobs that stay in Michigan earn payment.
function sxAidWeight(d){
 // Keep pre-pilot commitments at their original terms. New Michigan deals
 // discount one-time aid against ongoing losses and value a guarantee at 85%.
 const offer=d.inc||(d.miTerms?.85:.7)*(d.escrow||0);
 return Math.min(.55,(d.miTerms?.36:.4)*(offer*1e6/d.jobs/20000))
}
function sxSettleRetention(s,lost){
 const d=s.d;
 if(!d.escrow||d.settlement)return "";
 const kept=d.jobs-lost,paid=d.escrow*kept/d.jobs,refund=d.escrow-paid;
 d.settlement={kept,paid,refund};
 if(refund)sxPay(s.sc,-refund);
 return " Michigan kept "+kept.toLocaleString()+" of "+d.jobs.toLocaleString()+" jobs. "+
  (paid?"The company earned "+sxM(paid)+".":"The company earned nothing.")+
  (refund?" The reserve recovered "+sxM(refund)+".":"");
}
// ============================================================ major employer in trouble
STY.clo={title:s=>`${sxWho(s,"b").nm} weighs closing its ${sn(s.sc)} operations`,
 scan(){
  const o=[];
  for(const st in G.S)for(const i of [0,1,3,5,7]){
   const z=G.S[st].ec.ind[i],r=IND[i],bad=(r[4]-z.m)/r[4]+Math.max(0,1-z.d)*1.2;
   // A supplier tied to one model can lose an order before the industry as a whole
   // is in distress. Model the missed sales as a fraction of normal gross margin.
   const local=st==="MI"&&G.home===st&&PLGOV()&&G.me.dst0?.miSite&&r[0]==="mfg";
   const gap=local&&z.d<.98?Math.max(0,Math.min(.3,(1-z.d)*100/r[4],.55-bad)):0;
   if(bad+gap<.3)continue;
   o.push({key:"clo"+st+i,sc:st,w:local?1+3*(bad+gap-.3):(bad-.2)*(st==G.home?3:.7),cool:14,go:()=>STY.clo.mk(st,i,gap)})
  }
  return o
 },
 mk(st,i,gap=0){const s=G.S[st],z=s.ec.ind[i],dv=sxDrv(st,i);let b=G.sx.biz.filter(x=>x.st==st&&x.ind==i).sort((a,c)=>c.emp-a.emp)[0]||sxNewBiz(st,i);const emp=s.pop*1e6*s.ls*(1-s.u/100)*z.sh;
  // A missed contract affects this supplier, not the statewide minimum for a major closure.
  const jobs=gap?b.emp:Math.max(150,Math.round(Math.min(Math.max(b.emp,emp*.05),emp*.14)/10)*10);
  if(!gap)b.emp=Math.max(b.emp,jobs);
  const g=sxGov(st);
  const t=sxMake("clo",st,{b:{k:"b",id:b.id},g:{k:"p",id:g.id},u:{k:"g",id:IGRP[IND[i][0]]=="lab"?"lab":"lab"}},{i,jobs,...(gap?{contractGap:gap}:{}),drv:gap?"demand":dv[0],inc:0,meet:0,pr:0,need:Math.round(jobs*(18+14*(1-z.d))/1000)},`${sxAutoBrief(st,i,b)}${gap?`A missed order puts about ${Math.round(gap*100)}% of the plant’s normal profit at risk. `:""}${IND[i][1]} margins in ${sn(st)} are ${f1(z.m)}% against a normal ${IND[i][4]}%: ${dv[2]}.`,{her:"Workers say they were the last to find out.",dis:"Business owners say the state’s costs left the company little choice."});
  sxLog(t,`${b.nm} tells ${sn(st)} officials it is reviewing its operations there (${jobs.toLocaleString()} jobs).`);b.log.push({q:G.n.q,t:`Put its ${sn(st)} operations under review (${t.why})`});
  sxCover(t,`${b.nm} weighs closing ${sn(st)} operations`,`${b.ceo}, chief executive, calls the ${IND[i][1].toLowerCase()} operation employing ${jobs.toLocaleString()} people “under review.” ${t.why}`,`${jobs.toLocaleString()} jobs at risk at ${b.nm}`,`${b.nm} warns that costs in ${sn(st)} are unsustainable`);return t},
 urgent:s=>s.stg==0&&s.sc==G.home,
 step(s){const b=sxBiz(s.cast.b.id),st=s.sc,S=G.S[st],i=s.d.i,age=G.n.q-s.t0;
  if(s.stg==0&&age>=3){const z=S.ec.ind[i],r=IND[i],P=(r[4]-z.m)/r[4]+Math.max(0,1-z.d)*1.2+(s.d.contractGap||0),rel=sxRelief(st,s.d.drv,s.q),inc=sxAidWeight(s.d),x=.35+rel+inc+.12*cl(relOf(b)/20,-1,1)+(s.d.meet?.06:0)-P+.1*gs(),dst=Object.keys(G.S).filter(k=>k!=st).sort((a,c)=>sxSite(c,b,0,s.d.jobs)-sxSite(a,b,0,s.d.jobs))[0];let k,lost=0;
   if(x>.1)k="stay";else if(x>-.12){k="down";lost=Math.round(s.d.jobs*.4/10)*10}else{k=rnd()<.5?"move":"close";lost=s.d.jobs}
   s.d.res={k,lost,dst:k=="move"?dst:null,x:+x.toFixed(2),rel:+rel.toFixed(2)};sxStage(s,1);
   if(lost)sxJobs(st,i,-lost);if(k=="move"){sxJobs(dst,i,lost*.7);b.st=dst;const gd=sxGov(dst);news(`${b.nm} picks ${sn(dst)}`,`${gd.nm}, ${gd.p=="D"?"a Democrat":"a Republican"}, welcomes ${Math.round(lost*.7).toLocaleString()} jobs moving from ${sn(st)}. “${sn(dst)} is open for business,” the governor said.`,undefined,gd);chron(gd,`Landed ${b.nm} (${Math.round(lost*.7)} jobs) from ${sn(st)}`)}
   const T={stay:[`${b.nm} stays in ${sn(st)}`,`After ${s.d.inc?"a state package worth "+sxM(s.d.inc)+" and ":""}talks with officials, ${b.ceo} says the company will keep its ${s.d.jobs.toLocaleString()} jobs. “${sn(st)} listened,” the company said.`],down:[`${b.nm} cuts ${lost.toLocaleString()} jobs in ${sn(st)}`,`The company will keep part of its operation but lay off ${lost.toLocaleString()} workers. ${s.why}`],
    move:[`${b.nm} leaves ${sn(st)} for ${sn(dst)}`,`${s.d.jobs.toLocaleString()} jobs end in ${sn(st)}. The company cited ${s.d.drv=="labor"?"labor costs":s.d.drv=="tax"?"taxes":s.d.drv=="reg"?"regulation":s.d.drv=="trade"?"tariffs":s.d.drv=="rates"?"borrowing costs":"weak demand"} and a better offer from ${sn(dst)}. ${s.why}`],close:[`${b.nm} closes its ${sn(st)} operations`,`${s.d.jobs.toLocaleString()} workers lose their jobs. ${s.why}`]}[k];
   s.t=T[0]; // the file is now named for what happened, not for the question it opened with
   const settlement=sxSettleRetention(s,lost);
   sxLog(s,T[0]+"."+settlement);sxCover(s,T[0],T[1]+settlement,k=="stay"?`Workers’ pressure keeps ${b.nm} in ${sn(st)}`:`${lost.toLocaleString()} workers pay the price at ${b.nm}`,k=="stay"?`${b.nm} stays — at what cost to taxpayers?`:k=="down"?`${b.nm} trims its workforce in ${sn(st)}`:k=="close"?`${b.nm} shuts down in ${sn(st)}`:`${b.nm} leaves a high-cost ${sn(st)}`);
   b.log.push({q:G.n.q,t:T[0]});const home=st==G.home,exec=home&&sxExec();
   if(k=="stay"){b.mood+=.5;sxRem(s.cast.u,"help",3,"");if(home&&s.act.length&&G.off>=0)moment("clo"+s.id,"Jobs saved",`${b.nm} stays in ${sn(st)}`,[["The stakes:",`${s.d.jobs.toLocaleString()} jobs in ${IND[i][1].toLowerCase()}.`],["What you did:",s.act.map(x=>x.t.replace(/ \(1 slot\)| \(state funds\)/g,"")).join("; ")+"."],s.d.inc?["The price:",`a ${sxM(s.d.inc)} state package; taxpayers will ask whether it was needed.`]:["The price:",settlement.trim()||"no state money."],["Who remembers:",`${b.ceo} and the workers’ union will recall who showed up.`]]);if(home&&s.act.length)pub("employer",1,`${b.nm} stayed in ${sn(st)} after you got involved`)}
   else{sxRem(s.cast.u,"slight",-2,"");if(home&&G.off>=0){const w=Math.min(3,lost/2500+.4)*(s.d.pr?.5:1)*(exec?1:.5);pub("employer",-w,`${b.nm} cut jobs in ${sn(st)}`);if(s.d.inc>0&&k!="down")pub("employer",-1.2,`${sxM(s.d.inc)} in state incentives did not keep ${b.nm}`)}}
   if(k!="stay"&&s.d.inc>0&&home)s.d.waste=s.d.inc;return}
  if(s.stg==1&&age>=4){const R=s.d.res,home=st==G.home&&G.off>=0,did=[...new Set(s.act.filter(a=>a.r).map(a=>a.t.replace(/ \((?:1 slot|state funds)\)/g,"").replace(/^./,c=>c.toLowerCase())))],
   what=R.k=="stay"?`${b.nm} kept its ${s.d.jobs.toLocaleString()} jobs`:R.k=="down"?`${b.nm} cut ${R.lost.toLocaleString()} of ${s.d.jobs.toLocaleString()} jobs`:R.k=="move"?`${b.nm} ended ${R.lost.toLocaleString()} jobs in ${sn(st)} and moved ${Math.round(R.lost*.7).toLocaleString()} to ${sn(R.dst)}`:`${b.nm} closed, ending ${s.d.jobs.toLocaleString()} jobs`;
   sxEnd(s,`${what}. ${home?(did.length?`Your steps: ${did.join("; ")}. `:"You took no action. "):""}Aftermath: ${sn(st)} unemployment ${f1(S.u)}%. ${R.k=="stay"?"The company kept its word for now.":"The workers are still looking."}`)}},
 ask(s){const home=s.sc==G.home,b=sxBiz(s.cast.b.id),d=s.d;if(s.stg!==0){
   if(s.stg!==1||!d.waste||d.clawed||s.used?.["1:let"]||!home||!(PLGOV()||PLLEG()))return null;
   const result=d.res.k==="down"?`cut ${d.res.lost.toLocaleString()} jobs`:d.res.k==="move"?`moved operations to ${sn(d.res.dst)}`:`closed its ${sn(s.sc)} operations`;
   return {t:`${b.nm} ${result} after taking ${sxM(d.waste)}`,
    body:`The company kept ${(d.jobs-d.res.lost).toLocaleString()} of ${d.jobs.toLocaleString()} jobs in ${sn(s.sc)}. Taxpayers want the state to recover its incentive.`,
    why:"Demanding a refund can recover part of the payment but hurts relations with the company. Letting it go ends the claim and costs public trust.",
    dl:2,opts:[{id:"claw",l:"Demand a refund",lock:sxLock(G.cap>=1,"no schedule slot left")},{id:"let",l:"Let it go"}]}
  }
  const opts=[];const lv=sxLv();
  if(home){opts.push({id:"meet",l:"Meet the CEO (1 slot)",lock:sxLock(!d.meet&&(G.off>=0),d.meet?"you already met":"")});
   opts.push({id:"inc",l:`Offer a ${sxM(d.need)} incentive package (state funds)`,lock:sxLock(PLGOV(),"only the governor can commit state money")||sxLock(sxRes(s.sc)>d.need*3,"the reserve is too thin")||sxLock(!d.inc&&!d.escrow,"already offered")});
   if(s.sc==="MI"&&IND[d.i][0]==="mfg"&&d.need>0){
    opts.push({id:"retain",l:`Tie up to ${sxM(d.need)} to Michigan jobs kept`,lock:opts.find(o=>o.id==="inc").lock});
   }
   opts.push({id:"bill",l:"Draft a relief bill aimed at the cause",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});
   opts.push({id:"union",l:"Stand with the workers (1 slot)",lock:sxLock(!d.pr,"already done")});opts.push({id:"urge",l:"Publicly urge the company to stay"})}
  else{opts.push({id:"call",l:`Call Gov. ${sxGov(s.sc).nm} to offer support (1 slot)`});opts.push({id:"urge",l:`Comment on the layoffs in ${sn(s.sc)}`})}
  opts.push({id:"ign",l:"Leave it to state officials"});
  return{t:`${sxWho(s,"b").nm}: ${d.jobs.toLocaleString()} jobs in ${sn(s.sc)} are under review`,body:`${s.why} ${d.escrow?`${sxM(d.escrow)} is set aside. Each job lost returns its share to the reserve. `:opts.some(o=>o.id==="retain"&&!o.lock)?"A conditional offer reserves the full amount now. The company values it at 85% of an upfront offer. Each job lost returns its share to the state. ":""}${d.inc?`A ${sxM(d.inc)} package is on the table. `:""}${d.meet?`In your meeting ${b.ceo} said the decision will turn on ${d.drv=="labor"?"labor costs":d.drv=="tax"?"taxes":d.drv=="reg"?"regulation":d.drv=="trade"?"tariffs and trade":d.drv=="rates"?"borrowing costs":"demand"} and whether the state shows it is serious.`:""}`,why:"The company decides in about three quarters. What it sees in that time — real laws, money, and whether officials treat it as a partner or a target — is what it weighs.",mid:s.cast.g.id,dl:2,opts}},
 act(s,oid){const b=sxBiz(s.cast.b.id),d=s.d,st=s.sc;
  if(oid=="meet"){if(!sxSlot())return false;d.meet=1;remember(b,"help",3,"you took their call seriously",0);return`${b.ceo} laid out the numbers: ${s.why} A package near ${sxM(d.need)} “would be taken seriously.”`}
  if(oid=="retain"){
   d.miTerms=1;d.escrow=d.need;sxPay(st,d.escrow);
   const note=`Michigan reserved ${sxM(d.escrow)} for ${d.jobs.toLocaleString()} jobs. Payment depends on how many stay.`;
   b.log.push({q:G.n.q,t:note});return note
  }
  if(oid=="inc"){if(st==="MI"&&IND[d.i][0]==="mfg")d.miTerms=1;d.inc=d.need;sxPay(st,d.need);remember(b,"help",4,`offered a ${sxM(d.need)} incentive`,0);b.log.push({q:G.n.q,t:`Was offered a ${sxM(d.need)} package by ${sn(st)}`});return`You committed ${sxM(d.need)} from the state reserve.`}
  if(oid=="bill"){const D=d.drv,S=G.S[st],t=D=="labor"&&S.mw>8.5?"Lower the minimum wage by $1":D=="reg"?"Loosen business regulation by 2 points":D=="tax"||D=="labor"?"Cut corporate tax by 1 point":"Spend $"+Math.max(60,Math.round(S.pop*30))+" million on infrastructure";return sxDraft(t)}
  if(oid=="union"){if(!sxSlot())return false;d.pr=1;sxRem(s.cast.u,"help",8,"you stood with the workers");remember(b,"slight",-2,"you sided publicly with the workers",0);return"You met workers at the gate. The union will remember; the company noted who stood where."}
  if(oid=="urge"){pub("employer",.3,`You urged ${b.nm} to stay`);remember(b,"note",1,"you urged them to stay",0);return"Your statement ran in the local paper."}
  if(oid=="call"){if(!sxSlot())return false;const g=sxGov(st);remember(g,"help",3,"you called to offer support",0);return`${g.nm} took your call: “Washington could help.”`}
  if(oid=="claw"){if(!sxSlot())return false;d.clawed=1;const got=Math.round(d.waste*(.35+.3*rnd()));G.S[st].res+=got/G.S[st].pop;remember(b,"slight",-4,"you demanded their incentive back",0);pub("employer",.8,`You demanded ${sxM(d.waste)} back from ${b.nm}`);return`${b.nm} returned ${sxM(got)} after a legal threat.`}
  if(oid=="let"){pub("employer",-.5,`You let ${b.nm} keep its state incentive after cutting ${d.res.lost.toLocaleString()} jobs`);return"You let it go."}
  return"You left it to state officials."},
 auto:s=>"Officials handled it without you."};
// ============================================================ investment: states compete for a new plant
// A legislator cannot write the check, but the governor needs votes for it: support adds to the state's offer and opposition cuts it by more than half.
const siteBid=(d,own)=>Math.round(d.pos=="opp"?own*.4:own+(d.pos=="back"?d.jobs*SITE$.back/1e6:0)),siteBidSays=(d,own)=>`${sn(G.home)} offers ${sxM(d.bid[G.home])}${d.pos=="opp"&&own?`, down from ${sxM(own)} after you spoke against it`:d.pos=="back"?`, ${sxM(d.bid[G.home]-own)} of it added after you backed a deal`:""}.`;
// Where the player stood last time (G.me.ssd, optional) is remembered: changing sides is quoted back.
const siteBig=jobs=>cl(Math.sqrt(jobs/1000),.6,2.2);
function siteStand(d,p){const o=G.me.ssd;d.pos=p;if(o&&o.p!==p&&G.n.q-o.q<32)pub("integrity",-.7,p=="opp"?`You called business subsidies corporate welfare. In ${2027+Math.floor(o.q/4)} you backed one`:`You backed a business subsidy. In ${2027+Math.floor(o.q/4)} you called them corporate welfare`);G.me.ssd={p,q:G.n.q}}
const sitePast=(d={})=>{const o=G.me.ssd;return o&&!d.pos&&G.n.q-o.q<32&&o.q<G.n.q?` In ${2027+Math.floor(o.q/4)} you ${o.p=="opp"?"called deals like this corporate welfare":"backed a deal like this"}, and people remember.`:""};
// The share of trained workers is the game’s own number, not a real statistic, so the card gives it as the company’s view.
// What the company weighs, piece by piece (the same terms sxSite adds up): who is in front, what puts them there, and what would close the gap.
const SITEW=[["tax","business tax is lower there","Cut corporate tax by 1 point",z=>-.3*(z.tx.corp-6)/3],["reg","the rules for business are lighter there","Loosen business regulation by 2 points",z=>-.25*(z.reg-5)/3],["inf","it spends more on roads","",z=>.9*(z.sp.inf/z.b.inf-1)],["edu","the company prefers the trained workers it found there","",z=>3*(z.ec.dm.edu-.45)],["wage","wages are lower there","",z=>-.5*(z.w/G.n.aw-1)]];
const siteOwn=(s)=>{const d=s.d,g=G.gov;return Math.round(Math.min(Math.max(0,sxRes(G.home)*.5),d.jobs*(SITE$.low+SITE$.amb*(g&&g.ag||.5))/1e6)*(.6+.6*hn(s.id,71))/5)*5};
function siteWhy(s){const d=s.d,b=sxBiz(s.cast.b.id);if(!b||!d.fin.includes(G.home))return null;const bidOf=k=>k==G.home?(PLGOV()?d.bid[k]:s.stg?d.bid[k]:siteBid(d,siteOwn(s))):s.stg?d.bid[k]:Math.min(Math.max(0,sxRes(k)*.5),d.jobs*(SITE$.low+SITE$.amb*(sxGov(k).ag||.5))/1e6)*.9,
  sc=d.fin.map(k=>[k,sxSite(k,b,bidOf(k),d.jobs)+(k==G.home&&d.term?.12:0)]).sort((a,c)=>c[1]-a[1]),me=sc.find(x=>x[0]==G.home)[1],top=sc.find(x=>x[0]!=G.home),gap=top[1]-me,H=G.S[G.home],T=G.S[top[0]],
  w=SITEW.map(x=>[x,x[3](T)-x[3](H)]).concat([[["strong",`the ${IND[d.i][1].toLowerCase()} business already does better there`,""],.9*(T.ec.ind[d.i].m-H.ec.ind[d.i].m)/IND[d.i][4]],[["base","the company is already there",""],top[0]==b.st&&G.home!=b.st?.25:0]]).filter(x=>x[1]>.03).sort((a,c)=>c[1]-a[1]);
 return{top:top[0],gap,why:w.slice(0,2).map(x=>x[0][1]),fix:(w.find(x=>x[0][2])||[[]])[0][2]||`Spend $${Math.max(60,Math.round(H.pop*30))} million on infrastructure`,M:Math.max(5,Math.round(gap/.3*SITE$.unit*d.jobs/1e6/5)*5),easy:me>0}}
function siteSays(s){const w=siteWhy(s);if(!w)return"";const T=sn(w.top),H=sn(G.home);if(w.gap<=.03)return` Where it stands: ${H} is ${w.gap<-.2?`well in front of ${T}, the next best`:`in front, and ${T} is close behind`}.`;
 return` For now ${T} is in front${w.why.length?` because ${w.why.join(" and ")}`:" on money"}. ${PLGOV()&&!(s.d.bid&&s.d.bid[G.home]>0)?`It would take about ${sxM(w.M)} to win on money alone.`:`Money alone would have to be about ${sxM(w.M)} more than ${PLGOV()?"you have offered":`${H} is likely to offer`}.`}${w.fix&&PLLEG()?` ${/infra/.test(w.fix)?"A law that pays for better roads":"A new law"} could close part of the gap, if it passes before they choose.`:""}`}
// What the company would build: only makers build plants; a clinic group or a software firm does not.
const siteWd=i=>({3:"distribution center",4:"office",5:"office",6:"medical center",7:"service center"})[i]||"plant";
STY.site={gap:5,title:s=>`${sxWho(s,"b").nm} shops a ${s.d.jobs.toLocaleString()}-job ${siteWd(s.d.i)}`,
 scan(){const o=[];for(const b of G.sx.biz){if(b.siting||G.sx.cl["site"+b.id])continue;o.push({key:"site"+b.id,sc:G.home,w:.35,cool:30,go:()=>STY.site.mk(b)})}return o.slice(0,6)},
 mk(b){const jobs=siteJobs(rnd()),i=b.ind;const rk=Object.keys(G.S).map(k=>[k,sxSite(k,b,0,jobs)+.15*gs()]).sort((a,c)=>c[1]-a[1]);let fin=rk.slice(0,4).map(x=>x[0]);const home=fin.includes(G.home);
  // a company that considers the player's state compares it with states much like it, so the offer and the player's stand can matter (against the four best states of fifty it almost never won)
  if(!home&&rnd()<.5){const h=rk.find(x=>x[0]==G.home)[1];fin=rk.slice().sort((a,c)=>Math.abs(a[1]-h)-Math.abs(c[1]-h)||a[0].localeCompare(c[0])).slice(0,4).map(x=>x[0])}
  const fh=fin.includes(G.home);const t=sxMake("site",fh?G.home:fin[0],{b:{k:"b",id:b.id},g:{k:"p",id:sxGov(fin.find(k=>k!=(fh?G.home:fin[0]))||fin[1]).id}},{jobs,i,fin,bid:Object.fromEntries(fin.map(k=>[k,0])),mine:0,term:0,res:null},`${b.nm} needs a site for ${jobs.toLocaleString()} ${IND[i][1].toLowerCase()} jobs and is comparing ${fin.map(sn).join(", ").replace(/, ([^,]+)$/,fin.length>2?", and $1":" and $1")} on taxes, workers, roads, and money.`,{her:"Labor groups warn that subsidies rarely buy the jobs promised.",dis:"Business groups say the contest rewards the state with the lowest costs."});
  b.siting=1;sxLog(t,`${b.nm} shortlists ${fin.map(sn).join(", ")}.`);sxCover(t,`${b.nm} shortlists ${fin.length} states for ${jobs.toLocaleString()}-job ${siteWd(t.d.i)}`,`${b.ceo} says the company “will go where it can grow.” Finalists: ${fin.map(sn).join(", ")}. ${t.why}`);return t},
 urgent:s=>s.sc==G.home&&s.stg==0,
 step(s){const b=sxBiz(s.cast.b.id),d=s.d,age=G.n.q-s.t0;
  if(s.stg==0&&age>=1){// rivals raise their bids; each is a governor with their own state’s money and ambition
   for(const k of d.fin){if(k==G.home)continue;const g=sxGov(k),cap=Math.max(0,sxRes(k)*.5),bid=Math.round(Math.min(cap,d.jobs*(SITE$.low+SITE$.amb*(g.ag||.5))/1e6)*(.6+.6*rnd())/5)*5;d.bid[k]=bid;if(bid>0)news(`${sn(k)} offers ${sxM(bid)} to land ${b.nm}`,`Gov. ${g.nm} is ${g.ag>.55?"personally courting the company":"counting on the state’s workforce"} for ${d.jobs.toLocaleString()} jobs.`,undefined,g)}
   // the home state's own governor bids too when the player does not hold that office; a legislator's stand moves the offer
   if(G.off!==1&&d.fin.includes(G.home)){const own=siteOwn(s);d.bid[G.home]=siteBid(d,own);sxLog(s,siteBidSays(d,own))}
   sxStage(s,1);{const O=d.fin.filter(k=>k!=G.home),y=O.filter(k=>d.bid[k]>0),n=O.filter(k=>!(d.bid[k]>0)).map(sn),has=n.length===1?" offers":" offer";sxLog(s,y.length?`Rival governors bid: ${y.map(k=>sn(k)+" "+sxM(d.bid[k])).join(", ")}.${n.length?` ${andList(n)}${has} no money.`:""}`:`${andList(n)}${has} no money.`)}}
  else if(s.stg==1&&age>=2){const sc=d.fin.map(k=>[k,sxSite(k,b,d.bid[k],d.jobs)+.12*gs()+(k==G.home&&d.term?.12:0)]).sort((a,c)=>c[1]-a[1]),w=sc[0][0];d.win=w;sxStage(s,2);
   b.st=w;b.emp+=d.jobs;sxJobs(w,d.i,Math.round(d.jobs*.6));d.paid=d.bid[w];if(d.paid)sxPay(w,d.paid);const g=sxGov(w);chron(g,`Won ${b.nm}'s ${d.jobs.toLocaleString()}-job ${siteWd(d.i)}`);b.log.push({q:G.n.q,t:`Chose ${sn(w)} for a ${d.jobs.toLocaleString()}-job ${siteWd(d.i)}`});
   sxLog(s,`${b.nm} chooses ${sn(w)}.`);sxCover(s,`${b.nm} chooses ${sn(w)} for ${d.jobs.toLocaleString()}-job ${siteWd(d.i)}`,`${g.nm} called it “a vote of confidence.” The package: ${sxM(d.paid)}. The losing finalists: ${d.fin.filter(k=>k!=w).map(sn).join(", ")}. ${s.why}`);
   if(w==G.home){pub("investment",G.off>=0?+(1.2*siteBig(d.jobs)).toFixed(2):0,`${b.nm} chose ${sn(w)}`);if(s.mine&&G.off>=0)moment("site"+s.id,"A deal landed",`${b.nm} chooses ${sn(w)}`,[["The prize:",`${d.jobs.toLocaleString()} jobs promised.`],["Your offer:",d.paid?`${sxM(d.paid)} in state support against rivals ${d.fin.filter(k=>k!=w).map(k=>sn(k)+" "+sxM(d.bid[k]||0)).join(", ")}.`:"no state money, only your word."],["Next:",`the ${siteWd(d.i)} opens in about six quarters; ${d.term?"if it employs fewer people than promised, the clawback you pressed for returns part of the state’s money":"you wrote in no clawback, so the state’s money stays paid whatever happens"}.`]]);if(s.mine)remember(b,"help",5,"you backed their site search",0)}else if(d.fin.includes(G.home)&&G.off>=0)pub("investment",-.6*siteBig(d.jobs)*(sxExec()?1:d.pos=="opp"?1.2:.4),d.pos=="opp"?`${b.nm} chose ${sn(w)} after you fought the offer`:`${b.nm} chose ${sn(w)} over ${sn(G.home)}`);b.siting=0}
  else if(s.stg==2&&age>=6){const S=G.S[d.win],z=S.ec.ind[d.i],del=Math.round(d.jobs*cl(z.m/IND[d.i][4],.4,1.1)*(d.term?1:.9)/10)*10,short=del<d.jobs*.9;d.del=del;sxJobs(d.win,d.i,del-Math.round(d.jobs*.6));
   sxLog(s,del>=d.jobs?`The ${siteWd(d.i)} employs ${del.toLocaleString()} people, ${del>d.jobs?"more than":"exactly"} the ${d.jobs.toLocaleString()} promised.`:`The ${siteWd(d.i)} employs ${del.toLocaleString()} of the ${d.jobs.toLocaleString()} promised.`);if(short&&d.paid&&d.term){const back=Math.round(d.paid*.4);S.res+=back/S.pop;sxLog(s,`Clawback: ${sxM(back)} returned.`)}
   // the stand the player took is held up against what the deal delivered
   if(d.win==G.home&&G.off>=0&&d.pos){const t=`${del.toLocaleString()} of ${d.jobs.toLocaleString()} promised jobs`;if(short&&d.paid)d.pos=="opp"?pub("investment",.7,`You warned about the ${b.nm} deal, and it brought ${t}`):pub("investment",d.term?.3:-.7,d.term?`The ${b.nm} deal fell short, and the terms you pressed for brought money back`:`You backed the ${b.nm} deal, and it brought ${t}`);else if(!short)pub("investment",d.pos=="opp"?-.5:.6,d.pos=="opp"?`You fought the ${b.nm} ${siteWd(d.i)}, and it opened with every job promised`:`The ${b.nm} ${siteWd(d.i)} you backed opened with the jobs it promised`)}
   news(`${sxBiz(s.cast.b.id).nm} ${siteWd(d.i)} opens in ${sn(d.win)}`,`${del.toLocaleString()} workers are on the payroll${short?`, short of the ${d.jobs.toLocaleString()} promised`:""}.`);b.log.push({q:G.n.q,t:`Opened ${aAn(siteWd(d.i))} ${siteWd(d.i)} in ${sn(d.win)} with ${del.toLocaleString()} jobs`});sxEnd(s)}},
 ask(s){const d=s.d;if(!d.fin.includes(G.home)||s.stg>1||G.off<0)return null;const opts=[];const b=sxBiz(s.cast.b.id),rivals=d.fin.filter(k=>k!=G.home).map(k=>`${sn(k)} ${sxM(d.bid[k])}`).join(", ");
  if(PLGOV())opts.push({id:"bid",l:`Offer a ${sxM(siteM(d.jobs,SITE$.bid))} package`,lock:sxLock(PLGOV(),"only the governor can commit state money")||sxLock(!d.mine,"already offered")||sxLock(sxRes(G.home)>siteM(d.jobs,SITE$.bid)*2.5,"the reserve is too thin")});
  if(PLGOV())opts.push({id:"max",l:`Go big: ${sxM(siteM(d.jobs,SITE$.max))}, with job guarantees`,lock:sxLock(PLGOV(),"only the governor can commit state money")||sxLock(d.mine<2,"already offered")||sxLock(sxRes(G.home)>siteM(d.jobs,SITE$.max)*2.5,"the reserve is too thin")});
  opts.push({id:"back",l:"Publicly back an incentive package",lock:sxLock(!PLGOV()&&PLLEG(),"")||sxLock(!d.pos,"you have taken a side")});opts.push({id:"opp",l:"Call the subsidies corporate welfare",lock:sxLock(!d.pos,"you have taken a side")});
  opts.push({id:"term",l:"Press for local hiring and a clawback (1 slot)",lock:sxLock(!d.term,"already done")});
  {const w=siteWhy(s);if(w&&w.fix&&w.gap>.03&&PLLEG()&&sxLv()=="S")opts.push({id:"bill",l:`Draft a bill: ${ooLc(w.fix)}`})}
  return{t:`${sxWho(s,"b").nm} is choosing between ${andList(d.fin.map(sn))}`,body:`${s.why} ${s.stg==1?`Rival offers: ${rivals}.`:"No state has made an offer yet."}${siteSays(s)}${sitePast(d)}`,why:"A site decision weighs workers, taxes, roads, wages and money. Subsidies can tip a close call, but they are paid from your reserve and voters check whether the jobs arrive.",dl:2,opts}},
 act(s,oid){const d=s.d,b=sxBiz(s.cast.b.id);
  if(oid=="bid"||oid=="max"){const M=siteM(d.jobs,oid=="bid"?SITE$.bid:SITE$.max);d.bid[G.home]=M;d.mine=oid=="bid"?1:2;siteStand(d,"back");if(oid=="max")d.term=1;sxPay(G.home,0);remember(b,"help",3,`you offered ${sxM(M)} to land their ${siteWd(d.i)}`,0);return`You put ${sxM(M)} on the table${oid=="max"?", with job guarantees":""}.`}
  if(oid=="bill"){const w=siteWhy(s);return w&&w.fix?sxDraft(w.fix):""}
  if(oid=="back"){siteStand(d,"back");d.bid[G.home]+=siteM(d.jobs,SITE$.back);s.mine=1;remember(b,"note",2,"you backed an incentive package",0);sxRem({k:"g",id:"cha"},"help",4,"");sxRem({k:"g",id:"tpa"},"slight",-2,"");return`You said the state must compete. The offer grows by ${sxM(siteM(d.jobs,SITE$.back))}.`}
  if(oid=="opp"){sxRem({k:"g",id:"tpa"},"help",4,"");sxRem({k:"g",id:"cha"},"slight",-3,"");remember(b,"slight",-1,"you called subsidies corporate welfare",0);siteStand(d,"opp");d.bid[G.home]=Math.round(d.bid[G.home]*.4);pub("investment",.2,"You opposed corporate subsidies");return"You called it corporate welfare. The state’s offer will be smaller, and so will its chance of getting the jobs."}
  if(oid=="term"){if(!sxSlot())return false;d.term=1;remember(b,"note",-1,"you pressed for clawbacks",0);return"You told the company the state wants local hiring and a clawback if jobs fall short."}
  return""},
 auto:s=>"The governor’s office handled the pitch alone."};
// ============================================================ housing affordability emergency
STY.hou={gap:6,title:s=>`${sn(s.sc)} homes now cost ${f1(G.S[s.sc].h)} years of income`,
 scan(){if(sxOpen().some(x=>x.k=="hou"))return[];/* one housing story at a time */const base=z=>{const r=z.ec&&z.ec.hr0;return r&&G.n.h?r*G.n.h:z.h},o=[],str=st=>{const z=G.S[st];return(z.ec.hs.rt-1.05)*5+(z.h/base(z)-1)*4},rk=Object.keys(G.S).sort((a,b)=>str(b)-str(a));for(const st in G.S){const s=G.S[st],rt=s.ec.hs.rt,hr=s.h/base(s);const own=s.h/((s.ec&&s.ec.h0)||H0);if(hr<1.03&&own<1.1&&rt<1.06)continue;/* stress: the state's cost against its own starting premium over the nation (ec.hr0), or 12% above its own starting level in a boom, or rents 10% up; a state that has always been expensive is not news */
  // the home state's housing story needs real local stress: one of the twenty most stressed states, or housing already on the player's agenda (a platform plank, a housing bill or law)
  if(st==G.home&&rk.indexOf(st)>=20&&!housingOnMyAgenda())continue;
  o.push({key:"hou"+st,sc:st,w:(1.3+Math.max(0,(rt-1.05)*5,(Math.max(hr,own*.95)-1)*8))*(st==G.home?3:1),cool:16,go:()=>STY.hou.mk(st)})}return o},
 mk(st){const s=G.S[st],hs=s.ec.hs,M=members("SH"),loc=st==G.home?M.filter(m=>!m.P&&m.cat=="hou")[0]||M.find(m=>!m.P):null;
  const rp=Math.round((hs.rt-1)*100);
  const t=sxMake("hou",st,{t:{k:"g",id:"ten"},r:{k:"g",id:"rea"},...(loc?{p:{k:"p",id:loc.id}}:{g:{k:"p",id:sxGov(st).id}})},{h0:s.h,rt0:hs.rt,vac:hs.vac},`A home costs ${f1(s.h)} years of income, against ${f1((s.ec&&s.ec.h0)||H0)} when the game began, and rents are ${rp?`${Math.abs(rp)}% ${rp<0?"lower":"higher"} than they were then`:"about where they were then"}. Only ${f1(hs.vac)}% of homes stand empty, mortgages charge ${f1(G.n.mr)}%, and building rules are ${s.reg>=6.5?"strict":s.reg<=3.5?"light":"moderate"}.`,{her:"Tenant groups blame landlords and investors for pricing families out.",dis:"Builders blame zoning and permit delays for choking supply."});
  sxLog(t,`Tenants and builders trade blame as costs climb in ${sn(st)}.`);sxCover(t,`Housing costs squeeze ${sn(st)} families`,t.why,`Rents outrun paychecks in ${sn(st)}`,`Zoning rules blamed as housing costs climb in ${sn(st)}`);return t},
 urgent:()=>false,
 step(s){const S=G.S[s.sc],age=G.n.q-s.t0;
  if(s.stg==0&&age>=3){sxStage(s,1);sxLog(s,`Two years of rent growth later, ${sn(s.sc)} tenants rally at the capitol.`);sxCover(s,`Tenants rally for rent relief in ${sn(s.sc)}`,`${S.why.h}`,"","");if(s.sc==G.home&&!sxAct(s)&&G.off>=0)pub("housing",-.5,"Housing costs rose and you took no action")}
  else if(s.stg==1&&age>=5){const dh=S.h-s.d.h0;const did=[...new Set(s.act.filter(a=>a.r&&a.id!=="ign").map(a=>a.t.replace(/ \(.*\)$/,"").replace(/^./,c=>c.toLowerCase())))],yrs=did.length?` Your steps: ${did.join("; ")}.`:" You took no action.";sxEnd(s,(dh<-.15?`Home prices eased to ${f1(S.h)} years of income.`:dh>.15?`Home prices kept climbing, to ${f1(S.h)} years of income.`:`Home prices held near ${f1(S.h)} years of income.`)+(s.sc==G.home&&G.off>=0?yrs:""));if(s.sc==G.home&&G.off>=0){const mine=sxAct(s)>0;pub("housing",mine?(dh<-.1?1.3:dh>.15?-.6:.2):(dh>.15?-.9:0),dh<-.1?(mine?"Housing costs fell after you acted":"Housing costs fell"):dh>.15?"Housing costs kept rising":"Housing costs held steady");if(dh<-.1&&mine)sxRem(s.cast.t,"help",4,"")}}},
 ask(s){if(s.sc!=G.home||s.stg>1||G.off<0)return null;const e=sxExec(),opts=[],S=G.S[s.sc];
  opts.push({id:"sup",l:"Draft a supply bill (homes + looser zoning)",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});opts.push({id:"cap",l:"Draft a rent cap",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});
  opts.push({id:"fast",l:"Order fast-track permits (1 slot)",lock:sxLock(PLGOV()||G.off==2,"only an executive can issue the order")||sxLock(sxExec()&&G.cap>=1,"no schedule slot left")});
  opts.push({id:"hear",l:"Hold a hearing with tenants and builders (1 slot)",lock:sxLock(PLLEG(),"you chair no hearing")||sxLock(!s.d.hr,"already held")});opts.push({id:"visit",l:"Walk the neighborhoods (1 slot)",lock:sxLock(!s.d.vi,"already done")});opts.push({id:"ign",l:"Wait for the numbers to improve"});
  return{t:`Housing: ${s.stg==1?"tenants are rallying":S.h>((S.ec&&S.ec.h0)||H0)*1.02?"costs keep climbing":"rents and prices weigh on families"} in ${sn(s.sc)}`,body:s.why,why:"Supply takes years to arrive; a rent cap helps tenants now but can choke new building. Whatever you do becomes a real law with real effects in the housing market model.",dl:2,opts}},
 act(s,oid){const d=s.d;if(oid=="sup")return sxDraft(`Build ${Math.max(3000,Math.round(G.S[s.sc].pop*4000/100)*100)} homes over 4 years; loosen zoning regulation by 2 points`);if(oid=="cap")return sxDraft("Cap rent increases at 4 percent");
  if(oid=="fast")return xOrder("permit",null)?"The order is signed; permits move faster.":false;
  if(oid=="hear"){if(!sxSlot())return false;d.hr=1;sxRem(s.cast.t,"help",3,"");sxRem(s.cast.r,"note",1,"");
   const a=agOf("S","hou"),n=a?Math.min(Math.round(a.bk*12),24):0;if(a){a.bk=Math.max(0,a.bk-2);a.hx=(a.hx||0)+4;a.ov=(a.ov||0)+1}
   return`Tenants described eviction notices; builders described permit queues of 14 months. Both sides were heard.${n?` The Housing department committed to clearing ${n} backlogged cases.`:" The Housing department had no backlog to clear."}`}
  if(oid=="visit"){if(!sxSlot())return false;d.vi=1;sxRem(s.cast.t,"help",6,"");sxRem(s.cast.r,"slight",-1,"");return"You walked rent-burdened blocks. The Tenants Union noticed."}
  return"You waited."},auto:()=>"The crisis continued without you."};
// ============================================================ corruption and misuse of public money
// One contracting scandal at a time, and at least ten quarters between two: the same questions about two agencies in one season read as a copy. What was bought and how much was lost differ by official and date.
const CORW=["consulting","software","building repair","vehicle leasing","temporary staffing","office supply"];
// a department by its name, not by the title of the person who runs it
const agDp=(l,id)=>`${l=="F"?"":"state "}${agNm(l,id).replace(/^State /,"")}`;
// The first contracting story waits for a quarter of its own in each career, one of the first eight. Before 2026-12-31 two careers in three opened with it. Pure: the career's own number decides.
const corStart=()=>1+Math.floor(8*hn((G.fr?G.fr.sd:1)%9973,61));
STY.cor={gap:10,title:s=>`Questions about ${sxWho(s,"o").nm}, ${agDp(s.d.l,s.d.aid)}`,
 scan(){const busy=()=>sxOpen().some(s=>s.k=="cor"&&s.sc==G.home);if(!G.ex||busy()||G.n.q<corStart())return[];const o=[];for(const l of[sxLv()=="F"?"F":"S"])for(const a of G.ex.ag[l]){const h=headOf(a);if(!h||h.sc)continue;const risk=(1-h.int)*.9+a.err*.6-(h.int>.65?.3:0);if(risk<.5)continue;o.push({key:"cor"+l+a.id,sc:G.home,w:risk*1.3,cool:20,go:()=>busy()?null:STY.cor.mk(l,a,h)})}return o},
 mk(l,a,h){const j=G.sx.jr.filter(x=>x.beat=="corruption"||x.beat=="government"||x.beat=="taxes"||x.beat=="regulation").sort((p,q)=>(p.log.length-q.log.length)||(q.skep-p.skep))[0],g=rnd()<.4+(1-h.int)*.5+a.err*.2,loss=Math.round(G.S[G.home].pop*rev(G.S[G.home])*(l=="F"?.0004:.003)*(.35+1.3*hn(h.id,G.n.q+11))),was=G.sx.cw||[]/* the last five purchases: a scandal is not told again with the same one (optional field) */,left=CORW.filter(w=>!was.includes(w)),wh=left[Math.floor(hn(h.id,G.n.q+23)*left.length)],nm=AGT[l][a.id];
  G.sx.cw=[...was,wh].slice(-5);const t=sxMake("cor",G.home,{o:{k:"p",id:h.id},a:{k:"a",id:a.id,l},j:{k:"j",id:j.id}},{l,aid:a.id,guilty:g,loss,wh,ev:0,leaks:0,def:0,shown:0},`${j.nm} of ${OUT[j.out].n} reports that ${wh} contracts at the ${agDp(l,a.id)} went to firms with ties to ${h.nm}. ${nm} ${h.nm} has a record of ${h.int<.35?"cutting corners":"clean administration"}; the agency makes mistakes in ${a.err<.05?"few":a.err<.95?`about ${Math.max(1,Math.round(a.err*10))} in 10`:"nearly all"} of its cases, and its staff are ${a.mor<35?"worn down":a.mor<55?"uneasy":"in good spirits"}.`,{her:"Government watchdogs say oversight of agency contracts is too weak.",dis:"Taxpayer groups demand to know where the money went."});
  sxLog(t,`${j.nm} of ${OUT[j.out].n} is asking questions about ${wh} contracts at the ${agDp(l,a.id)}.`);j.log.push({q:G.n.q,t:`Began investigating ${h.nm} (${nm})`});sxCover(t,`${j.nm} presses questions about the ${agDp(l,a.id)}`,`${OUT[j.out].n} reports that ${wh} contracts at the ${agDp(l,a.id)} went to firms with ties to ${h.nm}. The ${l=="F"?"federal":"state"} agency says it is cooperating.`,`Watchdogs demand answers at the ${agDp(l,a.id)}`,`${capFirst(agDp(l,a.id))}: where did the taxpayers’ money go?`);return t},
 urgent:()=>false,
 step(s){const d=s.d,a=agOf(d.l,d.aid),h=who(s.cast.o.id),j=sxJr(s.cast.j.id),age=G.n.q-s.t0,S=G.S[G.home];if(!a||!h){sxEnd(s,"The matter dropped from the news.");return}
  if(s.stg==0&&age>=2){sxStage(s,1);if(d.guilty){if(d.l=="F")fxOneOff(d.loss/1000);else S.res-=d.loss/S.pop;a.err=cl(a.err+.1,0,1)}sxLog(s,d.guilty?`Documents leak showing ${sxM(d.loss)} in inflated ${d.wh?d.wh+" ":""}contracts.`:"The documents the reporter held turn out to be thin.");sxCover(s,d.guilty?`${h.nm} steered ${sxM(d.loss)} to favored firms, records show`:`Probe of ${h.nm} finds little so far`,d.guilty?`${j.nm} obtained invoices showing overbilling at the ${agDp(d.l,d.aid)}.`:`Investigators have not found a pattern at the ${agDp(d.l,d.aid)}.`)}
  else if(s.stg==1&&age>=(d.ev?1:2)){const gu=d.guilty;sxStage(s,2);const had=d.def?1:0;
   const gone=a.head!==h.id;if(gu){if(!gone){if(d.push)remember(h,"slight",-6,"you demanded the hearing that cost them their job",0);vacate(d.l,a,"dismissed","corruption finding")}if(d.l=="F")G.F.debt=Math.max(0,G.F.debt-d.loss*.4/1000);else S.res+=d.loss*.4/S.pop;j.scoops++;j.log.push({q:G.n.q,t:`Exposed ${h.nm}`});remember(j,"help",1,"",0);sxLog(s,`${sxM(Math.round(d.loss*.4))} of the money is recovered${d.l=="F"?" for the Treasury":""}.`);sxCover(s,`${h.nm} out after probe confirms misuse`,`The agency’s new leadership orders an audit. ${sxM(d.loss)} was misspent.`)}
   else{h.sc=0;sxLog(s,"Investigators found no violation.");j.skep=cl(j.skep-.05,.1,1);sxCover(s,`${h.nm} cleared in contracting probe`,`Investigators found no violation; the reporter’s sources are questioned.`)}
   if(G.off>=0){if(d.def)pub("integrity",gu?-3:1.5,gu?`You defended ${h.nm} before the facts came out`:`You stood by ${h.nm}, who was cleared`);if(d.call)pub("integrity",gu?2:-1.5,d.fireNow?gu?`You removed ${h.nm} before the finding came in`:`You removed ${h.nm}, who was cleared`:gu?`You called for action on ${h.nm} early`:`You attacked ${h.nm}, who was cleared`);if(d.push&&gu)pub("integrity",1.2,"Your hearing helped expose misuse")}
   if(d.def)remember(h,gu?"slight":"help",gu?-2:8,gu?"you stood by them, and it did not save them":"you stood by them",0);if(d.call)remember(h,"slight",gu?-3:-9,"you called for their removal",0);remember(j,"note",d.call||d.push?3:d.def&&gu?-4:0,gu&&d.def?"you defended a guilty official":"",0);
   const did=[d.mt&&"spoke to the reporter off the record",d.push&&"demanded a hearing",d.ev&&!d.push&&"ordered an inspector review",d.fireNow&&"removed the official at once",d.call&&!d.fireNow&&"called for the official to step aside",d.def&&"stood by the official"].filter(Boolean);
   if(gu&&G.ex)for(const f of G.ex.cr||[])if(f.k==="fired"&&f.hid===h.id&&f.why==="the contract allegations")f.fx=2;/* the finding came after the dismissal, and from now on it speaks for the player */
   sxEnd(s,(gu?gone?`The probe confirmed misuse. ${h.nm} had already left.`:`${h.nm} was removed after the probe confirmed misuse.`:`${h.nm} was cleared.`)+(G.off>=0?(did.length?` Your steps: ${did.join("; ")}.`:" You took no action."):""))}},
 ask(s){const d=s.d;if(s.stg>1||G.off<0)return null;{const ag=agOf(d.l,d.aid);if(d.fireNow||ag&&ag.head!==s.cast.o.id)return null}/* once they are out of the job there is nobody left to stand by or remove; the finding still comes */const h=who(s.cast.o.id),opts=[],own=PLGOV()&&d.l=="S"||G.off==2&&d.l=="F",jr=sxJr(s.cast.j.id);
  opts.push({id:"meet",l:`Talk to ${sxWho(s,"j").nm} off the record (1 slot)`,lock:sxLock(!d.mt,"already did")});
  opts.push({id:"hear",l:"Demand a hearing and subpoena the invoices (1 slot)",lock:sxLock(PLLEG()&&sxLv()==d.l,d.l=="F"?"only a member of Congress can summon federal officials":PLLEG()?"only the legislature of that government can summon its officials":"only a legislator can call hearings")||sxLock(!d.push,"already called")});
  opts.push({id:"ins",l:"Order an inspector review (1 slot)",lock:sxLock(PLGOV()&&d.l=="S"||G.off==2&&d.l=="F","only the chief executive of that government can order it")||sxLock(!d.ev,"already ordered")});
  opts.push({id:"fire",l:`Remove ${h?h.nm:"the official"} now`,lock:sxLock(PLGOV()&&d.l=="S"||G.off==2&&d.l=="F","you do not control this agency")});
  /* a governor or President does not call on their own official from outside: they remove them */if(!own)opts.push({id:"call",l:`Call for ${h?h.nm:"the official"} to step aside`,lock:sxLock(!d.call,"already said")||sxLock(!(d.def&&s.stg==0),"you said you would wait for the facts")});opts.push({id:"def",l:`Stand by ${h?h.nm:"the official"} until the facts are in`,lock:sxLock(!d.def,"already said")||sxLock(!d.call,"you already called for them to step aside")});opts.push({id:"ign",l:d.call||d.def||d.push||d.ev||d.mt?"Leave it there for now":"Stay out of it"});
  return{t:`Who got the ${d.wh?d.wh+" ":""}contracts?`,/* the charge first: what the paper says, and who says it */body:[jr&&h&&!String(s.why||"").includes(`contracts at the ${agDp(d.l,d.aid)} went to firms with ties to ${h.nm}`)?`${jr.nm} of ${OUT[jr.out].n} reports that ${d.wh?d.wh+" ":""}contracts at the ${agDp(d.l,d.aid)} went to firms with ties to ${h.nm}.`:"",s.why,d.shown&&s.stg==0?"Your source says the paper may have more.":"",s.stg==1?`Documents have leaked (${sxM(d.loss)} at issue).`:""].filter(Boolean).join(" "),why:"Whether the allegation is true is hidden from you. Hearings and reviews surface evidence; a quick call for resignation is risky if the official is cleared. The reporter remembers how you treated the story.",dl:2,opts}},
 act(s,oid){const d=s.d,h=who(s.cast.o.id),j=sxJr(s.cast.j.id);
  if(oid=="meet"){if(!sxSlot())return false;d.mt=1;d.shown=1;remember(j,"help",4,"met you off the record",0);const read=rnd()<.72?d.guilty:!d.guilty;return`${j.nm} says: “${read?"I have invoices that do not add up.":"Honestly, the paper trail is thinner than the tip suggested."}”`}
  if(oid=="hear"){if(!sxSlot())return false;d.push=1;d.ev=1;remember(j,"help",3,"called a hearing",0);return"The hearing is set; the committee will see the invoices within a quarter."}
  if(oid=="ins"){if(!sxSlot())return false;d.ev=1;return"The inspector general has the files and reports back soon."}
  if(oid=="fire"){const a=agOf(d.l,d.aid);d.fireNow=1;d.call=1;if(a)vacate(d.l,a,"dismissed","the contract allegations");d.guilty?0:0;return`${h.nm} was removed immediately.`}
  if(oid=="call"){d.call=1;return"You called for them to step aside. Their allies noticed."}
  if(oid=="def"){d.def=1;remember(h,"help",4,"you stood by them",0);return"You said the official deserves due process."}
  return""},auto:s=>"The allegations ran without a response from you."};
// ============================================================ agency failure: real backlogs hurt real people
// What is wrong, in the words of the people who wait: how many files are stuck, and the one thing that holds the department back most. A point of backlog is about a dozen files, as elsewhere in the game.
const agfBad=a=>(55-a.perf)/30+a.bk/40,
 agfSays=(l,a)=>{const h=headOf(a),n=Math.round(a.bk*12/10)*10,iss=l=="F"?CON_ISF[a.iss]:CON_ISS[a.iss],nm=agNm(l,a.id);return`${n>=10?`About ${n} ${iss?iss[1].replace(/^(benefit|permit)s$/,"$1")+" ":""}cases are stuck at the ${nm}.`:`People who depend on the ${nm} say its work is late and full of mistakes.`} ${!h?"Nobody is in charge there.":a.stf<50?`Only ${Math.round(a.stf)} of every 100 jobs there are filled.`:a.mor<40?"Its staff are worn out and good people keep leaving.":(h.cmp??.5)<.45?"The department has enough people, but it is badly run.":(a.bud||1)<.95?"The department has less money than the work needs.":"Work comes in faster than it can handle."}`};
STY.agf={title:s=>`The ${agDp(s.d.l,s.d.aid)} is failing`,
 scan(){if(!G.ex||sxLv()=="F"||sxOpen().some(s=>s.k=="agf"))return[];/* one at a time: the card names the others */ /* a state agency is not the business of a president or a member of Congress */const o=[];for(const l of["S"])for(const a of G.ex.ag[l]){const bad=agfBad(a);if(bad<.35)continue;o.push({key:"agf"+l+a.id,sc:G.home,w:bad*2,cool:12,go:()=>STY.agf.mk(l,a)})}return o},
 mk(l,a){const h=headOf(a),GM={edu:"tea",hlt:"hos",wel:"sen",hou:"ten",inf:"cha"},nm="The "+agDp(l,a.id),t=sxMake("agf",G.home,{a:{k:"a",id:a.id,l},...(h?{o:{k:"p",id:h.id}}:{}),g:{k:"g",id:GM[a.iss]||"cha"}},{l,aid:a.id,p0:a.perf,bk0:a.bk},agfSays(l,a),{her:"Advocates say budget cuts left the agency unable to serve people.",dis:"Critics say the agency is bloated and badly run."});
  sxLog(t,`Residents report long waits at the ${agDp(l,a.id)}.`);sxCover(t,`Long lines and lost files at the ${agDp(l,a.id)}`,t.why,"",""); return t},
 urgent:s=>false,
 step(s){const a=agOf(s.d.l,s.d.aid),age=G.n.q-s.t0;if(!a){sxEnd(s);return}
  if(a.perf>=58&&a.bk<10){sxEnd(s,`The ${agDp(s.d.l,s.d.aid)} has recovered (performance ${Math.round(a.perf)}).`);if(sxAct(s)&&G.off>=0)pub("service",1,`The ${agDp(s.d.l,s.d.aid)} improved after you pressed for reform`);return}
  if(age>=7){sxEnd(s,`The failures dragged on: performance ${Math.round(a.perf)}.`);if(!sxAct(s)&&G.off>=0)pub("service",-.7,`The ${agDp(s.d.l,s.d.aid)} kept failing and you did nothing`)}},
 ask(s){const d=s.d,a=agOf(d.l,d.aid);if(!a||G.off<0)return null;const opts=[],h=headOf(a);
  opts.push({id:"hear",l:"Hold an oversight hearing (1 slot)",lock:sxLock(PLLEG()&&sxLv()==d.l,"only a member of that government’s legislature can call hearings")||sxLock(!d.hr,"already held")});opts.push({id:"case",l:"Send your own staff to clear constituent cases ($10k)",lock:sxLock((G.bud||0)>=10,"your office budget is too low")||sxLock(!d.cs,"already doing this")});
  opts.push({id:"fire",l:`Replace ${h?h.nm:"the acting head"}`,lock:sxLock(PLGOV(),"only the governor appoints this agency head")||sxLock(!!h,"the post is already vacant")});opts.push({id:"fund",l:"Authorize emergency hiring (state funds)",lock:sxLock(PLGOV(),"only the governor can")||sxLock(!d.fd,"already done")});
  opts.push({id:"bill",l:"Draft a funding bill for this area",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});opts.push({id:"ign",l:"Let the department sort it out"});
  return{t:`${capFirst(agDp(d.l,d.aid))}: backlog and complaints`,body:`${agfSays(d.l,a)}${a.perf<s.d.p0-1?" It is getting worse.":a.perf>s.d.p0+1?" It has begun to improve.":""}${(o=>o.length?` ${o.length==1?`The ${o[0]} is in trouble too`:`${capFirst(o.map(x=>"the "+x).slice(0,-1).join(", "))} and the ${o[o.length-1]} are in trouble too`}.`:"")(ags(d.l).filter(x=>x!==a&&agfBad(x)>=.35).map(x=>agNm(d.l,x.id)))}`,why:"Agencies recover when staffing, morale and leadership recover. A hearing creates pressure; hiring and a new head change the numbers; casework helps individual people now.",dl:3,opts}},
 act(s,oid){const d=s.d,a=agOf(d.l,d.aid);
  if(oid=="hear"){if(!sxSlot())return false;d.hr=1;a.ov=(a.ov||0)+3;a.hx=(a.hx||0)+4;return"The head testified under oath; the agency is now under visible pressure."}
  if(oid=="case"){G.bud=(G.bud||0)-10;d.cs=1;sxRem(s.cast.g,"help",6,"");pub("service",.6,`Your office cleared cases stuck at the ${agDp(d.l,d.aid)}`);return"Your staff untangled dozens of cases. Word spread."}
  if(oid=="fire"){const n=headOf(a).nm;vacate(d.l,a,"dismissed","performance");a.hx=(a.hx||0)+6;return`${n} was replaced.`}
  if(oid=="fund"){const M=Math.round(G.S[G.home].pop*rev(G.S[G.home])*.002);sxPay(G.home,M);a.hx=(a.hx||0)+12;a.stf=Math.min(100,a.stf+8);d.fd=1;return`${sxM(M)} funds emergency hiring.`}
  if(oid=="bill"){const k=a.iss;return sxDraft(CATS[k]?`Spend $${Math.max(40,Math.round(G.S[G.home].pop*25))} million on ${CATS[k]}`:"Spend $100 million on education")}return""},auto:()=>"The failures continued."};
// ============================================================ infrastructure warning and failure
// A dam and a levee hold back water; the other structures carry traffic.
const infWet=nm=>/\b(?:Dam|Levee)$/.test(nm);
STY.inf={title:s=>`${s.d.nm} is failing inspection`,
 scan(){const o=[];for(const st in G.S){const s=G.S[st],ch=s.sp.inf*(s.w/s.w0)/s.b.inf,E=G.ex&&G.ex.dis.some(d=>d.st==st&&G.n.q-d.q<6);if(ch>.96&&!E)continue;o.push({key:"inf"+st,sc:st,w:(1-ch)*8*(st==G.home?3:.4)+(E?1:0),cool:18,go:()=>STY.inf.mk(st)})}return o},
 mk(st){const s=G.S[st],nm=(L=>{const taken=new Set(G.sx.st.filter(x=>x.k==="inf"&&x.d).map(x=>x.d.nm)),fresh=L.filter(n=>!taken.has(n));return pick(fresh.length?fresh:L)})(["The Carter Street Bridge","The Millbrook Dam","The Route 9 Viaduct","The Harbor Tunnel","The Eastside Levee"]),con=G.sx.biz.find(b=>b.ind==2&&b.st==st)||sxNewBiz(st,2),cost=Math.round(s.pop*18+30);
  const t=sxMake("inf",st,{b:{k:"b",id:con.id},g:{k:"p",id:sxGov(st).id},a:{k:"a",id:"inf",l:"S"}},{nm,cost,fix:0,fail:0},`${nm} ${infWet(nm)?"protects":"carries"} ${infWet(nm)?`about ${Math.round((40+rnd()*60)/5)},000 homes from flooding`:`${Math.round(40+rnd()*60)},000 vehicles a day`}. Infrastructure spending is ${Math.round(s.sp.inf/s.b.inf*100)}% of the baseline, and ${infWet(nm)?"inspectors say it needs major repairs":"inspectors rate it structurally deficient"}; repairs would cost about ${sxM(cost)}.`,{her:"Labor and transit groups say decades of deferred maintenance are catching up with the state.",dis:"Taxpayer groups say the money was spent on other priorities."});
  sxLog(t,`Inspectors flag ${nm.replace(/^The /,"the ")}.`);sxCover(t,`${nm} fails safety inspection`,t.why);return t},
 urgent:s=>s.stg==0&&s.sc==G.home,
 step(s){const S=G.S[s.sc],d=s.d,age=G.n.q-s.t0;if(d.fix){if(age>=3){sxEnd(s,`${d.nm} repairs finish.`);sxJobs(s.sc,2,40);news(infWet(d.nm)?`${d.nm} is sound again`:`${d.nm} reopens`,`Repairs are done after ${d.fixes} work.`)}return}
  if(!d.fail&&age>=1&&rnd()<.1+.1*Math.max(0,1-S.sp.inf*(S.w/S.w0)/S.b.inf)){d.fail=1;sxStage(s,1);S.sh+=1.1;sxJobs(s.sc,2,-60);sxLog(s,`${d.nm} fails.`);sxCover(s,`${d.nm} fails`,`${infWet(d.nm)?"Water reaches homes and shops downstream, and families move out for months.":"Traffic and freight reroute for months; businesses along the corridor lose customers."} Inspectors had warned ${cnt(Math.round(age),"quarter")} earlier.`);
   if(s.sc==G.home&&G.off>=0){const w=sxAct(s)?.8:2.2;pub("infrastructure",-w,`${d.nm} failed after it was flagged`);remember(sxBiz(s.cast.b.id),"note",-1,"",0)}}
  if(d.fail&&age>=5)sxEnd(s,"The state is rebuilding.")
  else if(!d.fail&&age>=8)sxEnd(s,"The inspection passed with a warning.")},
 ask(s){const d=s.d;if(s.sc!=G.home||d.fail||d.fix||G.off<0)return null;const S=G.S[G.home],opts=[];
  opts.push({id:"fund",l:`Authorize ${sxM(d.cost)} in repairs from the reserve`,lock:sxLock(PLGOV(),"only the governor can commit reserve money")||sxLock(sxRes(G.home)>d.cost*1.5,"the reserve is too thin")});
  opts.push({id:"close",l:infWet(d.nm)?"Start emergency work now":"Close it now for emergency work",lock:sxLock(PLGOV(),"only the governor can")});opts.push({id:"bill",l:"Draft an infrastructure bill",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});
  opts.push({id:"hear",l:"Hold a hearing with the inspectors and the governor\u2019s office (1 slot)",lock:sxLock(!PLGOV(),"the governor does not testify before themself")||sxLock(!d.hr,"already held")});opts.push({id:"visit",l:"Tour the structure with inspectors (1 slot)",lock:sxLock(!d.vi,"already done")});opts.push({id:"ign",l:"Wait for the next budget"});
  return{t:infWet(d.nm)?`${d.nm} needs repairs`:`${d.nm} is deficient`,body:s.why,why:"Warnings do not wait for budgets. Spending now costs reserve money; waiting risks a failure that costs jobs and lives, and the record of who was warned.",dl:2,opts}},
 act(s,oid){const d=s.d;if(oid=="fund"){sxPay(G.home,d.cost);d.fix=1;d.fixes="funded";pub("infrastructure",1.2,`You funded repairs to ${d.nm}`);return`${sxM(d.cost)} committed. Work begins next quarter.`}
  if(oid=="close"){d.fix=1;d.fixes="emergency";G.S[G.home].sh+=.2;sxPay(G.home,Math.round(d.cost*.6));return infWet(d.nm)?"Crews started work. Families nearby were told to be ready to leave.":"You closed it. Traffic was rerouted and crews started work."}
  if(oid=="bill")return sxDraft(`Spend $${Math.max(60,Math.round(G.S[G.home].pop*30))} million on infrastructure`);if(oid=="hear"){if(!sxSlot())return false;d.hr=1;const g=sxGov(G.home),res=sxRes(G.home),p=cl(.25+relOf(g)/200+(res>d.cost*3?.2:0),.1,.8);
   if(res>d.cost*1.5&&rnd()<p){sxPay(G.home,Math.round(d.cost*.7));d.fix=1;d.fixes="funded after your hearing";remember(g,"note",2,"your hearing exposed the warning",0);return`The inspectors testified in public. ${g.nm} agreed to fund repairs (${sxM(Math.round(d.cost*.7))}) from the reserve.`}
   remember(g,"note",-1,"you made the warning public",0);return`The inspectors testified in public. ${g.nm}\u2019s office said repairs would have to wait for the budget; the warning is now on the record.`}
  if(oid=="visit"){if(!sxSlot())return false;d.vi=1;remember(sxBiz(s.cast.b.id),"help",2,"toured the site with them",0);return`The inspector showed you ${infWet(d.nm)?"where water seeps through":"the corroded supports"}. “It’s a matter of when,” she said.`}return""},auto:()=>"The warning went unanswered."};
// ============================================================ a court ruling leaves a mess
// "(to $13.40)" is a note for the reader; the drafting desk does not read it as law.
const crtText=t=>t.replace(/ \(to \$[\d.]+\)/,"");
// The provision a court stopped, rewritten to do half as much (a cap is set twice as loose), in words the drafting desk reads. Null when it has no size to cut, as with a ban. Pure.
function crtNarrow(d){const L=(G.S[G.home].laws||[]).find(l=>l.id==d.lid),it=L&&L.items.find(i=>i.st=="enj"||i.st=="void");if(!it)return null;const p={...it.p},half=k=>{p[k]=+(p[k]/2).toFixed(3)};
 if(p.cap!=null)p.cap=p.cap?p.cap*2:5;else if(p.m!=null&&p.t=="sent")p.m=1+(p.m-1)/2;else{const k=["n","d","pct","amt","per","budget","total","units","beds"].filter(k=>typeof p[k]=="number"&&p[k]);if(!k.length)return null;k.forEach(half);for(const k of["n","units","beds"])if(p[k])p[k]=Math.round(p[k]);if(p.pct)p.pct=Math.round(p.pct)}
 let t="";try{t=crtText(D(p,G.S[G.home],d.fed));const r=parse(t,G.S[G.home],!!d.fed);if(t===d.desc||r.bad.length||!r.P.length)return null}catch(e){return null}return t.replace(/^./,c=>c.toUpperCase())}
STY.crt={title:s=>`The ruling on ${s.d.law}`,
 scan(){const o=[],S=G.S[G.home],X=G.sx;for(const L of S.laws||[]){if(L.q<0||X.seen["c"+L.id])continue;{const w=X.seen["t"+lawBase(L)];if(w&&G.n.q-w<12)continue}if(L.items.some(i=>i.st=="enj"||i.st=="void")){o.push({key:"crt"+L.id,sc:G.home,w:3,cool:1,go:()=>STY.crt.mk(L)})}}return o},
 mk(L){const it=L.items.find(i=>i.st=="enj"||i.st=="void"),sp=L.items.find(i=>i.p.sp!=null);const rule=["reg","mw","rentcap","tariff","stand"].includes(it.p.t),Lt=L.title.replace(/^\[Federal\]\s*/,""),A0=G.ex?G.ex.ag[L.fed?"F":"S"]:[],a=A0.find(a=>it.p.k&&it.p.k==a.iss)||A0.find(a=>a.id===({mw:"wel",rentcap:"hou",tariff:"com",reg:"com",stand:"com"})[it.p.t])||A0.find(a=>a.id==="com")/* the department that runs what the court touched */,cost=Math.round(G.S[G.home].pop*rev(G.S[G.home])*.001);const t=sxMake("crt",G.home,{a:{k:"a",id:(a||{}).id||"edu",l:L.fed?"F":"S"},g:{k:"g",id:"tpa"}},{lid:L.id,law:L.title.replace(/^\[Federal\]\s*/,""),fed:!!L.fed,desc:D(it.p,G.S[G.home],L.fed),cost,mode:it.st},`A court ${it.st=="enj"?"blocked":"struck down"} part of ${Lt.replace(/^(Revised rule|Rule): (.)/,(a,k,x)=>(k=="Rule"?"the ":"the revised ")+x.toLowerCase())}: the part that would ${D(it.p,G.S[G.home],L.fed).replace(/(business regulation) by [\d.]+ points? \(for (\d+) years?\)/,"$1 for $2 years")}. Agencies must stop applying it mid-year, and ${rule||/^Rule:/.test(Lt)?"the businesses it covers do not know which standard applies":"people already enrolled are caught in the middle"}.`,{her:"Advocates say families who relied on the law are left without notice.",dis:"Critics say the legislature wrote an overreaching law."});
  sxLog(t,`${Lt}: a court ${it.st=="enj"?"issues an injunction":"strikes a provision"}.`);sxCover(t,`Court ruling leaves ${t.d.law} in limbo`,t.why);const a2=agOf(L.fed?"F":"S",t.cast.a.id);if(a2)a2.bk=Math.min(40,a2.bk+5);if(!L.fed)sxPay(G.home,cost);
  // Only consume the ruling once the scheduler has actually created its follow-up.
  G.sx.seen["c"+L.id]=1;G.sx.seen["t"+lawBase(L)]=G.n.q||1;return t},
 urgent:()=>false,
 step(s){const d=s.d,age=G.n.q-s.t0,L=(G.S[G.home].laws||[]).find(l=>l.id==d.lid),a=agOf(d.fed?"F":"S",s.cast.a.id);
  if(d.b0==null&&a)d.b0=a.bk;
  const live=L&&L.st!="repealed"&&L.items.some(i=>i.st=="enj"||i.st=="void");
  if(live&&a&&!d.wd&&age>=1&&age<4&&a.bk<10)a.bk=Math.min(10,a.bk+1.2);
  if(age>=4||!live){const nm=agNm(d.fed?"F":"S",s.cast.a.id),n=a?Math.round(a.bk*12):0,m=a&&d.b0!=null?Math.round((a.bk-d.b0)*12):0;
   sxEnd(s,!live?!L||L.st==="repealed"?"The law it came from is gone, and the dispute with it.":L.items.some(i=>i.st==="active")?"The provision is back in force.":"The provision has run out, so the ruling no longer matters.":!a?"Agencies adjusted to the ruling.":d.wd?`Agencies adjusted under your transition guidance; ${nm} has ${n} unresolved cases.`:m>0?`With no guidance, the people affected waited and the ${nm} backlog grew by ${m} to ${n} unresolved cases.`:`Agencies adjusted to the ruling.`)}},
 ask(s){if(G.off<0)return null;const d=s.d,e=sxExec(),opts=[];opts.push({id:"fix",l:crtNarrow(d)?"Draft a replacement that does half as much":"Draft the provision again",lock:sxLock(PLLEG()||PLGOV()||G.off==2,"you hold no lawmaking office")||sxLock((sxLv()=="F")==!!d.fed,d.fed?"only Congress can replace a federal law":"only the state legislature can replace a state law")});
  opts.push({id:"wind",l:"Order an orderly wind-down (1 slot)",lock:sxLock(PLGOV()||G.off==2,"only an executive can")||sxLock(!d.wd,"already done")});opts.push({id:"say",l:"Defend the ruling and the courts"});opts.push({id:"att",l:"Attack the ruling as judicial overreach"});opts.push({id:"ign",l:"Let the agencies handle it"});
  return{t:`A court ruling creates an administrative problem`,body:`${s.why} Transition costs ${sxM(d.cost)}.`,why:"Court decisions change the real rules at once. Agencies need guidance; people who relied on the program need answers; the legislature can write a narrower law, though a new law can be taken to court as well.",dl:3,opts}},
 act(s,oid){const d=s.d,a=agOf(d.fed?"F":"S",s.cast.a.id);if(oid=="fix")return sxDraft(crtNarrow(d)||crtText(d.desc).replace(/^./,c=>c.toUpperCase()));
  if(oid=="wind"){if(!sxSlot())return false;d.wd=1;if(a){a.bk=Math.max(0,a.bk-5);a.hx=(a.hx||0)+3}return"Agencies issued guidance and a transition period for the people affected."}
  if(oid=="say"){sxRem(s.cast.g,"slight",-1,"");pub("courts",.2,"You defended the courts");return"You said the ruling must be respected."}
  if(oid=="att"){pub("courts",-.2,"You attacked a court ruling");sxRem({k:"g",id:"cha"},"note",0,"");return"You called it judicial overreach; your allies cheered."}return""},auto:()=>"Agencies muddled through."};
// ============================================================ state vs Washington
STY.fed={title:s=>`${sn(s.sc)} says Washington owes it ${CATS[s.d.k]} money`,
 scan(){const S=G.S[G.home],o=[];for(const k in CATS){const sh=(S.fg0[k]-S.fg[k])/S.fg0[k];if(sh<.04)continue;o.push({key:"fed"+k,sc:G.home,w:sh*12,cool:16,go:()=>STY.fed.mk(k,sh)})}return o},
 mk(k,sh){const S=G.S[G.home],pr=G.prs||{},g=sxGov(G.home),amt=Math.round((S.fg0[k]-S.fg[k])*S.pop);const t=sxMake("fed",G.home,{g:{k:"p",id:g.id},...(pr.id!=null?{p:{k:"p",id:pr.id}}:{}),a:{k:"a",id:k,l:"F"}},{k,sh,amt,w:0,coal:[],try:0},`Federal ${CATS[k]} grants to ${sn(G.home)} fell ${Math.round(sh*100)}% below the baseline (${sxM(amt)} a year). The President’s office says it is following the law; the governor says the state is being punished.`,{her:"Advocates warn that families who rely on federal money will feel the cut first.",dis:"Fiscal conservatives say the state should not depend on Washington."});
  sxLog(t,`Federal ${CATS[k]} grants are ${Math.round(sh*100)}% short.`);sxCover(t,`${sn(G.home)} protests ${Math.round(sh*100)}% cut in federal ${CATS[k]} money`,t.why);return t},
 urgent:()=>false,
 step(s){const S=G.S[G.home],age=G.n.q-s.t0,d=s.d;if(d.w==1&&age>=2){const win=odds(d.p);d.w=2;if(win){const back=(S.fg0[d.k]-S.fg[d.k])*d.share;S.fg[d.k]+=back;sxLog(s,`Washington relents: ${sxM(Math.round(back*S.pop))} restored.`);sxCover(s,`Washington restores ${sn(G.home)} ${CATS[d.k]} money`,`After negotiations, ${sxM(Math.round(back*S.pop))} a year in grants returns.`);if(G.off>=0)pub("federalism",1.4,`You won back federal ${CATS[d.k]} money`)}else{sxLog(s,"The talks failed.");sxCover(s,`Talks with Washington over ${CATS[d.k]} money collapse`,"Neither side blinked.");if(G.off>=0)pub("federalism",-.4,"Talks with Washington failed")}sxEnd(s)}
  else if(age>=6){const miss=Math.round(Math.max(0,S.fg0[d.k]-S.fg[d.k])*S.pop);sxEnd(s,miss>=1?`The dispute faded with ${sxM(miss)} of federal ${CATS[d.k]} money still cut.`:`The dispute faded; federal ${CATS[d.k]} money is back at its baseline.`)}},
 ask(s){if(s.d.w||G.off<0)return null;const d=s.d,pr=G.prs||{},same=G.me.p==pr.p,opts=[];
  opts.push({id:"neg",l:"Negotiate with the White House (1 slot)",lock:sxLock(PLGOV()||G.off==2||[4,5].includes(G.off),"only the governor or a member of Congress can")||sxLock(!d.try,"already tried")});opts.push({id:"coal",l:"Join other governors in a joint demand (1 slot)",lock:sxLock(PLGOV(),"only governors can")||sxLock(!d.coal.length,"already done")});
  opts.push({id:"bill",l:"Draft a bill restoring the money",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});opts.push({id:"say",l:"Denounce the cut publicly"});opts.push({id:"ign",l:"Wait"});
  return{t:`Dispute with Washington over ${CATS[d.k]} grants`,body:s.why+(same?" The President shares your party, which may help.":" The President belongs to the other party."),why:"Washington restores money only when asked by someone with leverage. The outcome depends on whether the President trusts you and how many other governors stand together.",dl:3,opts}},
 act(s,oid){const d=s.d,pr=G.prs||{},rel=(pr.id!=null&&who(pr.id))?who(pr.id).rel||0:0;
  if(oid=="neg"){if(!sxSlot())return false;d.try=1;d.w=1;d.share=.55;d.p=cl(.3+.012*rel+(G.me.p==pr.p?.2:-.05),.1,.85);return"You went to the White House. A decision is expected within a couple of quarters."}
  if(oid=="coal"){if(!sxSlot())return false;const gs2=Object.keys(G.sx.gv).filter(k=>G.S[k].fg0[d.k]>G.S[k].fg[d.k]*1.02).slice(0,4);d.coal=gs2;d.w=1;d.share=.7;d.p=cl(.25+.1*gs2.length+(G.me.p==pr.p?.12:0),.1,.9);news(`Governors demand ${CATS[d.k]} money`,`${gs2.map(sn).join(", ")} and ${sn(G.home)} sign a joint letter.`);return`${gs2.length} governors signed on.`}
  if(oid=="bill")return sxDraft(`Spend $${Math.max(100,d.amt)} million on ${CATS[d.k]}`);
  if(oid=="say"){pub("federalism",.2,"You denounced the cut in federal money");return"You denounced the cut."}return""},auto:()=>"The state’s case went unargued."};
// ============================================================ the press asks about you
STY.int={title:s=>`${sxWho(s,"j").nm} is writing about you`,
 once:1,
 step(s){const age=G.n.q-s.t0;if(age>=3){const r=(s.act[s.act.length-1]||{}).r;sxEnd(s,r?(/^The profile /.test(r)?r:`The profile ran. ${r}`):"The profile ran without your input; the reporter worked from the public record.")}},
 ask(s){const j=sxJr(s.d.j),me=G.me,acc=(me.acc||[]).length,br=G.rep.b,kp=G.rep.k,xl=typeof exLv==="function"?exLv():null,xs=xl?(me.xr||[]).filter(x=>x.k==="s").length:0,pl=(G.plat||[]).filter(k=>ownLawOn(k)?false:xl?!adrKept({l:xl,k,q:G.me.fd?G.me.fd.q:0}):![...G.bills,...G.done].some(b=>b.sp.id==0&&!b.req&&bx(b).iss.has(k)));const rec=xl&&xs?`${xs} law${xs>1?"s":""} you signed`:acc>0?`${acc} law${acc>1?"s":""} you passed`:xl?"no laws signed yet":"no laws passed yet",gap=br>kp||pl.length>0;
  s.d.rec=rec;return{t:`Interview request: ${j.nm}, ${OUT[j.out].n}`,body:`${j.nm} covers ${/^(?:economy|government)$/.test(j.beat)?"the "+j.beat:j.beat} and is ${j.skep>.6?"known as a skeptic":"seen as fair"}. The profile will cover your record: ${rec}, ${kp+br?`${wdS(kp,"promise")} kept and ${br?wdNum(br):"none"} broken`:"and no promises kept or broken"}${pl.length?`, and no action yet on ${pl.map(k=>CATS[k]).join(" and ")}`:""}. ${OUT[j.out].n} writes for ${G.off===2&&OUTX[j.out].aud==="the whole state"?"the whole country":OUTX[j.out].aud}.`,why:"Reporters remember whether you were straight. Candor about a weak record reads as integrity; a claim the reporter can disprove costs you more than silence.",dl:2,opts:[{id:"open",l:"Answer candidly, including the weak spots (1 slot)"},{id:"spin",l:"Stick to your best talking points (1 slot)"},{id:"off",l:"Decline"}]}},
 act(s,oid){const j=sxJr(s.d.j),me=G.me,acc=(me.acc||[]).length,weak=G.rep.b>G.rep.k||acc==0,fair=hn(me.id+j.id.length,G.n.q)<.5;
  if(oid=="off"){remember(j,"slight",-2,"declined an interview",0);pub("press",-.3,`You declined to talk to ${j.nm}`);return`${j.nm} wrote that you “declined to comment.”`}
  if(!sxSlot())return false;
  if(oid=="open"){const w=weak?1.2:.6;remember(j,"help",3,"was candid with them",0);pub("press",w,`You were candid with ${OUT[j.out].n}`);j.log.push({q:G.n.q,t:"Interviewed the player candidly"});sxCover(s,`${j.nm}: ${me.nm} admits “${intQuote(lawsDone(acc))}”`,`${OUT[j.out].n} profile finds a ${intRole()} who ${acc?`passed ${acc} law${acc>1?"s":""}`:"has yet to pass a law"} and talks straight about the rest.`);return`The profile was fair${weak?" and credited your honesty":""}.`}
  const caught=weak&&hidden(hn(j.id.length*13,G.n.q)<j.skep+(.2));if(caught){remember(j,"slight",-5,"caught them spinning",0);pub("press",-1.6,`${OUT[j.out].n} caught you spinning`);j.log.push({q:G.n.q,t:"Caught the player spinning"});sxCover(s,`${me.nm}’s talking points do not survive scrutiny`,`${j.nm} compares the claims to the voting record and the bills that stalled.`);return`${j.nm} checked your claims against the record. It did not go well.`}
  remember(j,"note",1,"stayed on message",0);pub("press",.4,"You stayed on message with a reporter");return"The profile was favorable, if bland."},
 /* a call that is never returned is a declined interview */
 auto(s){const j=sxJr(s.d.j);remember(j,"slight",-2,"never heard back about an interview",0);pub("press",-.3,`You never answered ${j.nm}`);return`${j.nm} wrote that you did not return the call.`}};
// ============================================================ committee chair: a real contest decided by relationships and what you did for people
// Whoever stays out, or backs somebody else, is no longer a candidate: the committee used to hand them the gavel anyway.
const chrOut=d=>{if(d.cand.some(id=>id!==0))d.cand=d.cand.filter(id=>id!==0)};
STY.chr={title:s=>`The ${s.d.cm} chair`,
 step(s){const d=s.d,age=G.n.q-s.t0;
  // Only members of the chamber's majority can take the gavel: whoever loses the seat, moves on or loses the majority is out of the race (an official out of office was still asked to call the committee, found 2026-12-31).
  {const maj=G.ld[d.ch]&&G.ld[d.ch].maj,in0=d.cand.includes(0),here=new Set(members(d.ch).filter(m=>m.p===maj).map(m=>m.id));d.cand=d.cand.filter(id=>here.has(id));
   if(in0&&!d.cand.includes(0))sxLog(s,members(d.ch).some(m=>m.P)?"Your party lost the majority, so you are out of the race for the gavel.":"You left the chamber, so you are out of the race for the gavel.");
   if(!d.cand.length){sxEnd(s,"Nobody who wanted the gavel is still in the majority, so the leaders named the chair.");return}}
  if(age>=3){const M=members(d.ch),C=G.cm[d.ch].find(c=>c.id==d.cid);if(!C){sxEnd(s);return}
   const sc=d.cand.map(id=>{const m=who(id);if(!m)return[id,-9];const maj=M.filter(x=>x.p==m.p&&C.mem.includes(x.id));let v=0;for(const x of maj){if(x.id==id)continue;const base=m.P?x.rel/50:(x.al==id?.8:hn(x.id+id,5)*.6-.3)-Math.abs(x.ideo-m.ideo)*.5+(x.fac==m.fac?.3:0);v+=base}return[id,v/Math.max(1,maj.length)+(m.yrs||0)*.04+(m.amb||0)*.15+(d.sup[id]||0)+.05*gs()]}).sort((a,b)=>b[1]-a[1]),w=who(sc[0][0]);
   G.cmo=G.cmo||{};G.cmo[d.ch+d.cid]=w.id;C.chair=w.id;organize(d.ch);IX=null;d.win=w.id;sxLog(s,`${w.nm} wins the ${d.cm} chair${w.P?" — you":""}.`);
   news(`${w.nm} takes the ${d.cm} gavel`,`${w.nm} won the committee’s ${CHN[d.ch]} members’ vote. ${w.P?`${G.me.nm}’s coalition delivered.`:""}`,undefined,w);
   for(const id of d.cand){const m=who(id);if(!m||m.id==w.id)continue;if(!m.P){chron(m,`Lost the ${d.cm} chair race`);remember(m,"note",-1,"lost the chair race to someone else",0)}}if(w.P){milestone("chair"+d.cid,`You became chair of the ${d.cm} committee`);moment("chair"+d.cid,"Leadership",`Chair of the ${d.cm} committee`,[["The vote:",`your own party’s members on the committee chose you over ${d.cand.filter(id=>id!=0).map(id=>(who(id)||{nm:"a rival"}).nm).join(", ")}.`],["What it means:","you decide which bills get hearings and markups; every sponsor in this committee now needs you."],["The cost:","chairs are held to their pledges and are blamed when the committee stalls."]]);G.trk=(G.trk||0)+1}else if(d.cand.includes(0)&&(d.sup[0]>0||d.work)){const m=w;remember(m,w.rel>=0?"help":"slight",w.rel>=0?2:-3,w.rel>=0?"you were a fair rival in the chair race":"you ran against them",0)}sxEnd(s)}},
 ask(s){const d=s.d,age=G.n.q-s.t0,me=G.me;if(age>=3||pch()!==d.ch||!d.cand.includes(0))return null;const opts=[],cand=d.cand.map(id=>who(id)).filter(Boolean),rivals=cand.filter(m=>!m.P);
  opts.push({id:"work",l:"Work the committee’s members (1 slot)",lock:sxLock(d.cand.includes(0),"you are not a candidate")||sxLock(d.work<3,"you have called everyone")});
  opts.push({id:"pledge",l:"Pledge your first hearing to the largest faction",lock:sxLock(d.cand.includes(0),"you are not a candidate")||sxLock(!d.pl,"already pledged")});
  opts.push({id:"back",l:`Drop out, back ${rivals[0]?rivals[0].nm:"a rival"} and ask for a favor`,lock:sxLock(rivals.length>0,"no other candidate remains")||sxLock(!d.bk,"already did")});opts.push({id:"ign",l:"Stay out of the contest"});
  const M=members(d.ch).filter(x=>x.p==me.p);return{t:`Committee chair race: ${d.cm}`,body:`${cand.map(m=>m.nm+(m.P?" (you)":"")).join(", ")} are running for the ${d.cm} chair. ${M.filter(m=>m.rel>=10).length} of your caucus colleagues count as friends. The vote is in about ${Math.max(1,3-age)==1?"a quarter":Math.max(1,3-age)+" quarters"}.`,why:"Chairs are chosen by their own party’s members on the committee. Seniority, ambition and what members owe you decide it; there is no flat bonus for being the player.",dl:2,opts}},
 act(s,oid){const d=s.d,me=G.me;
  if(oid=="work"){if(!sxSlot())return false;d.work++;const C=G.cm[d.ch].find(c=>c.id==d.cid),M=members(d.ch).filter(x=>x.p==me.p&&C&&C.mem.includes(x.id)&&!x.P),good=M.filter(x=>x.rel>=8).length;d.sup[0]=(d.sup[0]||0)+.1+.07*good/Math.max(1,M.length)*5;for(const x of M.slice(0,3))remember(x,"met",1.5,"called about the chair vote",0);return`${good} member${good==1?"":"s"} said they could back you; ${M.length-good} ${M.length-good==1?"is":"are"} uncommitted or opposed.`}
  if(oid=="pledge"){d.pl=1;d.sup[0]=(d.sup[0]||0)+.14;G.dl.push({id:G.did++,q:G.n.q,st:"open",k:"pledge",by:"me",mid:0,t:`give the largest faction a hearing as chair`,due:G.n.q+6});return"You promised a hearing; it is now a tracked promise."}
  if(oid=="back"){const r=d.cand.map(id=>who(id)).find(m=>m&&!m.P);if(!r||d.bk)return false;d.bk=1;d.sup[r.id]=(d.sup[r.id]||0)+.15;mkDeal({k:"favor",by:"them",mid:r.id,t:`return the favor for backing them in the ${d.cm} chair race`});remember(r,"help",8,"you backed them for chair",0);chrOut(d);return`You dropped out and backed ${r.nm}, who owes you.`}
  chrOut(d);return"You are out of the race. The other candidates will settle it."},auto(s){chrOut(s.d);return"You sat out the race."}};
// ============================================================ a colleague who has made opposing you personal
// Born from the relationship memories the player has actually earned (relOf <= -20 with a seasoned member of their chamber). While it lasts the rival is in a
// marked rival (m.rv: the vote model's "their rivalry with you" term applies to every bill you sponsor and they refuse meetings while hostile) and spreads doubts to
// colleagues; it replaces the old two-button rival notice in office.js; the player can mend it, answer it, work the colleagues, or let it harden. Nothing here is a flat bonus: it all goes through remember()/V().
// A colleague becomes a rival when the relationship has soured for good: -10 or worse, or -5 for someone you fought in a campaign. (The old bar of -20 was never reached
// in 24 scripted careers: the lowest standing anyone fell to was about -11, because every memory fades.)
const rivalReady=m=>{const r=m.rel||0;return r<=-10||(!!m.rv&&r<=-5)};
const rvlFd=(r,on)=>{r.rv=on?1:0};
// A rival does more than gossip: when one of your bills reaches a stage where votes matter in their chamber and they oppose it, they line up a few
// swing colleagues of their own party against it (a recorded "promise to oppose", the same term a negotiated commitment uses in reverse).
// Deterministic (no random draw); at most three members per bill, once per bill; talking a colleague round (conversation "ask") replaces the pledge.
function rivalWork(r,d){for(const b of G.bills){if(b.sp.id!=0||b.req||b.rw||b.ch!=d.ch||!(b.st=="calendar"||(b.st=="committee"&&(b.age||0)>=2)))continue;
  const bb=bv(b,b.ver[b.ch]||b.p);if(V(r,bb)>=.2)continue;
  const pool=members(b.ch).filter(x=>!x.P&&x.id!=r.id&&x.p==r.p&&!(b.cmt&&b.cmt[x.id])).map(x=>({x,v:V(x,bb)})).filter(e=>e.v>-.5&&e.v<.5).sort((a,c)=>a.v-c.v||a.x.id-c.x.id).slice(0,2+Math.min(1,d.esc||0));
  if(!pool.length)continue;b.cmt=b.cmt||{};b.rw=r.id;b.rwl=pool.map(e=>e.x.id);for(const e of pool){b.cmt[e.x.id]=-1;remember(e.x,"slight",-.5,`${r.nm} asked them to oppose your ${b.t}`,b.id)}
  log(b,b.ch,"whip",`${r.nm} (${r.p}), your rival, lined up ${pool.map(e=>e.x.nm).join(", ")} against the bill.`);d.hit=(d.hit||0)+pool.length;
  post("chair",{key:"rw"+b.id,mid:pool[0].x.id,bill:b.id,ch:b.ch,t:`${r.nm} is working against “${b.t}”`,body:`Your rival ${r.nm} (${r.p}) has asked ${pool.map(e=>e.x.nm).join(", ")} to oppose your ${b.t}, and they have agreed. Each of them is a vote you were not counting as lost.`,why:"A pledge to oppose can be undone: talk to a colleague and win them back, or end the rivalry with their leader.",dl:3,opts:[{id:"talk",l:`Talk to ${pool[0].x.nm}`},{id:"ok",l:"Noted"}],pri:2})}}
function rivalRelease(id){for(const b of G.bills)if(b.rw===id){for(const k of b.rwl||[])if(b.cmt&&b.cmt[k]==-1)delete b.cmt[k];b.rwl=[]}}
STY.rvl={gap:8,title:s=>`${sxWho(s,"r").nm} has made opposing you personal`,
 scan(){if(!PLLEG()||!G.me||!G.me.P)return[];const ch=pch();if(!ch||sxOpen().some(s=>s.k=="rvl"))return[];const X=G.sx;X.rv=X.rv||{};
  return members(ch).filter(m=>!m.P&&rivalReady(m)&&(m.yrs>=2||m.bt||G.ld[ch].lead==m.id)&&G.n.q-(X.rv[m.id]==null?-99:X.rv[m.id])>=24).sort((a,b)=>a.rel-b.rel).slice(0,2).map(m=>({key:"rvl"+m.id,sc:G.home,w:.6+Math.min(1.6,-m.rel/30),cool:16,go:()=>STY.rvl.mk(m)}))},
 mk(m){const X=G.sx,ch=pch(),me=G.me,e=(m.mem||[]).filter(x=>wt(x)<0).sort((a,b)=>wt(a)-wt(b))[0];X.rv=X.rv||{};X.rv[m.id]=G.n.q;
  const t=sxMake("rvl",G.home,{r:{k:"p",id:m.id}},{ch,rs:e&&e.t?e.t:"",esc:0,tr:0,cov:0,pb:0,hit:0},
   `${m.nm} (${PN(m.p)}, ${CHN[ch]}) stopped working with you. ${e&&e.t?`The sharpest entry in their memory of you: “${e.t}”.`:"It began with a string of disagreements."} Colleagues now say it is personal.`,
   {her:`${m.nm} is turning colleagues against ${me.nm}.`,dis:`${me.nm} has made an enemy in the ${CHN[ch]}.`});
  rvlFd(m,1);chron(m,`Open rivalry with ${me.nm}`);sxLog(t,`${m.nm} began telling colleagues you cannot be trusted.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,r=who(s.cast.r.id),age=G.n.q-s.t0;if(!r||!PLLEG()||!members(d.ch).includes(r)){if(r)rvlFd(r,0);sxEnd(s,"Your paths no longer cross.");return}
  if(d.tr){if(age>=1){rvlFd(r,0);rivalRelease(r.id);remember(r,"note",2,"agreed to a truce",0);sxEnd(s,`${r.nm} and you settle into an uneasy truce.`)}return}
  rvlFd(r,1);const pool=members(d.ch).filter(x=>!x.P&&x.id!=r.id&&x.p==r.p);for(let i=0;i<(d.cov?1:2+Math.min(2,d.esc));i++){const x=pick(pool);if(x){remember(x,"slight",-1,`${r.nm} warned them about you`,0);d.hit++}}
  rivalWork(r,d);
  if(s.stg==0&&age>=2){sxStage(s,1);sxLog(s,`${r.nm} takes it public.`);sxCover(s,`${r.nm} goes after ${G.me.nm}`,`Colleagues say ${r.nm} (${PN(r.p)}) has been working the ${CHN[d.ch]} against ${G.me.nm}. ${d.pb?"The attack has been answered on the record.":"There has been no public reply."}`,"","");if(!d.pb)pub("press",-.4,`${r.nm} attacked you and you did not answer`)}
  else if(s.stg==1&&age>=2){rvlFd(r,0);remember(r,"slight",-2,"the rivalry hardened",0);sxEnd(s,`The rivalry with ${r.nm} settles into a cold war. Neither of you has forgotten.`)}},
 ask(s){const d=s.d,r=who(s.cast.r.id);if(!r||d.tr||G.off<0)return null;const hi=r.rel<-45,opts=[];
  if(s.stg==0){opts.push({id:"meet",l:`Ask ${r.nm} to lunch and clear the air (1 slot)`,lock:sxLock(!hi,"they will not take the meeting yet")});opts.push({id:"ans",l:`Answer ${r.nm} on the record (1 slot)`});opts.push({id:"bloc",l:"Work the colleagues they are courting (1 slot)",lock:sxLock(!d.cov,"already done")});opts.push({id:"ign",l:"Stay above it"})}
  else{opts.push({id:"meet",l:`Offer ${r.nm} a public truce (1 slot)`,lock:sxLock(!hi,"they will not take the offer")});opts.push({id:"ans",l:`Hit back at ${r.nm} on the floor (1 slot)`,lock:sxLock(!d.pb,"you already answered on the record")});opts.push({id:"bloc",l:"Work the colleagues they are courting (1 slot)",lock:sxLock(!d.cov,"already done")});opts.push({id:"ign",l:"Let it run its course"})}
  return{t:`Rivalry: ${r.nm}`,body:s.stg==0?`${r.nm} (${PN(r.p)}) is telling colleagues you cannot be trusted.${d.hit?` ${d.hit==1?"One member has":nn(d.hit,"member")+" have"} already heard it.`:""} Their view of you: ${relLbl(r).replace(/^has (not dealt with|met) you.*$/,"unknown")}.`:`${r.nm} has gone public. Members read the newspaper and watch what you do next.`,why:"People decide what to do about a rival from their memory of what happened. A private meeting works when the other person is not hostile; a public answer shows strength to everyone else and hardens the rival; time spent with the colleagues they are courting blunts the damage. Ignoring it lets the doubts spread.",dl:2,opts}},
 act(s,oid){const d=s.d,r=who(s.cast.r.id),me=G.me;if(!r)return"";
  if(oid=="meet"){if(!sxSlot())return false;const p=cl(.5+.008*r.rel+(r.p==me.p?.1:-.05)-.12*d.esc+(s.stg==1?-.1:0),.12,.85);if(rnd()<p){d.tr=1;rvlFd(r,0);remember(r,"help",s.stg==1?5:7,"you reached out to clear the air",0);return`${r.nm} heard you out. “We can work like adults.”`}remember(r,"slight",-2,"the meeting went badly",0);d.esc++;return`${r.nm} listened and left unmoved.`}
  if(oid=="ans"){if(!sxSlot())return false;d.pb=1;d.esc++;remember(r,"slight",-5,"you answered them in public",0);pub("press",.5,`You answered ${r.nm} on the record`);sxCover(s,`${me.nm} answers ${r.nm}`,`${me.nm} told reporters the attacks were “about me, not about the bills.”`,"","");return`You made your case in public. ${r.nm} will not forget it.`}
  if(oid=="bloc"){if(!sxSlot())return false;d.cov=1;const M=members(d.ch).filter(x=>!x.P&&x.id!=r.id&&x.p==r.p).slice(0,3);for(const x of M)remember(x,"met",1.5,"you made your case before the rival did",0);return`You spoke with ${nn(M.length,"colleague")}. The doubts will spread more slowly.`}
  return""},auto:s=>{s.d.esc++;return"They took your silence for weakness."}};
// ============================================================ an ally under fire: the positive counterpart of a rivalry. The attack is about something they did for you.
STY.ald={gap:10,title:s=>`${sxWho(s,"a").nm} is under attack for backing you`,
 scan(){if(!PLLEG()||!G.me||!G.me.P)return[];const ch=pch();if(!ch||sxOpen().some(s=>s.k=="ald"))return[];const X=G.sx;X.ad=X.ad||{};
  return members(ch).filter(m=>!m.P&&(m.rel||0)>=25&&(m.yrs>=2||m.bt)&&(m.mem||[]).some(x=>wt(x)>0&&x.t)&&G.n.q-(X.ad[m.id]==null?-99:X.ad[m.id])>=24).sort((a,b)=>b.rel-a.rel).slice(0,2).map(m=>({key:"ald"+m.id,sc:G.home,w:.45+Math.min(1.2,m.rel/60),cool:20,go:()=>STY.ald.mk(m)}))},
 mk(m){const X=G.sx,ch=pch(),me=G.me,e=(m.mem||[]).filter(x=>wt(x)>0&&x.t).sort((a,b)=>wt(b)-wt(a))[0];X.ad=X.ad||{};X.ad[m.id]=G.n.q;
  const t=sxMake("ald",G.home,{a:{k:"p",id:m.id}},{ch,why:e.t,st:0},
   `${m.nm} (${PN(m.p)}, ${CHN[ch]}) is being attacked at home for ${e.t.replace(/^(you|they)\s+/,"")}. Their opponents say they are your creature. They have not asked for anything yet; they are waiting to see whether you will.`,
   {her:`${m.nm} is catching heat for standing with ${me.nm}.`,dis:`${m.nm}’s opponents say ${me.nm} has captured them.`});
  sxLog(t,`The attack on ${m.nm} began after “${e.t}”.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,a=who(s.cast.a.id),age=G.n.q-s.t0;if(!a||!PLLEG()||!members(d.ch).includes(a)){sxEnd(s,!a?"The matter passed.":!PLLEG()?`You left the legislature before ${a.nm}’s fight was settled.`:`${a.nm} left the chamber before the fight was settled.`);return}
  if(d.st==2){sxEnd(s,`${a.nm} took the silence as an answer.`);return}
  if(!d.st&&age>=3){remember(a,"slight",-3,"you said nothing while they were attacked for backing you",0);sxEnd(s,`${a.nm} weathered the attack without you. They noticed.`);return}
  if(d.st==1&&age>=(d.at||0)+2){const bl=G.bills.find(b=>b.sp.id==0&&!b.req&&b.ch==d.ch&&(b.st=="committee"||b.st=="calendar")&&!(b.cmt&&b.cmt[a.id]));
   if(d.st1&&bl&&V(a,bv(bl,bl.ver[bl.ch]||bl.p))>-.9){bl.cmt=bl.cmt||{};bl.cmt[a.id]=1;mkDeal({k:"vote",by:"them",mid:a.id,bill:bl.id,t:bl.t,why:"they remember who stood with them"});remember(a,"help",3,"repaid you by committing to your bill",bl.id);sxEnd(s,`${a.nm} came to you unprompted: “You stood with me when it cost you. I will vote for ${bl.t}.”`)}
   else{remember(a,"help",2,"remembers who stood with them",0);sxEnd(s,`${a.nm} came through it. “I will not forget who was there.”`)}}},
 ask(s){const d=s.d,a=who(s.cast.a.id);if(!a||d.st||G.off<0)return null;
  return{t:`Ally under fire: ${a.nm}`,body:`${a.nm} (${PN(a.p)}) is attacked at home over “${d.why}”. Their view of you: ${relLbl(a)}. Standing with them in public will cost you with their opponents; saying nothing costs them.`,why:"Allies are made when helping them costs something. A public defense is remembered by the ally and held against you by their opponents; quiet advice costs little and earns less; staying away is also remembered.",dl:3,
   opts:[{id:"stand",l:`Stand with ${a.nm} in public (1 slot)`},{id:"quiet",l:`Advise ${a.nm} privately (1 slot)`},{id:"away",l:"Keep your distance"}]}},
 act(s,oid){const d=s.d,a=who(s.cast.a.id),me=G.me;if(!a)return"";
  if(oid=="stand"){if(!sxSlot())return false;d.st=1;d.at=G.n.q-s.t0;d.st1=1;remember(a,"help",6,"you stood with them in public when it cost something",0);
   const foes=members(d.ch).filter(x=>!x.P&&x.p!=a.p&&x.id!=a.id).slice(0,3);for(const x of foes)remember(x,"slight",-1.5,`you defended ${a.nm}`,0);
   sxCover(s,`${me.nm} defends ${a.nm}`,`${me.nm} told reporters the attack on ${a.nm} was “about punishing people for doing their jobs.”`,"","");pub("press",.3,`You defended ${a.nm}`);return`You put your name next to ${a.nm}’s. Their opponents took note.`}
  if(oid=="quiet"){if(!sxSlot())return false;d.st=1;d.at=G.n.q-s.t0;remember(a,"help",3,"you advised them privately",0);return`${a.nm} was grateful for the advice.`}
  if(oid=="away"){d.st=2;remember(a,"slight",-4,"you kept your distance when they were attacked for backing you",0);return`You stayed out of it.`}
  return""},auto:s=>"You did not call, and they handled it alone."};
// ============================================================ a constituent with a real problem at a real agency (the human scale of government)
const CON_JOB=["retired machinist","home health aide","small-bakery owner","night-shift nurse","veteran","community college student","truck driver","widowed schoolteacher","dairy farmer","line cook","warehouse supervisor","school bus driver","laid-off paper-mill worker","hospice volunteer","church secretary","long-haul dispatcher","dental hygienist","retired postal carrier","single father of three","apple grower","hotel housekeeper","army reservist","food-bank coordinator","roofer"],
 CON_ISS={wel:["a workers’ compensation claim","benefits"],hlt:["a health coverage renewal","coverage"],hou:["a rent-assistance application","housing aid"],edu:["a student-aid hearing","student aid"],inf:["a driveway and road-access permit","permits"]},
 // A member of Congress or a President is asked about federal departments, never a state permit: "our office cannot intervene in matters under the jurisdiction of local or state governments" (Congressional Research Service, RL33209, opened 2026-12-31). Sources per matter: docs/research/casework.md. [what waits, how a pile of such cases is named, who can have one]
 CON_ISF={wel:["an unpaid-wage complaint","unpaid-wage",/aide|nurse|driver|cook|supervisor|worker|dispatcher|hygienist|father|housekeeper|roofer/],hlt:["a HealthCare.gov coverage appeal","coverage"],hou:["a fair-housing complaint","fair-housing"],edu:["a student-loan forgiveness application","student-loan",/nurse|schoolteacher|bus driver|coordinator|hospice|veteran|reservist/],inf:["an airline refund complaint","airline complaint"]},
 // What this person waits for. Cases opened before 2026-12-31 (no d.w) keep the words they were opened with.
 conIss=(l,iss,job,old)=>l!="F"||old?!old?CON_ISS[iss]:iss=="wel"?["a disability benefit appeal","benefits"]:CON_ISS[iss]:iss=="hlt"&&/retired|widowed/.test(job||"")?["a Medicare claim","Medicare"]:CON_ISF[iss],
 conFit=(l,iss,job)=>{const f=l=="F"&&CON_ISF[iss]&&CON_ISF[iss][2];return!f||f.test(job||"")};
// A department without a backlog has no excuse, and each case says so in its own way.
const conLie=(l,a,c)=>{const n=agNm(l,a.id);return[`The ${n} has no backlog, so this file has simply been left lying.`,`The ${n} is not behind on its work. Somebody there has put this one aside.`,`Other people’s files at the ${n} move in weeks. Nobody can say why this one does not.`,`The ${n} has sent the same form back twice and asked for the same papers again.`,`Each call to the ${n} reaches a different person, and none of them has the file.`][Math.floor(hn(c.id,97)*5)%5]};
const jr0=()=>G.sx.jr.find(j=>j.beat=="labor")||G.sx.jr[0];
// Some people do not want their name in the paper, and say so. A department that has read about itself because of the player answers their calls less readily for two years.
const conPriv=c=>hn(c.id,83)<.55,conSaid=c=>conPriv(c)?` ${c.nm} had asked you to keep it private. They trust you less now, and so does the public, a little.`:"",conSore=a=>a.pq!=null&&G.n.q-a.pq<8;
STY.con={gap:3,title:s=>{const a=s.cast.a,d=a&&AGD.find(x=>x[0]==a.id),nm=sxWho(s,"c").nm,ag=s.d&&agOf(s.d.l,s.d.aid),iss=ag&&CON_ISS[ag.iss]?conIss(s.d.l,ag.iss,(who(s.cast.c.id)||{}).job,!s.d.w):null,dn=d?d[1]:"state",v=(s.id||0)%4;
  // The same kind of case reads differently from one to the next; the wording follows the case id, so a reloaded game reads the same.
  return v==0||!iss?`${nm} is stuck in the ${dn} department`:v==1?`${nm} has been waiting on ${iss[0]}`:v==2?`${nm} asks your office to chase ${s.d.l=="F"&&s.d.w?iss[0]:iss[1]}`:`${nm}: ${iss[0]} has gone nowhere`},
 scan(){if(!G.ex||G.off<0)return[];const l=sxLv()=="F"?"F":"S",o=[];for(const a of G.ex.ag[l]){if(!CON_ISS[a.iss]||a.id=="com"||a.id=="jus")continue;const bad=(70-a.perf)/40+a.bk/60;o.push({key:"con"+l+a.id,sc:G.home,w:.7+Math.max(0,bad)*1.5,cool:5,go:()=>STY.con.mk(l,a)})}return o},
 mk(l,a){const X=G.sx,S=G.S[G.home];X.cs=X.cs||[];const old=X.cs.map(id=>who(id)).filter(m=>m&&m.cn&&Math.abs(relOf(m))>=2&&!m.cb&&conFit(l,a.iss,m.job));
  let c=old.length&&rnd()<.4?pick(old):null;const again=!!c;if(!c){c=Object.assign(sxPerson(S.lean,rnd()<.5+S.lean/100?"D":"R"),{job:pick(CON_JOB.filter(j=>conFit(l,a.iss,j))),now:"constituent",cn:1});lifeRest(c);G.pool[c.id]=c;X.cs.push(c.id)}
  const nm=AGT[l][a.id],iss=conIss(l,a.iss,c.job),mo=Math.round(3+a.bk/4+rnd()*3),h=headOf(a);
  const t=sxMake("con",G.home,{c:{k:"p",id:c.id},a:{k:"a",id:a.id,l},...(h?{o:{k:"p",id:h.id}}:{})},{l,aid:a.id,res:0,call:0,mo,again,w:1},
   `${c.nm}, ${aAn(c.job)} ${c.job}, has waited ${nn(mo,"month")} on ${iss[0]}. ${a.bk>=1?agfSays(l,a):conLie(l,a,c)}${again?` You helped ${c.nm} before; ${relOf(c)>0?"they remember it":"they remember how that went"}.`:""}`,{her:`${capFirst(aAn(c.job))} ${c.job} says ${l=="F"?"Washington":"state bureaucracy"} is failing ordinary people.`,dis:"Critics say another case shows the agency cannot manage its caseload."});
  sxLog(t,`${c.nm} wrote to your office about ${iss[0]}.`);return t},
 // The wait goes on, three months a quarter, until the case is settled or closed. Every page reads it here.
 wait(s){const L=s.act[s.act.length-1],q=s.d.res&&L?L.q:s.open?G.n.q:s.end;return s.d.mo+3*Math.max(0,q-s.q)},
 whyNow(s){return s.d.mo==null?s.why:String(s.why).replace(/has waited \d+ months?/,`has waited ${nn(STY.con.wait(s),"month")}`)},
 urgent:()=>false,
 step(s){const d=s.d,a=agOf(d.l,d.aid),c=who(s.cast.c.id),age=G.n.q-s.t0;if(!a||!c){sxEnd(s);return}
  if(d.res&&age>=1){sxEnd(s,`${c.nm}’s case was settled${d.how?` (${d.how})`:""}. A thank-you note arrives.`);return}
  if(!d.res&&s.stg==0&&age>=3){sxStage(s,1);sxLog(s,`${c.nm} gives up on the agency and goes to the paper.`);sxCover(s,`${c.nm}: ${conIss(d.l,a.iss,c.job,!d.w)[0]} stuck for ${STY.con.wait(s)} months`,`${c.nm}, ${aAn(c.job)} ${c.job}, tells the ${OUT[jr0().out].n} that the ${AGT[d.l][d.aid]} has not answered. ${s.acted?"Your office says it is working on it.":"Your office did not return calls."}`,"","");if(!s.acted){remember(c,"slight",-5,"your office ignored them",0);if(G.off>=0)pub("service",-.5,`You ignored a constituent’s case at the ${agDp(d.l,d.aid)}`)}}
  else if(!d.res&&s.stg==1&&age>=3)sxEnd(s,`${c.nm}’s case dragged on without a decision.`)},
 ask(s){const d=s.d,a=agOf(d.l,d.aid),c=who(s.cast.c.id);if(!a||!c||s.stg>0||d.res||G.off<0)return null;const h=headOf(a),opts=[];
  opts.push({id:"call",l:`Call ${h?h.nm:"the agency"} about the case (1 slot)`});
  opts.push({id:"staff",l:"Have your office chase the file ("+omny(10)+")",lock:sxLock((G.bud||0)>=10,"your office budget is too low")});
  opts.push({id:"hear",l:"Use an oversight hearing to ask about caseloads (1 slot)",lock:sxLock(PLLEG()&&sxLv()==d.l,"only a member of that government’s legislature can")});
  opts.push({id:"order",l:"Direct the agency to expedite it",lock:sxLock(PLGOV()&&d.l=="S"||G.off==2&&d.l=="F","only the chief executive directs this agency")});
  opts.push({id:"press",l:"Tell a reporter about the case"});opts.push({id:"ign",l:"Refer them to the agency help line"});
  return{t:`Constituent case: ${c.nm}`,body:`${STY.con.whyNow(s)} ${conPriv(c)?`${c.nm} would rather keep this out of the papers.`:`${c.nm} says you can tell the story if it helps.`}${conSore(a)?` The department has been careful with you since you took an earlier case to the press.`:""}`,why:"Calling works when the agency head trusts you and the backlog is small. Staff time costs office money. Skipping the line can look like favoritism, and the press helps only if the agency is failing.",dl:3,opts}},
 act(s,oid){const d=s.d,a=agOf(d.l,d.aid),c=who(s.cast.c.id),h=headOf(a),jr=jr0(),ok=(p,how)=>{if(odds(cl(p,.08,.92))){d.res=1;d.how=how;remember(c,"help",7,"your office got their case moving",0);if(G.off>=0)pub("service",.5,`Your office untangled ${c.nm}’s case at the ${agDp(d.l,d.aid)}`);return true}return false};
  if(oid=="call"){if(!sxSlot())return false;d.tried=1;if(h)remember(h,"note",.5,"you called about a constituent",0);return ok(.35+.004*(h?relOf(h):0)-a.bk/160+(a.perf-50)/300+(PLGOV()||G.off==2?.2:0)-(conSore(a)?.2:0),"after your call")?`${h?h.nm:"The agency"} found the file and promised a decision within weeks.`:`${h?h.nm:"The agency"} said the case is “in the queue” and promised nothing.`}
  if(oid=="staff"){d.tried=1;G.bud=(G.bud||0)-10;return ok(.62-a.bk/220,"your staff chased it")?"Your caseworker found a missing form and walked it through.":a.bk>=1?"Your caseworker could not move it; the delay is systemic.":"Your caseworker could not move it: nobody at the agency would take charge of the file."}
  if(oid=="hear"){if(!sxSlot())return false;d.tried=1;a.ov=(a.ov||0)+2;a.hx=(a.hx||0)+2;if(h)remember(h,"slight",-2,"you used a hearing over a single case",0);pub("service",.2,"You pressed an agency on caseloads");return ok(.6-a.bk/250,"after the hearing")?"The agency’s head promised answers and the file moved that week.":"The head blamed staffing; the file did not move."}
  if(oid=="order"){a.bk=Math.min(40,a.bk+2);if(h)remember(h,"slight",-2,"you overruled their queue",0);d.res=1;d.how="by your order";remember(c,"help",7,"you ordered their case expedited",0);if(rnd()<.35){sxCover(s,"Executive’s office bumped one constituent ahead of the line",`${jr.nm} reports that ${c.nm} was moved to the front of the queue after contacting the chief executive.`,"Advocates ask why others waiting months got no such help.","");pub("integrity",-.6,"You jumped one constituent ahead of the line");remember(jr,"note",-1,"",0)}return`The file was decided within days. ${h?`${h.nm} had to pull people off other cases to do it, so everyone else waits longer.`:"Everyone else in the line waits longer."}`}
  if(oid=="press"){a.pq=G.n.q;if(conPriv(c)){remember(c,"slight",-9,"you put their name in the paper after they asked you not to",0);pub("integrity",-.6,`You took ${c.nm}’s private case to the papers`)}const real=hidden(a.perf<52||a.bk>14);remember(jr,"help",2,"brought them a case",0);if(real){a.hx=(a.hx||0)+3;if(h)remember(h,"slight",-3,"you took a case to the press first",0);const got=ok(.8,"after press attention");sxCover(s,`${c.nm} vs. ${AGT[d.l][d.aid]}`,`${jr.nm} documents long waits at ${AGT[d.l][d.aid]}.`,"","");return(got?"The story ran; the agency suddenly found the file.":"The story ran. The agency said it is looking into it, and the file has not moved.")+conSaid(c)}
   remember(jr,"note",-1,"the case was already moving",0);if(!d.tried)pub("integrity",-.5,"You went to the press before asking the agency");d.res=1;d.how="a decision letter had already gone out";remember(c,"note",2,"",0);return"The reporter found a decision letter had already been mailed. "+(d.tried?conPriv(c)?"You had asked the agency first, so that part looks fair.":"You had asked the agency first, so nobody blames you.":"You had not asked the agency first, so you look hasty and lose some public trust.")+conSaid(c)}
  return""},auto:s=>"The case sat in the queue."};

// ============================================================ out of office (M11): standing is rebuilt through relationships, organization, public work and real openings, never cash
// Persistent state lives in G.me.oo {org: volunteer/party organization, gnd/end: stock waiting for the next campaign, roles, adv: advocacy coalition, brd: board seat, proj: finished projects}
const OOG={edu:"tea",hlt:"hos",wel:"sen",hou:"ten",inf:"cha"},OUTK=["out","spe","vac"],oo=()=>G.me.oo||(G.me.oo={org:0,gnd:0,end:0,roles:[],proj:0,adv:null,brd:null});
// push a gain into the live campaign if one exists; otherwise bank it for the next one (nid/fav live on the person between campaigns)
function ooC(k,v){const C=G.camp,me=G.me,o=oo();if(k=="nid"&&v>0){const cur=C&&!C.dead?cs(C,me).nid:pwNid();v*=cl((100-cur)/75,.1,1.2)}if(C&&!C.dead){const s=cs(C,me);s[k]=k=="end"?Math.min(3,s[k]+v):cl(s[k]+v,k=="fav"?-60:0,k=="fav"?60:100)}else if(k=="nid"){const hk=homeKnown();me.nid=cl((me.nid||fame())+v,3,98);if(hk>0&&v>0){me.hk.v=cl(hk+v,0,97);me.hk.q=G.n.q}}else if(k=="fav")me.fav=cl((me.fav||0)+v,-60,60);else o[k]=(o[k]||0)+v}
// Recurring out-of-office work pays less when it is repeated at once: a committee that saw you last quarter has less to learn from seeing you again. Returns the share of the full effect.
// A plan for the year is steady work by design and counts in full every quarter: it used to be paid as a repeat, at 45%, without saying so.
function ooRec(k){const o=oo(),L=o.last||(o.last={}),d=L[k]==null?9:G.n.q-L[k],pl=G.sx&&sxOpen().some(x=>x.k=="out"&&x.plan==k);L[k]=G.n.q;return pl||d>=4?1:d>=2?.7:.45}
// Colleagues who remember your work out of office endorse you when you run again: one point of endorsement for every five who back you, up to one and a half.
function ooEndorse(){const m=G.me;if(!m||!m.oo||!(m.oo.eps||m.lost))return 0;return Math.min(1.5,ooStand().al*.2)}
function ooOrg(v){const o=oo();o.org=cl(o.org+v,0,40);ooC("gnd",v)}
function ooStand(wide){const me=G.me,o=oo(),own=CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p),al=own.filter(m=>m.rel>=8).length;let poll="";
 try{const C=G.camp;if(C&&!C.dead&&inRace(C)){const x=pollAsMe(C),mine=C.ind?100*x.V[C.ind===me?"I":me.p]:me.p=="D"?x.sh:100-x.sh;poll=` A poll today would put you at ${Math.round(mine)}% in the race for ${C.k=="gov"?"governor":C.k=="pres"?"president":"the "+kn(contestOffice(C))}.`}}catch(e){}
 return{al,own,txt:`Where you stand: about ${Math.round(wide?(me.nid!=null?me.nid:fame()):pwNid())}% of voters know your name, ${al} party colleague${al==1?" backs":"s back"} you, your volunteer organization is ${o.org<3?"almost nothing":o.org<9?"small":o.org<18?"solid":"formidable"}.${(x=>x.length?` You ${x.length>1?x.slice(0,-1).join(", ")+" and "+x[x.length-1]:x[0]}.`:"")([o.roles.length?`are ${o.roles.map(r=>r=="chair"?"county party chair":r).join(" and ")}`:"",o.adv?`work with the ${GNAME(o.adv.g)}`:"",o.brd?`sit on the ${AGT[o.brd.l][o.brd.ag]} board`:""].filter(Boolean))}${poll}`}}
// ---- the rival out of office: the person who beat you stays a character. Their real record, their seat and your standing with them drive the options.
// me.nem = {id, q, k} is set when a race is lost (career.js); it is optional, so old saves simply have no rival until the next loss.
// Each rival action is a row in RVA ({l: label, lock: reason or "", act: (s,m,o,f) => text}), so a personality can later change what a rival allows or how they answer.
function nemOf(){const n=G.me&&G.me.nem;if(!n)return null;const m=who(n.id);if(!m||m.P)return null;const gone=!!m.out||m.now==null&&m.out!=null;
 const dk=districtProfile(G.me.dst);let pt=null;
 try{const R=recOf(m).slice(0,14);const v=R.find(r=>r.y===0&&r.law&&r.sp&&r.sp.id!==m.id);if(v)pt={t:v.t,q:v.q,how:"voted against"};}catch(e){}
 return{n,m,gone,pt}}
const rvOddsP=()=>cl(.55+.003*(G.me.nid||fame()),.2,.85),rvOddsM=r=>cl(.45+.008*r.m.rel+(r.m.p==G.me.p?.1:-.05),.12,.85),rvIn=p=>p>=.7?"likely":p>=.5?"about even":p>=.35?"unlikely":"a long shot";
// A rival you pointed to or made peace with carries that into the next campaign against you (contest.js csNew and the attack step).
const rvPressed=c=>G.me&&G.me.nem&&G.me.nem.id==c.id?Math.min(3,(G.me.oo&&G.me.oo.rv)||0):0,rvTruceWith=c=>!!(G.me&&G.me.nem&&G.me.nem.id==c.id&&G.me.oo&&G.me.oo.rvTruce!=null);
const RVA={
 press:{l:(r)=>r.pt?`Point out ${r.m.nm}’s record: voted against “${r.pt.t}” (1 slot; ${rvIn(rvOddsP())} to land, and ${r.m.nm} starts a rematch weaker if you face them again)`:`Point out ${r.m.nm}’s record (1 slot)`,ok:r=>!!r.pt,why:"their record gives you nothing to point to yet",
  act(s,r,o,f){const m=r.m;if(!sxSlot())return false;const good=rnd()<rvOddsP();
   if(good){ooC("nid",2.2*f);ooC("fav",1.2*f);remember(m,"slight",-3,"you pointed to their record",0);pub("press",.4,`You pointed to ${m.nm}’s vote against ${r.pt.t}`);sxCover(s,`${G.me.nm} questions ${m.nm}’s record`,`${G.me.nm} told reporters ${m.nm} (${PN(m.p)}) voted against “${r.pt.t}” and asked voters to judge the record.`,"","");o.rv=(o.rv||0)+1;
    return`The local paper ran it: ${m.nm} voted against “${r.pt.t}”. It cost them nothing yet, and it put your name next to the issue.`}
   ooC("fav",-1);remember(m,"slight",-1,"you attacked their record and were wrong about it",0);return`A reporter checked and found the vote was more complicated than you said. ${m.nm}’s office noticed.`}},
 meet:{l:r=>`Reach out to ${r.m.nm} and clear the air (1 slot; ${rvIn(rvOddsM(r))}; if it works, no attack ads from them if you face them again)`,ok:r=>r.m.rel>-45,why:"they will not take the meeting yet",
  act(s,r,o,f){const m=r.m;if(!sxSlot())return false;const p=rvOddsM(r);
   if(rnd()<p){remember(m,"help",5,"you reached out after the race",0);m.rv=0;o.rvTruce=G.n.q;return`${m.nm} took the meeting. “It was a hard race. We will see each other again.” The rivalry is cooler, and they will not be your enemy by default.`}
   remember(m,"slight",-1,"the meeting after the race went badly",0);return`${m.nm} was polite and gave nothing.`}}};
function rvOpts(opts){const r=nemOf();if(!r||r.gone)return;for(const [k,a] of Object.entries(RVA)){const ok=a.ok(r);opts.push({id:"rv_"+k,l:a.l(r),g:"Your rival",lock:sxLock(ok,a.why)})}}
function rvAct(s,oid){const r=nemOf(),a=RVA[oid.slice(3)];if(!r||!a||r.gone||!a.ok(r))return false;return a.act(s,r,oo(),ooRec("rv"+oid))}
// Will the person who beat you be the incumbent on the ballot if you file for the same office in the next election? It mirrors the seat pick in buildContest
// (nemSeat, recruitSeat), so the desk describes the race that will really be run.
function rvOnBallot(){const n=G.me&&G.me.nem;if(!n||!OFC[n.k])return false;const yr=NEXTY(),k=n.k;if(k=="gov"&&typeof govUpC=="function"&&!govUpC(G.home,yr)||k=="pres"&&yr%4!==0)return false;
 try{if(k=="seat")return(recruitSeat(G.me,yr)||{}).id===n.id;if(k=="ss")return!!nemSeat("ss",G.sen,yr);if(k=="ush")return!!nemSeat("ush",G.USH.filter(m=>m.st==G.home),yr);
  const h=k=="gov"?G.gov:k=="uss"?G.USS.find(m=>m.st==G.home&&m.cls==clsOf(yr)):null;return!!h&&h.id===n.id&&willRun(h,k,yr,G.home)}catch(e){return false}}
// What the player is working toward, in one sentence: what the filing still lacks, so slots go to the real gap. When the rival will be on the ballot for the office
// they beat you for, a rematch is the first goal; any other office is a different race against a different incumbent.
function ooFilingLine(){try{const n=G.me&&G.me.nem,r=nemOf(),k=n&&r&&!r.gone&&OFC[n.k]&&rvOnBallot()&&avail(n.k,NEXTY()).ok?n.k:"seat",a=avail(k,NEXTY());if(!a.ok)return a.why||"";if(!filingOpen())return`Filing for ${NEXTY()} has closed.`;const l=legal(k),miss=l.items.filter(i=>!i.ok).map(i=>reqSay(i.t)),v=viab(k).s;
 return`${k==(n&&n.k)&&n&&k!="seat"?"Rematch for "+KN[k]+", filing":k==(n&&n.k)&&rvOnBallot()?"Rematch for the state legislative seat, filing":"Filing"} for ${NEXTY()}: ${miss.length?"you still need "+miss.map(x=>x==="filing fee"?"the money for the filing fee":x).join(" and "):"nothing in the law stands in your way"}. Counting name, money, volunteers and party support, your footing for it is ${v>=.65?"strong":v>=.45?"fair":"weak"}.`}catch(e){return""}}
// After a defeat the longer path is recognition: it sets what donors give and who takes your calls, and it carries into the next campaign (money held over keeps its real value, 11 CFR 110.3(d)). Reads state only.
function ooKnownLine(){try{const me=G.me,n=me.nem,k=n&&OFC[n.k]?n.k:null;if(!me.lost||!k||(k!="gov"&&k!="uss"&&k!="pres"))return"";const v=Math.round(me.nid!=null?me.nid:fame());
 return v>=60?"":`Comeback: about ${v}% of voters know you, and donors give to names they know. Door-knocking, the column and meetings with your base raise it between campaigns, and it carries into the next one; money you kept stays in the account.`}catch(e){return""}}
function ooRivalLine(){const r=nemOf();if(!r)return"";const rel=relLbl(r.m).replace(/^has (not dealt with|met) you.*$/,"unknown"),k=r.n.k,o=k=="seat"?"state legislative":KN[k]||"the office",on=rvOnBallot(),yr=NEXTY(),job=k=="gov"?"the governorship":k=="pres"?"the presidency":`the ${o} seat`;
 const CK={seat:"SH",ss:"SS",ush:"USH",uss:"USS"},ch=chOf(r.m),holds=k=="gov"?!!G.gov&&G.gov.id===r.m.id:!CK[k]||ch===CK[k];
 const lost=r.n.h?"you lost":"you ran for",beat=r.n.pr?`who won ${job} in the race you ran in`:`who beat you for ${job}`; // r.n.h: the player held it; r.n.pr: the player went out in the primary
 if(!r.gone&&!holds){const at=ch?"in the "+CHN[ch]:r.m.now?"as "+r.m.now:"in another office";return`${r.m.nm} (${PN(r.m.p)}), ${beat}, now serves ${at}; someone else holds the seat ${lost}, so the next race is against them. Their view of you: ${rel}.${G.me.oo&&G.me.oo.rvTruce?" You cleared the air after the race.":""}`}
 return r.gone?`${r.m.nm}, ${beat}, is no longer in office.${k=="gov"&&G.gov&&G.gov.nm&&!G.gov.P?` ${G.gov.nm} (${PN(G.gov.p)}) is governor now.`:""}`:`${r.m.nm} (${PN(r.m.p)}) holds ${job} ${lost}. Their view of you: ${rel}. ${on?`They are on the ballot for it in ${yr}, so a run for the same office is a rematch and what you do now follows you into it.`:OFC[k]&&!avail(k,yr).ok?`That office is not on the ballot in ${yr}.`:`They are not running for it again in ${yr}, so the next race is against someone else.`}${G.me.oo&&G.me.oo.rvTruce?" You cleared the air after the race.":""}`}
// The opening paragraph of the out-of-office decision changes with how long you have been out and what you have lost, instead of repeating one text every year.
function ooLead(s){const me=G.me,o=oo(),n=o.eps||1,lost=me.lost||0,cit=me.cit&&!me.held;if(n<=1&&!(s.act||[]).length)return(typeof ltAfter=="function"&&ltAfter()?ltAfter()+" ":"")+s.why;
 const yrs=n+" year"+(n==1?"":"s"),L=[
  `${cit?"You are still building from the ground up":"You have been out of office for about "+yrs}. ${lost?`${lost} lost race${lost==1?"":"s"} ${lost==1?"is":"are"} on your record, and `:""}${lost?"voters":"Voters"} and party colleagues are watching what you do with the time.`,
  `${cit?"Another year of community work begins":"Another year outside the chamber begins"}. The people who count in your party remember what you did, not what you promise.`,
  `${cit?"Your name is still new in the district":me.nem&&G.n.q-me.nem.q>5?"Someone else sits in your old seat now":"Your successor is settling in"}. Whatever you build this year, you build slowly: nothing here is automatic, and ${cit?"nobody owes you the seat":"a comeback is never guaranteed"}.`,
  `${n>=3?`After ${yrs} the district is used to someone else.`:"The district is getting used to someone else."} Standing comes from neighbors, colleagues, groups and reporters who see you at work.`,
  `${lost>1?`You have lost ${lost} races, so every new run will be judged against them.`:"The next election is the next chance."} What you do this year decides whether you are ready for it.`];
 const i=Number.isInteger(s.ll)?(s.ll+Math.floor((G.n.q-s.t0)/2))%L.length:(n+lost+(s.act||[]).length)%L.length;
 return L[i]+ooNote(s,n)}
// Why you are out and what you did last, said once or twice instead of repeating the same paragraph: the reason comes from your own record, the last move from the previous episode.
function ooNote(s,n){const me=G.me,car=me.car||[],lastX=car.filter(x=>!/^Left office/.test(String(x.t||""))).pop(),last=lastX?String(lastX.t||""):"",pm=/^Lost the .+ primary for /.test(last),m=last.match(/^Lost the (?:(\d{4}) race for (.+)|special election.*)$/),out=[];
 if(n<=2&&pm)out.push(`You ${last.charAt(0).toLowerCase()+last.slice(1)} in ${2027+Math.floor(lastX.q/4)}.`);
 if(n<=2&&m)out.push(m[1]?`You lost the ${m[1]} race for ${m[2]}.`:"You lost the special election.");
 const prev=((G.sx&&G.sx.st)||[]).filter(x=>x.k=="out"&&x!==s&&x.act&&x.act.length).pop()||(s.act||[]).some(a=>a.q<s.t0)&&{act:s.act.filter(a=>a.q<s.t0)};
 if(prev){const t=String(prev.act[prev.act.length-1].t||"").replace(/\s*\([^)]*\)\s*$/,"").replace(/^./,c=>c.toLowerCase());if(t)out.push(`Last time you chose to ${t.replace(/^point out (.+)’s record: voted against “(.+)”$/,"point out that $1 voted against the $2")}.`)}
 return out.length?" "+out.join(" "):""}
// Pick the opening line when an episode begins (not when it is drawn), so consecutive episodes never open the same way.
function ooPick(s){const o=oo(),n=o.eps||1,lost=G.me.lost||0,prev=((G.sx&&G.sx.st)||[]).filter(x=>x.k=="out"&&x!==s&&Number.isInteger(x.ll)).pop();let i=(n*2+lost)%5;if(prev&&prev.ll===i)i=(i+1)%5;return i}
function ooTick(){const me=G.me;if(!me||!me.oo)return;const o=me.oo;o.org*=.94;o.gnd=(o.gnd||0)*.95;o.end=(o.end||0)*.97;
 if(o.adv){const g=G.grp[o.adv.g];if(g)g.rel=cl(g.rel+.8,-100,100);ooC("nid",.4);if(++o.adv.n>=8)o.adv=null}
 if(o.brd){const a=agOf(o.brd.l,o.brd.ag);if(a){ooC("fav",cl((a.perf-50)/25,-1,1));ooC("nid",.4);if(a.perf<40&&rnd()<.2){news(`${me.nm} on the board of a failing agency`,`The ${agNm(o.brd.l,o.brd.ag)} is struggling, and critics ask what its board members knew.`,undefined,me);ooC("fav",-3);pub("integrity",-.5,"You sat on the board of an agency that failed")}}if(++o.brd.n>=8)o.brd=null}
 if(o.roles.includes("chair")){ooOrg(.9);ooC("nid",.3)}
 if(G.off>=0){o.adv=null;o.brd=null}}
// ---- starting from nothing (UI completion pass): the player begins as a private citizen with no office, no budget and little name recognition.
// The seat in the player's own district belongs to an incumbent; standing is earned through the same out-of-office work as a comeback (oo*), then a real candidacy.
// `pri`: the promises chosen at creation. G.plat is filled only after this runs, so reading it here always gave the labor federation, whatever the player had promised.
// What a citizen or organizer begins with; character creation quotes the same table (prStartMoney in prologue.js). Cash is in the game's campaign units, not dollars.
const CITSTART={organizer:{cash:4,nid:13},citizen:{cash:1,nid:5}};
function citizenStart(k,pri){const me=G.me,h=G.S[G.home],i=G.leg.indexOf(me),pp=me.dst;if(i<0)return;
 const inc=Object.assign(mem(h,G.pid++,null,{...pp}),{yrs:2+Math.floor(rnd()*7)});G.leg[i]=retainSeatClass(inc,me,"SH");delete me.calClass;
 G.off=-1;G.run="none";G.intro=0;G.bud=0;G.stf=0;G.cap=slotMax();IX=null;organize("SH");me.cit=k=="organizer"?2:1;me.hi=0;me.nid=(CITSTART[k]||CITSTART.citizen).nid;me.fav=0;me.lost=0;
 const o=oo(),dk=DK.find(x=>x.k==(pp&&pp.ar))||DK[1],pk=(pri||G.plat||[]).map(x=>OOG[x]).filter(Boolean)[0]||"lab";
 if(k=="organizer"){o.org=9;o.adv={g:pk,n:0};G.grp[pk].rel=cl(G.grp[pk].rel+14,-100,100)}
 G.cash=(CITSTART[k]||CITSTART.citizen).cash}
// The jobs that can fill a year. Everything else on the desk is done once.
const ooLc=t=>t.charAt(0).toLowerCase()+t.slice(1);
const OOYR={door:"Knock doors in your district",meet:"Host house meetings on your issues",fund:"Raise money at kitchen tables",party:"Work the county party committees",camp:"Work colleagues’ hard races",paper:"Write for the local paper"};
// What one quarter of each job brings. The action (STY.out.act) and the card's yearly figure (ooYearSay) read the same numbers.
const OOW={paper:{nid:()=>2.6,fav:.9},door:{nid:org=>1.6+Math.min(1.6,org*.07),org:1.2},meet:{nid:()=>1.4,fav:.8,org:.8,grp:2.5},party:{org:2.5,help:2.5},camp:{org:1,help:4,who:3,till:10},fund:{}};
// What a year of one job adds up to if nothing else is done, in the units the top bar shows. Pure.
function ooYear(id){const me=G.me,w=OOW[id]||{},st=ooStand();let nid=pwNid(),org=oo().org;const n0=nid,o0=org,fade=homeKnown()>=nid?HOMEFADE:1;/* what the district remembers of a former member fades while the work adds to it */
 for(let i=0;i<4;i++){nid*=fade;org=cl(org*.94+(w.org||0),0,40);if(w.nid)nid=cl(nid+w.nid(org)*cl((100-nid)/75,.1,1.2),3,98)}
 const p=cl(.45+.02*o0+.04*st.al+.002*n0,.2,.9),cash=4*(p*(2+o0*.18+st.al*.5+n0*.05)+(1-p));return{n0,nid,o0,org,al:st.al,cash}}
const ooRd=v=>Math.round(v);
// The issue of the nth house meeting: your priorities in turn, or the district's first concern if you named none. Pure.
function ooMeetPri(n){const dk=districtProfile(G.me.dst),L=(G.plat||[]).length?G.plat:[dk.pri[0]];return L[(n-1)%L.length]}
function ooYearSay(id){const y=ooYear(id),known=`about ${ooRd(y.nid)}% of voters know your name, ${ooRd(y.nid)>ooRd(y.n0)?`up from ${ooRd(y.n0)}%`:"holding steady where it would otherwise fade"}`,vol=ooRd(y.org)>ooRd(y.o0)?`about ${ooRd(y.org)} volunteers, up from ${ooRd(y.o0)}`:`the ${ooRd(y.o0)} volunteers you have, kept together`;
 return{paper:`After a full year: ${known}. Best before a bigger race, because donors give to names they know.`,
  door:`After a full year: ${known}, and ${vol}. A bit of both, close to home.`,
  meet:(L=>`After a full year: ${known}. ${L.length?`Better standing with ${L.length>1?L.slice(0,-1).join(", ")+" and "+L[L.length-1]:L[0]}. Best if you want a group behind you.`:"No interest group follows the issues you would talk about."}`)([...new Set([1,2,3,4].map(i=>OOG[ooMeetPri((oo().nm2||0)+i)]).filter(k=>k&&G.grp[k]))].map(k=>"the "+GNAME(k).replace(/^The /,""))),
  fund:`After a full year: about ${mny(Math.max(1,ooRd(y.cash)))} for ads and organizers. Voters will not know you better.`,
  party:`After a full year: ${vol}, and one or two colleagues ready to endorse you. Best for a run at county chair or a primary.`,
  camp:`After a full year: three or more colleagues ready to endorse you (${y.al} now). Best for endorsements, but few voters will hear your name.`}[id]||""}
// The colleagues whose hard races the player works: the closest seats first, and the same people until they would endorse (OOW.camp.till), then new ones.
function ooCampWho(st){const w=OOW.camp,seen=oo().camped||[],pool=st.own.filter(m=>m.rel<w.till).sort((a,b)=>(seen.includes(b.id)?1:0)-(seen.includes(a.id)?1:0)||Math.abs(a.dl||0)-Math.abs(b.dl||0)||a.id-b.id);
 return(pool.length?pool:st.own.slice().sort((a,b)=>Math.abs(a.dl||0)-Math.abs(b.dl||0)||a.id-b.id)).slice(0,w.who)}
// What the plan was made around: when one of these changes, the desk asks again and says why.
function ooNow(){const o=oo(),r=nemOf();return{adv:o.adv?1:0,brd:o.brd?1:0,prj:sxOpen().some(x=>x.k=="prj")?1:0,gone:r&&r.gone?r.m.id:0,lost:G.me.lost||0}}
function ooNews(s){const a=s.now,b=ooNow();s.now=b;if(!a)return"";const r=nemOf();
 return b.lost>a.lost?"You lost another race.":b.gone&&b.gone!==a.gone&&r?`${r.m.nm}, who won the last race you ran in, has left that office.`:a.brd&&!b.brd?"Your term on the agency board is over.":a.adv&&!b.adv?"Your two years with the coalition are over.":a.prj&&!b.prj?"Your community project has ended.":""}
function ooLoud(s,why){sxRetire(s,"Your plan for the year is being made again.");s.loud=1;s.nw=why||"";delete s.plan;delete s.mute;s.pend=0}
// The few choices that fit where the player is now come first; the rest are folded. Locked ones are never among them. Pure.
function ooFour(opts){const o=oo(),me=G.me,nid=pwNid(),al=ooStand().al,W={chair:4,adv:3,door:nid<30?3.6:2,party:o.org<8?3.5:1.2,paper:nid<35?3.1:1,camp:al<5?2.7:1.1,fund:G.cash<10?2.6:.6,brd:2.6,meet:2,rv_press:rvOnBallot()?3.2:.7,rv_meet:rvOnBallot()?2.4:.9,crew:1.8};let rc=0,pj=0;
 return new Set(opts.filter(x=>!x.lock&&!["ign","replan"].includes(x.id)).map(x=>[x.id,W[x.id]!=null?W[x.id]:/^rc\d/.test(x.id)?rc++?0:2.5:/^proj/.test(x.id)?pj++?0:1.7:.3]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]))}
let OOMORE=false;let OODESK=false; // whether the player has the quiet desk folded open; a view setting, never saved
// No card: the desk is open in the file for this quarter, and nothing waits on it.
function ooQuiet(s){sxRetire(s,s.plan?"Your plan for the year is under way.":"You went on without a plan.");delete s.mute;s.loud=0;s.nw="";s.pend=1;s.asked=1;s.acted=0;s.urg=0;s.due=G.n.q}
// The year's plan does its work once the new quarter's slots are there. If it cannot go on, the desk asks again and says so.
function ooPlanRun(){if(G.off>=0||!G.sx)return;const s=sxOpen().find(x=>x.k=="out");if(!s||!s.plan||s.loud)return;const a=sxAskOf(s),o=a&&a.opts.find(x=>x.id===s.plan);
 if(!o||o.lock)return sxRng(()=>{ooLoud(s,o?`Your plan stopped: ${o.lock}.`:"Your plan is finished: someone on your crew now does that work.");sxAsk(s,0)});
 const id=s.plan,res=sxRng(()=>sxResolveChoice(s,STY.out,id));if(res===false)return;s.used[s.stg+":"+id]=1;s.act.push({q:G.n.q,d:dt(),t:OOYR[id],r:res||"",stage:s.stg,id});sxLog(s,`Your plan: ${ooLc(OOYR[id])} — ${res}`,1);digest(res)}
const cit0=()=>!!(G.me.cit&&!G.me.held);
STY.out={gap:2,once:0,title:s=>G.me.cit&&!G.me.held?"Make your name in the district":"Out of office: what now?",
 scan(){if(G.off>=0||sxOpen().some(x=>x.k=="out"))return[];return[{key:"out",sc:G.home,w:3,cool:2,go:()=>STY.out.mk()}]},
 mk(){const ex=sxOpen().find(x=>x.k=="out");if(ex)return null;oo().eps=(oo().eps||0)+1;const lost=G.me.lost||0,cit=G.me.cit&&!G.me.held,j=G.sx.jr.find(x=>x.beat=="government")||G.sx.jr[0];
  const t=sxMake("out",G.home,{j:{k:"j",id:j.id}},{n:0},`${cit?"You have never held office, and few voters know your name. ":"You hold no office. "}${lost?`You have lost ${lost} race${lost>1?"s":""}. `:""}Standing now comes from slow work: ${cit?"neighbors who know you, ":""}party colleagues who remember you, groups that trust you, reporters who quote you and voters who see you in the district. None of it is automatic, and ${cit?"nobody owes you the seat":"a comeback is never guaranteed"}.`,{});t.ll=ooPick(t);t.loud=1;t.now=ooNow();t.t=STY.out.title(t);sxLog(t,cit?"You begin with nothing but a plan. The seat belongs to someone else.":"The seat belongs to someone else. The next election is the next chance.");return t},
 urgent:()=>false,step(s){if(G.off>=0)return sxEnd(s,/^Make your name/.test(s.t||"")?"You won office.":"You are back in office.");
   // The desk asks once a year for a plan, and again only when something has changed. The plan then works every quarter by itself (ooPlanRun), and the desk stays open in the file
   // for anything more the player wants to do, without a card. The jobs, their price in slots and what they build are the same as before.
   s.used={};s.t=STY.out.title(s);const yr=G.n.q-s.t0>=4,cit=G.me.cit&&!G.me.held,why=ooNews(s);
   if(yr){const n=s.act.filter(x=>x.q>=s.t0).length;sxLog(s,`Year ${oo().eps} ${cit?"of building your base":"out of office"} ended: ${n?`you took ${nn(n,"step")}${cit?"":" to rebuild"}`:"you let it pass quietly"}.`);oo().eps=(oo().eps||0)+1;s.t0=G.n.q;s.act=s.act.slice(-6);s.ll=ooPick(s)}
   if(yr||why||s.loud==null)return ooLoud(s,why);
   if(s.pend&&s.loud&&!s.plan)return;ooQuiet(s)},
 ask(s){if(G.off>=0)return null;const o=oo(),me=G.me,st=ooStand(),opts=[],plat=(G.plat||[]).map(k=>OOG[k]).filter(Boolean),dk=districtProfile(me.dst),pk=dk.pri[0],okb=G.gov&&G.gov.p==me.p&&(G.yrs>=2||(me.hi||0)>=1);
  {if(!crewOf("door")){opts.push({id:"door",l:"Knock doors in your district (1 slot)"});opts.push({id:"meet",l:"Host a house meeting on your top issue (1 slot)"})}if(!crewOf("fund"))opts.push({id:"fund",l:"Hold a kitchen-table fundraiser (1 slot)"})}
  for(const x of crewOutOpts())opts.push(x);
  opts.push({id:"party",l:"Work the county party committees (1 slot)"});
  if(!o.roles.includes("chair"))opts.push({id:"chair",l:"Run for county party chair (1 slot)",lock:sxLock((o.org>=4||st.al>=3)&&!(o.tried&&G.n.q-(o.tried.chair||-9)<4),(o.tried&&G.n.q-(o.tried.chair||-9)<4)?"the county committee votes once a year and you ran this year":"you need either a volunteer organization or colleagues who back you")});
  opts.push({id:"camp",l:"Work a colleague’s hard race (1 slot)",lock:sxLock(st.own.length>0,"no one from your party is on the ballot")});
  opts.push({id:"adv",l:o.adv?"Your advocacy work continues":"Join an advocacy coalition on your platform (1 slot)",lock:sxLock(!o.adv&&plat.length,o.adv?"you are already working with a coalition":"choose a platform issue first")});
  {const run=sxOpen().some(x=>x.k=="prj");if(run)opts.push({id:"proj",l:"A project of yours is already under way",lock:"you already have a project under way",g:"Community projects"});else prjChoices().forEach((k,i)=>opts.push({id:prjOption(k,i),l:`Start ${projectNames(k)[0]} (1 slot)`,g:"Community projects"}))}
  opts.push({id:"brd",l:o.brd?"You already hold a board seat":"Ask the governor for a board appointment (1 slot)",lock:sxLock(!o.brd&&okb&&!(o.tried&&G.n.q-(o.tried.brd||-9)<4),o.brd?"you already hold a seat":(o.tried&&G.n.q-(o.tried.brd||-9)<4)?"the governor’s staff gave you an answer this year; ask again next year":"the governor must be of your party and you need some record or years of service")});
  opts.push({id:"paper",l:"Write for the local paper (1 slot)"});rvOpts(opts);opts.push(s.loud?{id:"ign",l:"Make no plan for now"}:{id:"replan",l:s.plan?"Make a different plan":"Make a plan for the year"});
  if(s.loud&&!s.plan)for(const x of opts)if(OOYR[x.id])x.l=OOYR[x.id]+" (1 slot each quarter)";
  {const GR={door:"Your base",meet:"Your base",fund:"Your base",crew:"Your crew",party:"Your party",chair:"Your party",camp:"Your party",adv:"In the community",proj:"In the community",paper:"In the community",brd:"In the community",ign:"Rest",replan:"Your plan"};opts.forEach(o=>{o.g=o.g||(/^rc\d+$/.test(o.id)?"Your crew":GR[o.id]||"Other")})}
  const fit=ooFour(opts);
  const pl=s.plan?`Your plan this year: ${ooLc(OOYR[s.plan])}. It takes one slot every quarter.${s.loud?" Anything else you pick now is extra, for this quarter only.":""}`:"";
  return{t:s.loud?s.nw?"Something changed: what now?":me.cit&&!me.held?"Your plan for the year":"Your year out of office":me.cit&&!me.held?"Build your base":"Rebuild while out of office",body:`${s.nw&&s.loud?s.nw+" ":""}${pl?pl+"\n":""}${ooLead(s)}${s.loud&&!s.plan?" No plan wins a seat by itself; the district and the year count for more.":""}\n${st.txt}${[ooRivalLine(),ooKnownLine(),ooFilingLine()].filter(Boolean).map(x=>"\n"+x).join("")}`,top:opts.filter(o=>fit.has(o.id)||o.id=="ign").map(o=>o.id)/* what the desk card lists; the file has everything */,why:cit0()?"Nothing here buys votes. Each choice builds one thing you will need: volunteers who knock on doors, neighbors and groups who know your name, or people in your party who will speak for you. You have time for only a few each quarter.":"Each choice builds a different resource: committee work and campaigns build colleagues who will endorse and give; chairing builds an organization that knocks on doors; coalitions bring groups and name recognition; a board seat brings visibility but also blame if the agency fails; a district project builds trust back home but can fail. Nothing buys votes directly and the quarter’s slots are limited.",dl:3,opts}},
 act(s,oid){const me=G.me,o=oo(),st=ooStand();
  if(oid=="replan"){delete s.plan;s.nw="";ooLoud(s,"");sxAsk(s,0);return"Choose what the next quarters go to. Nothing you have built is lost."}
  if(s.loud&&!s.plan&&OOYR[oid]&&G.cap>=1)s.plan=oid;
  if(/^(rc\d+|crew)$/.test(oid))return crewOutAct(s,oid);
  if(/^rv_/.test(oid))return rvAct(s,oid);
  if(oid=="party"){if(!sxSlot())return false;const M=st.own.slice().sort((x,y)=>y.rel-x.rel||x.id-y.id),pick3=M.filter(x=>x.rel>0).slice(0,2);for(const x of pick3)M.splice(M.indexOf(x),1);while(pick3.length<3&&M.length)pick3.push(M.splice(Math.floor(rnd()*M.length),1)[0]);const f=ooRec("party");pick3.forEach(m=>remember(m,"help",OOW.party.help*f,"you worked their county committee while out of office",0));ooOrg(OOW.party.org*f);return`${pick3.map(m=>m.nm).join(", ")} noticed you were still working. Your committee organization grew.`}
  if(oid=="chair"){if(!sxSlot())return false;(o.tried=o.tried||{}).chair=G.n.q;const par=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.maj==me.p?l.lead:l.min)).filter(m=>m&&!m.P),pl=par.length?par.reduce((a,m)=>a+m.rel,0)/par.length:0,p=cl(.22+.022*o.org+.03*st.al+.004*pl+.002*fame()-.07*(me.lost||0),.05,.85);
   if(rnd()<p){o.roles.push("chair");ooOrg(4);ooC("end",.4);chron(me,"Elected county party chair");pchron("Elected county party chair");pub("press",.4,"You were elected county party chair");return"You were elected county party chair. The party’s volunteer machinery now answers to you, and the party’s endorsement is easier to win."}
   const r=par[0];if(r)remember(r,"slight",-1,"you ran against their choice for county chair",0);ooOrg(1);return"You lost the chair vote to an establishment candidate. The volunteers you recruited stayed with you."}
  if(oid=="camp"){if(!sxSlot())return false;const L=ooCampWho(st),f=ooRec("camp"),near=L[0],nl=L.map(m=>m.nm),names=nl.length>1?nl.slice(0,-1).join(", ")+" and "+nl[nl.length-1]:nl[0];o.camped=L.map(m=>m.id);
   for(const m of L){remember(m,"help",OOW.camp.help*f,"you worked their hard race when you did not have to",0);m.mo=(m.mo||0)+.1*f}ooOrg(OOW.camp.org*f);if(G.grp.lab)G.grp.lab.rel=cl(G.grp.lab.rel+1,-100,100);
   const now=L.filter(m=>m.rel>=8);return`You worked for ${names}. ${near.nm}’s seat, which leans ${near.dl>0?"Democratic":"Republican"}, could go either way. ${now.length?`${now.length===L.length?"They":now.map(m=>m.nm).join(" and ")} would endorse you if you ran today.`:"They will remember it."}`}
  if(oid=="adv"){if(!sxSlot())return false;const k=(G.plat||[]).map(k=>OOG[k]).filter(Boolean)[0];o.adv={g:k,n:0};G.grp[k].rel=cl(G.grp[k].rel+5,-100,100);ooC("nid",3.5);ooC("fav",1.5);pub("press",.3,`You joined the ${ownOf(GNAME(k))} campaign`);return`The ${GNAME(k)} gave you a platform: briefings, rallies and their members’ phone numbers. They expect you to stay on message for two years.`}
  if(oid=="proj"||oid.startsWith("proj_")){const pk=prjChoices().find((k,i)=>prjOption(k,i)===oid);if(!pk||sxOpen().some(x=>x.k=="prj"))return false;if(!sxSlot())return false;const t=STY.prj.mk(pk);sxAsk(t,0);return`You committed to ${t.d.nm}. It will take about a year; your crew can help with some tasks.`}
  if(oid=="brd"){if(!sxSlot())return false;(o.tried=o.tried||{}).brd=G.n.q;const gv=G.gov,p=cl(.2+.01*gv.rel+.03*st.al+.002*fame()+(me.hi?.1:0),.05,.8);const as=ags("S");
   if(rnd()<p&&as.length){const a=as[Math.floor(rnd()*as.length)];o.brd={l:"S",ag:a.id,n:0};remember(gv,"help",1,"you accepted a board seat",0);const h=headOf(a);if(h)remember(h,"note",1,"you joined their board",0);ooC("nid",2);ooOrg(1);chron(me,`Appointed to the board of the ${agNm("S",a.id)}`);return`Governor ${gv.nm} appointed you to the board of the ${agNm("S",a.id)}. You will be judged by how it performs.`}
   remember(gv,"note",-.5,"you asked for an appointment and were turned down",0);return"The governor’s staff said there is no opening for you now."}
  if(oid=="paper"){if(!sxSlot())return false;const j=sxJr(s.cast.j.id);remember(j,"help",2,"ran your column",0);{const f=ooRec("paper");ooC("nid",OOW.paper.nid()*f);ooC("fav",OOW.paper.fav*f)}pub("press",.3,"You wrote for the local paper while out of office");return`${j.nm} ran your column and noted your name.`}
  if(oid=="door"){if(!sxSlot())return false;const dk=districtProfile(me.dst),nd=o.nd=(o.nd||0)+1,pk=dk.pri[(nd-1)%dk.pri.length];ooOrg(OOW.door.org);ooC("nid",OOW.door.nid(o.org));(G.con||[]).slice(0,3).forEach(c=>{c.mood=Math.min(2,(c.mood||0)+.3)});
   const dn=me.dst?me.dst.nm:"the district",V=[`You spent your evenings walking ${dn}, ${dAn(distAdj(dk))} area. People mostly raised ${CATS[pk]}, and a few promised to put up a sign.`,`On a Saturday you took two volunteers up the blocks you had skipped. A retired machinist talked for twenty minutes about ${CATS[pk]} and said he had never seen a candidate on his porch.`,`Most doors stayed shut. The ones that opened gave you short answers on ${CATS[pk]}, except one woman who asked for your number and said she would call her whole church.`,`You went back to the streets where you had been before. Two people remembered your name from the last visit, which is how you know it is working. ${CATS[pk][0].toUpperCase()+CATS[pk].slice(1)} came up again.`,`A dog, a rainstorm and a man who wanted to argue about ${CATS[pk]}: it was not a good night, but you finished the route and left a flyer at every door.`,`You walked ${dn} with a clipboard and wrote down every concern. By the end you had a page on ${CATS[pk]} and the names of nine people who offered to help.`];return V[(nd-1)%V.length]+" Name recognition rises, and volunteers who walked with you stayed on."}
  if(oid=="meet"){if(!sxSlot())return false;const dk=districtProfile(me.dst),nm=o.nm2=(o.nm2||0)+1,pk=ooMeetPri(nm),g=G.grp[OOG[pk]];if(g)g.rel=cl(g.rel+OOW.meet.grp,-100,100);ooC("nid",OOW.meet.nid());ooC("fav",OOW.meet.fav);ooOrg(OOW.meet.org);
   const V=[`You hosted a house meeting on ${CATS[pk]}. About thirty neighbors came, argued about it, and left with your name and phone number.`,`A neighbor lent you her living room for a talk on ${CATS[pk]}. Fewer people came than you hoped, but the ones who did stayed an hour and two offered to host the next one.`,`The meeting on ${CATS[pk]} ran long. A man in the back challenged your numbers; you said you would find out and write to him, and you will.`,`You held a meeting in a church basement. Forty chairs, thirty-one people, and a long line of questions about ${CATS[pk]} afterward.`,`You tried a smaller format: eight people around a kitchen table, one subject, ${CATS[pk]}. It was the most honest conversation of the month.`];return V[(nm-1)%V.length]+(g?` The ${GNAME(OOG[pk])} noticed.`:"")}
  if(oid=="fund"){if(!sxSlot())return false;const p=cl(.45+.02*o.org+.04*st.al+.002*fame(),.2,.9);
   if(rnd()<p){const amt=Math.round(1+o.org*.18+st.al*.5+pwNid()*.05+rnd()*2);G.cash+=amt;return `Friends, neighbors and a few small donors gave ${mny(amt)} at a kitchen-table fundraiser.`}
   G.cash+=1;return "The evening raised only $1k. People like you, but most have never given to a campaign."}
return""},auto:()=>"The quarter passed quietly."};

// a seat opens between elections: appointment, resignation or death. The special election is short, low-turnout and decided by organization and reputation.
// Historical participants remain in who(); only a current State House member can anchor a live special election.
const speMember=s=>members("SH").find(m=>m.id===s.d.mid&&!m.P);
// The player's own special election is one model for the poll and the result: speCalc is the vote model with the campaign work you did (doors knocked, ads bought, endorsement won) as a term;
// the poll reads it with no local-factor noise plus sampling error from a published sample, and the result adds the real local factors. Pure: draws no random numbers.
function speCalc(s,L,nz){const d=s.d,me=G.me,o=oo(),m=speMember(s),dl=m.dl||0,s1=me.p=="D"?1:-1,Dc=me.p=="D"?me:L,Rc=me.p=="D"?L:me,al=ooStand().al,
 ex=[["Name recognition",s1*1.8*((me.nid||fame())-L.nid)/100],["Organization",s1*cl(o.org*.14,0,2.6)],["Endorsements",s1*cl(al*.22,0,2)],["Record and reputation",s1*cl((me.fav||0)/20+(me.acc||[]).length*.3-.4*(me.lost||0),-2,3)],["Campaign work",s1*cl((d.cv||0)*.35+(d.ad||0)*.5+(d.en||0)*.4,0,2.2)]];
 return vs({dl,ci:Dc.ideo,oi:Rc.ideo,mood:.6*h0().mood+.4*G.n.mood,ps:G.gov.p,iD:false,iR:false,sD:0,sR:0,ex,nz})}
// The special election as a contest in the headquarters: the same object the regular campaign uses (polls, campaign actions, opponent, election night), a general-election phase only,
// resolved by the story two quarters after it is called. Built without recruiting anyone: the party nominee is the player, the other side is the opponent the story named.
function speContest(s,m){const me=G.me,d=s.d,par=me.p,oth=par=="D"?"R":"D",C={id:G.cid=(G.cid||0)+1,k:"seat",yr:Y0(),st:G.home,dl:m.dl||0,ch:"SH",seat:m,hop:{D:[],R:[]},nom:{D:null,R:null},ind:null,ph:"gen",cs:{},sa:{},log:[],rev:0,abs:0,res:null,prim:null,player:true,qs:0,depth:1,runs:false,sp:1,q0:G.n.q,eq:s.t0+2,fl:1,hist:[],snap:null};
 C.hop[par]=[me];C.hop[oth]=[d.opp];C.nom[par]=me;C.nom[oth]=d.opp;regCand(C,d.opp);C.iss=issuesOf(C.st);C.bl=blocsOf(C.st);C.hid={nz:gs()*1.5,ld:gs()*.9,tu:gs()*.8,sw:gs()*1.3,sd:C.id*17+C.yr+(G.pws||0)};
 const a=cs(C,me);a.nid=cl(me.nid||fame(),4,97);a.fav=cl(me.fav||0,-60,60);a.cash=0;cs(C,d.opp).nid=d.opp.nid;C.log.unshift({q:G.n.q,t:`you are the ${PN(par)} nominee in the special election for ${m.nm}’s seat`});return C}
// Election day: the same steps as a regular general election (election-week spending, the count, the winner takes the seat, the night is kept for the election-night view).
function speFinish(s,m){const d=s.d,C=G.camp,me=G.me;if(!C||!C.sp||C.dead)return false;
 aiAct(C,.4);blitz(C);resolve(C);const pub=typeof pwPub=="function"?pwPub(C):null,out=[],won=applyContest(C,out),r=C.res,w=r.winner,pv=contestPopularShares(C,r),sh=me.p=="D"?pv.D*100:pv.R*100;
 s.d.res={sh:Math.round((me.p=="D"?r.sh:100-r.sh)*10)/10,w:w.nm,p:r.w};
 out.unshift([won?"You win the special election":"You lose the special election",raceStory(C,r,won,true)]);
 if(won){G.run="seat";G.camp=null;G.cst={};IX=null;syncSeat();organize("SH");officeStaffing();milestone("spe"+G.n.q,"Won a special election and returned to office");pchron("Won a special election");chron(me,"Won a special election");me.lost=0;
  moment("spe"+G.n.q,"Special election","You won the special election",[["The result:",`${f1(sh)}% of a low-turnout electorate chose you over ${d.opp.nm}.`],["What it means:","You are back in office, ahead of the regular calendar. The next general election will be a defense of this seat."]])}
 else{pchron(`Lost the special election for ${m.nm}’s seat`);remember(w,"rival",-1,"you ran against them in the special election",0)}
 news(won?`${me.nm} wins special election`:`${w.nm} wins special election`,`${w.nm} (${r.w}) won the ${CHN.SH} seat${won?" over "+d.opp.nm:", defeating "+me.nm}.`);
 campStaffEnd();G.camp=null;G.en=mkNight(C,[],{SH:{ev:[]}},Y0(),out);G.en.title=`${Y0()} special election for ${m.nm}’s ${CHN.SH} seat`;G.en.sp=1;
 sxEnd(s,won?"You won the special election and returned to office.":`You lost the special election to ${w.nm}, ${f1(Math.max(sh,100-sh))}% to ${f1(Math.min(sh,100-sh))}%.${pub?` The last published poll had you at ${pub.you}% to ${pub.opp}%, ±${pub.moe}.`:""}`);return true}
// The player takes the place of a member who left: the seat, its district and the office that comes with it.
function speTake(m,i){const me=G.me,dl=m.dl||0;members("SH")[i]=me;me.dl=dl;me.ar=m.ar;me.dst={ar:m.ar,dl,inc:1,ind:0,nm:me.dst&&me.dst.nm||"",no:me.dst&&me.dst.no};G.off=0;G.run="seat";G.camp=null;G.cst={};IX=null;syncSeat();organize("SH");officeStaffing()}
function spePoll(s){const d=s.d,me=G.me;if(d.run!=1||!d.opp||!speMember(s))return null;const x=speCalc(s,d.opp,0),mine=me.p=="D"?x.sh:100-x.sh,n=400,moe=Math.round(196*Math.sqrt(.25/n)*10)/10,
 und=3+Math.max(0,s.t0+2-G.n.q)*3,sam=(hn(s.t0*3+7,G.n.q+11)-.5)*1.4*moe,sh=cl(mine+sam,5,95);
 return{you:Math.round(sh*(100-und))/100,opp:Math.round((100-sh)*(100-und))/100,und,moe,n}}
const spePollTxt=s=>{let p=s.d.hq&&G.camp&&G.camp.sp&&typeof pwPub=="function"?pwPub(G.camp):null;if(p)p={n:p.n,moe:p.moe,you:p.you,opp:p.opp,und:p.und};else p=s.d.hq?null:spePoll(s);if(s.d.hq&&!p)return"No poll has been published yet. ";return p?`Poll of ${p.n} likely voters, ±${p.moe} points: you ${f1(p.you)}%, ${s.d.opp.nm} ${f1(p.opp)}%, ${f1(p.und)}% undecided.${Math.abs(p.you-p.opp)<=2*p.moe?` The margin of error on a lead is about ±${(2*p.moe).toFixed(1)} points, so either of you could be ahead.`:` ${p.you>p.opp?"Your":"Their"} lead is outside the margin of error on a lead (about ±${(2*p.moe).toFixed(1)} points), but about one poll in twenty misses by more.`}`:""};
const speEligible=m=>!m.P&&(G.home!=="IN"||independentBeliefs(m));
STY.spe={gap:6,once:0,title:s=>"Special election: "+(who(s.d.mid)?who(s.d.mid).nm+"’s seat":"a vacant seat"),
 scan(){if(G.off>=0||G.n.q<4||(G.home!=="IN"&&vacRule())||seatVoteIn(2)||sxOpen().some(x=>x.k=="spe")||!members("SH").some(speEligible))return[];return[{key:"spe",sc:G.home,w:1.6,cool:14,go:()=>STY.spe.mk()}]},
 mk(){const M=members("SH").filter(speEligible);if(!M.length)return null;const m=M[Math.floor(rnd()*M.length)],why=pick(["was named to a federal post","died after a long illness","resigned to take a private-sector job","resigned for family reasons"]);
  const t=sxMake("spe",G.home,{p:{k:"p",id:m.id}},{mid:m.id,run:0,bk:0,why},`${m.nm} (${m.p}), who represented ${dAn(m.ar?distAdj(DK.find(k=>k.k==m.ar)):"district")} seat in the ${CHN.SH}, ${why}. The governor has called a special election for ${qlab(G.n.q+2)}. ${Math.round(m.dl)?`The seat leans ${m.dl>0?"Democratic":"Republican"} by ${nn(Math.abs(Math.round(m.dl)),"point")}`:"The seat leans to neither party"}, and turnout in specials is low, so organization counts for more than name recognition.`,{});
  sxLog(t,`The governor called a special election for ${m.nm}’s seat`);news(`Special election to replace ${m.nm}`,`${m.nm} ${why}. Both parties are looking for nominees.`,undefined,m);return t},
 urgent:()=>false,
 step(s){const d=s.d,m=speMember(s);if(!m){sxEnd(s,"The seat was filled by the regular cycle.");return}if(G.n.q-s.t0<2)return;if(d.run==1&&eligP("seat")){d.run=0;sxLog(s,"You do not yet meet the age requirement for this seat.")}if(d.run==1&&G.off>=0){d.run=0;if(G.camp&&G.camp.sp){campStaffEnd();G.camp=null}sxLog(s,"You returned to office by another route, so your candidacy in this special election lapsed.")}
  if(d.run==1&&d.hq&&G.camp&&G.camp.sp){if(speFinish(s,m))return}
  const me=G.me,o=oo(),dl=m.dl||0,i=members("SH").indexOf(m),par=m.p,oth=par=="D"?"R":"D",wp=d.run==1?me.p:par,W=wp==me.p&&d.run==1?me:nmem(dl,wp,{dl,ar:m.ar,inc:1,ind:0,nm:""}),L=d.opp||sxPerson(dl,wp=="D"?"R":"D");if(!d.opp)L.nid=20+rnd()*25;const lp=d.run==1&&d.opp?spePoll(s):null;
  const nm=d.run==1?me:W,s1=me.p=="D"?1:-1,Dc=wp=="D"?W:L,Rc=wp=="D"?L:W,al=ooStand().al,
   ex=d.run==1?[["Name recognition",s1*1.8*((me.nid||fame())-L.nid)/100],["Organization",s1*cl(o.org*.14,0,2.6)],["Endorsements",s1*cl(al*.22,0,2)],["Record and reputation",s1*cl((me.fav||0)/20+(me.acc||[]).length*.3-.4*(me.lost||0),-2,3)]]:[["Party organization",(wp=="D"?1:-1)*d.bk*.9]],
   x=d.run==1?speCalc(s,L,gs()*2.4):vs({dl,ci:Dc.ideo,oi:Rc.ideo,mood:.6*h0().mood+.4*G.n.mood,ps:G.gov.p,iD:false,iR:false,sD:0,sR:0,ex,nz:gs()*2.4}),dW=x.sh>50?"D":"R",won=d.run==1&&dW==me.p,Wn=dW==wp?W:L;
  s.d.res={sh:Math.round(x.sh*10)/10,w:Wn.nm,p:dW,why:why(x.P,dW=="D"?1:-1)};
  let nw=null;if(i>=0&&!(won)){nw=Object.assign(nmem(dl,dW,{dl,ar:m.ar,inc:1,ind:0,nm:""}),{st:m.st,dist:m.dist,cls:m.cls,nm:Wn.nm,birthYear:Wn.birthYear});retire(m,"resigned",`Left the ${CHN.SH}`);members("SH")[i]=seatNew(nw,"SH",`Elected to the ${CHN.SH}`);IX=null;organize("SH")}
  else if(i>=0){retire(m,"resigned",`Left the ${CHN.SH}`);speTake(m,i);milestone("spe"+G.n.q,"Won a special election and returned to office");pchron("Won a special election");chron(me,"Won a special election");me.lost=0;
   moment("spe"+G.n.q,"Special election",`You won the special election`,[["The result:",`${Math.round(Math.max(x.sh,100-x.sh))}% of a low-turnout electorate chose you over ${L.nm}.`],["What it means:","You are back in office, ahead of the regular calendar. The next general election will be a defense of this seat."]])}
  if(d.run==1&&!won){me.lost=(me.lost||0)+1;pchron(`Lost the special election for ${m.nm}’s seat`);if(nw)remember(nw,"rival",-1,"you ran against them in the special election",0)}
  news(won?`${me.nm} wins special election`:`${Wn.nm} wins special election`,`${Wn.nm} (${dW}) won the ${CHN.SH} seat${d.run==1?(won?" over "+L.nm:", defeating "+me.nm):""}.`,undefined,won?me:nw||Wn);
  sxEnd(s,won?"You won the special election and returned to office.":d.run==1?`You lost the special election to ${Wn.nm}, ${Math.round(Math.max(x.sh,100-x.sh))}% to ${Math.round(Math.min(x.sh,100-x.sh))}%.${lp?" The last poll had you at "+lp.you+"% to "+lp.opp+"%, ±"+lp.moe+".":""}`:`${Wn.nm} won the seat.`)},
 ask(s){const d=s.d,m=speMember(s);
  if(m&&d.run==1&&d.opp&&d.hq&&G.camp&&G.camp.sp&&G.n.q-s.t0<2)return{t:`Special election: your campaign for ${m.nm}’s seat`,body:`Election day is ${s.t0+2-G.n.q<=1?"next quarter":"in two quarters"}. You face ${d.opp.nm} (${d.opp.p}). ${spePollTxt(s)}\nYour campaign runs from the Elections tab: polls, ads, field work, endorsements and the election night are all there.`,why:"A special election is low turnout, so doors knocked and a party that turns out its voters count. The poll is the same model that will decide the vote, plus sampling error.",dl:2,opts:[{id:"ign",l:"Leave it for now"}]};
  if(m&&d.run==1&&d.opp&&!d.hq&&G.off<0&&G.n.q-s.t0<2){return{t:`Special election: your campaign for ${m.nm}’s seat`,body:`Election day is ${s.t0+2-G.n.q<=1?"next quarter":"in two quarters"}. You face ${d.opp.nm} (${d.opp.p}). ${spePollTxt(s)}\nWork so far: ${d.cv||0} canvassing round${(d.cv||0)==1?"":"s"}, ${d.ad||0} ad buy${(d.ad||0)==1?"":"s"}${d.en?", party endorsement won":""}.`,why:"A special election is low turnout, so doors knocked and a party that turns out its voters count. Ads cost real campaign money. The poll is the same model that will decide the vote, plus sampling error; the result also has local factors no poll can see.",dl:2,opts:[
   {id:"cv",l:"Knock doors with volunteers (1 slot)",rep:1,lock:sxLock((d.cv||0)<5,"as many rounds as volunteers can cover")},
   {id:"ad",l:`Buy local ads for ${mny(4)} (1 slot)`,rep:1,lock:sxLock((d.ad||0)<4&&G.cash>=4,(d.ad||0)>=4?"the district is saturated":"not enough campaign money")},
   {id:"en",l:"Ask party leaders to endorse you (1 slot)",lock:sxLock(!d.enAsked,"already asked")},{id:"ign",l:"Leave it for now"}]}}
  if(!m||d.run||G.off>=0||s.stg>0)return null;
  return{t:`Special election: ${m.nm}’s seat`,body:`${s.why}\n${ooStand(1).txt.replace("voters know","voters there know")}`,why:"Special elections reward organization, party standing and reputation; ideology and money matter less. If your party is the underdog here it can still happen, but the electorate is who it is.",dl:cl(s.t0+1-G.n.q,0,2),opts:[
   {id:"run",l:"Seek your party’s nomination and run (1 slot)",lock:eligP("seat")||null},
   {id:"back",l:"Help whoever your party nominates instead (1 slot)",lock:sxLock(d.bk==0,"already done")},{id:"ign",l:"Stay out of it"}]}},
 act(s,oid){const d=s.d,m=speMember(s);if(!m)return false;const me=G.me,o=oo();
  if(oid=="run"){if(G.off>=0||eligP("seat")||!sxSlot())return false;const st=ooStand(),p=cl(.3+.025*o.org+.03*st.al+.002*fame()-.05*(me.lost||0),.1,.9),fit=(m.dl>0)==(me.p=="D");
   if(odds(p)){d.run=1;d.opp=sxPerson(m.dl||0,me.p=="D"?"R":"D");d.opp.nid=Math.round(20+rnd()*25);if(G.off<0&&!G.camp){G.camp=speContest(s,m);G.run="seat";d.hq=1}chron(me,`Ran in the special election for ${m.nm}’s seat`);return`Party leaders backed you for the nomination${fit?"":"; the seat leans against your party, and everyone knows it"}. The election is in two quarters.`}d.run=-1;ooOrg(1);return"The party picked someone else. You offered to help."}
  if(oid=="cv"){if(d.run!=1||!sxSlot())return false;d.cv=Math.min(5,(d.cv||0)+1);ooOrg(.5);return"Volunteers covered more of the district. Low-turnout contests reward that."}
  if(oid=="ad"){if(d.run!=1||G.cash<4||!sxSlot())return false;G.cash-=4;d.ad=Math.min(4,(d.ad||0)+1);return`You spent ${mny(4)} on local ads. Remaining campaign funds: ${mny(G.cash)}.`}
  if(oid=="en"){if(d.run!=1||d.enAsked||!sxSlot())return false;d.enAsked=1;const al=ooStand().al;if(rnd()<cl(.25+.06*al+.02*o.org,.1,.85)){d.en=1;return"Party leaders endorsed you and sent their volunteers."}return"Party leaders stayed neutral. Some said they wanted to see more from you first."}
  if(oid=="back"){if(!sxSlot())return false;d.bk=1;ooOrg(2);CHALL.flatMap(members).filter(x=>!x.P&&x.p==me.p&&x.id!=m.id).slice(0,2).forEach(x=>remember(x,"help",2,"you worked the special election",0));return"You worked the phones and knocked doors for the nominee. Party colleagues noticed."}return""},auto:()=>"The nomination was decided without you."};

// Who fills a seat that empties between elections (docs/research/legislative-vacancies.md, read 2026-12-30 and 31): 25 states hold a special election and are not listed here.
// h = how it is filled, by = who decides, p = whose party gets the seat: "" the departed member's (law or settled practice), "gov" the governor's, "lean" the one the district leans to.
const SEATV={
 AK:{by:"The governor",h:"the governor appoints a member of the same party, and that party’s legislators confirm the choice"},
 AZ:{by:"The county supervisors",h:"the county supervisors appoint one of three people named by the party’s precinct committee members"},
 CO:{by:"The party’s vacancy committee",h:"a committee of the departed member’s party chooses"},
 HI:{by:"The governor",h:"the governor appoints one of three people named by the departed member’s party"},
 ID:{by:"The governor",h:"the governor appoints one of three people named by the party’s district committee"},
 IL:{by:"The party’s district committee",h:"the district committee of the departed member’s party chooses"},
 IN:{by:"The party’s precinct committee members",h:"the precinct committee members of the departed member’s party vote on it"},
 KS:{by:"The party’s district convention",h:"a district convention of the departed member’s party chooses, and the governor makes the appointment"},
 MD:{by:"The party’s central committee",h:"the party’s central committee gives the governor a name to appoint"},
 MT:{by:"The county commissioners",h:"the county commissioners appoint somebody from a list the party’s county committee gives them"},
 NE:{by:"The governor",h:"the governor appoints whomever they find suitable",p:"gov"},
 NV:{by:"The county commissioners",h:"the county commissioners appoint a member of the same party"},
 NJ:{by:"The party’s county committee",h:"the county committee of the departed member’s party chooses"},
 NM:{by:"The county commissioners",h:"the county commissioners appoint somebody",p:"lean"},
 NC:{by:"The party’s executive committee",h:"the party’s executive committee gives the governor a name, and the governor must appoint that person"},
 ND:{by:"The party’s district committee",h:"the district committee of the departed member’s party chooses"},
 OH:{by:"The party’s House members",h:"the House members of the departed member’s party choose"},
 OR:{by:"The county commissioners",h:"the county commissioners appoint one of three to five people named by the party"},
 SD:{by:"The governor",h:"the governor appoints whomever they choose",p:"gov"},
 TN:{by:"The county commission",h:"less than a year is left before the next election, so the county commission chooses",late:1,p:"lean"},
 UT:{by:"The party",h:"the governor must appoint the person the party names"},
 VT:{by:"The governor",h:"the governor appoints, and by custom asks the departed member’s party for names"},
 WA:{by:"The county council",h:"the county council appoints one of three people named by the party’s county committee"},
 WV:{by:"The governor",h:"the governor appoints one of three people named by the party’s district committee"},
 WY:{by:"The county commissioners",h:"the county commissioners appoint one of three people named by the party’s precinct committee members"}};
// The home state's rule, or null when voters fill the seat. Tennessee holds an election unless less than twelve months remain before the next one. Pure.
function vacRule(){const r=SEATV[G.home];if(!r)return null;if(r.late){const y=2027+Math.floor(G.n.q/4),left=(y%2?4:0)+3-G.n.q%4;if(left>=4)return null}return r}
// Is the whole chamber up for election within n quarters? Then the regular vote fills the seat, and nobody bothers with a vacancy. Pure.
function seatVoteIn(n){for(let q=G.n.q+1;q<=G.n.q+n;q++)if(q%4==3&&chUpC(G.home,"SH",2027+Math.floor(q/4)))return true;return false}
const vacParty=(m,r)=>r.p=="gov"?G.gov.p:r.p=="lean"&&Math.round(m.dl||0)?(m.dl>0?"D":"R"):m.p;
STY.vac={gap:6,once:0,title:s=>"Vacant seat: "+(who(s.d.mid)?who(s.d.mid).nm+"’s seat":"a seat in the "+CHN.SH),
 pool(){const r=vacRule();return r?members("SH").filter(m=>!m.P&&(G.home!=="IN"||!independentBeliefs(m))&&vacParty(m,r)==G.me.p):[]},
 scan(){if(G.off>=0||G.n.q<4||G.camp&&!G.camp.dead||seatVoteIn(1)||sxOpen().some(x=>x.k=="vac")||!STY.vac.pool().length)return[];return[{key:"vac",sc:G.home,w:1.6,cool:14,go:()=>STY.vac.mk()}]},
 mk(){const M=STY.vac.pool(),r=vacRule();if(!M.length)return null;const m=M[Math.floor(rnd()*M.length)],why=pick(["was named to a federal post","died after a long illness","resigned to take a private-sector job","resigned for family reasons"]);
  const t=sxMake("vac",G.home,{p:{k:"p",id:m.id}},{mid:m.id,run:0,why,p:vacParty(m,r)},`${m.nm} (${m.p}), who represented ${dAn(m.ar?distAdj(DK.find(k=>k.k==m.ar)):"district")} seat in the ${CHN.SH}, ${why}. Voters do not fill the seat: in ${sn(G.home)}, ${r.h}. The new member takes the oath next quarter.`,{});
  sxLog(t,`${r.by} will fill ${m.nm}’s seat`);news(`${m.nm}’s seat is empty`,`${m.nm} ${why}. In ${sn(G.home)}, ${r.h}.`,undefined,m);return t},
 urgent:()=>false,
 whyNow(s){const m=who(s.d.mid),nm=m?m.nm+"’s":"the";return !s.open||!s.d.run?s.why:s.d.run==1?`You were chosen to take ${nm} seat in the ${CHN.SH}. You take the oath next quarter.`:`Somebody else was chosen for ${nm} seat in the ${CHN.SH}. The new member takes the oath next quarter.`},
 step(s){const d=s.d,m=speMember(s),me=G.me;if(!m){sxEnd(s,"The seat was filled by the regular cycle.");return}if(G.n.q-s.t0<1)return;
  if(d.run==1&&(G.off>=0||G.camp&&!G.camp.dead||eligP("seat"))){d.run=0;sxLog(s,G.off>=0?"You returned to office by another route, so the seat went to somebody else.":G.camp&&!G.camp.dead?"You stayed in your race, so the seat went to somebody else.":"You could not take the seat, so it went to somebody else.")}
  const i=members("SH").indexOf(m),dl=m.dl||0;retire(m,"resigned",`Left the ${CHN.SH}`);
  if(d.run==1){speTake(m,i);milestone("spe"+G.n.q,"Appointed to a vacant seat and returned to office");pchron(`Appointed to ${m.nm}’s seat in the ${CHN.SH}`);chron(me,`Appointed to the ${CHN.SH}`);
   moment("spe"+G.n.q,"Vacant seat","You are back in office",[["How it happened:",`You were chosen to take ${m.nm}’s seat in the ${CHN.SH}.`],["What it means:","Nobody has voted for you in this district yet. The next general election is your first test there."]]);
   news(`${me.nm} appointed to the ${CHN.SH}`,`${me.nm} (${me.p}) takes the seat ${m.nm} left.`,undefined,me);sxEnd(s,"You were appointed and returned to office.");return}
  const nw=Object.assign(nmem(dl,d.p,{dl,ar:m.ar,inc:1,ind:0,nm:""}),{st:m.st,dist:m.dist,cls:m.cls});members("SH")[i]=seatNew(nw,"SH",`Appointed to the ${CHN.SH}`);IX=null;organize("SH");
  news(`${nw.nm} appointed to the ${CHN.SH}`,`${nw.nm} (${nw.p}) takes the seat ${m.nm} left.`,undefined,nw);sxEnd(s,`${nw.nm} was appointed to the seat.`)},
 ask(s){const d=s.d,m=speMember(s);if(!m||d.run||G.off>=0||G.camp&&!G.camp.dead||s.stg>0)return null;
  return{t:STY.vac.title(s),body:`${s.why}\n${ooStand(1).txt}`,why:"Voters have no say in this one, so a famous name helps little. The people who choose look at who has worked for the party and which colleagues speak up for them.",dl:0,opts:[
   {id:"run",l:"Ask for the appointment (1 slot)",lock:eligP("seat")||null},{id:"ign",l:"Stay out of it"}]}},
 act(s,oid){const d=s.d,m=speMember(s);if(!m)return false;if(oid!="run")return"";const o=oo(),me=G.me;if(d.run||G.off>=0||eligP("seat")||!sxSlot())return false;
  if(odds(cl(.12+.02*o.org+.035*ooStand().al-.05*(me.lost||0),.08,.8))){d.run=1;return"You are the choice. You take the oath next quarter."}
  d.run=-1;ooOrg(1);return"They chose somebody else, but the people who decide know you wanted it."},auto:()=>"The seat was filled without you."};


// A law's recorded results can become a political story, not just a statistics page.
// No invented economic impact or extra credit for the law itself: responses concern transparency and actual allies.
SXC.audit=["#9b956d","laws","Policy follow-through"];
function auditSnap(s){return (G.snap||[]).find(x=>x.id===s.d.bill)}
function auditEvidence(e){return ["Inconclusive","Limited","Moderate","Stronger"][Math.max(0,Math.min(3,e?.ev?.n||0))]}
STY.audit={
 gap:4,once:0,
 title:s=>"The record on "+(auditSnap(s)?.t||s.d.name),
 scan(){if(G.off<0||sxOpen().some(s=>s.k==="audit"))return[];return (G.snap||[]).filter(s=>s.id!=null&&!s.auditOpened&&s.lg?.[6]&&G.n.q-s.q>=6&&G.n.q-s.q<12).slice(-2).map(s=>({key:"audit"+s.id,sc:G.home,w:2,cool:24,go:()=>STY.audit.mk(s)}))},
 mk(a){if(a.auditOpened||!a.lg?.[6])return null;const ally=(a.vy||[]).map(id=>who(id)).find(m=>m&&!m.P&&chOf(m));const cast=ally?{p:{k:"p",id:ally.id}}:{};
 const s=sxMake("audit",G.home,cast,{bill:a.id,name:a.t,first:null,second:null},a.t+" has been law for a year and a half. Its supporters want to know what it has done.",{});s.t=STY.audit.title(s);a.auditOpened=1;sxLog(s,"The first substantial review has been recorded.");return s},
 urgent:()=>false,
 step(s){const a=auditSnap(s);if(!a){sxEnd(s,"The original review is no longer available.");return}if(s.stg===0&&a.lg?.[12]){sxStage(s,1);sxLog(s,"The twelve-quarter review is now available. "+(s.d.first?"Your earlier response: "+s.d.first+".":"You did not respond to the earlier review."));}else if(s.stg===1&&G.n.q-s.t0>=3)sxEnd(s,"The public review window ended. The law and recorded results remain in the record.");else if(G.n.q-a.q>16)sxEnd(s,"The review period has ended.");},
 ask(s){const a=auditSnap(s),k=s.stg===0?6:12,e=a?.lg?.[k];if(!e||G.off<0||(s.stg===0?s.d.first:s.d.second))return null;
 const ally=s.cast.p?who(s.cast.p.id):null,opts=[{id:"brief",l:"Publish the figures, and say what they cannot prove"}];if(ally&&chOf(ally))opts.push({id:"meet",l:"Discuss the review with "+ally.nm+" (1 slot)"});if(s.stg===1)opts.push({id:"revise",l:"Open the law to look for changes worth making"});opts.push({id:"ign",l:"Make no public response"});
 const span=k===6?"A year and a half":"Three years",mv=(v,n,u)=>Math.abs(v||0)<.05?`${n} moved as ${n==="home prices"?"they":"it"} did elsewhere`:`${n} ${v>0?"rose":"fell"} ${Math.abs(v).toFixed(1)} ${u} compared with the rest of the country`,w=((e.ev&&e.ev.why)||[])[0];
 return{t:`${span} on: has “${a.t}” worked?`,body:`Supporters of the law want to know what it has done. Since it took effect in ${sn(G.home)}, ${mv(e.du,"unemployment","points")}, ${mv(e.dp,"poverty","points")}, and ${mv(e.dh,"home prices","years of income")}.\n${auditEvidence(e)} evidence that the law is the reason${w?`: ${w}`:""}.`,why:"What you say about your own law becomes part of your record. If you claim no more than the figures show, voters see you as honest. A supporter you consult will remember it.",dl:2,opts}},
 act(s,oid){const a=auditSnap(s),k=s.stg===0?6:12,e=a?.lg?.[k];if(!e)return false;const field=s.stg===0?"first":"second";if(s.d[field])return false;let result;
 if(oid==="brief"){pub("integrity",.25,"You acknowledged the limits of the evidence on "+a.t);sxCover(s,"Public review of "+a.t,"The sponsor released a "+k+"-quarter briefing, describing the evidence as "+auditEvidence(e).toLowerCase()+" and acknowledging other possible causes.","","");result="You published the figures and said what they cannot prove"}
 else if(oid==="meet"){const m=s.cast.p&&who(s.cast.p.id);if(!m||!chOf(m)||G.cap<1)return false;G.cap--;remember(m,"met",1,"you consulted them about the recorded outcomes of "+a.t,a.id);result="You went over the results with "+m.nm}
 else if(oid==="revise"&&s.stg===1){tab="Laws";result="You opened the law to look for changes"}
 else if(oid==="ign")result="You said nothing in public";else return false;
 s.d[field]=result;if(s.stg===1)sxEnd(s,"The follow-through review closed: "+result+".");return result;
 },auto:s=>{const field=s.stg===0?"first":"second";s.d[field]="Let the review window pass";return s.d[field]}
};
