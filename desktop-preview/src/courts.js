"use strict";
// Milestone 7: courts and law. A persistent bench (federal Supreme Court and the home state's supreme court), constitutional challenges that arise from laws and
// executive orders that were actually enacted, injunctions, appeals, precedent, partial invalidation of specific provisions, and consequences for overreach.
const METH={text:"textualist",purp:"purposivist",prec:"precedent-minded",def:"deferential"},ARGN={text:"The plain text and delegated authority",purp:"Purpose, consequences and the public interest",prec:"Precedent and analogous rulings",def:"Deference to the legislature and agency expertise"};
const CLAIM={ultra:["Exceeds statutory authority","an agency or executive acting beyond what the legislature delegated"],approp:["Spending and separation of powers","money moved without an appropriation"],taking:["Takings and property rights","a regulation that takes the value of private property"],commerce:["Commerce and contract clauses","a rule that burdens trade or private contracts"],eqprot:["Equal protection","a program that treats groups differently"],fed:["Federalism","a federal measure that commandeers or conflicts with the states"],dueproc:["Due process","enforcement powers without adequate safeguards"]};
// ---- how each state chooses its supreme court: [method, seats, term in years]. Method: pe partisan election, ne nonpartisan election, mr governor appoints from a commission list and voters hold retention elections (no legislative confirmation), ap governor appoints with confirmation and no vote of the people, lg the legislature elects. Seats and terms from Pollcheck and Congress Countdown tables (the two agree except where noted); methods from the Brennan Center's counts (8 partisan-election states, 14 nonpartisan, others appointed or retained). New Hampshire's seat count is from general knowledge (to verify); states with tenure to a retirement age are given term 0.
const CTSEL={AL:["pe",9,6],AK:["mr",5,10],AZ:["mr",7,6],AR:["ne",7,8],CA:["mr",7,12],CO:["mr",7,10],CT:["ap",7,8],DE:["ap",5,12],FL:["mr",7,6],GA:["ne",9,6],HI:["ap",5,10],ID:["ne",5,6],IL:["pe",7,10],IN:["mr",5,10],IA:["mr",7,8],KS:["mr",7,6],KY:["ne",7,8],LA:["pe",7,10],ME:["ap",7,7],MD:["mr",7,10],MA:["ap",7,0],MI:["ne",7,8],MN:["ne",7,6],MS:["ne",9,8],MO:["mr",7,12],MT:["ne",7,8],NE:["mr",7,6],NV:["ne",7,6],NH:["ap",5,0],NJ:["ap",7,7],NM:["pe",5,8],NY:["ap",7,14],NC:["pe",7,8],ND:["ne",5,10],OH:["pe",7,6],OK:["mr",9,6],OR:["ne",7,6],PA:["pe",7,10],RI:["ap",5,0],SC:["lg",5,10],SD:["mr",5,8],TN:["mr",5,8],TX:["pe",9,6],UT:["mr",7,10],VT:["ap",5,6],VA:["lg",7,12],WA:["ne",9,6],WV:["ne",5,12],WI:["ne",7,10],WY:["mr",5,8]};
const ctSel=st=>{const r=CTSEL[st]||["ap",7,0];return{m:r[0],n:r[1],t:r[2]}},
 ctVoted=()=>{const m=ctSel(G.home).m;return m=="pe"||m=="ne"||m=="mr"},
 ctConfirms=()=>ctSel(G.home).m=="ap",
 ctSelText=()=>{const s=ctSel(G.home),y=s.t==1?"one-year":s.t+"-year",nm=sn(G.home);
  if(s.m=="pe")return`${nm} elects its Supreme Court justices in partisan elections to ${y} terms. The governor fills a vacancy by appointment, with no confirmation vote, until the voters decide.`;
  if(s.m=="ne")return`${nm} elects its Supreme Court justices in nonpartisan elections to ${y} terms. The governor fills a vacancy by appointment, with no confirmation vote, until the voters decide.`;
  if(s.m=="mr")return`In ${nm} the governor appoints Supreme Court justices from a nominating commission’s list, with no confirmation vote, and voters decide each ${y} term in a retention election.`;
  if(s.m=="lg")return`In ${nm} the legislature elects the Supreme Court justices${s.t?` to ${y} terms`:""}; the governor has no say in the choice.`;
  return`In ${nm} the governor nominates and the ${upN("S")} confirms Supreme Court justices${s.t?`, for ${y} terms that are renewed without a popular vote`:G.home==="RI"?", who then hold the seat for life":", who then serve to the mandatory retirement age of 70"}.`};
const CT=()=>G.ct,jAge=m=>Number.isInteger(m.birthYear)?ageOf(m):Math.round(m.age0+(G.n.q-m.qj)/4),CTN=lv=>lv=="F"?"U.S. Supreme Court":`${sn(G.home)} Supreme Court`;
const benchOf=lv=>G.ct.sc[lv].map(i=>i?who(i):null),sitting=lv=>benchOf(lv).filter(Boolean);
function mkJust(lv,ph,by,age,yrAgo){const m=Object.assign(nmem(0,ph<0?"D":"R"),{now:lv=="F"?"Justice, U.S. Supreme Court":`Justice, ${sn(G.home)} Supreme Court`,jlv:lv,ph:cl(ph,-1,1),me:pick(["text","purp","prec","def"]),rs:cl(.45+gs()*.18,.05,.95),pr:cl(.5+ph*.35+gs()*.15,0,1),fd:cl(.5+ph*.3+gs()*.15,0,1),ed:cl(.5+gs()*.2,0,1),age0:age,qj:G.n.q,cmp:.7+rnd()*.25,hi:2,amb:.1,yrs:Math.floor(yrAgo/4),job:pick(["former appeals judge","former solicitor","law professor","state attorney general","former prosecutor"])});
 if(typeof bornAt==="function")bornAt(m,age);m.ideo=ph*.75;m.int=cl(.65+rnd()*.3,0,1);m.apt={by:by.nm,p:by.p,q:G.n.q-yrAgo};pool()[m.id]=m;chron(m,by.nm==="the voters"?`Elected to the ${CTN(lv)}`:by.nm==="the legislature"?`Elected to the ${CTN(lv)} by the legislature`:`Appointed to the ${CTN(lv)} by ${by.nm}`);return m}
function ctInit(){const C=G.ct=G.ct||{sc:{F:[],S:[]},cs:[],pr:[],pend:[],cid:1,vac:[],ov:{F:0,S:0}};
 for(const lv of["F","S"]){if(C.sc[lv].length)continue;const n=lv=="F"?9:ctSel(G.home).n,lean=lv=="F"?0:h0().lean,tilt=cl(-lean/60,-.25,.25)+gs()*.12,vot=lv=="S"&&ctVoted()&&ctSel(G.home).m!="mr",leg=lv==="S"&&ctSel(G.home).m==="lg",pa=[0,1,2,3].map(i=>({nm:pick(FN)+" "+pick(LN),p:i%2?"D":"R"}));
  for(let i=0;i<n;i++){const left=i<(n-1)/2-(tilt>0?-1:0)*0,sd=i<(n-1)/2?-1:i==n-1?0:1,ph=vot?cl(-lean/60*1.1+gs()*.35,-.95,.95):sd==0?gs()*.18+tilt:sd*(.45+rnd()*.4)+tilt*.3,by=pa[Math.floor(rnd()*4)],ap=vot?{nm:"the voters",p:ph<0?"D":"R"}:leg?{nm:"the legislature",p:ph<0?"D":"R"}:{nm:`${lv=="F"?"President":"Governor"} ${by.nm}`,p:by.p};C.sc[lv].push(mkJust(lv,ph,ap,48+Math.floor(rnd()*22),4+Math.floor(rnd()*60)).id)}}}
const benchAvg=lv=>{const b=sitting(lv);return b.length?b.reduce((a,m)=>a+m.ph,0)/b.length:0};
// One band rule for the panel, each justice's card attribute and the prose: a justice the card calls centrist
// must not be counted as a liberal or a conservative. The old panel cut at ±.15 while ph() cut at ±.2.
const phBand=x=>x<-.2?"lib":x>.2?"con":"mid";
const benchMix=lv=>{const L=sitting(lv),m={lib:0,mid:0,con:0,n:L.length};for(const j of L)m[phBand(j.ph)]++;return m};
const nOf=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const mixTxt=m=>[nOf(m.lib,"liberal"),nOf(m.mid,"centrist"),nOf(m.con,"conservative")].join(", ");
const benchLean=lv=>{const m=benchMix(lv);return m.lib>m.con?"leans left":m.con>m.lib?"leans right":"is evenly split"};
// ---- cases are born from real laws and orders
function ctQueue(x){const C=CT();if(!C)return;C.pend.push({...x,q:G.n.q});if(C.pend.length>12)C.pend.shift()}
function ctLaw(b,refs,P,lvl){ctQueue({src:"law",lv:lvl,t:b.t,P,refs,sp:b.sp&&b.sp.id,par:b.sp&&b.sp.p,law:1})}
const CLB={ctax:["commerce",.2],erps:["commerce",.18],estd:["taking",.25],epermit:["approp",.05],eplant:["approp",.08],erate:["taking",.4],eenv:["commerce",.15],ecredit:["approp",.1],egrid:["approp",.08],eeff:["approp",.08],jus:["approp",.1],prison:["approp",.2],sent:["dueproc",.3],mand:["dueproc",.35],decrim:["fed",.12],divert:["eqprot",.15],rentcap:["taking",.6],mw:["commerce",.28],tax:["commerce",.14],program:["eqprot",.24],credit:["eqprot",.2],exempt:["eqprot",.2],bracket:["eqprot",.2],housing:["approp",.18],grant:["approp",.15],sp:["approp",.12],repeal:["approp",.05]};
function provClaim(p,c){if(c.src=="order"&&c.doc&&p.t!="mw"||c.src=="order"&&p.t=="mw"&&c.doc)return[c.doc,.22+(1-(c.au||.4))*.5];if(p.t=="reg")return p.d>0?["taking",.34]:["commerce",.18];const x=CLB[p.t]||["commerce",.15];return x}
function ctTick(){const C=CT(),q=G.n.q;if(!C)return;
 for(const x of C.pend.splice(0)){if(q-x.q>2)continue;const ord=x.src=="order"?G.ex.ord.find(o=>o.id==x.ord):null;if(x.src=="order"&&ord&&ord.st!="active"&&!x.own)continue;
  const lean=(x.P||[]).reduce((a,p)=>a+Math.abs((PROV[p.t]||{lean:()=>0}).lean(p)),0),pf=x.own?1:cl(.1+(x.src=="order"?(1-(x.au||.4))*.6+.15:.35*lean),.05,.9);if(rnd()>pf){C.pend.push(x);continue}ctOpen(x,ord)}
 for(const c of C.cs)if(c.st!="closed"&&q>=c.due)ctAdv(c);
 C.cs=C.cs.filter(c=>c.st!="closed"||q-c.end<24).slice(-40);ctBench();ctStand()}
// Court news is for what matters to the player: their own laws and orders, strong claims, their party's laws, and any ruling that blocks or strikes something or comes from a higher court.
// Everything else stays in the Courts tab and the case file. Quiet cases are not hidden: the docket and the case story record every step.
function ctTell(c,big){if(c.own||c.sp===0||big)return true;if(c.src=="order"&&c.ord){const o=G.ex&&G.ex.ord.find(x=>x.id==c.ord);if(o&&o.by===0)return true}return c.sal>=.6||(!!c.par&&c.par===G.me.p&&c.sal>=.4)}
const ctCl=c=>({ultra:"executive-authority",approp:"spending-power",taking:"property-rights",commerce:"commerce-clause",eqprot:"equal-protection",fed:"federalism",dueproc:"due-process"})[c.claim]||"constitutional";
function ctOpen(x,ord){const C=CT(),lv=x.lv=="F"?"F":"S",c={id:C.cid++,lv,src:x.src,ord:x.ord||null,t:x.t,claim:null,provs:[],refs:ord?ord.refs:x.refs||[],tier:0,st:"inj",due:G.n.q+1,q:G.n.q,inv:[],arg:null,hist:[],own:x.own?1:0,par:x.par,sp:x.sp,au:x.au,doc:x.doc,ag:x.ag,jus:agOf(lv,"jus")?agOf(lv,"jus").perf:60};
 const P=x.P||(ord&&ordP(ord))||[{t:"x",d:0}];c.provs=P.map((p,i)=>{const cl2=p.t&&PROV[p.t]?provClaim(p,c):[x.claim||"fed",.4];return{i,t:p.t||"sp",k:p.k,desc:PROV[p.t]?D(p,h0()):x.t,ln:PROV[p.t]?cl((PROV[p.t].lean||(()=>0))(p),-.7,.7):0,cl:cl2[0],m:cl(cl2[1]+(rnd()-.5)*.14,.03,.95)}});
 c.claim=c.provs.slice().sort((a,b)=>b.m-a.m)[0].cl;if(x.claim&&x.own)c.claim=x.claim;c.sal=cl(.2+Math.max(...c.provs.map(p=>p.m))*.8+(x.src=="order"?.15:0),.1,1);
 const f=x.src=="order"&&ord?G.grp:null,gnm=pickGroup(x,ord);c.pl=x.pl=="state"?"State of "+G.home:x.pl=="fed"?"United States":gnm;c.df=x.src=="order"?(x.pl=="fed"?`State of ${x.pk||G.home}`:`${lv=="F"?"United States":"State of "+G.home}`):`${lv=="F"?"United States":"State of "+G.home}`;
 c.nm=`${c.pl} v. ${c.df}`;c.sub=x.t;c.judge=mkJudge(lv,0);const s=storyOpen({id:G.iid++,k:"case",cid:c.id,q:G.n.q,st:"open",lines:[{q:dt(),t:`${c.pl} sues over “${x.t}”, arguing ${CLAIM[c.claim][1]}.`}]});c.sid=s.id;C.cs.push(c);
 // Three ways to report the same filing: a court docket that says "lawsuit challenges" every time reads like a template.
 const lh=[`Lawsuit challenges ${x.t}`,`Suit filed over ${x.t}`,`Court test for ${x.t}`,`${c.pl} takes ${x.t} to court`,`${x.t} draws ${aAn(ctCl(c))} ${ctCl(c)} challenge`][c.id%5];
 if(ctTell(c))news(lh,`${c.nm}: the plaintiff argues it involves ${CLAIM[c.claim][1]}. A preliminary hearing is set for next quarter.`);ctDefence(c);return c}
const PGRP={tax:["tpa","cha"],mw:["cha","rea"],reg:["rea","cha","tpa"],rentcap:["rea"],sp:["tpa"],housing:["tpa","rea"],grant:["tpa"],program:["tpa","sen"]};
function pickGroup(x,ord){const g=ord&&ord.g&&ord.g.filter(a=>a[1]<0)[0];if(g)return GNAME(g[0]);const P=x.P||[],o=[];for(const p of P)(PGRP[p.t]||[]).forEach(k=>o.push(k));const k=o.length?pick(o):pick(GROUPS)[0];return GNAME(k)}
function mkJudge(lv,lvl){const m={nm:"Judge "+pick(FN)+" "+pick(LN),ph:cl(h0().lean/80*-1*(lv=="S"?1:0)+gs()*.4,-.9,.9),me:pick(["text","purp","prec","def"]),rs:cl(.45+gs()*.2,0,1),pr:cl(.5+gs()*.2,0,1),fd:cl(.5+gs()*.2,0,1),ed:cl(.5+gs()*.2,0,1),id:-1-Math.floor(rnd()*9999)};return m}
// ---- the legal merits: every judge's vote on every provision is a sum of named terms
function ctPrecN(claim,lv){let s=0;for(const p of CT().pr)if(p.claim==claim&&p.lv==lv)s+=(p.dir=="struck"?1:-1)*(p.tier==2?1:.5)*rPower(.5,(G.n.q-p.q)/40);return s}
function ctPrec(doc,l){if(!G.ct)return 0;return cl(-.12*ctPrecN(doc,l),-.3,.3)}
function argFit(c,a){const sup=c.src=="order"?statSupport(c.lv,(c.provs[0]||{}).k||"reg")>0:true;return a=="text"?(sup?.9:.15):a=="purp"?.5+.3*(c.jus/100):a=="prec"?cl(.2-ctPrecN(c.claim,c.lv)*.5,.1,1):.3+.55*((c.ag&&agOf(c.lv,c.ag)?agOf(c.lv,c.ag).perf:60)/100)*(c.src=="order"?1:.5)}
function score(j,c,pv,arg){const T=[],ad=(n,v)=>T.push([n,+v.toFixed(2)]);ad("Strength of the claim",(pv.m-.42)*3.3);ad("Ideology",1.3*j.ph*pv.ln);ad("Deference to elected branches",-(j.rs-.42)*1.7*(c.src=="law"?1:.4));
 if(pv.cl=="taking")ad("Property-rights view",(j.pr-.5)*2);else if(pv.cl=="fed")ad("Federalism view",(j.fd-.5)*1.8);else if(pv.cl=="ultra"||pv.cl=="approp")ad("View of executive power",(.5-j.ed)*1.8);else if(pv.cl=="eqprot")ad("Equal-protection view",-j.ph*.5);
 const pn=ctPrecN(pv.cl,c.lv)*(j.me=="prec"?1.4:.7);if(Math.abs(pn)>.05)ad("Precedent",pn);const a=c.arg||ctAuto(c),f=argFit(c,a)*(j.me==a?1.15:.4);ad(c.side=="pl"?`Plaintiff’s argument (${a})`:`Defense argument (${a})`,c.side=="pl"?f*.9:-f);
 ad("The record",(hn(j.id,c.id*13+pv.i)-.5)*.5);return{s:T.reduce((x,t)=>x+t[1],0),T}}
const ctAuto=c=>["text","purp","prec","def"].map(a=>[a,argFit(c,a)]).sort((a,b)=>b[1]-a[1])[0][0];
function panel(c,tier){const lv=c.lv;return tier==0?[c.judge]:tier==1?[0,1,2].map(i=>mkJudgeFor(c,i)):sitting(lv)}
function mkJudgeFor(c,i){const m=mkJudge(c.lv,1);m.id=-(c.id*10+i+1000);m.nm="Judge "+["Alder","Bryce","Calloway","Dunmore","Ellison","Farrow","Garrity"][(c.id+i*2)%7];return m}
function ctRule(c,tier,bar){const J=panel(c,tier),vt=c.provs.map(pv=>{const v=J.map(j=>{const r=score(j,c,pv,c.arg);return{j,s:r.s,T:r.T}});const y=v.filter(x=>x.s>bar).length;return{pv,v,y,n:v.length-y,inv:y>v.length/2}});return{J,vt}}
// Resolve the actual pending argument before the hearing, never after its ruling.
function ctPromptStage(it,c){return it.stage||((it.key||"").endsWith("a")?"inj":(c.st==="sc"&&it.q<c.due-3?"appeal":c.st))}
function ctSettlePrompt(c){for(const it of G.inbox){if(it.sub!=="ctarg"||it.cid!==c.id||it.st!=="open")continue;
 if(ctPromptStage(it,c)===c.st)ctAct(it,"auto",true);
 else {it.st="expired";it.end=G.n.q;it.res="That hearing had already ended."}}}
function ctAdv(c){ctSettlePrompt(c);const C=CT(),q=G.n.q,L=ln=>c.lines.push({q:dt(),t:ln});c.lines=c.lines||[];const s=G.sto.find(x=>x.id==c.sid),add=t=>{if(s)s.lines.push({q:dt(),t})};
 if(c.st=="inj"){const r=ctRule(c,0,.45),inv=r.vt.filter(x=>x.inv).map(x=>x.pv.i);c.hist.push({tier:0,k:"Preliminary injunction",inv,vt:r.vt.map(x=>({d:x.pv.desc,y:x.y,n:x.n}))});ctSet(c,inv,"enj");c.inv=inv;
  const t=inv.length?`${c.judge.nm} suspends ${inv.length==c.provs.length?"the measure":inv.length+" provision"+(inv.length>1?"s":"")} pending trial.`:`${c.judge.nm} refuses to suspend the measure while the case proceeds.`;add(t);
  const ih=inv.length?[`Judge blocks ${c.sub}`,`${c.judge.nm} pauses ${c.sub}`,`Court halts ${c.sub}`,`${c.sub} put on hold`,`Injunction against ${c.sub}`][c.id%5]:[`Judge allows ${c.sub} to take effect`,`${c.judge.nm} lets ${c.sub} stand for now`,`${c.sub} survives its first court test`,`${c.sub} stays in force while the case proceeds`,`Court declines to stop ${c.sub}`][c.id%5];
  if(ctTell(c,inv.length>0))news(ih,t);c.st="trial";c.due=q+2;return}
 if(c.st=="trial"||c.st=="appeal"||c.st=="sc"){const tier=c.st=="trial"?0:c.st=="appeal"?1:2,prev=c.inv.slice(),r=ctRule(c,tier,0),tie=tier==2&&r.vt.some(x=>x.y==x.n),inv=r.vt.filter(x=>tier==2&&x.y==x.n?prev.includes(x.pv.i):x.inv).map(x=>x.pv.i);
  c.hist.push({tier,k:["Trial ruling","Appeals ruling","Supreme Court ruling"][tier],inv,vt:r.vt.map(x=>({d:x.pv.desc,y:x.y,n:x.n,j:tier==2?x.v.map(z=>({id:z.j.id,nm:z.j.nm,s:z.s,T:z.T,inv:z.s>0})):null}))});ctSet(c,c.provs.map(p=>p.i).filter(i=>!inv.includes(i)),"act");ctSet(c,inv,"void");c.inv=inv;
  const nm=tier==0?c.judge.nm:tier==1?"The appeals panel":CTN(c.lv),all=inv.length==c.provs.length,none=!inv.length,txt=none?`${nm} upholds ${c.sub} in full.`:all?`${nm} strikes down ${c.sub}.`:`${nm} strikes ${inv.length} of ${c.provs.length} provisions of ${c.sub} and leaves the rest in force: ${inv.map(i=>c.provs[i].desc).join("; ")}.`;
  add(txt);
  const rh=none?[`${nm} upholds ${c.sub}`,`${nm} leaves ${c.sub} in force`,`${nm} backs ${c.sub}`,`${c.sub} stands after ${tier==0?"trial":tier==1?"appeal":"the final ruling"}`][c.id%4]:all?[`${nm} strikes down ${c.sub}`,`${nm} voids ${c.sub}`,`${c.sub} is struck down`,`${c.sub} falls to ${aAn(ctCl(c))} ${ctCl(c)} challenge`][c.id%4]:[`${nm} partly strikes ${c.sub}`,`${nm} trims ${c.sub}`,`${c.sub} survives in part`,`${c.sub} is cut back by the court`][c.id%4];
  if(ctTell(c,inv.length>0||tier>=1))news(rh,txt+(tier==2?` The vote on the lead provision was ${r.vt[0].y}–${r.vt[0].n}.`:""));
  // A higher court's ruling replaces the lower ruling in the same case, so a reversed appeals ruling stops shaping later cases.
  if(tier>=1){
   // Pre-case-id saves may contain an appeal already recorded. Match its original hearing quarter and vote,
   // and only remove an unambiguous match; similar rulings from other cases must survive migration.
   const prior=tier===2&&c.hist.find(h=>h.tier===1),vote=prior&&prior.vt&&prior.vt[0];
   const legacy=tier===2&&!C.pr.some(p=>p.cid===c.id)&&prior?C.pr.filter(p=>p.cid==null&&p.tier===1&&p.claim===c.claim&&p.lv===c.lv&&p.t===c.sub&&p.q===c.due-3&&p.dir===(prior.inv.length?"struck":"upheld")&&p.v===(vote?`${vote.y}–${vote.n}`:"")):[];
   C.pr=C.pr.filter(p=>p.cid!==c.id&&(legacy.length!==1||p!==legacy[0]));
   C.pr.push({cid:c.id,claim:c.claim,lv:c.lv,dir:inv.length?"struck":"upheld",t:c.sub,q,tier,v:r.vt[0]?`${r.vt[0].y}–${r.vt[0].n}`:""})
  }
  if(tier==2||c.st=="appeal"&&!(c.sal>.5||tie||JSON.stringify(inv)!=JSON.stringify(prev)&&rnd()<.8)){return ctClose(c,inv)}
  if(c.st=="trial"){const appeal=inv.length?rnd()<.92:rnd()<.5;if(!appeal||c.nodef)return ctClose(c,inv);c.st="appeal";c.due=q+2;ctDefence(c,1);return}
  c.st="sc";c.due=q+3;ctDefence(c,1)}}
// Each blocked item keeps a LIST of the cases blocking it (it.blk). A provision comes back only when no case still blocks it,
// and never if the law was repealed meanwhile.
const blkSt=it=>it.blk.some(x=>x.m=="void")?"void":"enj";
function ctSet(c,idx,mode){for(const[sid,lid]of c.refs){const s=G.S[sid],L=s&&(s.laws||[]).find(x=>x.id==lid);if(!L)continue;for(const i of idx){const it=L.items[i];if(!it)continue;it.blk=it.blk||[];
  if(mode=="act"){const had=it.blk.length;it.blk=it.blk.filter(x=>x.c!=c.id);if(!had||it.st!="enj"&&it.st!="void")continue;
   if(it.blk.length){it.st=blkSt(it);continue}
   const w=it.was;it.was=null;if(L.st=="repealed"||it.rep){it.st="ended"}else if(w=="active"&&!(it.end!=null&&G.n.q>=it.end)){it.st="active";PROV[it.p.t].on?.(s,it)}else it.st=w=="pending"&&!(it.end!=null&&G.n.q>=it.end)?"pending":"ended"}
  else{if(L.st=="repealed"||it.rep||it.st=="ended"||it.st=="done")continue;
   if(it.st=="active")PROV[it.p.t].off?.(s,it);if(it.st=="active"||it.st=="pending")it.was=it.st;
   it.blk=it.blk.filter(x=>x.c!=c.id);it.blk.push({c:c.id,m:mode});it.st=blkSt(it)}}
  // A mixed law may have expired while one provision was void on appeal. Restore its scheduler status with its live provisions.
  if(L.st!="repealed"){if(L.items.length&&L.items.every(x=>x.st=="void"))L.st="struck";else if(L.items.some(x=>x.st=="active"||x.st=="pending"||x.st=="enj"))L.st="active";else if(L.items.length&&L.items.every(x=>x.st=="ended"||x.st=="done"||x.st=="void"))L.st="expired"}}}
function ctClose(c,inv){c.st="closed";c.end=G.n.q;c.res=inv.length?(inv.length==c.provs.length?"struck":"partial"):"upheld";
 if(c.src=="order"){const o=G.ex.ord.find(x=>x.id==c.ord);if(o&&inv.length){o.st=inv.length==c.provs.length?"struck":"limited";o.end=G.n.q;const a=o.ag?agOf(o.l,o.ag):null;if(a){a.ov=(a.ov||0)+1.5;a.err=Math.min(1,a.err+.12)}CT().ov[o.l]=(CT().ov[o.l]||0)+1;const s=G.S[G.home];s.res-=rev(s)*.002;
   // Personal career consequences follow the recorded issuer, not the current officeholder.
   if(o.by===0){pub("court",-2.2,`A court ruled your order exceeded the law: ${o.nm}`);milestone("ovr"+c.id,`A court struck an order you issued`)}}}
 else if(inv.length&&c.sp===0){pub("court",-1.4,`A court struck down part of your law: ${c.sub}`)}
 alCourt(c);if(c.sp===0&&c.res=="upheld")pub("court",.8,`A court upheld your law: ${c.sub}`);digest(`Court ${c.res=="upheld"?"upholds":c.res=="struck"?"strikes down":"partly strikes"} ${c.sub}`)}
function ctMoot(id,reason){const C=CT();if(!C)return;
 // The measure no longer has force: discard unfiled challenges and close
 // every live docket and its obsolete player argument without deciding merits.
 C.pend=C.pend.filter(x=>!(x.src=="order"&&x.ord==id));
 for(const c of C.cs)if(c.ord==id&&c.st!="closed"){
  ctSet(c,c.provs.map(p=>p.i),"act");c.st="closed";c.end=G.n.q;c.res="moot";
  const receipt=reason==="lapse"?"The emergency order lapsed and the case became moot.":"The order was revoked and the case became moot.";
  for(const it of G.inbox||[])if(it.sub==="ctarg"&&it.cid===c.id&&it.st==="open"){it.st="expired";it.end=G.n.q;it.res=receipt}
  const s=G.sto.find(x=>x.id==c.sid);if(s){s.lines.push({q:dt(),t:receipt});s.st="done"}
 }}
function ctMootAll(){}
// ---- the player's choices in court
function ctPlayerCase(c){const l=exLv();return c.own||c.sp===0||(l&&(c.src=="order"?(G.ex.ord.find(o=>o.id==c.ord)||{}).l==l:c.lv==l))}
function ctDefence(c,later){const l=exLv();if(!ctPlayerCase(c))return;const o=c.src=="order"?G.ex.ord.find(x=>x.id==c.ord):null,pred=o&&o.by!=0&&l&&chief(l).p!=(o.by&&who(o.by)?who(o.by).p:0);c.side=c.own?"pl":null;
 const bench=sitting(c.lv),cnt=m=>bench.filter(j=>j.me==m).length,jn=c.lv==="F"?"justices":"judges",opts=["text","purp","prec","def"].map(a=>({id:"a_"+a,l:`${ARGN[a]} (${cnt(a)} of ${bench.length} ${jn} lean this way; ${argFit(c,a)>.7?"strong":argFit(c,a)>.4?"moderate":"weak"} here)`}));if(pred&&!later)opts.push({id:"a_none",l:"Decline to defend your predecessor’s order"});
 // Two suits over the same measure read identically otherwise; the docket number and filing quarter are what tells them apart on the desk.
 post("exec",{key:"ct"+c.id+":"+c.st,sub:"ctarg",cid:c.id,stage:c.st,t:`${later?"Appeal: ":"Lawsuit: "}${c.nm} · No. ${c.id}`,body:`${c.pl} challenges “${c.sub}”, arguing ${CLAIM[c.claim][1]}. Filed ${qlab(c.q)}. ${c.provs.length>1?`${c.provs.length} separate provisions are at issue and the court can strike some and keep others. `:""}Your lawyers need to choose the main line of argument. ${later?"The stakes are higher at this level.":""}`,why:"Textualist judges respond to the statute’s words and delegated authority, purposivists to consequences, precedent-minded judges to earlier rulings, and deferential judges to the legislature and agency expertise. Match the bench.",opts,dl:Math.max(1,c.due-G.n.q),pri:5,mid:null})}
function ctAct(it,oid,exp){const c=CT().cs.find(x=>x.id==it.cid),done=t=>{it.st=exp?"expired":"done";it.res=t;it.end=G.n.q};if(!c||c.st=="closed")return done("The case had already ended.");if(ctPromptStage(it,c)!==c.st){it.st="expired";it.end=G.n.q;it.res="That hearing had already ended.";return}
 if(!ctPlayerCase(c))return done("You no longer have authority over this case.");
 if(oid=="a_none"){c.nodef=1;c.arg="def";ctSet(c,c.provs.map(p=>p.i),"void");c.inv=c.provs.map(p=>p.i);ctClose(c,c.inv);const s=G.sto.find(x=>x.id==c.sid);if(s){s.lines.push({q:dt(),t:"The administration declined to defend its predecessor’s order; it was struck by consent."});s.st="done"}return done("You declined to defend the order; it was struck without a fight.")}
 const a=oid=="auto"?ctAuto(c):oid.slice(2);if(c.sp===0&&!c.own&&oid!="auto"&&G.cap>=1)G.cap--;c.arg=a;return done(`Your lawyers will argue: ${ARGN[a].toLowerCase()}.`)}
function ctFile(o){const ord=o.ord?G.ex.ord.find(x=>x.id==o.ord):null;return ctOpen({...o,own:1},ord)}
function ordP(ord){const r=ord.refs.find(x=>x[0]==G.home)||ord.refs[0],L=r&&G.S[r[0]].laws.find(x=>x.id==r[1]);return L?L.items.map(i=>i.p):null}
// ---- the bench: retirements, vacancies, nominations, confirmation
// Voters hold the seat: in partisan and nonpartisan election states each justice stands when their term ends, in retention states they are judged on the record (almost always kept). A seat the voters take comes back to the next quarter's vacancy list with a justice who matches the state's lean, so the bench follows the electorate over time.
function ctStand(){if(!ctVoted()||!G.ct||!G.ct.sc)return;const C=CT(),q=G.n.q,sl=ctSel(G.home),lean=h0().lean;if(!sl.t)return;
 C.sc.S.forEach((id,i)=>{const j=id&&who(id);if(!j)return;if(j.te==null)j.te=q+1+Math.floor(hn(j.id,7)*sl.t*4);if(q<j.te)return;j.te=q+sl.t*4;
  const dist=Math.abs(j.ph+lean/60),retain=sl.m=="mr",pl=retain?cl(.01+.1*Math.max(0,dist-.5),0,.2):cl((sl.m=="pe"?.05:.03)+(sl.m=="pe"?.55:.4)*Math.max(0,dist-.3),0,.55);
  if(!(hn(j.id*3,q)<pl)){if(dist>.45)news(`Justice ${j.nm} keeps the seat`,`${j.nm} (${ph(j.ph)}) ${retain?"was retained":"won re-election"} to the ${CTN("S")}.`);return}
  j.out={q,how:"defeated"};delete j.now;chron(j,retain?"Not retained by the voters":"Lost the seat at the ballot box");
  const m=mkJust("S",cl(-lean/60*1.1+gs()*.3,-.95,.95),{nm:"the voters",p:lean>=0?"D":"R"},46+Math.floor(rnd()*14),0);m.te=q+sl.t*4;m.apt={by:"the voters",p:m.p,q};
  C.sc.S[i]=m.id;IX=null;news(retain?`Voters remove Justice ${j.nm}`:`Voters replace Justice ${j.nm} on the ${CTN("S")}`,`${j.nm} (${ph(j.ph)}) ${retain?"was not retained":"lost the election"}; ${m.nm} (${ph(m.ph)}) takes the seat.`);alog("courts",`${retain?"Voters remove":"Voters defeat"} Justice ${j.nm}; ${m.nm} takes the seat.`,{w:2,ids:[j.id,m.id],lv:"S"})})}
// State tenure rules (Brennan Center, "Life Tenure Is a Rarity on State Supreme Courts"): Massachusetts and New Hampshire require retirement at 70; Rhode Island gives its justices life tenure, so they have no age-based retirement hazard. Other states keep the model's age-72 hazard.
function ctBench(){const C=CT(),q=G.n.q;for(const lv of["F","S"]){const ch=chief(lv),lgS=lv==="S"&&ctSel(G.home).m==="lg",sRule=lv=="S"?(G.home==="RI"?"life":G.home==="MA"||G.home==="NH"?70:null):null;for(const n of G.ex.nom)if(n.jud&&n.l==lv&&n.st=="pick"&&!ch.P)n.st="done";C.sc[lv].forEach((id,i)=>{const j=id&&who(id);if(!j)return;const a=jAge(j),mand=sRule===70&&a>=70,hz=sRule==="life"?0:Math.max(0,a-66)*.004+(a>=72?.05:0)+(j.p==ch.p&&a>=70?.025:0)+(a>=72&&lv=="S"?.5:0),dth=a>=70?(a-69)*.0012:0,r=rnd(),dead=!mand&&r<dth;if(mand||dead||r<hz+dth){j.out={q,how:dead?"died":"retired"};delete j.now;chron(j,dead?"Died in office":"Retired from the court");C.sc[lv][i]=null;C.vac.push({lv,i,q});news(dead?`Justice ${j.nm} dies`:`Justice ${j.nm} retires`,`${j.nm} (${j.apt.by==="the voters"?"elected by the voters":j.apt.by==="the legislature"?"elected by the legislature":j.p==ch.p?"appointed by a "+j.apt.p+" "+(lv=="F"?"president":"governor"):"appointed by "+j.apt.by}) leaves the ${CTN(lv)} at ${a}. ${lgS?"The legislature will elect a successor.":`${ch.nm} (${ch.p}) will name a successor.`}`);IX=null}});
  for(const v of C.vac.slice()){if(v.lv!=lv)continue;if(C.sc[lv][v.i]){C.vac=C.vac.filter(x=>x!==v);continue}if(G.ex.nom.some(n=>n.jud&&n.l==lv&&n.st!="done"))continue;if(q-v.q<1+Math.min(4,v.f||0))continue;ctNom(lv,v)}}}
const lgMed=up=>{const M=members(up)||[],a=M.map(m=>m.ideo==null?0:m.ideo).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:0};
function ctNom(lv,v){const E=G.ex,c=chief(lv),up=confirmationCh(lv),M=members(up)||[],D=M.filter(m=>m.p=="D").length,R=M.filter(m=>m.p=="R").length,majP=D===R?(G.ld[up]?.maj||c.p):D>R?"D":"R",cs3=[0,1,2].map(i=>{const m=xcand(lv,"jud",c.p);m.ph=cl((c.ideo*.9+gs()*.2+(i==2?-c.ideo*.6:0))/(1+(v.f||0)*.7),-1,1);m.ideo=m.ph*.75;m.me=pick(["text","purp","prec","def"]);m.rs=cl(.45+gs()*.2,0,1);m.pr=cl(.5+m.ph*.3,0,1);m.fd=cl(.5+m.ph*.3,0,1);m.ed=cl(.5+gs()*.2,0,1);m.job=pick(["appeals-court judge","former solicitor","state supreme court justice","law professor"]);m.cmp=cl(.65+rnd()*.3,0,1);return m});
 // Divided government: a chief whose party does not control the confirming chamber needs a name that chamber can accept.
 // The third nominee is the consensus pick, and the NPC names the candidate the confirmation vote would actually favour,
 // not the one closest to the chief. Without this the same party label lost every vote and the seat stayed empty for years.
 const stranded=(v.f||0)>=(c.P?2:1);/* the player is offered the consensus name after two rejections; a computer-run chief turns to it after one */
 if(stranded&&M.length&&majP!=c.p){const med=M.map(m=>m.ideo==null?0:m.ideo).sort((a,b)=>a-b)[Math.floor(M.length/2)],k=cs3[2];k.p=majP;k.ideo=cl(med,-1,1);k.ph=cl(med,-.9,.9);k.cons=1}
 const n={id:E.nid++,l:lv,jud:1,seat:v.i,cands:cs3,st:"pick",q:G.n.q};projOf(n);E.nom.push(n);
 const noC=lv=="S"&&!ctConfirms(),legS=lv=="S"&&ctSel(G.home).m=="lg";
 if(c.P&&!legS)post("exec",{key:"jn"+n.id,sub:"nom",nid:n.id,t:`A vacancy on the ${CTN(lv)}`,body:`You may name a new justice. ${cs3.map(m=>`${m.nm} (${m.job}; ${ph(m.ph)}, ${METH[m.me]}, age ${ageOf(m)}; ${m.int>.7?"spotless record":m.int<.45?"ethics questions":"ordinary record"})`).join(" · ")}. Current bench balance: ${mixTxt(benchMix(lv))}.`,why:`A justice serves for decades and shapes every ruling. ${noC?ctSelText()+" Nobody votes on the appointment, so the choice is yours alone; the bench "+benchLean(lv)+".":`The ${upN(lv)} has ${(members(confirmationCh(lv))||[]).length} members and ${Math.floor((members(confirmationCh(lv))||[]).length/2)+1} votes confirm; the bench ${benchLean(lv)}, and a nominee far from the ${upN(lv)}’s middle may fail.`}`,opts:[...cs3.map((m,i)=>{const o=n.proj&&n.proj[i];return{id:"c"+i,l:`Nominate ${m.nm}${m.cons?` (${m.p=="D"?"Democratic":"Republican"} consensus pick)`:""}${o&&!noC?` · ${upN(lv)} outlook ${o.y}–${o.n}, ${o.ok?"likely confirmed":"likely rejected"}`:""}`}}),{id:"auto",l:"Take my staff’s pick"}],dl:2,pri:6});
 else{const near=cs3.slice().sort((a,b)=>Math.abs(a.ph-c.ideo)-Math.abs(b.ph-c.ideo))[0],best=legS?cs3.slice().sort((a,b)=>Math.abs(a.ph-lgMed(up))-Math.abs(b.ph-lgMed(up)))[0]:noC?near:cs3.filter(m=>cfV(m,lv,true).ok).sort((a,b)=>Math.abs(a.ph-c.ideo)-Math.abs(b.ph-c.ideo))[0]||(stranded?cs3.map(m=>{const r=cfV(m,lv,true);return{m,s:r.y-r.n}}).sort((a,b)=>b.s-a.s)[0].m:near),r=noC||legS?{ok:true,y:0,n:0}:cfV(best,lv,true);n.st="done";if(r.ok){ctSeat(n,best);news(noC||legS?`${best.nm} named to the ${CTN(lv)}`:`${best.nm} confirmed to the ${CTN(lv)}`,noC||legS?`${best.nm} (${ph(best.ph)}) was ${legS?"elected by the legislature":"appointed with no confirmation vote"}.`:`${best.nm} (${ph(best.ph)}) was confirmed ${r.y}–${r.n}.`)}else{const vv=G.ct.vac.find(x=>x.lv==lv&&x.i==v.i),f=vv.f||0,Sn=upN(lv);news(f==0?`${best.nm}’s nomination to the ${CTN(lv)} fails`:f==1?`${Sn} rejects a second nominee, ${best.nm}`:`Vacancy on the ${CTN(lv)} drags on after ${f+1} rejections`,f==0?`The ${Sn} rejected the nominee ${r.n}–${r.y}. ${c.nm} (${c.p}) is expected to look for a candidate the chamber can accept.`:f==1?`${best.nm} (${ph(best.ph)}) lost ${r.n}–${r.y}. ${c.nm} has now been turned down twice, and ${confirmationCh(lv)==="SH"?"legislators":"senators"} are asking for a consensus pick.`:`${best.nm} (${ph(best.ph)}) lost ${r.n}–${r.y}. The seat stays empty and the court sits one justice short while ${c.nm} and the ${Sn} bargain.`);vv.f=f+1;vv.q=G.n.q}}}
const ph=x=>x<-.55?"liberal":x<-.2?"moderate-liberal":phBand(x)==="mid"?"centrist":x<.55?"moderate-conservative":"conservative";
function ctSeat(n,m){const C=CT(),c=chief(n.l),sm=n.l==="S"?ctSel(G.home).m:null;m.now=n.l=="F"?"Justice, U.S. Supreme Court":`Justice, ${sn(G.home)} Supreme Court`;m.jlv=n.l;const appointmentAge=48+Math.floor(rnd()*14);m.age0=Number.isInteger(m.birthYear)?ageOf(m):appointmentAge;m.qj=G.n.q;
 if(sm==="lg"){m.apt={by:"the legislature",p:m.p,q:G.n.q};chron(m,`Elected to the ${CTN(n.l)} by the legislature`)}
 else if(sm&&sm!=="ap"){m.apt={by:`Governor ${c.nm}`,p:c.p,q:G.n.q};chron(m,`Appointed to the ${CTN(n.l)} by Governor ${c.nm}`)}
 else{m.apt={by:`${n.l=="F"?"President":"Governor"} ${c.nm}`,p:c.p,q:G.n.q};chron(m,`Confirmed to the ${CTN(n.l)}`)}
 m.hi=2;pool()[m.id]=m;C.sc[n.l][n.seat]=m.id;C.vac=C.vac.filter(v=>!(v.lv==n.l&&v.i==n.seat));IX=null}
