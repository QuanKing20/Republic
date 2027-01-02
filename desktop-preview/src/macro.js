"use strict";
// ============================================================================================================
// Milestone 8: the NATIONAL economy that every state sits inside.
//   demand gap, inflation and supply shocks -> the Federal Reserve (independent; the President nominates its chair and the Senate confirms)
//   -> policy rate -> mortgage rate (rate + 2.2 + term premium); bank capital and defaults -> credit availability;
//   tariffs -> prices, retaliation, import competition and customs revenue; productivity trend; recessions and recoveries.
// States read these through n.{gap,inf,r,mr,cr,tf,rt,ex,pr,sk,tp} (see econ.js NATD) and report back through agg().
// ASSUMPTION NOTES: the Taylor-type rule, bank-capital dynamics, tariff pass-through and shock sizes are fictional tuning.
// ============================================================================================================
const NATX={mr:6.5,cr:1,tf:0,rt:.4,ex:1,pr:0,sk:0,tp:.5,bk:1,df:.1,gg:2,gdp:0,fsd:0,hist:[]};
function natInit(n){for(const k in NATX)if(n[k]==null)n[k]=Array.isArray(NATX[k])?[]:NATX[k];if(!n.fsd)n.fsd=Math.abs(Math.floor(R))%100003+17; // fixed once per game: R itself is the live random state and changes with every draw
 if(!G.fed)G.fed=fedChair(0,"R");return n}
// ---- the Federal Reserve: a persistent chair with a four-year term; the president nominates, the Fed sets rates
function fedChair(q,party){const hawk=cl((party=="R"?.35:-.35)+gs()*.3,-1,1);return{nm:newName(),hawk:+hawk.toFixed(2),q0:q,end:q+16,by:party,row:[]}}
// Real record (Board membership table, CRS R48233): of 12 chair term-ends since 1979, 7 were reappointments (Volcker 1983; Greenspan 1991, 1996, 2000, 2004; Bernanke 2010; Powell 2022) and 5 were not (Volcker 1987, Greenspan 2006, Bernanke 2014, Yellen 2018, Powell 2026), and 5 of the 7 reappointments were by a president of the other party. Party does not predict it, so the model uses one rate.
const FEDRE=7/12;
// Senate consent (Federal Reserve Act s.10; chair confirmed by the Senate, four-year term). Confirmation is nearly always won but not always quickly: when a chair's term runs out before the Senate acts, the sitting chair keeps running the Fed
// as chair pro tempore (Powell: term ended February 2022, confirmed 80-19 on May 12, 2022). Each senator votes on party, the nominee's distance from the centre and a per-senator draw; the floor is held up more often when the other party holds the Senate. No draw touches the shared random stream.
const FEDWAIT=3; // quarters after which a prolonged hold gives way, as every modern chair has been confirmed
function fedHold(n,nom,k){const p=n.pp||"R",opp=G.ld&&G.ld.USS&&G.ld.USS.maj&&G.ld.USS.maj!==p;if(k>=FEDWAIT)return false;
 return hn(n.fsd+7*k,n.q+91)<(opp?.12+.4*Math.max(0,Math.abs(nom.hawk)-.3):.03)}
function fedVote(nom,n){const p=n.pp||"R",o={y:0,n:0},S=typeof members=="function"&&G.ld&&G.ld.USS?members("USS"):[],ext=Math.max(0,Math.abs(nom.hawk)-.3);
 for(const m of S){if(!m||!m.p)continue;const pr=m.p==p?.96-.2*ext:m.p=="I"?.8-.3*ext:.7-.5*ext;if(hn(n.fsd+(m.id%9973),n.q+57)<pr)o.y++;else o.n++}
 if(!S.length||o.y+o.n===0){o.y=1;o.n=0}
 // The Vice President supports the President’s nominee on a tied confirmation. Preserve the senator-only tally.
 o.vp=vpTie("USS",{M:S,y:o.y,n:o.n,p:0});o.ok=o.y>o.n||o.vp;return o}
function fedTick(){const f=G.fed,n=G.n;if(n.q<f.end)return;const old=f.nm,c=fedChair(n.q,n.pp||"R"); // the candidate is always drawn, so the shared random stream is identical whether or not the chair is reappointed or the Senate delays
 if(!f.pend)f.pend=hn(n.fsd,n.q)<FEDRE?{re:1,hawk:f.hawk}:c; // the president's choice is made once, at the end of the term
 const nom=f.pend,k=f.pt||0;
 if(fedHold(n,nom,k)){f.pt=k+1;if(!k)news(`${old} stays on as chair pro tempore`,`${old}'s term as chair has ended and the Senate has not yet acted on the ${nom.re?"renomination":"nomination of "+nom.nm}. ${old} keeps running the Federal Reserve until a chair is confirmed.`,undefined,{});return}
 const v=fedVote(nom,n),line=`${v.y}–${v.n}${v.vp?` (${vpName()} voting Yea to break the tie)`:""}`;
 if(!v.ok){f.pt=k+1;f.pend=c.hawk*nom.hawk>=0?{...c,hawk:+(c.hawk*.4).toFixed(2)}:c; // the Senate rejects the choice; the president returns with a more moderate nominee
  news(`Senate rejects the Federal Reserve chair nominee (${line})`,`The vote fails, and ${old} stays on as chair pro tempore while the White House names another candidate.`,undefined,{});return}
 delete f.pend;delete f.pt;
 if(nom.re){f.q0=n.q;f.end=n.q+16;f.tm=(f.tm||1)+1;f.by=n.pp||f.by;
  news(`${old} reappointed to chair the Federal Reserve`,`The ${n.pp=="D"?"Democratic":"Republican"} President renominates ${old} for another four-year term as chair, and the Senate confirms ${line}. ${f.hawk>.25?"Markets expect the same inflation-focused course.":f.hawk<-.25?"Markets expect the same employment-focused course.":"Markets expect continuity."}`,undefined,{});return}
 nom.q0=n.q;nom.end=n.q+16;G.fed=nom;
 news(`${nom.nm} confirmed to chair the Federal Reserve (${line})`,`${n.pp=="D"?"The Democratic":"The Republican"} President’s pick succeeds ${old}. ${nom.hawk>.25?"Markets read "+nom.nm+" as an inflation hawk who will lean toward higher rates.":nom.hawk<-.25?"Markets read "+nom.nm+" as a dove who prizes employment over inflation.":nom.nm+" is seen as a centrist."} The Fed sets rates independently of the White House.`,undefined,{})}
// Calibration (docs/research/macro-shocks-calibration.md): the demand-shock sd and the pass-through of supply shocks (energy, supply chains) into inflation. Before: 0.75 and 0.55 gave
// inflation sd 0.47 (max 3.4%), 7.7% of quarters with falling output and 2.1 two-quarter contractions per 40 years; an energy spike moved inflation 0.2 points. Now: see the note.
const DEMAND_SD=.95,SUPPLY_PT=2.5;
// ---- one quarter of national conditions
function natStep(n){natInit(n);const F=G.F;fedTick();const f=G.fed; // read the chair AFTER the handover: the quarter a new chair takes office is set by that chair, not the predecessor (Federal Reserve Act s.10: the chair's four-year term, and so the policy lean, ends when the successor is designated)

 // shocks (supply, financial, global demand); each is announced and decays on its own schedule
 if(rnd()<.016){const k=pick([["Energy prices spike","Oil and gas prices jump on a supply disruption abroad, lifting costs for every business and household."],["Supply chains snarl","Port and shipping bottlenecks push up goods prices and slow factories."]]);n.sk+=1.2+1.6*rnd();news(k[0],k[1])}
 if(rnd()<.0035*(1+(n.mr>9?1:0))*(n.bk<.9?.3:1)){n.bk=Math.max(.45,n.bk-.18-.15*rnd());news("Banking stress","Losses on loans and a run on weaker lenders force banks to tighten credit. Borrowing gets harder for homebuyers and small firms.")}
 if(rnd()<.011){n.gap-=1.2+1.2*rnd();news("Global slowdown","Weak demand abroad cuts exports and orders; factories and farms feel it first.")}
 n.sk*=.8;n.pr=cl(.96*n.pr+.05*gs(),-1.2,1.2);
 const imp=F?(F.def-(F.dl==null?F.def:F.dl))*.35:0,real=n.r-n.inf;
 // demand: persistence + noise - monetary tightness + fiscal impulse - tariffs - credit crunch
 n.gap=.82*n.gap+DEMAND_SD*gs()-.25*Math.max(0,n.r-4.5)+imp-.013*n.tf*(1+.6*n.rt)-2.2*Math.max(0,1-n.cr)-.25*n.sk;
 n.inf=cl(n.inf+.15*(2+.45*n.gap+SUPPLY_PT*n.sk+.11*n.tf*(1-.3*n.rt)+.06*(F?F.tpx||0:0)-n.inf)+.05*gs(),.2,9);
 // the Fed: Taylor-type rule shifted by the chair's lean; smoothing
 const tgt=1+1.4*n.inf+.4*n.gap+.6*f.hawk;n.r=cl(.85*n.r+.15*tgt,.25,12);
 // term premium on federal debt, mortgage rate, credit
 n.tp=cl(.5+(F?F.tpx||0:0),.2,3.5);n.mr=cl(n.r+2.2+n.tp+.9*Math.max(0,1-n.bk),2.5,16);
 const df=G.S?Object.values(G.S).reduce((a,s)=>a+(s.ec?s.ec.hard:0)*s.pop,0)/Math.max(1,Object.values(G.S).reduce((a,s)=>a+s.pop,0)):.1;n.df=df;
 n.bk=cl(n.bk+.1*(1-n.bk)-.9*Math.max(0,df-.2)*.25,.3,1.05);n.cr=cl(.3+.7*n.bk-.025*Math.max(0,n.mr-7.5),.4,1.15);
 // trade: the effective tariff follows laws/orders with a lag; partners retaliate in proportion to how high it is
 const T=F&&F.tar!=null?F.tar:0;n.tf+=.35*(T-n.tf);n.im=(n.im||0)+.3*((F&&F.imm||0)-(n.im||0));n.rt=cl(n.rt+.12*(.35+1.4*Math.min(.4,n.tf/40)-n.rt),.2,1);n.ex=cl(1-.012*n.tf*n.rt*2.2,.7,1.05);}
// ---- national aggregates after the states have stepped: GDP, growth, history for charts
function natAgg(){const n=G.n,A=Object.values(G.S),g=A.reduce((a,s)=>a+(s.ec?s.ec.gdp:0),0),real=A.reduce((a,s)=>a+(s.ec?s.ec.gdp/s.ec.cpi:0),0);
 n.hist=n.hist||[];const prev=n.hist[n.hist.length-4];n.gdp=g;n.rgdp=real;n.gg=prev&&prev[1]>0?(real/prev[1]-1)*100:n.gg;
 n.hist.push([n.q,real,n.gg,n.inf,n.u,n.r,n.mr,G.F?G.F.def:0,G.F?G.F.dpt:0,n.cr]);if(n.hist.length>200)n.hist.shift()
 natRec(n)}


// The recession label follows measured activity, not the latent output gap (which sits below zero on average and kept the label on for years while output grew). A recession begins when real output has fallen two quarters
// in a row or unemployment has risen 0.8 points above its low of the past year (after the Sahm rule, <https://fred.stlouisfed.org/series/SAHMREALTIME>, which uses 0.5 points on 3-month averages; the model's quarterly figure is noisier, and 0.8 gave 24% of quarters in recession and 7.9 episodes per 40 years against the U.S. 14% and 6.4); it ends when output has grown two quarters
// in a row and unemployment is within 0.5 of that low. The label is descriptive: no mechanism reads it.
function natRec(n){const h=n.hist;if(h.length<5)return;const L=h.slice(-3).map(r=>r[1]),lo=Math.min(...h.slice(-5).map(r=>r[4])),sahm=n.u-lo,fall=L[2]<L[1]&&L[1]<L[0],rise=L[2]>L[1]&&L[1]>L[0];
 if(!n.rec&&(fall||sahm>=.8)){n.rec=1;n.recq=n.q;news("Recession begins",`${fall?"Real output has fallen for two quarters":"Joblessness has risen sharply"}: unemployment is ${f1(n.u)}%, ${f1(sahm)} points above its low of the past year, with the policy rate at ${f1(n.r)}% and inflation at ${f1(n.inf)}%. Rate-sensitive states with cyclical industries shed jobs first.`)}
 else if(n.rec&&rise&&sahm<.5&&n.q-(n.recq||0)>=2){n.rec=0;news("Recovery takes hold","Output is growing again and joblessness has stopped rising as credit eases and firms resume hiring.")}}
