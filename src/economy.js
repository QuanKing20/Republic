"use strict";
const CUTCAP=.25,resTxt=r=>r<0?`arrears of $${-Math.round(r)}`:`reserve $${Math.round(r)}`,y=s=>s.w*1000*(s.ls||.48)*(1-s.u/100),// base erosion (avoidance, relocation, cross-border shopping, profit shifting) makes very high rates raise less than their face value: a Laffer curve
base=(r,k,x)=>Math.max(.3,1-k*Math.max(0,r-x)**1.25),eIn=s=>base(s.tx.inc,.02,6),eSa=s=>base(s.tx.sal,.025,5),eCo=s=>base(s.tx.corp,.03,7),
rev=s=>y(s)*(s.tx.inc/100*RF.inc*eIn(s)+s.tx.sal/100*RF.sal*(s.cf||1)*eSa(s)+s.tx.corp/100*RF.corp*s.inv*eCo(s)+s.tx.prop/100*RF.prop)+(s.px?s.px.rev:0),ev=s=>G&&G.ev?G.ev[s.id]:Math.max(3,Math.round(2+s.pop*1.3));
function mk(a){const[id,p,l]=a.split(":"),lean=+l,pop=+p,pb=rnd()*5,s={id,pop,lean,pb,lw:.12+rnd()*.18,beta:.7+rnd()*.7,risk:rnd(),w:56+rnd()*16+Math.max(0,lean)*.12,mw:[7.25,7.25,8,9.5,11,12,13][Math.floor(rnd()*7)],u:4,inv:1,h:4+rnd()*3,pov:9+pb,reg:5,mood:0,sh:0,cutT:0,cutq:0,du:0,rwg:0,mig:0,tx:{inc:4.5,sal:5.5,corp:6,prop:1.1},sp:{},mn:{},pend:[],laws:[],hist:[],why:{}};s.w0=s.w;const r=rev(s);for(const k in SH)s.sp[k]=r*SH[k];s.b={...s.sp};s.oth=r*.12;s.res=r*.1;ecInit(s);return s}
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
  tot0=(Object.values(s.sp).reduce((a,b)=>a+b,0)+s.oth)*cg+X.cost+X.adm+(s.jx?s.jx.dc:0)+(s.en?s.en.dc:0)+s.sp.hlt*hk,proj=s.res+(rv-tot0)/4;let tot=tot0;s.cutq=0;
 // balanced-budget rule (NASBO: nearly every state must close a projected gap in-year, by reserves first and then cuts): the cut is decided before the quarter's bills are paid, so its savings are booked in the same quarter. It is capped (agencies cannot shed more than a quarter of programmes at once), and what the cap leaves uncovered stays as a NEGATIVE reserve (arrears) that later quarters keep closing. Nothing is forgiven.
 const tg=Math.min(0,.75*s.res),need=Math.max(0,tg-proj); // arrears already on the books are retired over four quarters (a fiscal year), so one bad quarter does not force one enormous cut
 if(need>0&&cq>0){const c=Math.min(CUTCAP,need/(cq/4));for(const k in s.sp)s.sp[k]*=1-c;tot=tot0-c*cq;s.cutq=c;s.cutT+=c}
 s.rv=rv;s.tot=tot;s.res=proj+(tot0-tot)/4;
 ec.led={rv,tot,res:s.res,cost:X.cost,adm:X.adm,fg:Object.keys(CATS).reduce((a,k)=>a+s.fg[k],0)};
 const m=R.m;
 s.why={u:`Target ${f1(R.ut2)}% = structural ${f1(R.ut)} (jobs demanded are ${f1(R.Dn*100)}% of baseline across ${ec.ind.length} industries; wage floor is ${f2(m)} of the median wage, hitting ${Math.round(R.lwE*100)}% low-wage jobs; regulation ${f1(s.reg)}/10) ${sg(4*(1-s.inv))} from weak investment (index ${f2(s.inv)}) ${sg(s.sh)} from disasters.`,
 w:`Pay grows ${f1(R.wg*400)}% a year against ${f1(n.inf)}% inflation, so real pay moves ${sg(s.rwg)}%. Tight labor (unemployment ${f1(s.u)}%), productivity, investment and schooling push it up.`,
 p:`Net migration ${sg(s.mig)}% a year (pay vs. nation ${sg((s.w/n.aw-1)*100)}%, joblessness gap ${sg(s.u-n.u)}, housing-cost gap ${sg(s.h-n.h)}); births less deaths add ${sg(ec.dm.nat)}% a year.`,
 h:`Prices run ${f1(n.inf)}% inflation, ${sg(R.mig*480)}% from migration, ${sg(-.0035*(n.mr-6.5)*400)}% from mortgage rates (${f1(n.mr)}%), ${sg((1-ec.hs.st)*400)}% from the supply of homes (stock index ${f2(ec.hs.st)}, vacancy ${f1(ec.hs.vac)}%), minus pay growth.`,
 pov:`Poverty ${f1(s.pov)}%: the bottom fifths’ real after-tax income after housing costs is ${sg(100*(.65*ec.hh[0].rd+.35*ec.hh[1].rd))}% against the start (jobs, wages, benefits, taxes, rents).`,
 b:`Revenue $${Math.round(rv)} vs. spending $${Math.round(tot)} per person; ${resTxt(s.res)}.${s.cutq?` Balanced-budget rule cut programs ${f1(s.cutq*100)}%.`:""}`}}
function agg(){const A=Object.values(G.S),P=A.reduce((a,s)=>a+s.pop,0),av=f=>A.reduce((a,s)=>a+f(s)*s.pop,0)/P,n=G.n;n.u=av(s=>s.u);n.h=av(s=>s.h);n.aw=av(s=>s.w);n.mood=av(s=>s.mood);n.tb=av(s=>rev(s)/y(s)*100)}
