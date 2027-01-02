// ===== Almanac (Milestone 13): the world's memory, and the other states' politics =====
// G.al = { ev: [events], lg: {state: legislature}, sa: {state: [actions]}, eid }
// Everything here is read from, or written back into, the real model: other states' laws move their own economies (via ap),
// their governors act on their own beliefs (posOf), and every notable development is recorded once, with the people involved.
const ALK={elect:["Elections","ballot"],law:["Laws","laws"],court:["Courts","gavel"],exec:["Executive","flag"],crisis:["Crises","fire"],state:["The states","map"],people:["People","people"]};
function alInit(){const A=G.al=G.al||{ev:[],lg:{},sa:{},eid:1,q0:G.n.q};if(!A.lb)A.lb={};if(!A.arc)A.arc=[];return A}
// w: 1 minor, 2 notable, 3 landmark. ids: people involved (0 is the player).
function alog(k,t,o){const A=alInit();o=o||{};const last=A.ev[A.ev.length-1];if(last&&last.t==t&&last.q==G.n.q)return;
 A.ev.push({i:A.eid++,q:G.n.q,k,t,w:o.w||1,ids:(o.ids||[]).filter(x=>x!=null).slice(0,4),st:o.st||"",lv:o.lv||""});
 if(A.ev.length>1000){let n=A.ev.length-850;A.ev=A.ev.filter(e=>{if(n>0&&e.w==1){n--;return false}return true});
  // landmarks are archived, not deleted: when the live record is full the oldest entries move to a compact archive (one short array each, 5,000 kept in full); beyond that, the oldest are reduced to per-decade counts by kind (A.sm), which History shows
  if(A.ev.length>1000){const cut=A.ev.length-900,old=A.ev.slice(0,cut);A.ev=A.ev.slice(cut);for(const e of old)if(e.w>=3)A.arc.push([e.i,e.q,e.k,e.t,e.st,e.ids.join(","),e.lv]);if(A.arc.length>6000){const gone=A.arc.slice(0,A.arc.length-5000);A.arc=A.arc.slice(gone.length);A.sm=A.sm||{};for(const a of gone){const dc=Math.floor(alYear(a[1])/10)*10,o=A.sm[dc]||(A.sm[dc]={});o[a[2]]=(o[a[2]]||0)+1}}}}}
const alArc=()=>alView().arc.map(a=>({i:a[0],q:a[1],k:a[2],t:a[3],w:3,st:a[4],ids:a[5]?a[5].split(",").map(Number):[],lv:a[6]||"",arc:1}));
const alYear=q=>2027+Math.floor(q/4),alQ=q=>"Q"+(q%4+1)+" "+alYear(q);
const alNm=id=>{const m=who(id);return m?m.nm:"a former official"};
// ---------- hooks (called from the places where history is made) ----------
function alLaw(b,f,P){const sp=b.sp&&b.sp.id?who(b.sp.id):b.sp&&b.sp.id===0?G.me:null,a=b.ag!=null&&POL[b.ag]?POL[b.ag][1].toLowerCase():"";
 alog("law",`${f?"Congress":sn(G.home)+" legislature"} enacts “${b.t}”${sp?`, carried by ${sp.P?"you":sp.nm+" ("+sp.p+")"}`:""}${a?`; a signature issue on ${a}`:""}.`,{w:f?3:2,ids:sp&&!sp.P?[sp.id]:sp?[0]:[],lv:f?"F":"S"})}
function alCourt(c){const r=c.res=="upheld"?"upholds":c.res=="struck"?"strikes down":c.res=="partial"?"strikes part of":"dismisses";
 alog("court",`${c.lv=="F"?"A federal court":"A "+sn(G.home)+" court"} ${r} ${c.sub||"a challenged measure"}.`,{w:c.lv=="F"?3:2,lv:c.lv||""})}
function alExec(k,w,old){if(!w||old===w)return;const now=k=="gov"?"governor of "+sn(G.home):"President";alog("exec",`${w.P?"You become":w.nm+" ("+w.p+") becomes"} ${now}${old&&!old.P?`, succeeding ${old.nm}`:""}.`,{w:k=="pres"?3:2,ids:[w.P?0:w.id,old&&!old.P?old.id:null],lv:k=="pres"?"F":"S"})}
function alElect(yr,R){const bits=[];for(const ch of["SH","SS","USH","USS"]){const r=R&&R[ch];if(!r||!r.t)continue;const L=G.ld&&G.ld[ch];const nm=ch=="SH"||ch=="SS"?(CHN[ch]||ch):CHN[ch];
  if(ch=="SH"||ch=="SS"){const M=members(ch),d=M.filter(m=>m.p=="D").length;bits.push(`${nm} ${d}–${M.length-d}`)}else if(L)bits.push(`${nm} D ${L.seats.D}–R ${L.seats.R}`)}
 alog("elect",`${yr} elections: ${bits.join("; ")||"results recorded"}.`,{w:2});
}
// ---------- the other states ----------
// ---------- the other states: leaders, bills, votes and a lawbook of real laws ----------
// A legislature keeps its party, margin and two persistent leaders (Speaker, minority leader). When control flips the old Speaker becomes
// the minority leader: the same person, now in opposition.
// Where a state's legislature starts: games begun with the real chamber splits (G.rl) use the party that holds the lower house and its share of the seats (LEGSPLIT in data.js; the abstract model has
// one chamber per state, so the upper chamber is not read); older saves, and any state without data, keep the lean-based start.
function alLegStart(st){const s=G.S[st],w=G.rl&&typeof legSeats=="function"?legSeats(st,"H"):null;if(w&&w.D!==w.R){const n=w.D+w.R,mj=w.D>w.R?"D":"R";return{p:mj,m:+Math.min(.8,.05+(Math.max(w.D,w.R)/n-.5)*1.9).toFixed(2),q:G.n.q}}return{p:s.lean>0?"D":"R",m:Math.min(.8,Math.abs(s.lean)/45+.05),q:G.n.q}}
function alLeg(st,mk){const A=alInit();let L=A.lg[st];if(!L){L=A.lg[st]=alLegStart(st)}
 if(mk&&(L.sp==null||!who(L.sp)||!L.mn||!who(L.mn))){if(!G.sx||!G.pool)return L;const s=G.S[st];
  const mk=(p,t)=>{const m=Object.assign(sxRng(()=>sxPerson(s.lean,p,st)),{now:t+" of "+sn(st)+" legislature",st,lv:"SH",hi:1,yrs:2+Math.floor(hs(st.charCodeAt(0),st.charCodeAt(1)+p.charCodeAt(0))*10)});lifeSet(m);G.pool[m.id]=m;chron(m,t);IX=null;return m.id};
  const o=L.p=="D"?"R":"D";if(L.sp==null||!who(L.sp))L.sp=mk(L.p,"Speaker");if(!L.mn||!who(L.mn))L.mn=mk(o,"Minority leader")}
 return L}
// what each side of an area can pass: title, provisions (built for the state at hand), plain description, and mod = how much the other party will cross the aisle for it
const ALT={
 tax:[{t:"Fair Share Revenue Act",p:s=>[{t:"tax",k:"inc",d:.5}],x:"raises the income tax",mod:.12},{t:"Taxpayer Relief Act",p:s=>[{t:"tax",k:"inc",d:-.5}],x:"cuts the income tax",mod:.3}],
 spend:[{t:"Public Investment Act",p:s=>[{t:"sp",k:"inf",d:120},{t:"tax",k:"sal",d:.2}],x:"funds roads and transit with a small sales-tax increase",mod:.4},{t:"Spending Discipline Act",p:s=>[{t:"sp",k:"wel",d:-90}],x:"trims state programs",mod:.2}],
 labor:[{t:"Fair Wages Act",p:s=>[{t:"mw",d:1.25}],x:"raises the minimum wage",mod:.3},{t:"Employer Flexibility Act",p:s=>[{t:"reg",d:-1}],x:"eases workplace rules",mod:.3}],
 health:[{t:"Health Access Act",p:s=>[{t:"sp",k:"hlt",d:150},{t:"tax",k:"prop",d:.1}],x:"expands public coverage",mod:.25},{t:"Health Savings Act",p:s=>[{t:"sp",k:"hlt",d:-90},{t:"tax",k:"inc",d:-.2}],x:"shifts costs to private plans",mod:.2}],
 housing:[{t:"Affordable Homes Act",p:s=>[{t:"sp",k:"hou",d:90},{t:"reg",d:-.5}],x:"funds public housing",mod:.5},{t:"Build More Homes Act",p:s=>[{t:"reg",d:-2}],x:"loosens zoning",mod:.5}],
 edu:[{t:"Schools Investment Act",p:s=>[{t:"sp",k:"edu",d:150},{t:"tax",k:"inc",d:.35}],x:"raises school funding",mod:.35},{t:"Education Savings Act",p:s=>[{t:"sp",k:"edu",d:-80},{t:"tax",k:"inc",d:-.2}],x:"redirects school money to choice programs",mod:.25}],
 reg:[{t:"Consumer Protection Act",p:s=>[{t:"reg",d:1.2}],x:"tightens business rules",mod:.35},{t:"Regulatory Relief Act",p:s=>[{t:"reg",d:-2}],x:"streamlines business rules",mod:.4}],
 gov:[{t:"Public Works Act",p:s=>[{t:"sp",k:"inf",d:100}],x:"expands what the state builds",mod:.55},{t:"Smaller Government Act",p:s=>[{t:"tax",k:"sal",d:-.25},{t:"sp",k:"wel",d:-60}],x:"shrinks the state’s footprint",mod:.25}],
 // criminal justice: real provisions on the state's own justice system (src/justice.js)
 crime:[{t:"Justice Reinvestment Act",p:s=>[{t:"jus",k:"prev",d:jb(s,"v",.5)},{t:"jus",k:"rehab",d:jb(s,"r",.4)},{t:"divert",cats:["d","p"]}],x:"funds violence prevention and rehabilitation and sends non-violent drug and property cases to treatment and probation",mod:.45},
  {t:"Safe Streets Act",p:s=>[{t:"jus",k:"police",d:jb(s,"p",.14)},{t:"sent",cat:"v",m:1.2},{t:"prison",beds:Math.round((s.jx||jxInit(s)).cap0*.08),len:8}],x:"hires police, lengthens sentences for violent crime and builds prison beds",mod:.4}],
 // electricity and the environment: real provisions on the state's own grid (src/energy.js)
 env:[{t:"Clean Energy Standard Act",p:s=>[{t:"erps",pct:Math.min(80,Math.round(enShare(s,["win","sol","hyd","nuc"])*100)+25),yr:2042,clean:true},{t:"egrid",d:12}],x:"requires a growing share of clean electricity and invests in the grid",mod:.45},
  {t:"Reliable Power Act",p:s=>[{t:"epermit",srcs:["gas","coal","nuc"],d:.35},{t:"eenv",d:-1}],x:"speeds up permits for firm power plants and eases pollution rules",mod:.4}]};
// Fifty states do not all call the same law by one name. In careers begun since 2027-01-01 (G.fnm 2) each state has its own name for it, always the same one, so a state never seems to pass the law twice. What the law does is unchanged. Pure.
const ALTN={tax:[["Balanced Revenue Act","Tax Fairness Act","Responsible Budget Revenue Act","Shared Prosperity Act"],["Keep What You Earn Act","Family Budget Relief Act","Tax Reduction Act","Taxpayer Dividend Act"]],
 spend:[["Roads and Transit Act","Rebuild Our Roads Act","Transportation Funding Act","Better Commutes Act"],["Welfare Savings Act","Live Within Our Means Act","Budget Control Act","Program Review Act"]],
 labor:[["Living Wage Act","Working Families Wage Act","Minimum Wage Adjustment Act","Raise the Floor Act"],["Workplace Flexibility Act","Small Employer Relief Act","Right to Hire Act","Labor Code Reform Act"]],
 health:[["Covered at Last Act","Health Coverage Expansion Act","Healthy Families Act","Community Clinics Act"],["Patient Choice Act","Health Plan Choice Act","Medical Cost Control Act","Private Coverage Act"]],
 housing:[["Housing Trust Fund Act","Public Housing Act","Housing Opportunity Act","Affordable Apartments Act"],["Starter Homes Act","Zoning Reform Act","Yes to Homes Act","Housing Supply Act"]],
 edu:[["Classroom Funding Act","Fund Our Schools Act","Public Schools Act","Smaller Classes Act"],["School Choice Act","Parents’ Choice in Education Act","Education Freedom Act","Learning Accounts Act"]],
 reg:[["Fair Dealing Act","Honest Business Practices Act","Consumer Rights Act","Marketplace Standards Act"],["Cut the Red Tape Act","Open for Business Act","Regulatory Review Act","Licensing Reform Act"]],
 gov:[["State Construction Act","Capital Projects Act","Build It Here Act","Public Facilities Act"],["Limited Government Act","Leaner State Act","Government Efficiency Act","Taxpayers First Act"]],
 crime:[["Second Chance Act","Treatment Not Jail Act","Smarter Sentencing Act","Violence Prevention Act"],["Public Safety Act","Back the Badge Act","Violent Crime Act","Secure Communities Act"]],
 env:[["Clean Power Act","Climate and Grid Act","Carbon-Free Electricity Act","Renewable Power Act"],["Keep the Lights On Act","Grid Reliability Act","Power Plant Permitting Act","Energy Security Act"]]};
function alNamed(T,key,side,st){const L=ALTN[key]&&ALTN[key][side];if(!T||!L||!nmNew())return T;const i=Math.floor(hs(st.charCodeAt(0)*31+st.charCodeAt(1),key.length*7+key.charCodeAt(0)+side*53)*(L.length+1));return i?{...T,t:L[i-1]}:T}
// the owners of each lever and who carries it out, for the lawbook
const ALA={tax:["the state’s revenue power","the Department of Revenue","every taxpayer"],spend:["the state’s appropriations power","the budget office and agencies","people who use state services"],labor:["the state’s labor-regulation power","the Department of Labor","workers and employers"],
 health:["the state’s health-program power","the health agency","people who need coverage"],housing:["the state’s housing and land-use power","the housing agency and local zoning boards","renters, owners and builders"],edu:["the state’s education power","the education department and school districts","students and teachers"],
 reg:["the state’s police and licensing power","regulators and the attorney general","businesses"],gov:["the state’s appropriations power","state agencies","residents"],env:["the state’s utility-regulation and environmental power","the public utilities commission and the environmental agency","electricity customers and power producers"],crime:["the state’s police power and criminal code","police, county courts and the Department of Corrections","people in the criminal-justice system"]};
// areas with no state-level lever in the model: a legislature can only pass a non-binding resolution, and the record says so plainly
const ALS={civil:["a privacy-protection resolution","a public-order resolution"],immig:["a resolution welcoming newcomers","a resolution urging tougher immigration enforcement"],foreign:["a resolution urging open trade","a resolution urging tariffs on imports"],defense:["a resolution urging a peace dividend","a resolution honoring the military and bases"]};
const alLaws=st=>{const A=alInit();return A.lb[st]||(A.lb[st]=[])};
// the live laws of a state's lawbook (the engine still owns their effects)
function alActive(st){const s=G.S[st];return alLaws(st).filter(e=>e.r!="failed"&&e.r!="vetoed"&&e.r!="statement"&&e.st=="active"&&(!e.lid||s.laws.some(l=>l.id==e.lid&&l.st==="active")))}
function alNote(st,e){const B=alLaws(st);B.unshift(e);if(B.length>30){let i=B.length-1;while(i>0&&B[i].st=="active"&&B[i].r!="failed"&&B[i].r!="vetoed")i--;B.splice(i,1)}}
const alSide=(m,a,need,key)=>{const p=posOf(m)[a];return p>.3?1:p<-.3?0:(need>.5?(key=="tax"||key=="spend"?0:(m.p=="D"?0:1)):m.p=="D"?0:1)};
// what a person wants to move, from their beliefs and what is going wrong in the state
// what a governor's own prospects do to their agenda (goals, not a modifier): one who can run again within two years avoids new taxes; one who is term-limited pushes the
// signature issues of a legacy; both only for the governor of the state (m is the governor's id in G.sx.gv)
function alMood(m,st){const gv=G.sx&&G.sx.gv&&G.sx.gv[st];if(!gv||gv!==m.id||typeof govUpC!="function")return{};const y=Y0(),soon=govUpC(st,y)||govUpC(st,y+1);if(!soon)return{};const bar=typeof govBar=="function"&&govBar(m,st);return bar?{lame:1}:{elec:1}}
// What a law has done so far, in plain words: who gained, who lost, and how far the evidence goes. Every figure is a difference against the other states (or the national trend),
// so a boom or a recession that hit everyone is not credited to the law. Pure: reads the stored ledger entries only.
const LGT={du:.3,dp:.4,dh:.15,hq:1.2,dr:1.5,se:6};
function lgStory(s){const L=Object.assign({},s&&s.lg);if(s&&s.res&&!L[6])L[6]={du:s.res.du,dp:s.res.dp,dh:s.res.dh};const ks=[2,6,12].filter(k=>L[k]);if(!ks.length)return null;const k=ks[ks.length-1],e=L[k],G_=[],B_=[];
 const add=(good,txt,mag,tr)=>(good?G_:B_).push({t:txt,m:mag,tr});
 const bd=e.bd||{},th=(m,t)=>Math.max(t,bd[m]||0);
 if(Math.abs(e.du)>=th('u',LGT.du))add(e.du<0,`unemployment ${e.du<0?"fell":"rose"} ${Math.abs(e.du).toFixed(1)} points more than the national trend`,Math.abs(e.du)/LGT.du);
 if(Math.abs(e.dp)>=th('p',LGT.dp))add(e.dp<0,`the poverty rate ${e.dp<0?"fell":"rose"} ${Math.abs(e.dp).toFixed(1)} points`,Math.abs(e.dp)/LGT.dp);
 if(Math.abs(e.dh)>=th('h',LGT.dh))add(e.dh<0,`housing costs ${e.dh<0?"eased":"climbed"} ${Math.abs(e.dh).toFixed(1)}`,Math.abs(e.dh)/LGT.dh);
 (e.hq||[]).forEach((v,c)=>{if(Math.abs(v)>=Math.max(LGT.hq,(bd.c||[])[c]||0))add(v>0,`the ${QN5[c].toLowerCase()} of households has ${v>0?"gained":"lost"} ${Math.abs(v).toFixed(1)}% of take-home pay against other states`,Math.abs(v)/LGT.hq*(c<2?1.2:1))});
 if(e.dr!=null&&Math.abs(e.dr)>=th('r',LGT.dr)){const x=Math.abs(e.dr).toFixed(1);add(e.dr>0,e.dr>0?`the treasury holds ${x} points of a year’s revenue more than other states`:`the treasury is ${x} points of a year’s revenue short against other states`,Math.abs(e.dr)/LGT.dr,1)}
 (e.se||[]).forEach(x=>{if(Math.abs(x[1])>=LGT.se)add(x[1]>0,`${x[0].toLowerCase()} employment is ${Math.abs(Math.round(x[1]))}% ${x[1]>0?"higher":"lower"} than it would track in other states`,Math.abs(x[1])/LGT.se)});
 const sort=a=>a.sort((x,y)=>y.m-x.m).slice(0,3),g=sort(G_),b=sort(B_),early=!L[6];
 const gp=g.filter(x=>!x.tr).length,bp=b.length,v=early?{k:"early",l:"Too early to judge"}:gp>=2&&!bp?{k:"good",l:"Working"}:bp>=2&&!gp?{k:"bad",l:"Backfiring"}:gp&&bp?{k:"mixed",l:"Mixed results"}:gp==1?{k:"hint",l:"One favorable signal, not yet convincing"}:bp==1?{k:"hint",l:"One troubling signal, not yet convincing"}:{k:"flat",l:g.length?"No visible effect on jobs or households":"No visible effect"};
 const thin=!early&&e.ev&&e.ev.n<2&&(["good","bad","mixed"].includes(v.k)||v.k==="hint"&&e.cx?.matched===false);/* an unmatched entry can describe a change, but cannot attribute even one signal to the law */
 return{v:thin?{k:"thin",l:"Inconclusive: the evidence is too thin to say what the law did"}:v,g:g.map(x=>x.t),b:b.map(x=>x.t),k,early,ev:e.ev||null,thin,raw:v.k}}
// the multi-horizon ledger of one enacted law (office.js lawLedger): verdict, winners and losers, then households, the treasury, businesses, groups and the voters' verdict at 2, 6 and 12 quarters
// a measured change with its normal-variation band: a figure inside the band is shown dimmed as "within normal swings"
const bnd=(e,f,m)=>{const b=e.bd&&e.bd[m],v=Math.abs(e[f])<.05?0:e[f],t=sg(v)+(f=="dh"?"":" points");return b!=null?(Math.abs(v)<b?`<span class="m" title="inside the normal quarter-to-quarter swings of this measure">${t} ±${b}</span>`:`${t} <span class="m">±${b}</span>`):t};
const EVW=["low","low","moderate","fair"];
function lgRows(s){const L=Object.assign({},s&&s.lg);if(s&&s.res&&!L[6])L[6]={du:s.res.du,dp:s.res.dp,dh:s.res.dh};if(!Object.keys(L).length)return"";const K=[2,6,12],cell=(k,f)=>L[k]?f(L[k]):"<span class='m'>not yet</span>",row=(lab,f)=>`<tr><td>${lab}</td>${K.map(k=>`<td>${cell(k,f)}</td>`).join("")}</tr>`;
 const biz=K.filter(k=>L[k]&&L[k].se&&L[k].se.length).pop(),bz=biz?L[biz].se.map(x=>`${esc(x[0].toLowerCase())} jobs ${x[1]>0?"up":"down"} ${Math.abs(Math.round(x[1]))}%`).join("; "):"",st=lgStory(s);
 const sum=st?`<div class="lgv ${st.v.k}"><b>${st.v.l}</b>${st.k<12&&!st.early?`<span class="m"> · checked again at 12 quarters</span>`:""}</div>${st.g.length?`<div class="lgw"><b>Gained:</b> ${esc(st.g.join("; "))}.</div>`:""}${st.b.length?`<div class="lgw"><b>Lost:</b> ${esc(st.b.join("; "))}.</div>`:""}${st.early?"":`<div class="lgn m"><b>Evidence: ${EVW[st.ev?st.ev.n:1]}.</b> ${st.ev&&st.ev.why.length?esc("Weaker because "+st.ev.why.join("; ")+". "):""}Figures are measured against the national trend or other states and net of the state’s own earlier drift; “±” is the normal swing of the measure, and a change inside it is not evidence. This is evidence, not proof: nothing here can show that the law alone caused it.</div>`}`:"";
 const hq=K.filter(k=>L[k]&&L[k].hq).pop(),hqt=hq?`<tr><td>Households: take-home pay by income fifth, against other states</td><td colspan="3">${L[hq].hq.map((v,c)=>{const b=L[hq].bd&&L[hq].bd.c&&L[hq].bd.c[c],ins=b!=null&&Math.abs(v)<b;return`<span class="lgc" title="${QN5[c]}${ins?": inside the normal swing of ±"+b+"%":""}">${["Low","2nd","Mid","4th","Top"][c]} <b class="${ins?"m":v>=0?"up":"dn"}">${sg(Math.abs(v)<.05?0:v)}%</b></span>`}).join(" ")}</td></tr>`:"";
 return sum+`<table class="lg"><tr><th></th><th>2 quarters</th><th>6 quarters</th><th>12 quarters</th></tr>${row("Jobs: unemployment against the national trend",e=>bnd(e,"du","u"))}${row("Households: poverty rate against other states",e=>bnd(e,"dp","p"))}${row("Households: housing costs against other states",e=>bnd(e,"dh","h"))}${hqt}${L[2]&&L[2].dr!=null||L[6]&&L[6].dr!=null||L[12]&&L[12].dr!=null?row("Treasury: reserves against other states",e=>e.dr==null?"–":(e.bd&&e.bd.r!=null&&Math.abs(e.dr)<e.bd.r?`<span class="m">${sg(e.dr)} ±${e.bd.r}</span>`:sg(Math.abs(e.dr)<.05?0:e.dr)+(e.bd&&e.bd.r!=null?` <span class="m">±${e.bd.r}</span>`:""))+" points of revenue"):""}</table>`
 +(bz?`<small class="m">Businesses: ${bz} against other states.</small><br>`:"")+(s.rx&&s.rx.length?`<small class="m">Interest groups: ${esc(s.rx.join("; "))}.</small><br>`:"")+(s.w!=null?`<small class="m">Voters’ verdict at six quarters: ${s.w>=0?"conditions improved":"conditions worsened"} (approval ${sg(s.w)}).</small>`:"")
 +(st&&!st.early&&G.off>=0&&s.id!=null?`<div class="lgb"><button class="s" onclick="lgFollow(${s.id},'amend')">Draft an amendment</button> <button class="s" onclick="lgFollow(${s.id},'repeal')">Draft a repeal</button></div>`:"")}
// follow up on a law from its ledger: open the drafting desk with the text started (the draft still has to be analyzed and filed like any other bill)
function lgFollow(id,how){const s=(G.snap||[]).concat(G.nlaws||[]).find(x=>x.id==id);if(!s)return;TTL=how=="repeal"?`Repeal of the ${s.t}`:`${s.t} Amendments`;TTLX=0;TXT=how=="repeal"?`Repeal the ${s.t}.`:`Amend the ${s.t}: `;DR=null;DRC=0;DFID=0;tab="Draft";PRO=null;render()}
const ALSURP=.5,alSurplus=s=>s.res>ALSURP*rev(s);
function alWant(m,s,st){const pos=posOf(m),sig=signature(m,3),mood=alMood(m,st),
 need={tax:s.res<.05*rev(s)||alSurplus(s)?.9:0,housing:s.h>6.2?.9:0,labor:s.pov>14?.5:0,edu:s.sp.edu<s.b.edu*.95?.4:0,health:s.pov>13?.3:0,spend:s.u>6?.5:0,crime:s.jx&&s.jx.O&&s.jx.O.v>s.jx.V0*1.12?.8:0};
 let best=-9,a=sig[0];for(const i of sig.concat(POL.map((x,i)=>need[x[0]]>.5?i:-1).filter(i=>i>=0))){const sc=salOf(m)[i]*(.4+Math.abs(pos[i]))+(need[POL[i][0]]||0)+hs(m.id,G.n.q+i)*.3-(mood.elec&&POL[i][0]=='tax'&&!(need.tax>.5)?.8:0)+(mood.lame&&sig.includes(i)?.3:0);if(sc>best){best=sc;a=i}}
 if(s.res>rev(s))a=POL.findIndex(x=>x[0]=="tax"); // a full year of revenue in the bank is the first thing a legislature deals with
 let key=POL[a][0],side=alSide(m,a,need[key]||0,key);if(key=="tax"&&s.res<.05*rev(s)&&Math.abs(pos[a])<1.2)side=0;
 // a state sitting on more than six months of revenue returns part of it (NASBO: statutory rainy-day caps run from a few weeks to a few months of spending); the reserve alone decides this
 if(key=="tax"&&alSurplus(s)&&Math.abs(pos[a])<1.2)side=1;
 // a pragmatist with a real crime problem acts on it, whatever the label
 if(key=="crime"&&need.crime>.5&&Math.abs(pos[a])<1.2)side=1;return{a,key,side}}
// One law signing, four headline forms. The lawbook id picks the form, so consecutive laws from the
// same governor do not print the same line; no random draw and nothing saved.
function lawHeadline(me,t,n){return[`${me}: ${t}`,`${me} enacts ${t}`,`${t} becomes law in ${me}`,`New law in ${me}: ${t}`][(n||0)%4]}
// an act that would raise a barred income tax is written against the sales tax there, and its description says so
// and a change to a tax the state does not levy is written against one it does (liveCut), with the same words
const alLawful=(T,s)=>{if(!T)return T;if(T.p(s).some(p=>banWhy(s,p)))T={...T,p:(f=>z=>lawfulTax(z,f(z)))(T.p),x:T.x.replace("income tax","sales tax")};
 if(!T.p(s).some(p=>p.t=="tax"))return T;const f=T.p,d=f(s).find(p=>p.t=="tax"&&!(s.tx[p.k]>0)),to=d&&liveCut(s,[d])[0];return{...T,p:z=>liveCut(z,f(z)),x:to?T.x.replace(/(income|sales)([ -])tax/,({inc:"income",sal:"sales",prop:"property"})[to.k]+"$2tax"):T.x}};
function alAgenda(st,m,s){const A=alInit(),L=alLeg(st,1),sp=who(L.sp),div=L.p!=m.p,pty=L.p=="D"?"Democratic":"Republican",me=sn(st);
 // in divided government the opposing Speaker often moves a bill of their own that the governor must sign, veto or live with
 const own=div&&sp&&hn(m.id,G.n.q+9)<.5,pr=own?sp:m,W=alWant(pr,s,st),key=W.key,side=W.side,a=W.a;
 const rec=(r,t)=>{if(r=="none")return;(A.sa[st]=A.sa[st]||[]).unshift({q:G.n.q,a:key,r,t});if(A.sa[st].length>8)A.sa[st].pop()};
 const gov=`Gov. ${m.nm} (${m.p})`,who_=own?`Speaker ${pr.nm} (${pr.p})`:gov,B=alLaws(st),relief=key=="tax"&&side==1&&alSurplus(s),dup=relief?null:B.find(e=>e.a==key&&e.sd==side&&(e.r=="statement"||alActive(st).includes(e)||e.r=="failed"&&G.n.q-e.q<8));
 if(dup){rec("none",`${POL[a][1]}: already on the books`);return}
 const yrN=2027+Math.floor(G.n.q/4),low=relief?["edu","hlt","inf","wel"].sort((x,y)=>s.sp[x]/s.b[x]-s.sp[y]/s.b[y])[0]:null,
  T0=ALT[key]?alLawful(alNamed(ALT[key][side],key,side,st),s):null,T1=T0&&relief?(hn(m.id,G.n.q+13)<.5?{...T0,t:`${T0.t} of ${yrN}`}:{t:`Budget Restoration Act of ${yrN}`,p:s=>[{t:"sp",k:low,d:100}],x:`restores ${CATS[low]?CATS[low].toLowerCase():low} funding from the surplus`,mod:.5}):T0,T=T1&&{...T1,p:z=>realSize(z,T1.p(z))}; // a state with a standing surplus can pass relief again; each law carries its year
 if(T&&alActive(st).some(e=>e.t==T.t)){rec("none",`${POL[a][1]}: ${T.t} is already in force`);return}
 // vote: both chambers combined; a bill's own party carries it, the other side crosses over in proportion to how moderate it is
 const N=Math.round(60+Math.sqrt(s.pop)*10),mj=Math.round(N*(.5+.3*L.m)),mn=N-mj,mod=T?T.mod:.7,ownP=pr.p;
 const ys=(ownP==L.p?mj:mn)*(.9+.06*hn(pr.id,G.n.q))+(ownP==L.p?mn:mj)*cl(mod*.55+.08+(hn(m.id,G.n.q+3)-.5)*.2,0,.9),Y=Math.round(Math.min(N,ys)),pass=Y>N/2,
  // what is printed: the same result in a legislature of the state's real size (SIZES), on the same side of a majority and of two thirds
  NS=(SIZES[st]||[N,0]).reduce((x,y)=>x+y,0),YS=cl(Math.round(Y/N*NS),pass?Y>=N*2/3?Math.ceil(NS*2/3):Math.floor(NS/2)+1:0,pass?Y>=N*2/3?NS:Math.ceil(NS*2/3)-1:Math.floor(NS/2)),VT=`${YS}–${NS-YS}`;
 const lawE={i:A.lid=(A.lid||0)+1,q:G.n.q,a:key,sd:side,sp:pr.id,gv:m.id,y:YS,n:NS-YS,par:pr.p,au:ALA[key]?ALA[key][0]:"the legislature’s resolution power",en:ALA[key]?ALA[key][1]:"none: a resolution binds no one",pop:ALA[key]?ALA[key][2]:"nobody directly",st:"active"};
 if(!pass){lawE.r="failed";lawE.t=T?T.t:ALS[key][side];lawE.x=T?T.x:"";alNote(st,lawE);rec("gridlock",`${POL[a][1]}: ${lawE.t} fails ${VT}`);alog("state",`${me}: ${lawE.t} fails ${VT} in the ${pty}-led legislature.`,{w:1,st,ids:[pr.id]});if(!own)m.ap=cl(m.ap-.4,15,85);return}
 if(own&&pr.p!=m.p&&mod<.6&&!(Y>=N*2/3)&&hn(m.id,G.n.q+4)<.7){lawE.r="vetoed";lawE.t=T?T.t:ALS[key][side];lawE.x=T?T.x:"";alNote(st,lawE);rec("gridlock",`${POL[a][1]}: ${lawE.t} vetoed`);alog("state",`${me}: ${gov} vetoes Speaker ${pr.nm}’s ${lawE.t}, ${VT}${Y>=N*2/3?"":"; the veto stands"}.`,{w:2,st,ids:[m.id,pr.id]});chron(m,`Vetoed the ${lawE.t}`);return}
 const sg=own&&pr.p!=m.p?(Y>=N*2/3?"becomes law over the governor’s veto":"is signed by a reluctant governor"):"is signed";
 if(!T){lawE.r="statement";lawE.t=ALS[key][side];alNote(st,lawE);rec("law",`${lawE.t} (non-binding)`);alog("state",`${me}: the legislature adopts ${lawE.t}, ${VT}. It binds no one: this game does not model a state’s power over ${POL[a][1].toLowerCase()}.`,{w:1,st,ids:[pr.id]});return}
 const P=T.p(s),bad=P.some(p=>p.t=="tax"&&p.d<0&&s.tx[p.k]<=1.5||p.t=="tax"&&p.d>0&&s.tx[p.k]>=9||p.t=="mw"&&p.d>0&&s.mw>=14||p.t=="reg"&&p.d<0&&s.reg<=1.5||p.t=="reg"&&p.d>0&&s.reg>=8||p.t=="sp"&&p.d<0&&s.sp[p.k]<=.35*s.b[p.k]||PROV[p.t].val&&PROV[p.t].val(p,{},s));
 if(bad){rec("none",`${POL[a][1]}: nothing left to change`);return}
 // the opposite side's law in the same area is amended away first: a real repeal in the lawbook and in the engine
 const old=alActive(st).find(e=>e.a==key&&e.sd!=side);if(old){if(old.lid)repealLaw(s,old.lid);old.st="repealed";old.rq=G.n.q;alog("state",`${me}: the legislature repeals the ${old.t} to make way for the ${T.t}.`,{w:1,st,ids:[pr.id]})}
 const law=enact(s,{t:T.t,p:P,dl:0},T.t,G.n.q);lawE.lid=law.id;lawE.r=own&&pr.p!=m.p&&Y>=N*2/3?"override":"signed";lawE.t=T.t;lawE.x=T.x;alNote(st,lawE);
 const t=`${pr.p==m.p?gov+" signs":Y>=N*2/3&&own?"Speaker "+pr.nm+" overrides Gov. "+m.nm+"’s veto of":gov+" signs"} the ${T.t} in ${me}, ${VT}; it ${T.x}.`;
 rec("law",`${T.t} — ${POL[a][1]}`);alog("state",own&&pr.p!=m.p?`${me}: the ${T.t} ${sg}, ${VT}; it ${T.x}.`:t,{w:(key=="crime"||ALT[key])&&s.pop>10?2:1,st,ids:own?[m.id,pr.id]:[m.id]});news(lawHeadline(me,T.t,A.lid),t,undefined,m);chron(m,lawE.r==="override"?`Vetoed the ${T.t}; the legislature overrode it`:`Signed the ${T.t}`);if(own)chron(pr,`Carried the ${T.t}`);
 m.rec=m.rec||[];m.rec.push([a,side]);if(m.rec.length>12)m.rec.shift()}
// legislatures are re-elected every two years and swing with the national mood, the governor's record and their own margin
// Each state's legislature is decided when its lower house is on the ballot (calendar.js: every two years in most states, every four in AL LA MD MS ND, odd years in NJ VA); careers
// created before the calendar (no G.cal) keep the old rule of one evaluation every two years.
function alElecState(){const A=alInit(),q=G.n.q,cal=calOn(),yr=2027+Math.floor(q/4);if(cal?q%4!=3:q%8!=7)return;const pp=G.n.pp||"R";let flips=[];
 for(const st in G.S){if(st==G.home||cal&&!chUpC(st,"SH",yr))continue;const L=alLeg(st,1),s=G.S[st],g=who((G.sx&&G.sx.gv||{})[st]),sup=(L.p==pp?1:-1)*G.n.mood-(g&&g.p==L.p?(g.ap-50)/80:0);
  const pf=cl(.09-.09*sup-.28*L.m+(s.lean*(L.p=="D"?-1:1))/400,.01,.45);
  if(rnd()<pf){L.p=L.p=="D"?"R":"D";L.m=+(.05+.2*rnd()).toFixed(2);flips.push(st);const old=L.sp;L.sp=L.mn;L.mn=old;const sp=who(L.sp),mn=who(L.mn);
   if(sp){sp.now="Speaker of "+sn(st)+" legislature";chron(sp,"Became Speaker");}if(mn){mn.now="Minority leader of "+sn(st)+" legislature";chron(mn,"Lost the speakership");}
   alog("state",`${L.p=="D"?"Democrats":"Republicans"} win the ${sn(st)} legislature${sp?`, making ${sp.nm} Speaker`:""}${g?` and handing Gov. ${g.nm} (${g.p}) a ${g.p==L.p?"friendly":"hostile"} chamber`:""}.`,{w:2,st,ids:[sp?sp.id:null,g?g.id:null]});L.rp=q}
  else{L.m=+cl(L.m*.75+.12*rnd(),.03,.8).toFixed(2);
   // leaders sometimes step aside, usually to run for Congress; the newcomer is a fresh person with their own beliefs
   for(const k of["sp","mn"]){const x=who(L[k]);if(x&&x.yrs+q/4>8&&rnd()<.12){x.out={q,how:"retired"};delete x.now;x.lv="USH";x.st=st;x.amb=Math.max(x.amb,.6);chron(x,"Left the legislature");L[k]=null;alLeg(st,1);const n=who(L[k]);if(n)alog("state",`${n.nm} (${n.p}) becomes ${k=="sp"?"Speaker":"minority leader"} in ${sn(st)}, replacing ${x.nm}.`,{w:1,st,ids:[n.id,x.id]})}}}
  L.q=q}
 if(flips.length>=6)alog("elect",`A wave year: ${flips.length} state legislatures changed hands.`,{w:3})}
// a legislature that has just flipped repeals the other party's laws, one at a time, over the next sessions
function alRepeals(st,m,s){const L=alLeg(st,1);if(L.p!=m.p||L.rp==null||G.n.q-L.rp>16)return false;
 const e=alActive(st).find(x=>x.par!=L.p&&x.lid&&x.r!="statement");if(!e||hn(m.id,G.n.q+11)>.5)return false;
 repealLaw(s,e.lid);e.st="repealed";e.rq=G.n.q;const sp=who(L.sp);alog("state",`${sn(st)}: the ${L.p=="D"?"Democratic":"Republican"} legislature repeals the ${e.t}${sp?`, led by Speaker ${sp.nm}`:""}.`,{w:2,st,ids:[sp?sp.id:null,m.id]});
 (A=>{(A.sa[st]=A.sa[st]||[]).unshift({q:G.n.q,a:e.a,r:"repeal",t:`${e.t} repealed`});if(A.sa[st].length>8)A.sa[st].pop()})(alInit());return true}
// background legislation in a state with no named sponsor is still a real law with a record; the same bill is not passed twice while it is in force
function alBg(st,s,b){const B=alLaws(st);if(alActive(st).some(e=>e.t==b.t))return false;const p0=b.p[0],a=p0.t=="tax"?"tax":p0.t=="mw"?"labor":p0.t=="reg"?"reg":p0.t=="sp"?({edu:"edu",hlt:"health",hou:"housing"})[p0.k]||"spend":/^(ecredit|ctax|erps|estd|epermit|egrid|eeff|eenv|erate|eplant)$/.test(p0.t)?"env":"crime",lean=s.lean>0?"D":"R";
 const law=enact(s,{t:b.t,p:b.p,dl:0},b.t,G.n.q);alNote(st,{i:(alInit().lid=(alInit().lid||0)+1),q:G.n.q,a,sd:2,sp:-1,gv:0,y:0,n:0,par:lean,au:ALA[a][0],en:ALA[a][1],pop:ALA[a][2],st:"active",r:"signed",t:b.t,x:b.p.map(p=>D(p,s)).join("; "),lid:law.id,bg:1});return true}
function stTick(){const gv=(G.sx&&G.sx.gv)||{},q=G.n.q;if(q%8==7)alElecState();
 for(const st in gv){const m=who(gv[st]);if(!m||st==G.home)continue;if(q%4==(m.id%4)&&rnd()<.6){if(!alRepeals(st,m,G.S[st]))alAgenda(st,m,G.S[st])}if(rnd()<.02)alChallenge(st,G.S[st])}}
// Courts in the other states: an organized group challenges a law that is already in force; the ruling depends on how strong the legal claim is and on whether the state's
// courts lean toward or against the party that passed it. Struck-down laws are repealed for real and the lawbook says why. (Home-state laws go through courts.js.)
const ALCH={ctax:["a coalition of utilities and manufacturers","the carbon charge exceeds the legislature’s taxing authority"],erps:["power producers","the standard burdens interstate commerce"],estd:["coal operators","closing plants without compensation is a taking"],erate:["the utility","a rate freeze is confiscatory"],rentcap:["landlords’ associations","the cap is a taking"],mw:["business associations","the wage floor oversteps"],sent:["a civil-liberties group","the sentencing rule violates due process"],mand:["a civil-liberties group","mandatory sentences violate due process"],divert:["prosecutors","diversion intrudes on prosecutors’ discretion"],decrim:["a prosecutors’ association","the law conflicts with federal drug law"],tax:["a taxpayers’ league","the tax is not uniform"],eenv:["power producers","the rules exceed the agency’s authority"]};
function alChallenge(st,s){const L=alActive(st).filter(e=>e.lid&&e.r!="statement"&&!e.ch&&G.n.q-e.q>=2);if(!L.length)return false;
 const e=L[Math.floor(rnd()*L.length)],law=s.laws.find(l=>l.id==e.lid);if(!law||law.st=="repealed")return false;
 const it=law.items.find(i=>ALCH[i.p.t]&&CLB[i.p.t]&&ctSuit(i.p,"S"));if(!it||rnd()>.5)return false;const w=CLB[it.p.t][1],court=s.lean>0?"D":"R",against=e.par&&e.par!=court,pr=cl(w*(against?.9:.35)+.04,.03,.55),struck=rnd()<pr;e.ch={q:G.n.q,r:struck?"struck":"upheld",by:ALCH[it.p.t][0]};
 if(struck){repealLaw(s,e.lid);e.st="struck";e.rq=G.n.q}
 alog("state",`${sn(st)}: ${ALCH[it.p.t][0]} sue over the ${e.t}, arguing ${ALCH[it.p.t][1]}. The state’s courts ${struck?"strike it down":"uphold it"}.`,{w:struck?2:1,st});return true}
// NPC politicians live with their own laws. Each quarter the conditions of every state are recorded (G.gb, sixteen quarters); six quarters after a governor signs a binding law the state's change in
// unemployment, poverty and housing costs is compared with the other states, with the same placebo band as the player's ledger. A governor whose law clearly worked gains standing; one whose law
// clearly backfired loses it, and a pragmatist (weak belief in that area) may repeal it, while an ideologue holds on. Bounded, deterministic, logged in the world history.
function gbRec(){const B=G.gb=G.gb||[];if(B.length&&B[B.length-1].q==G.n.q)return;const ids=Object.keys(G.S).filter(i=>G.S[i].ec),r=x=>+x.toFixed(2);B.push({q:G.n.q,ids,u:ids.map(i=>r(G.S[i].u)),p:ids.map(i=>r(G.S[i].pov)),h:ids.map(i=>r(G.S[i].h))});if(B.length>16)B.shift()}
function gbRel(st,q0){const B=G.gb||[],a=B.find(x=>x.q==q0),b=B[B.length-1];if(!a||!b||a.ids.length!=b.ids.length)return null;const i=b.ids.indexOf(st);if(i<0)return null;const out={};
 for(const m of["u","p","h"]){const ot=b.ids.map((_,j)=>j).filter(j=>j!=i),d=j=>b[m][j]-a[m][j],mean=ot.reduce((t,j)=>t+d(j),0)/ot.length,pl=ot.map(j=>d(j)-mean),sd=Math.sqrt(pl.reduce((t,x)=>t+x*x,0)/pl.length);out[m]={v:d(i)-mean,b:2*sd}}return out}
// good, bad or unclear from the three measures (lower is better for all): two signals outside the band on one side, or one beyond twice its band
function gbVerdict(R){let g=0,b=0,big=0;for(const m of["u","p","h"]){const x=R[m];if(Math.abs(x.v)<Math.max(x.b,m=="h"?.1:.2))continue;if(x.v<0)g++;else b++;if(Math.abs(x.v)>=2*x.b)big=x.v<0?1:-1}return g>=2&&!b||(g==1&&!b&&big>0)?1:b>=2&&!g||(b==1&&!g&&big<0)?-1:0}
function alReview(){gbRec();const A=alInit(),q=G.n.q;
 for(const st in G.S){if(st==G.home)continue;const gv=(G.sx&&G.sx.gv||{})[st],m=gv&&who(gv),s=G.S[st];if(!m||!s.ec)continue;
  for(const e of alLaws(st)){if(e.rv||e.st!="active"||e.q+6>q||!e.lid||!e.gv||e.bg||e.q+6<q-4)continue;e.rv=1;const R=gbRel(st,e.q);if(!R)continue;const v=gbVerdict(R);e.vd=v;
   const gvm=who(e.gv)||m;if(!v)continue;gvm.ap=cl((gvm.ap||50)+(v>0?3:-3),15,85);
   const dsc=["u","p","h"].filter(k=>Math.abs(R[k].v)>=R[k].b).map(k=>({u:"unemployment",p:"poverty",h:"housing costs"})[k]+(R[k].v<0?" fell":" rose")).join(" and ");
   alog("state",`${sn(st)}: the ${e.t} ${v>0?"looks to be working":"looks to be backfiring"}: ${dsc||"conditions"} against the other states six quarters on. Gov. ${gvm.nm} (${gvm.p}) ${v>0?"gains standing":"loses standing"}.`,{w:1,st,ids:[gvm.id]});chron(gvm,`The ${e.t} ${v>0?"worked":"backfired"}`);
   const ab=Math.abs((posOf(gvm)[POLX[e.a]])||0);
   // A retrospective verdict is valid even after expiry, but only a live law can be repealed.
   if(v<0&&s.laws.some(l=>l.id===e.lid&&l.st==="active")&&gvm.p==alLeg(st,1).p&&hn(gvm.id,q+23)<cl(.7-.3*ab,.03,.6)){repealLaw(s,e.lid);e.st="repealed";e.rq=q;e.rr="regret";alog("state",`${sn(st)}: Gov. ${gvm.nm} (${gvm.p}) admits the ${e.t} has not worked and signs its repeal.`,{w:2,st,ids:[gvm.id]});chron(gvm,`Repealed the ${e.t}, which had not worked`)}}}}
function alTick(){alInit();stTick();alBlocs();alPartyShift();alReview()}
// who controls the presidency / Congress, recorded when it changes
function alPartyShift(){const A=alInit(),k=(G.prs&&!G.prs.P?G.prs.p:(G.me.p||""))+"|"+(G.ld&&G.ld.USH?G.ld.USH.maj:"")+"|"+(G.ld&&G.ld.USS?G.ld.USS.maj:"");
 if(A.ctl&&A.ctl!=k){const [p,h,s]=k.split("|"),[p0,h0_,s0]=A.ctl.split("|");const ch=[];if(p!=p0)ch.push(`the presidency passes to the ${p=="D"?"Democrats":"Republicans"}`);if(h!=h0_)ch.push(`the ${p?"House":"House"} flips to the ${h=="D"?"Democrats":"Republicans"}`);if(s!=s0)ch.push(`the Senate flips to the ${s=="D"?"Democrats":"Republicans"}`);
  if(ch.length)alog("elect",`Control shifts: ${ch.join(", ")}.`,{w:3})}
 A.ctl=k}
// ---------- currents: coalitions that form around shared beliefs, across party lines ----------
function alBlocs(readOnly=false){const A=readOnly?alView():alInit(),ch=pch();if(!ch||A.bl&&A.bl.q==G.n.q&&A.bl.ch==ch)return A.bl;
 const M=members(ch).filter(m=>!m.P),out=[];
 for(let a=0;a<POLN;a++){for(const sd of[-1,1]){const set=M.filter(m=>{const p=posOf(m)[a];return p*sd>=1&&salOf(m)[a]>=1.05});if(set.length<5)continue;
   const lead=set.slice().sort((x,y)=>(y.yrs+3*y.amb)-(x.yrs+3*x.amb))[0],d=set.filter(m=>m.p=="D").length;out.push({a,sd,n:set.length,d,r:set.length-d,lead:lead.id})}}
 out.sort((x,y)=>y.n-x.n);const snapshot={q:G.n.q,ch,l:out.slice(0,8)};if(!readOnly)A.bl=snapshot;return snapshot}
const BLKN=(a,sd)=>({tax:["Tax-and-invest","Tax-cut"],spend:["Public-investment","Spending-hawk"],labor:["Labor","Employer-flexibility"],health:["Health-access","Market-health"],housing:["Housing-builders","Landlord-and-zoning"],edu:["Public-schools","School-choice"],crime:["Reform","Law-and-order"],civil:["Civil-liberties","Security-first"],immig:["Open-doors","Border-security"],foreign:["Open-trade","Trade-hawk"],defense:["Defense-cuts","Defense-hawk"],env:["Climate-action","Energy-first"],reg:["Strong-regulation","Deregulation"],gov:["Active-government","Small-government"]}[POL[a][0]][sd<0?0:1]);
// ---------- reading the record ----------
// CH98: viewing the almanac must not initialize simulated state.
const alReadOnly=()=>typeof document!=="undefined"&&document.documentElement.dataset.ch98==="1";
function alView(){const A=G.al;return alReadOnly()?{ev:[],lg:{},sa:{},eid:1,q0:G.n.q,lb:{},arc:[],...A}:alInit()}
function alLegSnapshot(st){return G.al?.lg?.[st]||alLegStart(st)}
function alState(st){const m=who((G.sx.gv||{})[st]||0),L=alReadOnly()?alLegSnapshot(st):alLeg(st),s=G.S[st],A=alView();return{st,m,L,s,acts:A.sa[st]||[]}}
let ALF="all",ALQ="",ALW=2,ALS_="";
// CH104: read-only browsing of retained almanac records. Does not create events.
const ch104On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch104")==="1";
let CH104_YEAR="",CH104_PART=false,CH104_SORT="new",CH104_PAGE=0;
const CH104_SIZE=24;
function ch104All(){const a=alView();return [...a.ev,...alArc()]}
function ch104Filtered(all,w=ALW){
 const q=ALQ.trim().toLowerCase(),fields=e=>[e.t,e.st?sn(e.st):"",ALK[e.k]?.[0]||e.k,alQ(e.q),...e.ids.map(id=>id===0?"you "+G.me.nm:alNm(id))].join(" ").toLowerCase();
 return all.filter(e=>(ALF==="all"||e.k===ALF)&&e.w>=w&&(!ALS_||e.st===ALS_)&&(!CH104_YEAR||String(alYear(e.q))===CH104_YEAR)&&(!CH104_PART||e.ids.includes(0))&&(!q||fields(e).includes(q))).sort((a,b)=>(CH104_SORT==="old"?1:-1)*(a.q-b.q||a.i-b.i));
}
const ch104Rows1=()=>ch104Filtered(ch104All(),1).length;
function ch104Stats(all){
 const notable=all.filter(e=>e.w>=2).length,player=all.filter(e=>e.ids.includes(0)).length,states=new Set(all.map(e=>e.st).filter(Boolean)).size;
 return `<div class="c104-stats"><div><strong>${all.length}</strong><span>entries</span></div><div><strong>${notable}</strong><span>stood out</span></div><div><strong>${player}</strong><span>involve you</span></div><div><strong>${states}</strong><span>states</span></div></div>`;
}
function ch104Select(id,label,options,value,handler){
 return `<label for="${id}">${label}<select id="${id}" aria-label="${esc(label)}" onchange="${handler}">${options.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(value)?" selected":""}>${esc(l)}</option>`).join("")}</select></label>`;
}
function ch104Controls(){
 const all=ch104All(),years=[...new Set(all.map(e=>alYear(e.q)))].sort((a,b)=>b-a),states=Object.keys(G.S).sort((a,b)=>sn(a).localeCompare(sn(b)));
 return `<section class="c c104-controls" aria-label="Archive filters"><div class="c104-intro"><h3>Historical archive</h3><p>What the country has done since you started: elections, laws, vetoes and rulings.</p></div>${ch104Stats(all)}
 <div class="c104-filtergrid"><label class="c104-search" for="al-q">Search<input id="al-q" type="search" aria-label="Search the archive" data-k="alq" value="${esc(ALQ)}" placeholder="Names, laws, places, or quarter" oninput="ch104Search(this.value)"></label>
 ${ch104Select("al-s","State",[["","All states"],...states.map(s=>[s,sn(s)+(s===G.home?" (home)":"")])],ALS_,"alSet('s',this.value)")}
 ${ch104Select("c104-year","Year",[["","All years"],...years.map(y=>[y,String(y)])],CH104_YEAR,"ch104Filter('year',this.value)")}
 <details class="c104-more"${ALF!=="all"||ALW>2||CH104_SORT!=="new"||CH104_PART?" open":""}><summary>More filters</summary><div> ${ch104Select("c104-kind","Category",[["all","All categories"],...Object.entries(ALK).map(([k,v])=>[k,v[0]])],ALF,"alSet('f',this.value)")}
 ${ch104Select("c104-weight","Significance",[[1,"All entries"],[2,"Notable and landmark"],[3,"Landmark only"]],ALW,"alSet('w',Number(this.value))")}
 ${ch104Select("c104-sort","Order",[["new","Newest first"],["old","Oldest first"]],CH104_SORT,"ch104Filter('sort',this.value)")}
 <label class="c104-check"><input id="c104-player" type="checkbox" aria-label="Involving me only" ${CH104_PART?"checked":""} onchange="ch104Filter('player',this.checked)"> Involving me only</label></div></details>
 <button class="s" id="c104-reset"${ch104Set()?"":" hidden"} onclick="ch104Reset()">Clear filters</button></div></section>`;
}
// Whether anything has been narrowed from how the archive opens.
function ch104Set(){return !!(ALQ||ALS_||CH104_YEAR||CH104_PART||ALF!=="all"||ALW!==2||CH104_SORT!=="new")}
function ch104Reset(){ALF="all";ALQ="";ALS_="";ALW=2;CH104_YEAR="";CH104_PART=false;CH104_SORT="new";CH104_PAGE=0;render()}
function ch104Filter(k,v){if(k==="year")CH104_YEAR=v;else if(k==="sort")CH104_SORT=v;else if(k==="player")CH104_PART=v;CH104_PAGE=0;ch104Update()}
function ch104Search(v){ALQ=v;CH104_PAGE=0;ch104Update()}
function ch104Move(n){CH104_PAGE+=n;ch104Update(n<0?"c104-prev":"c104-next")}
function ch104Update(focus){const e=document.getElementById("al-list");if(!e)return;e.innerHTML=ch104List();const cl=document.getElementById("c104-reset");if(cl)cl.hidden=!ch104Set();if(focus){const target=document.getElementById(focus);if(target&&!target.disabled)target.focus({preventScroll:true});else document.getElementById("c104-results")?.focus({preventScroll:true})}}
function ch104List(){
 const all=ch104All(),rows=ch104Filtered(all),pages=Math.max(1,Math.ceil(rows.length/CH104_SIZE)),page=Math.max(0,Math.min(CH104_PAGE,pages-1)),from=page*CH104_SIZE,shown=rows.slice(from,from+CH104_SIZE),counts={};
 for(const e of rows)counts[e.k]=(counts[e.k]||0)+1;
 const nav=`<div class="c104-pagination"><button class="s" id="c104-prev" onclick="ch104Move(-1)" ${page===0?"disabled":""}>Previous</button><span>Page ${page+1} of ${pages}</span><button class="s" id="c104-next" onclick="ch104Move(1)" ${page===pages-1?"disabled":""}>Next</button></div>`;
 // The global record summary counts only retained rows. No inferred geography or outcomes.
 const chart=`<details class="c104-breakdown"><summary>Category breakdown</summary>${Object.entries(ALK).map(([k,v])=>`<div class="c104-barline"><span>${esc(v[0])}</span><div class="c104-track" aria-hidden="true"><i style="width:${rows.length?100*(counts[k]||0)/rows.length:0}%"></i></div><b>${counts[k]||0}</b></div>`).join("")}</details>`;
 const cards=shown.map(e=>{const k=ALK[e.k]||[e.k,"map"];return `<article class="c104-event w${e.w}" data-event-id="${esc(String(e.i))}">${e.st&&typeof castState=="function"?`<span class="c104-map" aria-hidden="true">${castState(e.st)}</span>`:`<span class="c104-map" aria-hidden="true">${ic(k[1],26)}</span>`}<div class="c104-meta"><time>${esc(alQ(e.q))}</time><span>${esc(k[0])}</span><span>${esc(e.st?sn(e.st):"National")}</span><span>${e.w>=3?"Landmark":e.w===2?"Notable":"Routine"}${e.arc?" · Archived":""}</span></div><p>${esc(e.t)}</p>${e.ids.length?`<div class="c104-people">${e.ids.map(id=>id===0?'<span class="pill">You</span>':who(id)?`<button class="s sm" onclick="openPro(${Number(id)})">${esc(alNm(id))}</button>`:'<span class="m">Former official</span>').join("")}</div>`:""}</article>`}).join("");
 const sm=alView().sm,smT=sm?Object.keys(sm).sort().map(d=>`${d}s: ${Object.values(sm[d]).reduce((a,b)=>a+b,0)}`).join(", "):"";
 return `<div class="c104-resulthead"><h3 id="c104-results" tabindex="-1" aria-live="polite">${rows.length} matching ${rows.length===1?"entry":"entries"}${ALW>1?` that ${ALW>2?"changed the country":"stood out"}`:""}</h3><span>${ALW>1&&ch104Rows1()>rows.length?`<button class="s sm" id="c104-all" onclick="alSet('w',1)">Show all ${ch104Rows1()}</button> `:""}${rows.length?`Showing ${from+1}–${from+shown.length} of ${rows.length}`:"No matching entries"}</span></div>${chart}${nav}<div class="c104-events">${cards||'<p class="c104-empty">Nothing matches. Clear the filters or try another word.</p>'}</div>${smT?`<p class="m">Older landmarks, counted by decade: ${esc(smT)}.</p>`:""}`;
}
function ch104HomeDossier(){
 const g=G.gov;
 return `<section class="c c104-home-record" aria-label="Home state government"><h3>${esc(sn(G.home))} · Home government</h3><div class="n"><small class="m">Governor</small><div data-c104-governor>${g?esc(g.nm)+" ("+esc(g.p)+")":"Not recorded"}</div></div>
 ${["SH","SS"].filter(ch=>members(ch).length).map(ch=>{const ld=G.ld?.[ch],mem=members(ch),d=mem.filter(m=>m.p==="D").length,r=mem.filter(m=>m.p==="R").length;return `<div class="n" data-c104-chamber="${ch}"><h4>${esc(CHN[ch])}</h4><p>${ld?.maj?esc(ld.maj==="D"?"Democratic":ld.maj==="R"?"Republican":ld.maj)+" leadership · ":""}<span data-c104-seats>D ${d} · R ${r}${mem.length>d+r?" · Other "+(mem.length-d-r):""}</span></p>${[["Leader",ld?.lead],["Minority leader",ld?.min]].map(([name,id])=>Number.isInteger(id)&&who(id)?`<div class="row"><span>${name}</span><button class="s sm" onclick="openPro(${id})">${esc(who(id).nm)}</button></div>`:"").join("")}</div>`}).join("")}
 <p class="m">Current offices and chamber seats from the live home-state record.</p></section>`;
}

function alRows(){const A=alView(),q=ALQ.trim().toLowerCase();let L=A.ev.slice().reverse().concat(alArc().reverse());if(ALF!="all")L=L.filter(e=>e.k==ALF);if(ALW>1)L=L.filter(e=>e.w>=ALW);if(ALS_)L=L.filter(e=>e.st==ALS_);if(q)L=L.filter(e=>e.t.toLowerCase().includes(q)||e.ids.some(id=>alNm(id).toLowerCase().includes(q)));return L}
function alListH(){const L=alRows().slice(0,120);if(!L.length)return`<p class="m">Nothing matches yet. The record starts when the game does, and grows with every election, law, ruling and crisis; relax the filters, or play a few more quarters.</p>`;
 let y=-1,h="";for(const e of L){const yr=alYear(e.q);if(yr!=y){y=yr;h+=`<div class="aly"><b>${yr}</b></div>`}
  const k=ALK[e.k]||ALK.state;h+=`<div class="ale w${e.w}"><span class="alk" title="${k[0]}">${ic(k[1],14)}</span><div><small class="m">${alQ(e.q)}${e.w>=3?" · landmark":""}${e.st?" · "+esc(sn(e.st)):""}</small><div>${esc(e.t)}</div>${e.ids.length?`<div class="alp">${e.ids.map(id=>id==0?`<span class="pill">You</span>`:who(id)?`<button class="s sm" onclick="openPro(${id})">${esc(alNm(id))}</button>`:"").join("")}</div>`:""}</div></div>`}
 const sm=alView().sm,smT=sm?Object.keys(sm).sort().map(d=>`${d}s: ${Object.values(sm[d]).reduce((a,b)=>a+b,0)}`).join(", "):"";
 return h+(smT?`<p class="m">Older landmark entries beyond the 5,000 kept in full are reduced to counts: ${esc(smT)}.</p>`:"")+(alRows().length>120?`<p class="m">Showing the 120 most recent of ${alRows().length}. Narrow with the filters or search to go further back.</p>`:"")}
function alSet(k,v){if(ch104On())CH104_PAGE=0;if(k=="f")ALF=v;else if(k=="w")ALW=v;else if(k=="s")ALS_=v;render()}
function alSearch(v){ALQ=v;const e=document.getElementById("al-list");if(e)e.innerHTML=alListH()}
function alEras(){const A=alView(),by={};for(const e of A.ev){const y=alYear(e.q),b=by[y]=by[y]||{law:0,court:0,elect:0,st:new Set(),n:0};b.n++;if(e.st)b.st.add(e.st);if(e.k!="st"&&b[e.k]!=null)b[e.k]++}
 // a law of another state is kept in that state's lawbook, not among the entries filed as laws
 for(const st in A.lb||{})if(st!==G.home)for(const x of A.lb[st])if(!["failed","vetoed","statement"].includes(x.r)&&by[alYear(x.q)])by[alYear(x.q)].law++;return Object.keys(by).sort().map(y=>({y:+y,...by[y]}))}
function vHist0(){const A=alView(),ev=A.ev,you=ev.filter(e=>e.ids.includes(0)).length,sts=Object.keys(G.S).filter(s=>s!=G.home);
 const kinds=[["all","Everything"],...Object.entries(ALK).map(([k,v])=>[k,v[0]])];
 const rec=sts.map(alState).filter(x=>x.m).sort((a,b)=>(b.acts[0]?b.acts[0].q:-1)-(a.acts[0]?a.acts[0].q:-1)).slice(0,10);
 const bl=alBlocs(alReadOnly()),eras=alEras().slice(-6);
 const sel=ALS_&&G.S[ALS_]&&!(ch104On()&&ALS_===G.home)?alState(ALS_):null;
 return`${ch104On()?ch104Controls():`<div class="c"><h3>${ic("quill",14)} The record</h3><p class="m" style="margin:0 0 8px">Every election, law, ruling and crisis the world has produced since ${alYear(A.q0)}, ${ev.length} entries so far${you?` — ${you} with your name on them`:""}. You are one participant among many: the other states keep legislating, switching hands and arguing while you play.</p>
 <div class="seg" style="flex-wrap:wrap">${kinds.map(k=>`<label class="${ALF==k[0]?"on":""}" onclick="alSet('f','${k[0]}')">${k[1]}</label>`).join("")}</div>
 <div style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap"><input id="al-q" data-k="alq" placeholder="Search names, laws, places…" value="${esc(ALQ)}" oninput="alSearch(this.value)" style="flex:1;min-width:180px"><label class="chk"><input type="checkbox" ${ALW>1?"checked":""} onchange="alSet('w',this.checked?2:1)"> Notable only</label>
 <select id="al-s" data-k="als" onchange="alSet('s',this.value)"><option value="">All states</option>${sts.sort().map(s=>`<option value="${s}" ${ALS_==s?"selected":""}>${esc(sn(s))}</option>`).join("")}</select></div></div>`}
 <div class="cols"><div><div class="c" id="al-list">${ch104On()?ch104List():alListH()}</div></div>
 <div>${ch104On()&&ALS_===G.home?ch104HomeDossier():sel?alStateH(sel):""}
 ${bl&&bl.l.length?`<div class="c"><h3>${ic("people",14)} Currents in ${esc(CHN[bl.ch]||"the chamber")}</h3><p class="m" style="margin:0 0 6px">Members who care most about the same thing and hold the same view. They are not parties, and they do not always vote together, but they are who a bill on that subject has to win.</p>${bl.l.slice(0,5).map(b=>`<div class="n"><div class="row"><span><b>${BLKN(b.a,b.sd)} bloc</b><br><small class="m">${esc(POL[b.a][1])} · ${b.n} members (${b.d} D, ${b.r} R)${Math.min(b.d,b.r)>=.15*b.n?" — crosses party lines":""}</small></span><button class="s sm" onclick="openPro(${b.lead})">${esc(alNm(b.lead))}</button></div></div>`).join("")}</div>`:""}
 <div class="c"><h3>${ic("map",14)} Latest from other states</h3><p class="m" style="margin:0 0 6px">The ${rec.length} states that acted last. Pick any state above for its governor and legislature.</p>${rec.length?rec.map(x=>`<div class="n"><div class="row"><span><b>${esc(sn(x.st))}</b> ${PB(x.m.p)}<br><small class="m">Gov. ${esc(x.m.nm)} · legislature ${x.L.p} · ${esc(x.acts[0]?x.acts[0].t:"no action yet")}</small></span><button class="s sm" onclick="alSet('s','${x.st}')">Open</button></div></div>`).join(""):`<p class="m">The other states have not acted yet. Advance a few quarters.</p>`}</div>
 ${eras.length?`<div class="c"><h3>${ic("chart",14)} Year by year</h3><table class="t"><tr><th>Year</th><th>Entries</th><th>Laws</th><th>Rulings</th><th>States</th></tr>${eras.map(e=>`<tr><td>${e.y}</td><td>${e.n}</td><td>${e.law}</td><td>${e.court}</td><td>${e.st.size}</td></tr>`).join("")}</table></div>`:""}</div></div>`}
function alLawH(st){const B=(alReadOnly()?(G.al?.lb?.[st]||[]):alLaws(st)).slice(0,8);if(!B.length)return"";const R={signed:"signed",override:"passed over a veto",failed:"failed",vetoed:"vetoed",statement:"non-binding resolution"};
 return`<div class="n"><small class="m">Lawbook</small>${B.map(e=>`<div style="margin-top:6px" title="${esc("Authority: "+e.au+". Carried out by: "+e.en+". Affects: "+e.pop+".")}"><b>${esc(e.t)}</b> <small class="m">${alQ(e.q)} · ${R[e.r]||e.r}${e.r!="statement"&&!e.bg?`, ${e.y}–${e.n}`:""}${e.st=="struck"?` · struck down by the courts (sued by ${e.ch?e.ch.by:"opponents"})`:e.st=="repealed"?" · repealed":e.r=="signed"||e.r=="override"?" · in force":""}</small>${e.x?`<br><small class="m">${esc(e.x)}</small>`:""}</div>`).join("")}</div>`}
function alStateH(x){const m=x.m,pos=posOf(m),sig=signature(m,3);
 return`<div class="c"><h3>${ic("flag",14)} ${esc(sn(x.st))}</h3><div class="n"><div class="row"><span><b>Gov. ${esc(m.nm)}</b> ${PB(m.p)}<br><small class="m">${Math.round(m.ap)}% approval · ${Math.max(0,Math.round(((m.gq!=null?m.gq:m.tm)-G.n.q)/4))} years to the next election</small></span><button class="s sm" onclick="openPro(${m.id})">Dossier</button></div></div>
 <div class="n"><small class="m">Legislature</small><br>${x.L.p=="D"?"Democratic":"Republican"} control, ${x.L.m>.35?"commanding":x.L.m>.15?"comfortable":"narrow"} majority${x.L.p!=m.p?" — <b>divided government</b>":""}</div>
 <div class="n"><small class="m">Cares most about</small><br>${sig.map(i=>`${esc(POL[i][1])}: ${esc(stLab(i,pos[i]).toLowerCase())}`).join("<br>")}</div>
 ${x.L.sp&&who(x.L.sp)?`<div class="n"><small class="m">Legislative leaders</small><br><b>${esc(who(x.L.sp).nm)}</b> ${PB(who(x.L.sp).p)} Speaker${x.L.mn&&who(x.L.mn)?` · <b>${esc(who(x.L.mn).nm)}</b> ${PB(who(x.L.mn).p)} minority leader`:""}</div>`:""}
 ${alLawH(x.st)}
 <div class="n"><small class="m">Recent record</small>${x.acts.length?x.acts.slice(0,6).map(a=>`<div>${alQ(a.q)} · ${esc(a.t)}</div>`).join(""):"<div>Nothing yet.</div>"}</div>
 <div class="n"><small class="m">Economy</small><br>Unemployment ${f1(x.s.u)}% · a home costs ${f1(x.s.h)} years of income · top income tax rate ${f1(x.s.tx.inc)}% · minimum wage $${f2(x.s.mw)}</div></div>`}
// ---------- conversation context: what a politician says first comes from what really happened between you ----------
function ctxLines(m,b,bb){const out=[],q=G.n.q,told=[];
 for(const e of m.mem||[]){if(!e.t||q-e.q>28||e.b&&e.b==b.id&&0)continue;if(vxDull(e.t))continue;const w=Math.abs(wt(e))*(1+(e.b&&e.b!=b.id?.15:0));if(w>=1.6&&!told.some(x=>x.e.t===e.t))told.push({e,w})}
 // the weightiest thing between you that they have not already told you. A story comes round again after four years, not at every meeting.
 {const best=told.sort((a,c)=>c.w-a.w).slice(0,5).map(x=>x.e).find(e=>!vxTold(m,e.t));if(best){vxTell(m,best.t);out.push(chMemLine(m,best,m.mt||0))}}
 const pv=bx(bb).pv,p=posOf(m),s=salOf(m);let ai=-1,sc=0;for(let a=0;a<POLN;a++){const c=Math.abs(pv[a])*s[a]*(.4+Math.abs(p[a])/2);if(c>sc){sc=c;ai=a}}
 if(ai>=0&&sc>.55&&Math.abs(p[ai])>=.8&&!vxTold(m,"on"+ai+(Math.sign(p[ai])*pv[ai]>0?"+":"-"))){const side=Math.sign(p[ai])*pv[ai]>0;vxTell(m,"on"+ai+(side?"+":"-"));out.push(chStand(m,stArea(ai),stSay(ai,p[ai]),side,ai))}
 return out.slice(0,2)}

// ---- Your record: votes, bills, laws and what they did, promises, relationships and the milestones of your career (the other half of the History tab)
let HSUB="me";
function hSet(v){HSUB=v;render()}
function vHist(){return`<section class="economic-report institutional-report history-report" aria-label="Historical record">${reportMastH("Federalis archives",HSUB==="me"?"Your record":"National almanac")}<div class="subnav"><button class="${HSUB=="me"?"on":""}" aria-pressed="${HSUB==="me"}" onclick="hSet('me')">Your career</button><button class="${HSUB!="me"?"on":""}" aria-pressed="${HSUB!=="me"}" onclick="hSet('world')">The world</button>${HSUB==="me"?epLinkH():""}</div>${HSUB=="me"?vRec():vHist0()}</section>`}
let VQ="",VT="all",VL=25;const VTS=[["all","All votes"],["1","Yea"],["0","Nay"],["2","Present"],["3","Not Voting"],["split","Against your party"],["own","On your own bills"],["law","Became law"]];
function vrList(rec=recOf(G.me)){const q=VQ.trim().toLowerCase(),f=rec.filter(r=>(!q||String(r.t).toLowerCase().includes(q))&&(VT=="all"||(VT=="split"?r.u===0:VT=="own"?!!r.own:VT=="law"?r.st=="law":String(r.y)==VT))),sh=f.slice(0,VL);
 if(!rec.length)return"<p class='m'>No roll calls yet. Your votes will be recorded here for as long as you serve.</p>";if(!f.length)return"<p class='m'>No matching votes. Try another title or clear the filters.</p>";
 return sh.map(r=>`<div class="vr"><b class="${r.y==1?"y":"nn"}">${["NAY","YEA","PRESENT","NOT VOTING"][r.y]||"NAY"}</b><span style="flex:1">${esc(r.t)}${r.own?" <small class='m'>(your bill)</small>":""}</span><small class="m">${r.u===0?"against your party · ":""}${r.st=="law"?"became law · ":r.st=="dead"?(r.own&&r.y==1&&(G.ms||[]).some(m=>/first bill passed/i.test(m.t)&&m.q===qlab(r.q))?"passed here, died later · ":"did not become law · "):""}${qlab(r.q)}</small></div>`).join("")+`<small class="m" style="display:block;margin-top:6px">Showing ${sh.length} of ${f.length}${rec.length>f.length?` (${rec.length} recorded)`:""}.</small>${f.length>sh.length?`<button class="s" onclick="VL+=25;vrUpd()">Show more</button>`:""}`}
function vrClear(){
 const search=document.getElementById("vq"),filter=document.getElementById("vt");
 search.value="";filter.value="all";vrSet();search.focus();
}
function vrUpd(){const e=document.getElementById("vrl");if(e)e.innerHTML=vrList()}
function vrSet(){const a=document.getElementById("vq"),b=document.getElementById("vt");VQ=a?a.value:"";VT=b?b.value:"all";VL=25;vrUpd()}
function wordStatus(d){
 if(d.k==="endorse")return ({won:"Endorsement won",lost:"Endorsement lost",open:"Endorsement pending",void:"Endorsement closed"})[d.st]||"Unresolved";
 return ({kept:"Kept",broken:"Broken",open:"Open",void:"Voided"})[d.st]||"Unresolved";
}
function wordDeadline(d){
 if(d.st!=="open"||d.due==null)return "";
 const left=d.due-G.n.q;
 return left<0?"Past due":left===0?"Due this quarter":left===1?"Due next quarter":"Due "+qlab(d.due);
}
// What colleagues have promised the player: a vote on the player's bill, or a favor owed. Shown with the member, the state of the promise and the reason it ended.
function owedH(){
 const ds=(G.dl||[]).filter(d=>d.by==="them"&&d.t&&(d.k==="vote"||d.k==="favor")).reverse();
 if(!ds.length)return "";
 const open=ds.filter(d=>d.st==="open"),closed=ds.filter(d=>d.st!=="open").sort((a,b)=>(b.end??b.q)-(a.end??a.q)).slice(0,5);
 const row=d=>{const m=d.mid?who(d.mid):null,tone=d.st==="kept"?"up":d.st==="broken"?"dn":"m";
  const what=d.k==="favor"?`${m?m.nm:"A colleague"} owes you a favor for ${String(d.t).replace(/^return the favor for /,"")}`:`${m?m.nm:"A colleague"} promised a vote on ${d.t}`;
  return `<div class="word-row"><div><b>${esc(what)}</b><small class="${tone}">${esc(wordStatus(d))}</small></div><small class="m">${esc([qlab(d.q),d.end==null?"":"Closed "+qlab(d.end)].filter(Boolean).join(" · "))}</small>${d.why?`<p>${esc(d.why)}</p>`:""}</div>`};
 return `<section class="c career-owed"><h3>${ic("quill",14)} Owed to you <small>${open.length} open</small></h3>
 <p class="m">Votes colleagues promised on your bills and favors they owe. The roll call settles a vote; a favor is collected in conversation.</p>${open.map(row).join("")}${closed.map(row).join("")}</section>`;
}
function careerWordH(){
 const mine=(G.dl||[]).filter(d=>d.by==="me"&&d.t).reverse();
 if(!mine.length)return owedH();
 const open=mine.filter(d=>d.st==="open").sort((a,b)=>(a.due??Infinity)-(b.due??Infinity));
 const closed=mine.filter(d=>d.st!=="open").sort((a,b)=>(b.end??b.q)-(a.end??a.q));
 const row=d=>{
  const due=wordDeadline(d),urgent=due&&d.due<=G.n.q+1;
  const tone=["won","kept"].includes(d.st)?"up":["lost","broken"].includes(d.st)?"dn":"m";
  const when=[qlab(d.q),d.end==null?"":"Closed "+qlab(d.end)].filter(Boolean).join(" · ");
  return `<div class="word-row"><div><b>${esc(d.t.charAt(0).toUpperCase()+d.t.slice(1))}</b><small class="${tone}">${esc(wordStatus(d))}</small></div>
   <small class="m">${esc(when)}</small>${due?`<strong class="word-due${urgent?" soon":""}">${esc(due)}</strong>`:""}
   ${d.why?`<p>${esc(d.why)}</p>`:""}</div>`;
 };
 const recent=Math.max(2,6-open.length);
 return `<section class="c career-word"><h3>${ic("quill",14)} Your word <small>${open.length} open</small></h3>
 <p class="m">Roll calls decide voting promises. Endorsements affect your relationships and press coverage.</p>
 ${open.map(row).join("")}${closed.slice(0,recent).map(row).join("")}
 ${closed.length>recent?`<details><summary>Earlier outcomes (${closed.length-recent})</summary>${closed.slice(recent).map(row).join("")}</details>`:""}</section>${owedH()}`;
}
// A governor or President signs, vetoes and orders; roll calls and attendance belong to a legislator, so they show only when some were cast.
const vrIn=()=>G.off==1||G.off==2,vrEx=()=>vrIn()||!!((G.me.xr||[]).length&&!(G.me.vs||[]).some(n=>n>0));
function vRec(){const me=G.me,rec=recOf(me),vs=me.vs||[0,0,0,0],tot=vs[0]+vs[1]+vs[2]+vs[3],vu=me.vu||[0,0],att=tot?Math.round(100*(tot-vs[3])/tot):null,un=vu[0]+vu[1]?Math.round(100*vu[0]/(vu[0]+vu[1])):null;
 const mine=[...G.bills,...G.done,...(G.arch||[])].filter(b=>b.sp&&b.sp.id==0&&!b.req),laws=(me.acc||[]).slice().reverse(),snap=s=>(G.snap||[]).find(x=>x.t==s.t&&x.q==s.q),k=G.rep||{k:0,b:0};
 const tile=(v,l)=>`<div><span class="vrtile-v">${v}</span><small>${l}</small></div>`,off=typeof OFFN=="function"?OFFN():"Legislator";
 const rv=vrList(rec);
 const lw=laws.length?laws.map(a=>{const s=snap(a),r=s&&s.res,ln=r?`Six quarters on: unemployment ${sg(r.du)} points against the national trend, poverty ${sg(r.dp)}, housing costs ${sg(r.dh)}.${s.rx&&s.rx.length?" "+esc(s.rx.join("; "))+".":""}${s.se&&s.se.length?" Side effects: "+esc(s.se.map(x=>x[0].toLowerCase()+" jobs "+(x[1]>0?"up ":"down ")+Math.abs(Math.round(x[1]))+"% against other states").join("; "))+".":""}`:s?`Voters will weigh its effects around ${qlab(s.q+6)}.`:"";return`<div class="n"><b>${esc(a.t)}</b> <small class="m">${qlab(a.q)} · ${CHN[a.ch]||""}</small>${ln&&!(s&&s.lg&&s.lg[6])?`<br><small class="m">${ln}</small>`:""}${lgRows(s)}</div>`}).join(""):vrIn()?"<p class='m'>No request of yours has become law yet. Send one from Executive, under Legislative program.</p>":vrEx()?"<p class='m'>No request of yours became law while you held that office.</p>":"<p class='m'>No bill of yours has become law yet. Bills move when the chair likes them, the leader schedules them and the votes are there.</p>";
   // Promises are shown with the record that judged them: a vote promise is settled by the roll call on
  // the bill, so the player can see why it was kept, broken or left unresolved.
  const wr=careerWordH();
  const all=CHALL.flatMap(members).filter(m=>!m.P),ally=all.filter(m=>m.rel>15).sort((a,b)=>b.rel-a.rel).slice(0,4),foe=all.filter(m=>m.rel<-15).sort((a,b)=>a.rel-b.rel).slice(0,4);
 const pl=m=>`<button class="k s" onclick="openPro(${m.id})" style="display:flex;gap:9px;align-items:center;margin:3px 6px 3px 0">${portrait(m,34)}<span style="text-align:left"><b>${esc(m.nm)}</b><br><small class="m">${m.p} · ${sg(m.rel,0)}</small></span></button>`;
 const ms=[...msTrue(G.ms||[]).map(x=>[x.q,x.t]),...carTrue(me.car).map(x=>[qlab(x.q),x.t])].slice(-14).reverse();
 return`<div class="c"><h3>${ic("quill",14)} ${esc(me.nm)}: your record</h3><p class="m" style="margin:0 0 8px">${esc(off)} · ${pubYrs()} year${pubYrs()==1?"":"s"} in public life${vrEx()&&!mine.length?"":` · ${mine.length} bill${mine.length==1?"":"s"} introduced`}.</p>
 <div class="vrtiles">${(()=>{const xr=me.xr||[],n=k=>xr.filter(x=>k.includes(x.k)).length,o=(G.ex&&G.ex.ord||[]).filter(x=>x.by===0).length;return G.off==1||G.off==2||xr.length||o?tile(n("so"),"bills signed into law")+tile(n("vwp"),"vetoes")+tile(o,"orders and rules issued"):""})()}${vrEx()?((r,o)=>tile(r,"of your requests now law")+(o?tile(o,"laws you sponsored"):""))(laws.filter(a=>a.ex).length,laws.filter(a=>!a.ex).length):tile(laws.length,"laws enacted")}${(G.me.cl||[]).length?tile(G.me.cl.length,G.me.cl.length==1?"law you co-sponsored":"laws you co-sponsored"):""}${tot||!vrEx()?tile(tot,"roll calls")+tile(att==null?"–":att+"%","attendance")+tile(un==null?"–":un+"%","with your party"):""}${(k.k||k.b?tile(k.k+" / "+k.b,"promises kept / broken"):tile("None","promises settled yet"))}</div></div>
 <div class="cols"><div>${wr}<div class="c"><h3>Voting record</h3><p class="m" style="margin:0 0 6px">Yeas ${vs[0]}, Nays ${vs[1]}, Present ${vs[2]}, Not Voting ${vs[3]}. The most recent roll calls first.</p>${rec.length?`<div class="row" style="gap:8px;margin-bottom:6px;flex-wrap:wrap"><input id="vq" type="search" placeholder="Search by bill title" value="${esc(VQ)}" oninput="vrSet()" style="flex:1 1 200px;min-width:0" aria-label="Search your votes"><select id="vt" onchange="vrSet()" aria-label="Filter your votes">${VTS.map(x=>`<option value="${x[0]}" ${VT==x[0]?"selected":""}>${x[1]}</option>`).join("")}</select><button class="s" id="vr-clear" onclick="vrClear()">Clear filters</button></div>`:""}<div id="vrl" aria-live="polite">${rv}</div></div>
   <div class="c"><h3>${vrEx()?"Your agenda in law":"Laws you sponsored"}</h3>${lw}</div></div>
 <div><div class="c"><h3>Allies and rivals</h3><p class="m" style="margin:0 0 4px">People who would help you, and people who would not. Open a name to see why.</p><b class="m">Allies</b><div style="display:flex;flex-wrap:wrap">${ally.map(pl).join("")||"<small class='m'>None yet. Talk to colleagues about their bills.</small>"}</div><b class="m">Rivals</b><div style="display:flex;flex-wrap:wrap">${foe.map(pl).join("")||"<small class='m'>No one holds a grudge yet.</small>"}</div></div>
 <div class="c"><h3>Career timeline</h3>${ms.length?`<ol class="career-timeline">${ms.map(x=>`<li><time>${esc(String(x[0]))}</time><p>${esc(x[1])}</p></li>`).join("")}</ol>`:"<p class='m'>Your career is just beginning.</p>"}</div></div></div>`}
