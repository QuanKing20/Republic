"use strict";
const y=s=>s.w*480*(1-s.u/100),rev=s=>y(s)*(s.tx.inc/100*RF.inc+s.tx.sal/100*RF.sal+s.tx.corp/100*RF.corp*s.inv+s.tx.prop/100*RF.prop)+(s.px?s.px.rev:0),ev=s=>G&&G.ev?G.ev[s.id]:Math.max(3,Math.round(2+s.pop*1.3));
function mk(a){const[id,p,l]=a.split(":"),lean=+l,pop=+p,pb=rnd()*5,s={id,pop,lean,pb,lw:.12+rnd()*.18,beta:.7+rnd()*.7,risk:rnd(),w:56+rnd()*16+Math.max(0,lean)*.12,mw:[7.25,7.25,8,9.5,11,12,13][Math.floor(rnd()*7)],u:4,inv:1,h:4+rnd()*3,pov:9+pb,reg:5,mood:0,sh:0,cutT:0,cutq:0,du:0,rwg:0,mig:0,tx:{inc:4.5,sal:5.5,corp:6,prop:1.1},sp:{},mn:{},pend:[],laws:[],hist:[],why:{}};s.w0=s.w;const r=rev(s);for(const k in SH)s.sp[k]=r*SH[k];s.b={...s.sp};s.oth=r*.12;s.res=r*.1;return s}
function ap(s,p){if(p.t=="tax")s.tx[p.k]=Math.max(0,s.tx[p.k]+p.d);else if(p.t=="mw")s.mw=Math.max(0,s.mw+p.d);else if(p.t=="sp"){s.sp[p.k]=Math.max(0,s.sp[p.k]+p.d);if(p.means)s.mn[p.k]=1}else s.reg=cl(s.reg+p.d,0,10)}
function stepS(s,n){
 const X=s.laws&&s.laws.length?pol_pre(s):(s.px=null,ZX),E=k=>(s.sp[k]*(1+((s.agf||{})[k]||0))+(X.pe[k]||0))/s.b[k];
 const m=s.mw/(s.w*1000/2080*.8),bd=Math.max(0,m-.4),ut=3.8+14*s.lw*bd+.12*(s.reg-5),cyc=-.55*n.gap*s.beta,ut2=ut+cyc+4*(1-s.inv)+s.sh,u0=s.u;
 s.u=cl(u0+.35*(ut2-u0),2,16);s.du=s.u-u0;s.sh*=.7;
 const it=1-.012*(s.tx.corp-6)-.025*(s.reg-5)+.08*(E("inf")-1)+.1*(E("edu")-1)-.02*Math.max(0,n.r-4)-X.inv;
 s.inv+=.15*(cl(it,.6,1.3)-s.inv);
 const wg=.0035+.0012*(5-s.u)+.0012*(n.inf-2)+.0006*(E("edu")-1)+.03*(s.inv-1)+.006*s.lw*bd;
 s.w*=1+wg;s.rwg=wg*400-n.inf;
 const tb=rev(s)/y(s)*100,mig=.0025*(s.w/n.aw-1)-.0007*(s.u-n.u)-.0008*(s.h-n.h)-.00012*(tb-n.tb);
 s.pop*=1+mig+.0005;s.mig=mig*400;
 const h0=s.h,h1=pol_h(s,h0,(h0*(1+n.inf/400+1.2*mig+.0005*(s.reg-5)-.004*(E("hou")-1)-.0008*(n.r-4)-wg)+.002*(5-h0))*(1-X.hb),X);s.h=cl(h1,2,12);
 const wf=1+(E("wel")-1)*(s.mn.wel?1.5:1),pt=9+s.pb+1.2*(s.u-4)+.7*(s.h-5)-4.5*(wf-1)-3*bd;s.pov+=.2*(pt-s.pov);
 const cg=s.w/s.w0,tot=(Object.values(s.sp).reduce((a,b)=>a+b,0)+s.oth)*cg+X.cost+X.adm,rv=rev(s);s.rv=rv;s.tot=tot;s.res+=(rv-tot)/4;s.cutq=0;
 if(s.res<0){const c=Math.min(.25,-s.res/(tot/4));for(const k in s.sp)s.sp[k]*=1-c;s.cutq=c;s.cutT+=c;s.res=0}
 s.mood=cl(.5*s.mood+.5*(.5*(s.rwg-.5)-.6*s.du*4),-3,3);
 s.why={u:`Target ${f1(ut2)}% = structural ${f1(ut)} (wage floor is ${f2(m)} of the median wage, hitting ${Math.round(s.lw*100)}% low-wage jobs; regulation ${f1(s.reg)}/10) ${sg(cyc)} from the national cycle (sensitivity ${f2(s.beta)}) ${sg(4*(1-s.inv))} from weak investment (index ${f2(s.inv)}) ${sg(s.sh)} from disasters.`,
 w:`Pay grows ${f1(wg*400)}% a year against ${f1(n.inf)}% inflation, so real pay moves ${sg(s.rwg)}%. Tight labor (unemployment ${f1(s.u)}%), investment and schooling push it up.`,
 p:`Net migration ${sg(s.mig)}% a year: pay vs. nation ${sg((s.w/n.aw-1)*100)}%, joblessness gap ${sg(s.u-n.u)}, housing-cost gap ${sg(s.h-n.h)}, tax-burden gap ${sg(tb-n.tb)}.`,
 h:`Prices run ${f1(n.inf)}% inflation plus ${sg(mig*480)}% from migration, ${sg(.0005*(s.reg-5)*400)}% from regulation, ${sg(-.004*(s.sp.hou/s.b.hou-1)*400)}% from housing aid, minus pay growth.`,
 pov:`Poverty ${f1(s.pov)}% heads toward ${f1(pt)}%: jobs ${sg(1.2*(s.u-4))}, housing costs ${sg(.7*(s.h-5))}, welfare ${sg(-4.5*(wf-1))}, wage floor ${sg(-3*bd)}.`,
 b:`Revenue $${Math.round(rv)} vs. spending $${Math.round(tot)} per person; reserve $${Math.round(s.res)}.${s.cutq?` Balanced-budget rule cut programs ${f1(s.cutq*100)}%.`:""}`}}
function agg(){const A=Object.values(G.S),P=A.reduce((a,s)=>a+s.pop,0),av=f=>A.reduce((a,s)=>a+f(s)*s.pop,0)/P,n=G.n;n.u=av(s=>s.u);n.h=av(s=>s.h);n.aw=av(s=>s.w);n.mood=av(s=>s.mood);n.tb=av(s=>rev(s)/y(s)*100)}
