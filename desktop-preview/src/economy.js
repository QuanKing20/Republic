"use strict";
// The tax schedules repeat across states and quarters. Keep only the exact
// power of the excess rate, independent of the career, tax type and multiplier.
const erosionPowers=new Map();
function erosionPower(excess){
 if(excess<=0)return 0;
 const hit=erosionPowers.get(excess);
 if(hit!==undefined)return hit;
 const value=rPower(excess,1.25);
 if(erosionPowers.size>=64)erosionPowers.delete(erosionPowers.keys().next().value);
 erosionPowers.set(excess,value);
 return value;
}
const CUTCAP=.25,pdl=n=>Math.round(n).toLocaleString("en-US"),resTxt=r=>r<0?`arrears of $${pdl(-r)}`:`reserve $${pdl(r)}`,y=s=>s.w*1000*(s.ls||.48)*(1-s.u/100),// base erosion (avoidance, relocation, cross-border shopping, profit shifting) makes very high rates raise less than their face value: a Laffer curve
base=(r,k,x)=>Math.max(.3,1-k*erosionPower(r-x)),eIn=s=>base(s.tx.inc,.02,6),eSa=s=>base(s.tx.sal,.025,5),eCo=s=>base(s.tx.corp,.03,7),
rev=s=>y(s)*(s.tx.inc/100*RF.inc*eIn(s)+s.tx.sal/100*RF.sal*(s.cf||1)*eSa(s)+s.tx.corp/100*RF.corp*s.inv*eCo(s)+s.tx.prop/100*RF.prop)+(s.px?s.px.rev:0),ev=s=>G&&G.ev?G.ev[s.id]:Math.max(3,Math.round(2+s.pop*1.3));
// ---- state creditworthiness (calibrated to Illinois 2015-2017; see docs/research/sim-fiscal-fed-review.md section 6)
// Unpaid bills carry statutory late-payment interest (Illinois State Prompt Payment Act: 1% a month, 12% a year, after 90 days). The state's rating follows the weight of what it owes (arrears plus bonds) against a year's revenue; the
// spread over a safe borrower follows the rating. The way out is a general-obligation bond that pays the backlog and turns it into long-term debt, serviced at the market yield plus that spread (Illinois: $6 billion bond, July 2017).
const LATE=.12,BSRV=.05,MKT=1, // market access closes when arrears plus bonds exceed a full year of revenue: lenders stop, interest keeps running and only cuts or taxes remain
 GRADES=[[.5,"AA"],[1,"A"],[2.8,"BBB"],[3.5,"BB"],[9,"B"]],
 stSpread=a=>cl(6.5*a,0,3.5),stGrade=sp=>GRADES.find(g=>sp<g[0])[1],
 stFin=s=>({li:LATE*Math.max(0,-s.res),ds:(s.bd||0)*((s.by||0)/100+BSRV)});
// one plain sentence for the budget card; empty while the state owes nothing beyond its bills
const credTxt=s=>{const rv=Math.max(1,s.rv||rev(s)),arr=Math.max(0,-s.res),bd=s.bd||0;if(!arr&&!bd)return"";const g=s.cg||stGrade(stSpread((arr+bd)/rv));
 return`Credit rating ${g}.${arr?` Unpaid bills of $${Math.round(arr)} per person accrue late-payment interest at ${Math.round(LATE*100)}% a year.`:""}${bd>0?` Bonds outstanding $${Math.round(bd)} per person; service takes ${f1(100*bd*((s.by||0)/100+BSRV)/rv)}% of revenue.`:""}`};
function stCredit(s,n,rv,fin){const live=G&&G.S&&G.S[s.id]===s; // projections and baselines run on clones: they keep the arithmetic but never write news or history
 s.bd=(s.bd||0)*(1-BSRV/4);const arr=Math.max(0,-s.res);s.arq=arr>0?(s.arq||0)+1:0;
 const a=(arr+(s.bd||0))/Math.max(1,rv),sp=stSpread(a),g=stGrade(sp),was=s.cg||stGrade(stSpread((s.bd||0)/Math.max(1,rv)));
 // recovery: after a year in arrears that has grown past a quarter of annual revenue, and while lenders will still lend, the legislature borrows to pay the backlog
 if(arr>0&&arr/Math.max(1,rv)>=.25&&s.arq>=4&&a<=MKT){const y=Math.max(.5,(n.r||3.8)+.8*(n.tp||.5)+sp);s.by=((s.bd||0)*(s.by||y)+arr*y)/((s.bd||0)+arr);s.bd=(s.bd||0)+arr;s.res=0;s.arq=0;
  if(live){const nm=sn?sn(s.id):s.id;news(`${nm} borrows to pay its backlog`,`Lawmakers approve a general-obligation bond of about $${Math.round(arr*s.pop)} million to clear unpaid bills. Vendors and providers are paid, and the state now owes bondholders at ${f1(y)}%. Debt service will take about ${f1(100*s.bd*(y/100+BSRV)/Math.max(1,rv))}% of revenue.`);alog("fiscal",`${nm} sells bonds to pay its unpaid bills`,{w:2,st:s.id})}}
 s.cg=g;
 if(live&&g!==was){const nm=sn?sn(s.id):s.id,order=GRADES.map(x=>x[1]),down=order.indexOf(g)>order.indexOf(was);
  if(down||order.indexOf(g)<order.indexOf(was)){if(s.id==G.home)news(`${nm}'s credit rating ${down?"is cut to":"is raised to"} ${g}`,down?`Rating agencies point to ${f1(100*a)}% of a year's revenue owed in unpaid bills and bonds. Borrowing will cost about ${f1(sp)} points more.`:`With less owed against revenue, borrowing costs fall.`);
   if(down&&g!=="A")alog("fiscal",`${nm}'s credit rating falls to ${g}`,{w:g==="BB"||g==="B"?2:1,st:s.id})}}}
// Opening unemployment rate (BLS Local Area Unemployment Statistics, November 2026, preliminary) and state minimum wage in force in 2026, as [unemployment %, minimum wage $/hour, top income tax %, state sales tax %, top corporate tax %] (Tax Foundation 2026 tables; 0 where the state has none; Washington's capital-gains-only tax and gross-receipts taxes are not modeled). The draws below still run in the same order, then these replace the random start values. docs/research/state-economy-2026.md
const ECOSTART={AL:[3.6,7.25,5.00,4.00,6.50],AK:[4.3,14.00,0,0,9.40],AZ:[4.9,15.15,2.50,5.60,4.90],AR:[3.8,11.00,3.90,6.50,4.30],CA:[5.0,16.90,13.30,7.25,8.84],CO:[4.4,15.16,4.40,2.90,4.40],CT:[5.1,16.94,6.99,6.35,8.25],DE:[4.6,15.00,6.60,0,8.70],FL:[4.1,15.00,0,6.00,5.50],GA:[3.4,7.25,4.99,4.00,4.99],HI:[2.7,16.00,11.00,4.00,6.40],ID:[3.7,7.25,5.30,6.00,5.30],IL:[4.3,15.00,4.95,6.25,9.50],IN:[3.5,7.25,2.95,7.00,4.90],IA:[3.3,7.25,3.80,6.00,7.10],KS:[3.9,7.25,5.58,6.50,7.00],KY:[4.3,7.25,3.50,6.00,5.00],LA:[3.8,7.25,3.00,5.00,5.50],ME:[3.3,15.10,7.15,5.50,8.93],MD:[3.7,15.00,6.50,6.00,8.25],MA:[4.1,15.00,9.00,6.25,8.00],MI:[4.9,13.73,4.25,6.00,6.00],MN:[4.7,11.41,9.85,6.88,9.80],MS:[3.5,7.25,4.00,7.00,5.00],MO:[3.6,15.00,4.70,4.23,4.00],MT:[3.0,10.85,5.65,0,6.75],NE:[2.8,15.00,4.55,5.50,4.55],NV:[4.6,12.00,0,6.85,0],NH:[2.3,7.25,0,0,7.50],NJ:[4.1,15.92,10.75,6.63,11.50],NM:[4.7,12.00,5.90,4.88,5.90],NY:[4.1,16.00,10.90,4.00,7.25],NC:[3.4,7.25,3.99,4.75,2.00],ND:[2.3,7.25,2.50,5.00,4.31],OH:[3.4,11.00,2.75,5.75,0],OK:[4.0,7.25,4.50,4.50,4.00],OR:[4.7,15.55,9.90,0,7.60],PA:[3.4,7.25,3.07,6.00,7.49],RI:[3.4,16.00,5.99,7.00,7.00],SC:[3.9,7.25,6.00,6.00,5.00],SD:[2.0,11.85,0,4.20,0],TN:[3.5,7.25,0,7.00,6.50],TX:[4.3,7.25,0,6.25,0],UT:[3.4,7.25,4.50,6.10,4.50],VT:[2.6,14.42,8.75,6.00,8.50],VA:[3.6,12.77,5.75,5.30,6.00],WA:[4.6,17.13,0,6.50,0],WV:[3.9,8.75,4.82,6.00,6.50],WI:[3.3,7.25,7.65,5.00,7.90],WY:[3.2,7.25,0,4.00,0]};
// A new game opens every state in balance at its real unemployment rate and minimum wage. The model's own target for unemployment moves for a few quarters while its slow parts (industry mix,
// investment, wage floor against the median wage) adjust to the real minimum wage and taxes; a copy of the state is stepped with no policy and neutral national inputs, and the gap between
// the real rate and that moving target is stored (s.ucs) so that, with nothing changed, the state stays on its real rate. The random stream is left untouched.
const SETTLEQ=16;
function settleStart(){const R0=R;for(const id in G.S){const s=G.S[id],e=ECOSTART[id];if(!e||s.ucs)continue;const c=JSON.parse(JSON.stringify(s)),T=[];c.u=e[0];for(let i=0;i<SETTLEQ;i++){stepS(c,{});T.push(c.ec.R.ut2)}
 s.u=e[0];s.ucs=T.map(t=>+(e[0]-t).toFixed(3));s.uq=0}R=R0}
function mk(a){const[id,p,l]=a.split(":"),lean=+l,pop=+p,pb=rnd()*5,s={id,pop,lean,pb,lw:.12+rnd()*.18,beta:.7+rnd()*.7,risk:rnd(),w:56+rnd()*16+Math.max(0,lean)*.12,mw:[7.25,7.25,8,9.5,11,12,13][Math.floor(rnd()*7)],u:4,inv:1,h:4+rnd()*3,pov:9+pb,reg:5,mood:0,sh:0,cutT:0,cutq:0,du:0,rwg:0,mig:0,tx:{inc:4.5,sal:5.5,corp:6,prop:1.1},sp:{},mn:{},pend:[],laws:[],hist:[],why:{}};if(ECOSTART[id]){const e=ECOSTART[id];s.mw=e[1];s.tx.inc=e[2];s.tx.sal=e[3];s.tx.corp=e[4]}s.w0=s.w;const r=rev(s);for(const k in SH)s.sp[k]=r*SH[k];s.b={...s.sp};s.oth=r*.12;s.res=r*.1;ecInit(s);return s}
function ap(s,p){if(p.t=="tax")s.tx[p.k]=Math.max(0,s.tx[p.k]+p.d);else if(p.t=="mw")s.mw=Math.max(0,s.mw+p.d);else if(p.t=="sp"){s.sp[p.k]=cl(s.sp[p.k]+p.d,0,LIM.spMult*s.b[p.k]);if(p.means)s.mn[p.k]=1}else s.reg=cl(s.reg+p.d,0,10)}
// One quarter of one state's economy. Policy (laws, orders, agencies) -> X; the cohort engine (econ.js) does the rest; then the state ledger.
function stepS(s,n){n={...NATD(),...n};
 const X=s.laws&&s.laws.length?pol_pre(s):(s.px=null,s.fx={cost:0,adm:0,rev:0},{...ZX,pe:{}});if(!s.ec)ecInit(s);
 const sm=s.ec.sm,E=k=>{const raw=(s.sp[k]*(1+((s.agf||{})[k]||0))+(X.pe[k]||0)+(s.fg[k]-s.fg0[k]))/s.b[k];
  // implementation: new money is absorbed over about a year (agencies must hire and procure) and large jumps are partly wasted; cuts bite at once
  const cur=sm[k]==null?raw:sm[k],eff=raw<cur?raw:cur+.45*(raw-cur);sm[k]=eff;return eff>1?1+(eff-1)*(1-.35*Math.min(1,eff-1)):eff};
 jxPre(s,X);enPre(s,X);const R=ecStep(s,n,X,E);jxStep(s,n);enStep(s,n);
 // state ledger: own-source taxes fund own programs; federal money is a separate flow (see macro.js)
 const cg=s.w/s.w0,rv=rev(s),ec=s.ec,hk=cg*(ec.dm.ol/.17-1)*.5,
  // annual programme outlays a balanced-budget cut can reach (own programmes and the health caseload they drive); debt service, court/energy costs, law costs and "other" are committed and cannot be cut
  cq=Object.values(s.sp).reduce((a,b)=>a+b,0)*cg+s.sp.hlt*hk,
  fin=stFin(s), // committed financing costs: late-payment interest on opening arrears and service on bonds already issued (neither can be cut)
  tot0=(Object.values(s.sp).reduce((a,b)=>a+b,0)+s.oth)*cg+X.cost+X.adm+(s.jx?s.jx.dc:0)+(s.en?s.en.dc:0)+s.sp.hlt*hk+fin.li+fin.ds,proj=s.res+(rv-tot0)/4;let tot=tot0;s.cutq=0;
 // balanced-budget rule (NASBO: nearly every state must close a projected gap in-year, by reserves first and then cuts): the cut is decided before the quarter's bills are paid, so its savings are booked in the same quarter. It is capped (agencies cannot shed more than a quarter of programmes at once), and what the cap leaves uncovered stays as a NEGATIVE reserve (arrears) that later quarters keep closing. Nothing is forgiven.
 const tg=Math.min(0,.75*s.res),need=Math.max(0,tg-proj); // arrears already on the books are retired over four quarters (a fiscal year), so one bad quarter does not force one enormous cut
 if(need>0&&cq>0){const c=Math.min(CUTCAP,need/(cq/4));for(const k in s.sp)s.sp[k]*=1-c;tot=tot0-c*cq;s.cutq=c;s.cutT+=c}
 s.rv=rv;s.tot=tot;s.res=proj+(tot0-tot)/4;
 stCredit(s,n,rv,fin);
 ec.led={rv,tot,res:s.res,cost:X.cost,adm:X.adm,fg:Object.keys(CATS).reduce((a,k)=>a+s.fg[k],0)};
 const m=R.m;
 s.why={u:`Target ${f1(R.ut2)}% = structural ${f1(R.ut)} (jobs demanded are ${f1(R.Dn*100)}% of baseline across ${ec.ind.length} industries; wage floor is ${f2(m)} of the median wage, hitting ${Math.round(R.lwE*100)}% low-wage jobs; regulation ${f1(s.reg)}/10)${Math.abs(4*(1-s.inv))>=.05?` ${sg(4*(1-s.inv))} from weak investment (index ${f2(s.inv)})`:""}${Math.abs(s.sh)>=.05?` ${sg(s.sh)} from disasters`:""}.`,
 w:`Pay grows ${f1(R.wg*400)}% a year against ${f1(n.inf)}% inflation, so real pay moves ${sg(s.rwg)}%. Tight labor (unemployment ${f1(s.u)}%), productivity, investment and schooling push it up.`,
 p:`Net migration ${sg(s.mig)}% a year (pay vs. nation ${sg((s.w/n.aw-1)*100)}%, joblessness gap ${sg(s.u-n.u)}, housing-cost gap ${sg(s.h-n.h)}); births less deaths add ${sg(ec.dm.nat)}% a year.`,
 h:`Prices run ${f1(n.inf)}% inflation, ${sg(R.mig*480)}% from migration, ${sg(-.0035*(n.mr-6.5)*400)}% from mortgage rates (${f1(n.mr)}%), ${sg((1-ec.hs.st)*400)}% from the supply of homes (stock index ${f2(ec.hs.st)}, vacancy ${f1(ec.hs.vac)}%), minus pay growth.`,
 pov:`Poverty ${f1(s.pov)}%: the bottom fifths’ real after-tax income after housing costs is ${sg(100*(.65*ec.hh[0].rd+.35*ec.hh[1].rd))}% against the start (jobs, wages, benefits, taxes, rents).`,
 b:`Revenue $${pdl(rv)} vs. spending $${pdl(tot)} per person; ${resTxt(s.res)}.${s.cutq?` Balanced-budget rule cut programs ${f1(s.cutq*100)}%.`:""}`}}
function agg(){const A=Object.values(G.S),P=A.reduce((a,s)=>a+s.pop,0),av=f=>A.reduce((a,s)=>a+f(s)*s.pop,0)/P,n=G.n;n.u=av(s=>s.u);n.h=av(s=>s.h);n.aw=av(s=>s.w);n.mood=av(s=>s.mood);n.tb=av(s=>rev(s)/y(s)*100)}
