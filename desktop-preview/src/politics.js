"use strict";
// ---- districts (M11): every seat belongs to a place with its own character; state lean is only the average of them
const dkw=u=>[.30*u,.32*u,.38*u,.32*(1-u),.48*(1-u),.20*(1-u)];
const ideoFor=(p,dl)=>cl((p=="D"?-1:1)*(.22+.5*Math.min(1,Math.abs(dl)/45))+gs()*.2,-1,1);
// Fictional constituency profiles, not precinct returns. Use the existing name
// draw to choose a place, leaving partisan lean and the RNG stream untouched.
const MI_SEATS={
 core:[["Detroit riverfront",3,"inf","Freight traffic cuts through residential streets."],
       ["Grand Rapids center",6,"hou","Hospital staff are looking for homes near their shifts."]],
 inner:[["Dearborn area",1,"inf","Shift workers want buses that run past midnight."],
        ["Oakland County suburbs",5,"edu","Families want more places in technical programs."],
       ["Warren area",1,"edu","Tool shops need apprentices who can read machining plans."],
       ["Southfield area",6,"hlt","Evening clinic appointments fill up weeks in advance."],
       ["Wyoming near Grand Rapids",3,"inf","Delivery routes cross the paths children take to school."]],
 outer:[["Macomb County suburbs",1,"inf","Plant traffic backs up at rail crossings."],
        ["Kent County outskirts",2,"hou","New subdivisions are pricing out first-time buyers."],
       ["Livingston County suburbs",2,"edu","New neighborhoods are filling elementary classrooms."],
       ["Ottawa County outskirts",1,"hlt","Shift workers have trouble getting physical therapy appointments."],
       ["Washtenaw County outskirts",5,"inf","Commuters need a connection to express buses."]],
 town:[["Flint area",1,"inf","Residents want a timetable for replacing aging water mains."],
       ["East Lansing area",6,"hou","Students and long-term residents compete for rentals."],
       ["Marquette area",6,"hlt","Patients travel long distances for specialist visits."],
       ["Kalamazoo area",6,"edu","Students need lab space for science classes."],
       ["Saginaw area",1,"hlt","Residents want preventive care closer to home."]],
 farm:[["Michigan Thumb",0,"inf","Farmers need bridges that can carry loaded trucks."],
       ["Upper Peninsula interior",0,"hlt","Small towns are sharing an ambulance crew."]],
 resort:[["Grand Traverse shore",7,"hou","Seasonal staff struggle to find year-round rentals."],
         ["Straits of Mackinac",7,"inf","Ferry connections shape the summer workday."]]
};
// The name as it reads inside a sentence ("the Oakland County suburbs") and its verb ("the suburbs lie").
function distSay(d){return !d?"":d.miSite&&d.miSite===d.nm&&!d.nm.startsWith("Wyoming")?"the "+d.nm:d.nm}
const distVerb=d=>d&&d.miSite===d.nm&&/suburbs|outskirts|^Straits/.test(d.nm)?"lie":"lies";
function districtProfile(d){
 const base=DK.find(x=>x.k===d?.ar)||DK[1];
 if(!d||d.sw||d.miSite!==d.nm)return base;
 const site=MI_SEATS[base.k].find(x=>x[0]===d.miSite);
 if(!site)return base;
 const first=site[2];
 return {...base,local:site[3],pri:[first,...base.pri.filter(x=>x!==first)].slice(0,3)}
}
function campaignProfile(C){
 const d=G.me.dst;
 return C?.miSite&&C.miSite===d?.miSite?districtProfile(d):DK.find(x=>x.k===d?.ar)||DK[1]
}
function distBuild(lean,n,id){const u=(URB[id]||70)/100,w=dkw(u),T=w.reduce((a,b)=>a+b,0),mu=DK.reduce((a,k,i)=>a+w[i]*k.off,0)/T,sd=Math.sqrt(DK.reduce((a,k,i)=>a+w[i]*(k.off-mu)*(k.off-mu),0)/T+100),out=[];
 for(let i=0;i<n;i++){let r=rnd()*T,ai=0;for(let k=0;k<6;k++){r-=w[k];if(r<=0){ai=k;break}}const raw=DK[ai].off+gs()*10;out.push({ar:DK[ai].k,dl:cl(lean+(raw-mu)/sd*DSIG,-85,85),inc:+(DK[ai].inc*(.93+rnd()*.14)).toFixed(2),ind:pick(DK[ai].ind),nm:id==="MI"?pick(MI_SEATS[DK[ai].k]):pick(DK[ai].nm)});
  if(id==="MI"){
   const d=out[i],site=d.nm;
   d.miSite=d.nm=site[0];d.ind=site[1]
  }
 }return out}
const partyOf=dl=>(dl+gs()*3)>0?"D":"R";
// A chamber starts with its real party split (LEGSPLIT in data.js, docs/research/state-chamber-splits.md) while its districts stay fictional. legShift moves the lean of every
// district by one common amount until exactly the real number of them lean Democratic (nothing random). legParties then gives the seats their party by lean, highest first; a seat that
// sits within a hair of the line is nudged across it so its label and its district agree and the first election does not undo the real split.
function legShift(PF,nD){const N=PF.length,d=PF.map(x=>x.dl).sort((a,b)=>b-a),s=nD<=0?-d[0]-1:nD>=N?-d[N-1]+1:-(d[nD-1]+d[nD])/2;return PF.map(x=>({...x,dl:cl(x.dl+s,-85,85)}))}
function legParties(PF,nD){const o=[],ix=PF.map((x,i)=>i).sort((a,b)=>PF[b].dl-PF[a].dl);ix.forEach((i,r)=>{o[i]=r<nD?"D":"R"});PF.forEach((x,i)=>{if(o[i]=="D"&&x.dl<=0)x.dl=.3;if(o[i]=="R"&&x.dl>=0)x.dl=-.3});return o}
// The real split for a state chamber when it fits the chamber's size, else null (the chamber is then built from the state's lean as before).
const legReal=(st,ch,n)=>{const w=typeof legSeats=="function"&&G&&G.rl?legSeats(st,ch):null;return w&&w.D+w.R===n?w:null};
function mem(h,id,fp,pf){pf=pf||distBuild(h.lean,1,h.id)[0];const dl=pf.dl,p=fp||partyOf(dl);return dec({id,nm:newName(id,G.home),p,ideo:ideoFor(p,dl),amb:rnd(),loy:rnd(),int:rnd(),rsk:rnd(),yrs:Math.floor(rnd()*8),cash:20+rnd()*30,rel:0,mem:[],cat:pick(DK.find(k=>k.k==pf.ar).pri),dl,sc:0,ar:pf.ar})}
// Candidate-specific local factors in NPC chamber races (scandal, a strong challenger, a local issue). Measured against incumbents who ran: the sd of 1.6 produced
// 1.6% general-election defeats; Ballotpedia reports 3.9% of state legislative incumbents lost general elections in 2022 and 94% of U.S. House
// incumbents were re-elected (OpenSecrets), mean House tenure is 8.5 years (CRS R47470). 3.0 gives 3.3%. See docs/research/npc-electoral-calibration.md.
const LOCAL_NZ=3;
// Simulated voting blocs, not survey estimates. Neutral matchups reproduce the
// district lean. Strongholds have fewer movable voters and less party leakage.
function electorate(raw,dl,ci,oi) {
 const base=cl(.5+dl/200,.005,.995), strength=Math.abs(2*base-1);
 const free=.28*(1-strength), cross=.095*(1-strength);
 const blue=(base-free/2-cross*(1-free))/(1-2*cross), red=1-free-blue;
 const swing=raw-50-dl/2;
 // A centrist can win defectors without an equal shift among loyalists.
 const appeal=cl(Math.abs(oi)-Math.abs(ci),-1,1);
 const odds=x=>1/(1+Math.exp(-x));
 const bias=Math.log((1-cross)/cross);
 const stayD=odds(bias+swing*.074+appeal*.36);
 const toD=odds(-bias+swing*.074+appeal*.36);
 const split=odds(swing*.083+appeal*.22);
 const sh=100*(blue*stayD+red*toD+free*split);
 return {blue,red,free,stayD,stayR:1-toD,split,sh};
}
function vs(o){const{dl,ci,oi,mood,ps,iD,iR,sD,sR,ex=[],nz}=o,m=cl(-dl/40,-1,1),P=[["Partisan lean",dl/2],["Economic mood",(ps=="D"?1:-1)*mood*3.5],["Ideology fit",4*(Math.abs(m-oi)-Math.abs(m-ci))],["Incumbency",iD?2.5:iR?-2.5:0],["Campaign money",2.2*Math.log10(1+sD/25)-2.2*Math.log10(1+sR/25)],...ex,["Local factors",nz===undefined?gs()*LOCAL_NZ:nz]];const raw=50+P.reduce((a,x)=>a+x[1],0),flow=electorate(raw,dl,ci,oi);P.push(['Party loyalty and crossover',flow.sh-raw]);return{sh:flow.sh,P,flow}}
const hn=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233+hnK)*43758.5453;return rndL(x-Math.floor(x))};
// the "uniform" wage a conservative reform returns to: the 2027 federal floor, kept in step with inflation, set as a level so a late-passing bill can never push wages below it
const MWFLOOR=()=>Math.round(7.25*rPower(1.025,G.n.q/4)*4)/4;
const wageUniformityEligible=s=>s.mw>1.15*MWFLOOR()&&s.mw<=MWFLOOR()+2.5;
const STANDING=13; // the standing agenda: titles that existed before the wider reservoir below
// A state does not roll its minimum wage back to the federal floor once it stands well above it (no state has done so in recent years; Florida's $15 is in its constitution): Wage Uniformity is only filed for wages within $2.50 of the floor.
const BL=[["Minimum Wage Act",-.9,s=>s.mw<11*rPower(1.025,G.n.q/4)?1.3:-1.2,s=>[{t:"mw",d:1.5}]],["Wage Uniformity Act",.7,s=>wageUniformityEligible(s)?.9:-1,s=>[{t:"mw",d:MWFLOOR()-s.mw,lvl:MWFLOOR()}]],["Taxpayer Relief Act",.8,s=>s.tx.inc>4?1:.4,s=>[{t:"tax",k:"inc",d:-.5}]],["Jobs Competitiveness Act",.7,s=>s.inv<1?1.4:.5,s=>[{t:"tax",k:"corp",d:-1}]],["Housing Supply Reform Act",.5,s=>s.h>5.5?1.5:.3,s=>[{t:"reg",d:-2,bld:1}]],["Schools Investment Act",-.4,s=>s.sp.edu<s.b.edu*1.1?1:.3,s=>[{t:"sp",k:"edu",d:150},{t:"tax",k:"inc",d:.4}]],["Infrastructure Jobs Act",0,s=>s.u>5.5?1.5:.6,s=>[{t:"sp",k:"inf",d:120},{t:"tax",k:"sal",d:.25}]],["Family Support Act",-.7,s=>s.pov>12?1.4:.5,s=>[{t:"sp",k:"wel",d:150,means:1}]],["Affordable Homes Act",-.2,s=>s.h>5.8?1.5:.3,s=>[{t:"sp",k:"hou",d:80},{t:"reg",d:-1,bld:1}]],["Health Access Act",-.6,s=>.7,s=>[{t:"sp",k:"hlt",d:160},{t:"tax",k:"prop",d:.1}]],["Property Tax Relief Act",.5,s=>s.tx.prop>1.1?.9:.2,s=>[{t:"tax",k:"prop",d:-.15}]],
 ["Safe Streets Act",.7,s=>.35+jxRise(s)*1.2,s=>[{t:"jus",k:"police",d:jb(s,"p",.14)},{t:"sent",cat:"v",m:1.2}]],["Justice Reinvestment Act",-.6,s=>.35+jxCrowdN(s)*1.4,s=>[{t:"jus",k:"prev",d:jb(s,"v",.5)},{t:"jus",k:"rehab",d:jb(s,"r",.4)},{t:"divert",cats:["d","p"]}]],
 // A wider agenda. Thirteen standing bills were exhausted within a few years - every title was either law, in force recently or
 // identical to a bill already moving - so Congress and the legislatures went quiet. These are the same kinds of provision the
 // text parser already understands, filed on their own judgment: a member proposes broadband when the district is behind, rent
 // stabilization when rents are squeezing households, border and defense measures when tension is high. The need score is read
 // from the real model, so the agenda follows conditions rather than a fixed rotation. The fifth element tags a bill "F"
 // (federal only: immigration, defense and tariffs are federal powers) or "S" (state only); an untagged bill can be filed in either.
 ["Rural Broadband Act",-.1,s=>s.u>5?1.05:.55,s=>[{t:"sp",k:"inf",d:60},{t:"tax",k:"sal",d:.15}]],
 ["Community Schools Act",-.4,s=>s.sp.edu<s.b.edu*1.15?1.2:.4,s=>[{t:"sp",k:"edu",d:90}]],
 ["Child Care Access Act",-.6,s=>s.pov>12?1.15:.5,s=>[{t:"sp",k:"wel",d:110}]],
 ["Small Business Relief Act",.6,s=>s.inv<1.1?.95:.3,s=>[{t:"tax",k:"corp",d:-.6}]],
 ["Sales Tax Relief Act",.5,s=>s.tx.sal>4?.95:.25,s=>[{t:"tax",k:"sal",d:-.3}]],
 ["Rent Stabilization Act",-.6,s=>s.h>5.6?1.3:.25,s=>[{t:"rentcap",cap:5}]],
 ["Public Housing Renewal Act",-.3,s=>s.h>5.5?1.2:.3,s=>[{t:"housing",units:9000,cost:150000,len:12}]],
 ["Regulatory Relief Act",.7,()=>.45,s=>[{t:"reg",d:-1}]],
 ["Border Security Act",.7,s=>{const f=G.fr||{};return cl(.35+((f.tn||38)-34)/40,.15,1.5)},s=>[{t:"defense",d:5},{t:"immig",d:-10}],"F"],
 ["Defense Readiness Act",.5,s=>{const f=G.fr||{};return cl(1.3-(f.rd||50)/100*1.1,.15,1.3)},s=>[{t:"defense",d:8}],"F"],
 ["Trade Enforcement Act",.6,s=>s.inv<1?.9:.4,s=>[{t:"tariff",d:5}],"F"],
 ["Open Markets Act",-.3,()=>.3,s=>[{t:"tariff",d:-4}],"F"],
 ["Legal Immigration Act",-.5,s=>s.u<4.5?1.1:.35,s=>[{t:"immig",d:15}],"F"]];
// Legislators do not all give the same idea the same name. In careers begun since 2027-01-01 (G.fnm 2) each new bill on one of these subjects takes the next name on its list, so the names come round slowly; a name in use, or in force, is passed over.
// The text and effect are unchanged, and a law in force still keeps its idea off the agenda whatever it was called (blBase). Names are of a kind with those real legislatures use; none claims something the bill does not do.
const BLNM={"Minimum Wage Act":["Fair Wage Act","Paycheck Security Act","Better Pay Act","Hourly Workers Act","Working People’s Raise Act"],
 "Wage Uniformity Act":["One Wage Standard Act","Statutory Wage Act","Uniform Pay Standards Act"],
 "Taxpayer Relief Act":["Income Tax Relief Act","Lower Rates Act","Family Tax Cut Act","Middle-Class Tax Cut Act","Bigger Paychecks Act"],
 "Jobs Competitiveness Act":["Business Growth Act","Employer Tax Reduction Act","Job Creation Act","Invest Here Act","Competitive Tax Act"],
 "Housing Supply Reform Act":["Homebuilding Act","Permit Reform Act","Build More Homes Act","Housing Construction Act","Simpler Zoning Act"],
 "Schools Investment Act":["Strong Schools Act","Student Success Act","Education Funding Act","Teachers and Classrooms Act","School Improvement Act"],
 "Infrastructure Jobs Act":["Roads and Bridges Act","Public Works Act","Build and Repair Act","Transportation Improvement Act","Jobs in Construction Act"],
 "Family Support Act":["Family Assistance Act","Helping Families Act","Household Security Act","Families in Need Act","Basic Needs Act"],
 "Affordable Homes Act":["Housing Affordability Act","Homes Within Reach Act","Housing Assistance Act","A Place to Live Act","Affordable Housing Fund Act"],
 "Health Access Act":["Care for All Families Act","Medical Care Access Act","Community Health Act","Health Security Act","See a Doctor Act"],
 "Property Tax Relief Act":["Homeowner Relief Act","Property Tax Cut Act","Homestead Relief Act","Lower Property Taxes Act"],
 "Safe Streets Act":["Police Support Act","Neighborhood Safety Act","Violent Offenders Act","Community Policing Act","Crime Reduction Act"],
 "Justice Reinvestment Act":["Crime Prevention Act","Reentry and Recovery Act","Alternatives to Prison Act","Rehabilitation Act","Sentencing Reform Act"],
 "Rural Broadband Act":["Broadband Expansion Act","Connected Communities Act","High-Speed Internet Act","Last Mile Act"],
 "Community Schools Act":["Neighborhood Schools Act","School Support Act","Public Education Act","Schools First Act"],
 "Child Care Access Act":["Working Parents Act","Child Care Assistance Act","Early Years Act","Affordable Child Care Act"],
 "Small Business Relief Act":["Main Street Act","Small Business Tax Act","Local Employers Act","Shopkeepers Act"],
 "Sales Tax Relief Act":["Sales Tax Reduction Act","Lower Prices at the Register Act","Shoppers’ Relief Act"],
 "Rent Stabilization Act":["Renters’ Protection Act","Fair Rent Act","Rent Limits Act","Tenant Stability Act"],
 "Public Housing Renewal Act":["Public Housing Construction Act","New Homes Act","Public Homes Act"],
 "Regulatory Relief Act":["Business Paperwork Act","Regulatory Reform Act","Simpler Rules Act","Regulatory Streamlining Act"],
 "Border Security Act":["Secure Border Act","Border Enforcement Act","Border Patrol Act"],
 "Defense Readiness Act":["Military Readiness Act","National Defense Act","Armed Forces Support Act"],
 "Trade Enforcement Act":["American Industry Act","Fair Trade Act","Import Duties Act"],
 "Open Markets Act":["Tariff Reduction Act","Freer Trade Act","Trade Expansion Act"],
 "Legal Immigration Act":["Visa Reform Act","Immigration Modernization Act","Work Visas Act"]};
const BLB=Object.fromEntries(Object.entries(BLNM).flatMap(([b,L])=>L.map(t=>[t,b])));
const blBase=t=>BLB[t]||t;
// What a law is remembered by when the game asks "was there one like this lately?": its subject, not the name it happened to get.
const lawBase=L=>{const f=/^\[Federal\]\s*/;return(f.test(L.title)?"[Federal] ":"")+blBase(L.title.replace(f,""))};
// called once, as a politician's bill is filed: never while a bill is only being weighed
function blName(b,fed){const L=BLNM[b.t];if(!L||!nmNew())return b;const A=[b.t,...L],W=G.wd=G.wd||{},k="b:"+(fed?"F":"S")+b.t,used=new Set([...G.bills||[],...(h0().laws||[]).filter(l=>l.st!="repealed").map(l=>({t:l.title.replace(/^\[Federal\] /,"")}))].map(x=>x.t));
 let n=W[k]===undefined?Math.floor(hn(b.t.length*7+(fed?3:0),11)*A.length):W[k]+1;for(let i=0;i<A.length&&used.has(A[n%A.length]);i++)n++;W[k]=n%A.length;b.t=A[W[k]];return b}
// Congress levies no general sales tax and no property tax, so it does not file bills to cut them, and a federal health bill is paid for with the federal income tax at about the same yield. A "sales" item in a federal bill is the federal excise tax (policy.js FBK) and is worded so.
// Source: IRS, Understanding Taxes, "Federal/State/Local Taxes" ("most federal revenue comes from income taxes"; transaction and property taxes are listed as state and local sources), https://apps.irs.gov/app/understandingTaxes/teacher/whys_thm04_les01.jsp, read 2026-12-28.
const STATE_TAX_TITLES=["Property Tax Relief Act","Sales Tax Relief Act"],fedParts=p=>p.map(x=>x.t==="tax"&&x.k==="prop"?{...x,k:"inc",d:.2}:x);
const mkB=(t,p,sp,s,id)=>({id:id??G.bid++,t,p,sp:{id:sp.id,p:sp.p},i:bi(p),def:stat(s,p)/rev(s),dl:0});
// a named politician files the bill their own beliefs favor (their strongest areas first), not just the one that matches their left-right number
// ex: titles that may not be filed again yet (the same law is already in force or was enacted recently)
function genBill(s,i,sp,ex,hard,lv){let best,bs=-9,ba=-1;const mm=sp&&sp.id>0&&sp.ideo!==undefined&&typeof beliefTerm==="function"?sp:null;
 const score=c=>{let v,a=-1;if(mm){const bt=beliefTerm(mm,pvOf(c[3](s)));const nd=c[2](s);v=nd+1.3*bt[0]*(nd>.35?1:.35)+.35*gs();a=bt[0]>0?bt[1]:-1}else v=c[2](s)-1.3*Math.abs(i-c[1])+.35*gs();return[v,a]};
 // The standing agenda keeps first claim: those thirteen titles are ranked first, and only they draw from the shared random
 // stream, so widening the reservoir below does not shift any other part of the world.
 for(let x=0;x<STANDING;x++){const c=BL[x];if(ex&&ex.has(c[0]))continue;const[v,a]=score(c);
  if(hard&&hard.has(c[0]))continue;if(c[4]&&lv&&c[4]!=lv)continue;
  // Preserve the standing score draw, but an ineligible rollback cannot win the agenda.
  if(c[0]==="Wage Uniformity Act"&&!wageUniformityEligible(s))continue;if(lv==="F"?STATE_TAX_TITLES.includes(c[0]):noCut(s,c[3](s)))continue;
  if(v>bs){bs=v;best=c;ba=a}}
 // every standing title is already in force or moving through this chamber: the chamber turns to the wider reservoir, which
 // is filed on the same judgment (conditions first, beliefs second), so years of legislation no longer end in silence.
 // The recent-title exclusion still applies here: a title already in force is not a label that can be reused. If every
 // title is excluded, no bill is written and the caller skips the chamber this quarter.
 if(!best)for(let x=0;x<BL.length;x++){const c=BL[x];if(ex&&ex.has(c[0]))continue;if(hard&&hard.has(c[0]))continue;if(c[4]&&lv&&c[4]!=lv)continue;const[v,a]=score(c);if(c[0]==="Wage Uniformity Act"&&!wageUniformityEligible(s))continue;if(lv==="F"?STATE_TAX_TITLES.includes(c[0]):noCut(s,c[3](s)))continue;if(v>bs){bs=v;best=c;ba=a}}
 if(!best)return null;const b=mkB(best[0],lv==="F"?fedParts(best[3](s)):realSize(s,liveCut(s,lawfulTax(s,best[3](s)))),sp,s)/* a state constitution binds that state's laws, not a bill in Congress */;if(ba>=0)b.ag=ba;return b}
// Every bill that reaches a hearing asks for a projection, and each call replays the same eight quarters for the
// no-bill baseline. The baseline is kept for the state and quarter, validated against the full state text: if a law
// was enacted, a ruling applied or a budget changed between two hearings the text differs and it is recomputed, so a
// stale projection cannot be returned. The cache lives outside saved state and each hit is copied, so a caller
// cannot change what the next one sees.
const PJB=new WeakMap();
function pjBase(s0,q,em){const sig=JSON.stringify(s0),hit=PJB.get(s0);if(hit&&hit.q===q&&hit.em===em&&hit.sig===sig)return JSON.parse(hit.json);
 const A=JSON.parse(JSON.stringify(s0));A.laws=A.laws||[];shiftLaws(A,-q);
 const n={...NATD(),u:s0.u,h:s0.h,aw:s0.w},em0=EL.m;if(em)EL.m=em;
 try{for(let i=0;i<8;i++){sched(A,i);stepS(A,n)}}finally{EL.m=em0}
 PJB.set(s0,{q,em,sig,json:JSON.stringify(A)});return A}
function proj(s0,P,dl,title,fed,em){const A=pjBase(s0,G.n.q,em),B=JSON.parse(JSON.stringify(s0)),nB={...NATD(),u:s0.u,h:s0.h,aw:s0.w},Tq=i=>P.reduce((a,p)=>{if(p.t!="tariff")return a;const st=p.dl??dl??0,en=p.len!=null?st+p.len:p.until!=null?p.until:null;return a+(i>=st&&(en==null||i<en)?p.d:0)},0),T=P.some(p=>p.t=="tariff"),Iq=i=>P.reduce((a,p)=>{if(p.t!="immig")return a;const st=p.dl??dl??0,en=p.len!=null?st+p.len:p.until!=null?p.until:null;return a+(i>=st&&(en==null||i<en)?p.d:0)},0),TI=P.some(p=>p.t=="immig");
 B.laws=B.laws||[];shiftLaws(B,-G.n.q);
 if(P.length){const L=mkLaw(-1,title||"Proposed bill",P,0,dl);if(fed){L.fed=1;L.items.forEach(i=>i.fed=1)}B.laws.push(L)}
 const em0=EL.m;if(em)EL.m=em;
 try{for(let i=0;i<8;i++){sched(B,i);if(T){nB.tf+=.35*(Tq(i)-nB.tf);nB.inf=2.5+.11*nB.tf;nB.gap=-.08*nB.tf}if(TI)nB.im=(nB.im||0)+.3*(Iq(i)-(nB.im||0));stepS(B,nB)}}finally{EL.m=em0}return{A,B}}
