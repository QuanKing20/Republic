"use strict";
// ============================================================================================================
// Milestone 8: the state economy as interconnected representative cohorts (no individual agents).
//   demography -> housing -> 9 industries -> labor market -> wages/investment -> 5 household income cohorts -> poverty/hardship
// REAL BASELINE (rounded approximations of U.S. data, used only as starting conditions): sector employment shares, age
//   structure 22/61/17, income-fifth shares, unemployment 4%, birth/death rates, house price-to-income ~5, 2% inflation goal,
//   federal revenue ~16% of GDP, income base y ~ wages per person (GDP per person is taken as 2.6 x y).
// SIMULATION ASSUMPTIONS (fictional behavior, tuned for plausibility not forecasting): every elasticity below, tax incidence
//   weights, shock frequencies and political reactions. They are documented in DEVELOPMENT.md ("Economic model assumptions").
// ============================================================================================================
const EL={m:1}; // behavioral-response multiplier: 1 = central estimate; the bill analyser also runs 0.6 and 1.5 for an uncertainty range
// id, name, employment share, relative wage, margin %, cyclical beta, rate sensitivity, low-wage share, regulation sensitivity,
// export exposure, import competition, consumer-facing share, public-money dependence, imported-input share
const IND=[["agr","Agriculture & energy",.035,1.0,9,.9,.3,.20,.7,.8,.1,.1,.02,.05],["mfg","Manufacturing",.085,1.15,7,1.3,.6,.10,.8,.5,.7,.1,.05,.25],["con","Construction",.06,1.05,6,1.6,1.6,.12,1.0,0,.2,.1,.25,.20],
 ["trd","Trade & logistics",.185,.85,4,1.0,.5,.35,.5,.15,.1,.7,.03,.15],["fin","Finance & real estate",.06,1.5,14,1.0,1.2,.02,.9,.05,0,.3,.01,0],["pro","Professional & tech",.14,1.35,12,.9,.5,.04,.5,.25,.1,.1,.08,.05],
 ["hed","Health & education",.23,.95,5,.3,.2,.18,.6,0,0,.3,.55,.05],["hos","Hospitality & services",.13,.62,5,1.4,.5,.55,.4,.05,0,.9,.01,.05],["gov","Government",.075,1.0,0,0,0,.05,0,0,0,0,1,0]];
const SECT=Object.fromEntries(IND.map((r,i)=>[r[0],i]));
const MIXT={agr:"TX ND WY AK OK LA WV NM MT NE KS SD IA ID AR MS KY",mfg:"OH MI IN WI IA KY AL TN SC NC MS AR KS",fin:"NY CT NJ MA DE NC IL",pro:"CA WA MA VA CO UT MD OR NY TX",hos:"NV FL HI VT ME",gov:"AK NM MD VA WV MS HI WY",con:"AZ FL NV TX UT ID CO NC"},MIXF={agr:2.6,mfg:1.5,fin:1.8,pro:1.5,hos:1.8,gov:1.35,con:1.3};
// household cohorts (income fifths): income share, labor/capital income shares, exposure of earnings to joblessness, saving rate, debt/income, housing share of income, who pays which tax, who gets which transfer
const QS={lsh:[.07,.13,.17,.24,.39],ksh:[.01,.03,.06,.15,.75],le:[2.4,1.7,1.2,.9,.4],sv:[-.02,.02,.05,.10,.22],db:[.9,.95,1.0,1.1,.85],hb:[.42,.34,.28,.23,.15],
 wInc:[0,.02,.08,.22,.68],wSal:[.10,.15,.19,.24,.32],wProp:[.04,.10,.18,.28,.40],wCorp:[.01,.03,.08,.20,.68],wPay:[.05,.12,.19,.26,.38],tSS:[.10,.22,.28,.24,.16],tWel:[.50,.30,.12,.06,.02]};
const FB={inc:.96,pay:.92,corp:.21,exc:.6,prop:.5}; // federal tax bases per unit of income base y (see FED_RATE0 for the rates)
const FED_RATE0={inc:21.9,pay:16.7,corp:19.8,exc:2.6,prop:0};
const QN=["Lowest fifth","Second fifth","Middle fifth","Fourth fifth","Top fifth"],AGE0=[.22,.61,.17],PAR_W=.7395,PAR_O=.17,U0=4.0,H0=5,SIGP=.8;
const hsh=s=>(s.id.charCodeAt(0)*31+s.id.charCodeAt(1)*17)%100/100;
function PhiInv(p){p=cl(p,1e-6,1-1e-6);let lo=-6,hi=6;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m}return(lo+hi)/2}
function ecInit(s){const raw=IND.map((r,i)=>{let e=r[2];if(MIXT[r[0]]&&MIXT[r[0]].split(" ").includes(s.id))e*=MIXF[r[0]];return e*(1+.3*(((hsh(s)*(i+3)*7.13)%1)-.5))}),T=raw.reduce((a,b)=>a+b,0);
 const ind=IND.map((r,i)=>({k:r[0],e:raw[i]/T,eh:raw[i]/T,d:1,m:r[4],f:100,bk:1.2,fm:1.6,inv:1,db:.35,sh:raw[i]/T}));
 s.lw=ind.reduce((a,x,i)=>a+x.eh*IND[i][7],0);s.gcs=ind.reduce((a,x,i)=>a+x.eh*IND[i][12],0)*.55+.02;
 s.ec={ind,hh:QS.lsh.map((_,c)=>({sv:QS.sv[c],db:QS.db[c],Yb:0,rd:0,hd:0,disp:0,tax:0,cons:0,inc:0})),
  dm:{yo:AGE0[0],wk:AGE0[1],ol:AGE0[2],edu:.34+.08*hsh(s),br:12,nat:0,mig:0,imm:.0006},hs:{st:1,vac:6.5,rt:1,bd:1.1,gp:0,mom:0,pti:0},
  z0:PhiInv(cl(s.pov/100,.02,.4)),pov0:s.pov,w0:s.w,u0:s.u,h0:s.h,prod:1,cpi:1,cons:1,C0:0,hard:0,dsr:0,sav:0,ssPc:0,fedPc:0,sm:{},led:{},R:{}};
 s.ec.edu0=s.ec.dm.edu;s.ls=.48;s.cf=1;s.fg={};s.fg0={};const R={edu:.25,hlt:.9,inf:.5,wel:.7,hou:1.0};for(const k in CATS){s.fg0[k]=s.sp[k]*R[k];s.fg[k]=s.fg0[k]}
 s.ftx={...FED_RATE0};s.fx={cost:0,adm:0,rev:0};s.cmw=0;{const sp0=Object.values(s.sp).reduce((a,b)=>a+b,0);s.oth=Math.max(.02*rev(s),.985*rev(s)-sp0);s.spb0=sp0+s.oth}return s.ec}
// default national context for projections and tests: a neutral economy
// Transmission of the national output gap into industry demand. Calibrated by impulse response (tools/sim-macro-irf.js, docs/research/sim-fiscal-fed-review.md section 8): a 4-point negative gap must raise unemployment by about 1.5 points at the peak and take real GDP about as far below its path as the gap says (Okun's law, roughly 0.5 points of unemployment per point of output gap). The earlier value 2.2 produced 0.4 and 0.6.
const OKUNK=6;
// Labor productivity compounds without a ceiling in the real record (BLS: nonfarm business output per hour grew about 2.1% a year from 1948 to 2024, roughly 7.5-fold in 76 years). A hard cap of 3 froze productivity after about 70
// game years while wages and prices kept compounding, which pushed unemployment, borrowing costs and debt steadily upward in long worlds. The bound below only guards the arithmetic.
const PROD_MAX=60;
const NATD=()=>({gap:0,inf:2.5,r:3.8,u:4,h:5,tb:6.6,aw:65,mr:6.5,cr:1,tf:0,rt:.6,ex:1,pr:0,sk:0,tp:.5});
// ------------------------------------------------------------------------------------------------------------
function ecStep(s,n,X,E){const ec=s.ec,dm=ec.dm,hs=ec.hs,Em=EL.m,q=.25,N={...NATD(),...n},cw=X.cw||s.cmw||0,sdn=G&&G.ex&&G.ex.sd,sdF=sdn&&sdn.l=="F",sdS=sdn&&sdn.l=="S"&&G.home==s.id,R={};
 // ---- 1. demography: births, deaths, ageing and migration move people between three age groups
 const afford=cl(1-.05*(s.h-H0)+.02*(E("wel")-1),.8,1.1),br=dm.br*afford/1000*q,dY=.0006*q,dW=.004*q*(1-.08*(E("hlt")-1)),dO=.05*q*(1-.12*(E("hlt")-1));
 const tb=rev(s)/y(s)*100,mig=cl(.0025*(s.w/N.aw-1)-.0007*(s.u-N.u)-.0008*(s.h-N.h)-.00012*(tb-N.tb)*Em+dm.imm*(1+(N.im||0)/100),-.004,.006);
 const yo0=dm.yo,wk0=dm.wk,ol0=dm.ol,fYW=yo0*q/18,fWO=wk0*q/47;
 const yo1=yo0+br-fYW-yo0*dY+.12*mig,wk1=wk0+fYW-fWO-wk0*dW+.88*mig,ol1=ol0+fWO-ol0*dO,tt=yo1+wk1+ol1,gr=tt-1;
 s.pop*=tt;dm.yo=yo1/tt;dm.wk=wk1/tt;dm.ol=ol1/tt;dm.nat=(br-yo0*dY-wk0*dW-ol0*dO)*400;dm.mig=mig*400;s.mig=mig*400;
 dm.edu=cl(dm.edu+.0004*(E("edu")-1)+.0001*(ec.prod-1),.2,.8);
 s.ls=cl(dm.wk*(PAR_W+.12*(dm.edu-ec.edu0)-.002*(s.reg-5))+dm.ol*PAR_O,.35,.6);
 // ---- 2. housing: building responds to prices, mortgage rates, credit, land-use rules and construction capacity
 const con=ec.ind[SECT.con],lu=cl(.05*(s.reg-5)+(X.lu||0),-.3,.5);
 const bt=1.1*(1+.45*(s.h-H0)/H0-.5*(N.mr-6.5)/3-.9*lu*Em+.5*(N.cr-1)+.3*(cl(E("hou"),.5,2)-1)+.25*(cl(con.d,.6,1.3)-1)-(sdF||sdS?.15:0)+(X.hb||0)*.8-.09*(hs.vac-6.5));
 hs.bd=cl(hs.bd+.3*(bt-hs.bd),.2,3.5);hs.st=cl(hs.st*(1+hs.bd/400-.0016-.0005*Math.max(0,hs.vac-6.5)-gr-.0006),.85,1.2);hs.vac=cl(6.5+60*(hs.st-1),2,14);
 hs.rt=cl(hs.rt*(1+.009*(6.5-hs.vac)/6.5*Em-.001*(E("hou")-1)),.7,1.6);
 // ---- 3. industries: demand for labor, margins, investment, firm formation and bankruptcy
 const stress=cl(Math.max(0,N.mr-6.5)/3+Math.max(0,ec.dsr-.2),0,2),dgap=N.gap/100,Cdev=(ec.consR||ec.cons)/(s.ls/.48)-1,T=N.tf/100,tcorp=(s.tx.corp-6)/100+(s.ftx.corp-FED_RATE0.corp)/100*.45;
 const ulc=(s.w/ec.w0)/(ec.prod*ec.cpi),spend=(Object.values(s.sp).reduce((a,b)=>a+b,0)+s.oth)/s.spb0*(s.w/ec.w0)/(ec.cpi*ec.prod);let Dem=0,Ehi=0,INV=0;
 for(let i=0;i<ec.ind.length;i++){const z=ec.ind[i],r=IND[i],wi=s.w*r[3],mwr=(s.mw)/(wi*1000/2080*.8),mwp=r[7]*Math.max(0,mwr-.4)*Em,k=r[0];
  let dT=1+r[5]*dgap*OKUNK+r[11]*Cdev*.5-mwp-r[6]*.07*stress*(k=="fin"?-.3:1)-r[6]*.4*Math.max(0,1-N.cr)-1.6*(ulc-1)+2*(1-(ec.Dn||1))-r[9]*.5*T*N.rt-r[11]*.2*T+r[10]*.35*T;
  if(k=="gov")dT=1+.9*(spend-1)-(sdS?.3:0)-(sdF?.3:0);
  if(k=="hed")dT=1+.18*(E("hlt")-1)+.1*(E("edu")-1)+r[5]*dgap*.8+.4*(spend-1);
  if(k=="con")dT=Math.max(.4,dT+.8*(hs.bd/1.1-1)+.5*(E("inf")-1));
  if(sdF&&r[12]>.04&&k!="gov")dT-=.1*r[12]/.25;
  z.d=cl(z.d+.3*(dT-z.d),.05,k=="con"?1.5:1.8);
  const cost=-.35*r[8]*(s.reg-5)*Em-20*tcorp*(z.m/6)*Em-r[6]*.3*(N.mr-6.5)*z.db*Em-6*mwp-cw*r[12]*.8+4.5*(z.d-1)-30*T*r[13]-8*T*r[9]*N.rt+4*r[10]*T-14*(ulc-1)-.45*(s.en?s.en.ix:0)*(EIK[k]||0)+1.2*(E("inf")-1)*(k=="trd"||k=="mfg"?1:.3);
  if(k!="gov"){z.m+=.35*(r[4]+cost-z.m)}
  const gm=k=="gov"?r[4]:z.m;z.inv=cl(z.inv+.2*(1+.05*(gm-r[4])-.1*Math.max(0,N.mr-7)+.25*(N.cr-1)-z.inv),.5,1.5);
  z.fm=cl(1.2+.15*(gm-r[4])-.06*Math.max(0,s.reg-5)*r[8]-.25*stress,.2,4);z.bk=cl(1.2+.35*Math.max(0,r[4]-gm)+.2*stress+2.5*Math.max(0,1-z.d),.1,15);
  z.f=cl(z.f*(1+(z.fm-z.bk)/400),30,200);z.db=cl(z.db+(z.bk>3?-.004:.002),.1,.9);
  z.e=z.eh*rPower(z.f/100,.35)*rPower(z.d,.6);Dem+=z.e;Ehi+=z.eh;INV+=z.inv*z.eh}
 let tot=0;ec.ind.forEach(z=>tot+=z.e);ec.ind.forEach(z=>z.sh=z.e/tot);const Dn=ec.Dn=Dem/Ehi,ig=INV/Ehi;
 // ---- 4. labor market: jobs against workers decide unemployment; pay follows tightness and productivity; investment follows margins
 const m=s.mw/(s.w*1000/2080*.8),bd=Math.max(0,m-.4),lwE=ec.ind.reduce((a,z,i)=>a+z.sh*IND[i][7],0),mwE=Math.max(0,bd);
 const utn=3.8+14*lwE*mwE*Em+.12*(s.reg-5)+2.5*Math.max(0,1-N.cr)+N.sk*.6,ut=utn+(Dn<1?55:22)*(1-Dn),ut2b=ut+4*(1-s.inv)+s.sh,ut2=ut2b+(s.ucs?s.ucs[Math.min(s.uq||0,s.ucs.length-1)]:s.ucn&&s.uc==null?(s.uc=s.u-ut2b):s.uc||0),u0=s.u;if(s.ucs)s.uq=(s.uq||0)+1;/* a state that opens on its real unemployment keeps it while nothing changes: s.ucs holds, for each of the first quarters, the gap between the real rate and the model's own target (settleStart in economy.js); older saves have none */s.u=cl(u0+.35*(ut2-u0),2.2,16);s.du=s.u-u0;s.sh*=.7;
 const it=1-.012*(s.tx.corp-6)*Em-.025*(s.reg-5)*Em+.08*(E("inf")-1)+.1*(E("edu")-1)-.02*Math.max(0,N.r-4)-X.inv+.1*(ig-1)+.1*(N.cr-1)-.012*Math.max(0,N.tp-.5)*2;s.inv=cl(s.inv+.15*(cl(it,.6,1.3)-s.inv),.6,1.25);
 const ppq=.0030+.0009*(E("edu")-1)+.0007*(E("inf")-1)+.002*(s.inv-1)+.0006*(N.pr||0);ec.prod=cl(ec.prod*(1+ppq),.8,PROD_MAX);
 const wg=N.inf/400+ppq+.0012*(utn+.3-s.u)-.04*(ulc-1)+.0006*(E("edu")-1)+.006*lwE*mwE+cw*s.gcs*s.lw*.48*2080/(s.w*1000)*.25;
 s.w*=1+wg;s.rwg=wg*400-N.inf;
 // ---- 5. house prices (price-to-income ratio s.h) respond to inflation, migration, supply, rents, mortgage rates and housing-barrier laws
 const rwq=ec.rwq=(ec.rwq||0)*.7+.3*(wg-N.inf/400),h0=s.h,gp=N.inf/400+.85*rwq+1.2*mig-.004*(E("hou")-1)*Em-.0035*(N.mr-6.5)*Em+.01*(1-hs.st)*4*Em+.0012*(hs.rt-1)*4+.0006*(s.reg-5)+.5*hs.mom;
 hs.mom=.6*hs.mom+.1*(gp-N.inf/400);hs.gp=gp*400;
 X.wg=wg;s.h=cl(pol_h(s,h0,(h0*(1+gp-wg)+.002*(H0-h0))*(1-X.hb),X),2,12);hs.pti=.8*s.h*(N.mr/100)*1.45;
 // ---- 6. households by income fifth: earnings, capital income, transfers, taxes, consumption, saving, debt, hardship
 const L=y(s),K=.5*y(s)*(.6+.4*s.inv)*(1+.6*(ig-1)),cpi=ec.cpi*=1+N.inf/400,hh=ec.hh,ssPc=ec.ssPc=dm.ol*24000*(s.w/ec.w0),welPc=.4*(s.sp.wel+s.fg.wel)*(1+.35*(E("wel")-1)),F=s.ftx;
 const incR=s.tx.inc/100*RF.inc*eIn(s),salR=s.tx.sal/100*RF.sal*(s.cf||1)*eSa(s),propR=s.tx.prop/100*RF.prop,corpR=s.tx.corp/100*RF.corp*s.inv*eCo(s),irh=.55*N.mr+.45*(N.r+7),hci=(.5*(s.h/ec.h0)+.5*hs.rt)*(1+.2*(N.mr-6.5)/6.5);
 let Ytot=0,Ctot=0,Stot=0,Dsr=0,Hard=0,fedPc=0;const ft={inc:0,pay:0,corp:0,exc:0};
 for(let c=0;c<5;c++){const z=hh[c],em=1-QS.le[c]*(s.u-ec.u0)/(100-ec.u0)*Em;
  const lab=5*L*QS.lsh[c]*em*(1+(c<2?.9*bd*.12:0)),cap=5*K*QS.ksh[c],trn=5*(QS.tSS[c]*ssPc+QS.tWel[c]*welPc)+5*(X.cp||0)*(c==0?.6:c==1?.4:0)+(X.co||0),gross=lab+cap+trn;
  const sT=5*y(s)*(QS.wInc[c]*incR+QS.wSal[c]*salR+QS.wProp[c]*propR+QS.wCorp[c]*corpR)+5*((X.ri||[])[c]||0),fT=5*((X.fri||[])[c]||0)+5*y(s)*(QS.wInc[c]*FB.inc*F.inc/100+QS.wPay[c]*FB.pay*F.pay/100+QS.wCorp[c]*FB.corp*F.corp/100*s.inv+QS.wSal[c]*FB.exc*F.exc/100+QS.wProp[c]*FB.prop*F.prop/100);
  ft.inc+=.2*5*y(s)*QS.wInc[c]*FB.inc*F.inc/100;ft.pay+=.2*5*y(s)*QS.wPay[c]*FB.pay*F.pay/100;ft.corp+=.2*5*y(s)*QS.wCorp[c]*FB.corp*F.corp/100*s.inv;ft.exc+=.2*5*y(s)*(QS.wSal[c]*FB.exc*F.exc/100+QS.wProp[c]*FB.prop*F.prop/100);
  const disp=gross-sT-fT,svr=cl(QS.sv[c]+.012*(N.r-3.8)-.05*(1-ec.cons),-.1,.4),cons=disp*(1-svr);if(!z.Yb)z.Yb=disp;
  z.rd=Math.log(Math.max(1,disp)/(z.Yb*cpi))-QS.hb[c]*(hci-1)-.5*Math.log(ec.prod);const bo=QS.hb[c]*(ec.h0/H0)*hci*Math.exp(-z.rd*.5),dsr=z.db*irh/100,hard=1/(1+Math.exp(-((bo+dsr-.6)/.07)));
  z.inc=gross;z.disp=disp;z.tax=sT+fT;z.cons=cons;z.hd=hard;z.dsr=dsr;z.svr=svr;z.bo=bo;z.db=cl(z.db+(hard>.25?.004:-.002),.3,1.8);
  Ytot+=disp*.2;Ctot+=cons*.2;Stot+=(disp-cons)*.2;Dsr+=dsr*.2;Hard+=hard*.2;fedPc+=fT*.2}
 if(!ec.C0)ec.C0=Ctot;ec.cons=cl(Ctot/ec.C0/cpi,.6,1.4);ec.consR=cl(Ctot/ec.C0/cpi/ec.prod,.4,1.6);s.cf=cl(.55+.45*ec.cons,.7,1.3);ec.hard=Hard;ec.dsr=Dsr;ec.sav=Stot/Math.max(1,Ytot);ec.disp=Ytot;ec.fedPc=fedPc;ec.ft=ft;
 s.pov=cl(100*Phi(ec.z0-(.65*hh[0].rd+.35*hh[1].rd)/SIGP),1.5,40);
 s.mood=cl(.5*s.mood+.5*(.5*(s.rwg-.5)-.6*s.du*4),-3,3);
 s.hd=Hard*100;ec.gdp=y(s)*2.6*s.pop/1000;Object.assign(R,{ut,ut2,Dn,wg,mig,gp,stress,bd,m,lwE,gr,ig,tb,hci,irh});ec.R=R;return R}

// A consistent opening baseline: before the first quarter every state has real household incomes, taxes, GDP and hardship (computed on a copy so the live state is not advanced).
function econBase(s){const c=JSON.parse(JSON.stringify(s));stepS(c,{...NATD(),u:s.u,h:s.h,aw:s.w});const e=s.ec,d=c.ec;e.hh=d.hh;e.gdp=d.gdp;e.ft=d.ft;e.hard=d.hard;e.dsr=d.dsr;e.sav=d.sav;e.disp=d.disp;e.fedPc=d.fedPc;s.hd=c.hd;s.rv=c.rv;s.tot=c.tot;s.why=c.why;e.led=d.led;e.R=d.R;return s}
