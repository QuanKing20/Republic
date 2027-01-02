"use strict";
// ============================================================================================================
// Milestone 8: the FEDERAL ledger, kept apart from the state ledgers (no double counting).
//   Revenue is what households and firms actually paid (econ.js household loop) + tariffs + federal-law items; outlays are
//   Social Security, Medicare, grants to states (Medicaid/education/etc.), defense, other mandatory (incl. unemployment insurance),
//   nondefense discretionary, interest. Deficit adds to debt; interest follows market yields; a term premium rises with debt
//   and deficits and feeds mortgage rates (macro.js). State balanced-budget rules live in economy.js stepS.
// REAL BASELINE (rounded, ~2025): revenue ~17% of GDP, outlays ~23%, deficit ~6%, debt ~97% of GDP, average interest ~3%.
// FICTIONAL: all political reactions (budget impasses, deficit deals, partisan appropriations) below.
// ============================================================================================================
const gdpOf=s=>s.ec&&s.ec.gdp?s.ec.gdp:y(s)*2.6*s.pop/1000,ssOf=s=>s.ec.dm.ol*24000*(s.w/s.ec.w0)*s.pop/1000;
const FSH={mc:.031,def:.030,om:.023,def0:5.8,debt0:1.01,ar0:3.0};
// revenue by type ($B per year) from the tax bases actually produced by the states
function fedRev(){let r={inc:0,pay:0,corp:0,exc:0,pol:0},n=G.n,GDP=0;
 for(const id in G.S){const s=G.S[id],Y=y(s)*s.pop/1000,F=s.ftx;GDP+=gdpOf(s);{const ft=s.ec.ft;if(ft){const k=s.pop/1000;r.inc+=ft.inc*k;r.pay+=ft.pay*k;r.corp+=ft.corp*k;r.exc+=ft.exc*k}else{r.inc+=Y*FB.inc*F.inc/100;r.pay+=Y*FB.pay*F.pay/100;r.corp+=Y*FB.corp*F.corp/100*s.inv;r.exc+=Y*FB.exc*F.exc/100}}r.pol+=s.pop*(s.fx?s.fx.rev:0)/1000}
 r.tar=Math.max(0,(n.tf||0)/100*.13*GDP*(1-.025*(n.tf||0)));r.tot=r.inc+r.pay+r.corp+r.exc+r.pol+r.tar;r.GDP=GDP;return r}
// outlays ($B per year)
function fedOut(r){const F=G.F,n=G.n,A=Object.values(G.S),GDP=r.GDP;let ss=0,mc=0,gr=0,fx=0,old=0;
 for(const s of A){ss+=ssOf(s);old+=s.pop*s.ec.dm.ol*(s.w/s.w0)*(1+.008*G.n.q/4);gr+=s.pop*Object.keys(CATS).reduce((a,k)=>a+s.fg[k],0)*(s.w/s.w0)/1000;fx+=s.pop*(s.fx?s.fx.cost+s.fx.adm:0)/1000}
 mc=F.mcu*old;
 const o={ss,mc,gr,def:FSH.def*GDP*F.dfx,om:FSH.om*GDP+.004*GDP*Math.max(0,(n.u-3.8))/2,nd:F.nd0*(GDP/F.gdp0)*F.ndx,pol:fx,int:F.ar/100*F.debt,bp:F.bp||0};
 // a debt reckoning: when borrowing runs far ahead of the economy, Congress eventually trims defense, nondefense programs and grants (never interest or entitlements)
 const k=F.cons||0;if(k>0){o.def*=1-.6*k;o.nd*=1-k;o.gr*=1-.5*k;o.ss*=1-.3*k;o.mc*=1-.3*k} // as in 1983, a true fiscal crisis also forces entitlement reform (never interest)
 o.tot=o.ss+o.mc+o.gr+o.def+o.om+o.nd+o.pol+o.int+o.bp;return o}
// a one-off federal cost of $c billion (deployment, cyber recovery, a corruption loss): booked as outlays of the next quarterly step, so the deficit, outlays and debt all show it. Writing to F.debt directly moved the debt while the deficit never recorded the borrowing.
const fxOneOff=c=>{if(G.F&&c>0)G.F.bp=(G.F.bp||0)+4*c};
// Money coming in to the federal government on one occasion (a settlement or a court-ordered penalty), in $ billion. It lowers the next quarter's net outlays instead of touching any state's reserves. Law: an official "receiving money for the Government from any source
// shall deposit the money in the Treasury" (31 U.S.C. 3302(b), read 2026-12-28 at https://www.law.cornell.edu/uscode/text/31/3302). Simplification: shown as lower net outlays, not as a receipts line, because the ledger's receipts are only the taxes and tariffs households and firms pay.
const fxReceipt=c=>{if(G.F&&c>0)G.F.bp=(G.F.bp||0)-4*c};
// An executive decision that costs money draws on the government that made it. perHead is dollars per resident: a governor's comes out of the state's reserves (kept per resident), a President's is spent for the whole country through the federal ledger.
const exPay=(l,s,perHead)=>{if(l=="F")fxOneOff(perHead*Object.values(G.S).reduce((a,x)=>a+x.pop,0)/1000);else s.res-=perHead};
const fedSust=d=>d<90?"comfortable":d<120?"watchful":d<160?"strained":"unsustainable";
function fedInit(){const A=Object.values(G.S),r=fedRev(),F=G.F={ar:FSH.ar0,tar:0,tpx:0,dfx:1,ndx:1,bp:0,debt:FSH.debt0*r.GDP,gdp0:r.GDP,nd0:0,mcu:0,def:FSH.def0,def0:FSH.def0,dpt:FSH.debt0*100,deals:0,yr:{}};
 let old=0;for(const s of A)old+=s.pop*s.ec.dm.ol*(s.w/s.w0);F.mcu=FSH.mc*r.GDP/old;
 const o=fedOut(r);F.nd0=Math.max(.01*r.GDP,r.tot+FSH.def0/100*r.GDP-(o.tot-o.nd));F.rev=r;F.out=fedOut(r);F.gdp=r.GDP;F.dl=F.def;F.sust=fedSust(F.dpt);F.yr.rev=r.tot;F.yr.out=F.out.tot;return F}
function fedStep(){if(!G.F)fedInit();const F=G.F,n=G.n,r=fedRev(),o=fedOut(r),bal=o.tot-r.tot;F.bp=0;
 F.debt=Math.max(0,F.debt+bal/4);F.def=bal/r.GDP*100;F.dl=F.dl==null?F.def:F.dl+.15*(F.def-F.dl);F.dpt=F.debt/r.GDP*100;
 const tg=cl(.018*Math.max(0,F.dpt-100)+.12*Math.max(0,F.def-5),0,3);F.tpx+=.2*(tg-F.tpx);
 F.cons=cl((F.cons||0)+.08*(cl(.004*Math.max(0,F.dpt-140)+.02*Math.max(0,F.def-6),0,.45)-(F.cons||0)),0,.45);
 F.ar=cl(F.ar+.04*(n.r+n.tp-F.ar),.5,12);F.rev=r;F.out=o;F.gdp=r.GDP;
 F.sust=fedSust(F.dpt);
 const qy=F.yr;qy.rev=(qy.rev||0)*.75+r.tot*.25;qy.out=(qy.out||0)*.75+o.tot*.25}
// NPC tax bands constrain adjustments, not existing statutory rates: a cut must never raise a tax, or a deficit deal lower one.
// ---- NPC politics of the federal budget (the player's own budget runs through exec.js when they are President)
function fedPolitics(){const F=G.F,n=G.n,q=n.q;if(q%4!=0||q==0)return;const E=G.ex,B=E&&E.bud,fy=2027+Math.floor(q/4);
 // A passed budget or an already resolved impasse owns this fiscal year, even after a change of President.
 if(E&&((E.bd&&E.bd["F"+fy])||(B&&B.l=="F"&&B.fy==fy&&B.st=="done")))return;
 if(B&&B.l=="F"&&B.st!="done"&&G.prs&&G.prs.P)return;
 const pr=n.pp||"R",hm=(G.ld.USH||{}).maj,sm=(G.ld.USS||{}).maj,div=pr!=hm||pr!=sm;
 if(div&&rnd()<.16+(F.dpt>110?.08:0)+(n.mood<-1?.04:0)){if(rnd()<.45){if(E&&!E.sd){sdStart("F",1);
   news("Federal government shutdown",`The ${pr=="D"?"Democratic":"Republican"} President and the ${hm==pr?"Senate":"House"} majority deadlocked over spending. Nonessential agencies close, federal workers are furloughed and contractors stop work until a deal passes.`)}}
  else news("Congress passes a stopgap",`A continuing resolution freezes federal spending at last year’s levels for months while the parties argue. Agencies cannot start new programs.`);return}
 // Existing deficit deals can place spending below the ordinary appropriation floor. Do not force an increase or deepen the cut.
 const d=pr=="D"?1:-1,g=.012+.01*gs();F.ndx=cl(F.ndx*(1+d*.012+(div?-.004:0)+g*.3),Math.min(.55,F.ndx),1.7);F.dfx=cl(F.dfx*(1-d*.01+.004+g*.2),Math.min(.6,F.dfx),1.9);
 if(F.dpt>105&&F.def>3&&rnd()<(F.dpt>130?.9:.5)){const c=cl((F.def-2.5)/6,.15,1),rich=F.rev.tot/F.gdp>.225+Math.max(0,F.dpt-150)/900;let raised=false;const was=[F.ndx,F.dfx,G.S[G.home].ftx.inc];if(!rich)for(const id in G.S){const f=G.S[id].ftx;for(const [k,d,hi] of [["inc",2.5*c,50],["corp",1.5*c,45],["pay",.4*c,34]]){const next=Math.max(f[k],Math.min(f[k]+d,hi));raised=raised||next>f[k];f[k]=next}}F.ndx=Math.max(.5,F.ndx*(1-.08*c*(rich?1.4:1)));F.dfx=Math.max(.55,F.dfx*(1-.06*c*(rich?1.4:1)));F.deals++;
  if(c>.35)news("Bipartisan deficit deal",`With debt at ${Math.round(F.dpt)}% of GDP and borrowing costs rising, leaders ${rich?"agree to deep trims in defense and domestic programs":raised?"trade higher taxes for trims to defense and domestic programs":"agree to trims in defense and domestic programs"}.`,undefined,undefined,{nd:f1((1-F.ndx/was[0])*100),df:f1((1-F.dfx/was[1])*100),...(G.S[G.home].ftx.inc-was[2]>=.05?{inc:f1(G.S[G.home].ftx.inc-was[2])}:{})})}
 else if(F.dpt<75&&F.def<3&&rnd()<.25){let cut=false;for(const id in G.S){const f=G.S[id].ftx,next=Math.min(f.inc,Math.max(f.inc-.4,5));cut=cut||next<f.inc;f.inc=next}if(cut)news("Tax cut passes on a smaller deficit",`Lower debt (${Math.round(F.dpt)}% of GDP) lets Congress trim income taxes.`)}}
// ---- shutdown consequences beyond morale: backlog, performance, back pay (see exec.js exFx/agStep)
const sdOn=l=>{const sd=G.ex&&G.ex.sd;return!!sd&&(sd.l==l)};
function sdBackPay(){const sd=G.ex&&G.ex.sd;if(sd&&sd.l=="F"&&G.n.q>(sd.end!=null?sd.end:sd.q+1)){G.F.bp=(G.F.bp||0)+.0014*G.F.gdp*(1+(sd.end!=null?sd.end-sd.q:1))}}
// NPC members in the federal chambers propose fewer unfunded bills when the deficit is large (fiscal hawks, pay-as-you-go habits)
const fedBrake=()=>G.F?cl((G.F.def-3.5)/5+(G.F.dpt>110?.15:0),0,.9):0;
// Approximate national direct annual cost per resident, not a home-state estimate.
 // The estimate is a voting/agenda heuristic, not a behavioral revenue forecast.
function fedNet(b){
 const h=natView(h0()),pop=h.pop,F=G.F,states=Object.values(G.S);
 let t=0,df=F?.dfx||1;
 if(!(pop>0))return 0;
 // Track bounded grant changes locally, matching apF without mutating the live budget.
 const grants=new Map(), taxRates=new Map();
 for(const p of b.p){
  if(p.t==="defense"){
   // Match nationalBounded activation: prior fiscal agreements can lie outside legislative bounds.
   const next=cl(df*(1+p.d/100),Math.min(.6,df),Math.max(1.9,df));
   if(F&&Number.isFinite(F.gdp))t+=FSH.def*F.gdp*(next-df)*(1-.6*(F.cons||0))*1000/pop;
   df=next;continue;
  }
  if(p.t==="sp"){
   for(const s of states){
    const base=s.fg0?.[p.k],rate=s.fg?.[p.k];
    if(!Number.isFinite(base)||!Number.isFinite(rate))continue;
    let rates=grants.get(s);if(!rates){rates=new Map();grants.set(s,rates)}
    const before=rates.get(p.k)??rate,next=cl(before+(p.d||0),.5*base,1.7*base);
    // Match the wage index and consolidation applied to grants in fedOut.
    const wage=s.w0>0&&Number.isFinite(s.w)?s.w/s.w0:1;
    t+=s.pop/pop*(next-before)*wage*(1-.5*Math.max(0,F?.cons||0));rates.set(p.k,next);
   }
   continue;
  }
  if(p.t==="tax"){
   const k=FTK[p.k];
   // fedRev collects inc, pay, corp and exc; no separate property-tax receipt.
   if(["inc","corp","exc"].includes(k)){
    // Later provisions start from the rate left by earlier ones, including any cap.
    if(!taxRates.has(k))taxRates.set(k,states.map(s=>s.ftx?.[k]));
    const rates=taxRates.get(k);
    for(let i=0;i<states.length;i++){
     const s=states[i],rate=rates[i];
     if(!Number.isFinite(rate))continue;
     const next=cl(rate+p.d,0,60),v=next-rate;
     rates[i]=next;
     t-=s.pop/pop*v/100*y(s)*FB[k]*(k==="corp"?s.inv:1);
    }
   }
   continue;
  }
  try{const cost=PROV[p.t]?.stat?.(h,p);if(Number.isFinite(cost))t+=cost}catch(e){}
 }
 return t
}
// federal bills are written against the nation, not Ohio: the wage they react to is the national average (otherwise a state-only repeal re-opens the need and federal raises ratchet every state upward)
const FEDNO=["jus","prison","sent","mand","decrim","divert","eplant","erate"]; // state-only provision types
function npcBill(ch,m){const fed=FEDQ(ch),h=h0(),s0=fed?Object.assign(Object.create(h),{mw:Object.values(G.S).reduce((a,x)=>a+x.mw,0)/Object.keys(G.S).length}):h;const ex=recentTitles(fed),hard=new Set();if(fed)for(const x of BL)if(x[3](s0).some(p=>FEDNO.includes(p.t))){ex.add(x[0]);hard.add(x[0])} // policing, courts and prisons are state matters: Congress never files them
 let b=genBill(s0,m.ideo,m,ex,hard,fed?"F":"S");if(b&&fed)for(let i=0;i<4&&fedNet(b)>0&&rnd()<fedBrake();i++)b=genBill(s0,m.ideo+gs()*.3,m,ex,hard,"F");return b}
// a law that is in force, or was enacted in the last three years, is not enacted a second time under the same title
function recentTitles(fed){const o=new Set();for(const L of h0().laws||[]){if(L.st=='repealed'||!!L.fed!=!!fed||G.n.q-L.q>12&&L.st!='active')continue;o.add(blBase(L.title.replace(/^\[Federal\] /,'')))}// kept: laws enacted within three years (whatever their state) and any older law still in force; the former per-item test ended in `||true` and never filtered anything (matched-seed run, 36 seeds x 80 quarters: removing it changes nothing measurable)
for(const b of G.bills||[])if(b.sp&&b.sp.id!==0&&b.st!='dead'&&b.st!='failed'&&!!(FEDQ(b.ch))==!!fed)o.add(blBase(b.t));return o}
