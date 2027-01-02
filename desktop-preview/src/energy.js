"use strict";
// ============================================================================================================
// Milestone 14, phase 2: ELECTRICITY AND THE ENVIRONMENT. One grid per state (s.en); loaded after justice.js. stepS calls enPre/enStep every
// quarter (physics and money, deterministic, safe on proj() clones); enTick (story.js, on the story random stream) runs the slow institutions:
// fuel markets, projects, retirements, rate cases, regulators, climate.
//   demand (households + industry, price-elastic) -> reserve margin (firm capacity vs weather-driven peak) -> dispatch (must-run nuclear, hydro,
//   wind, solar; coal vs gas by fuel and carbon cost; imports; curtailment when renewables outrun the grid) -> emissions and local pollution ->
//   cost of service (fuel, fixed costs, capital on the rate base, wires) -> rates set by a regulator through rate cases (fuel moves at once, the
//   rest lags) -> household bills and industrial margins -> outages, health costs, investment.
//   New plants are PROJECTS (permit -> build -> run) with delays, opposition, lawsuits, cost overruns and a trained-workforce constraint; policies
//   (subsidies, carbon price, portfolio standards, retirement rules, permit reform, grid money, efficiency, environmental rules, rate caps) change
//   incentives, never capacity directly. Federal items act on every state through s.enF, state items through the state's own px.en.
// REAL BASELINE (rounded U.S. approximations, starting conditions only): ~12 MWh per person a year, generation mix by state, ~12 cents/kWh, ~0.4 t
//   CO2/MWh, peak about 1.55x average load, reserve margin about 20%, coal retiring faster than it is replaced, new gas and solar the cheapest build.
// SIMULATION ASSUMPTIONS (documented in DEVELOPMENT.md): costs per kW and build times are rounded; fuel prices follow a seeded mean-reverting walk;
//   one dominant regulated utility per state; opposition and lawsuits are probabilistic; health damage uses a simple per-TWh coefficient.
// ============================================================================================================
const ENS=["coal","gas","nuc","win","sol","hyd"],ENN={coal:"Coal",gas:"Natural gas",nuc:"Nuclear",win:"Wind",sol:"Solar",hyd:"Hydro"},ENPN={coal:"Coal Station",gas:"Gas Plant",nuc:"Nuclear Station",win:"Wind Farm",sol:"Solar Farm",hyd:"Hydro Project"},ENC={coal:"#7d756a",gas:"#d99a4a",nuc:"#9a7ad9",win:"#6ab6c9",sol:"#e6c64e",hyd:"#5a86c9"},
 // cf: max capacity factor in service; fm: share counted as firm at the peak; fo: fixed O&M $/kW-yr; vo: other variable $/MWh; co: t CO2/MWh; po: local pollution weight;
 // bc: build cost $/kW; by/py: build and permit years; jb: operating jobs per GW; pl: community opposition to a new plant
 ENP={coal:{cf:.8,fm:.9,fo:45,vo:5,co:.95,po:1,bc:3800,by:4,py:2,jb:280,pl:.55},gas:{cf:.9,fm:.92,fo:15,vo:3,co:.4,po:.12,bc:1100,by:2.5,py:1,jb:45,pl:.3},
  nuc:{cf:.92,fm:.95,fo:130,vo:2,co:0,po:0,bc:8500,by:7,py:4,jb:650,pl:.35},win:{cf:.35,fm:.15,fo:28,vo:0,co:0,po:0,bc:1600,by:1.5,py:1.5,jb:45,pl:.22},
  sol:{cf:.24,fm:.3,fo:20,vo:0,co:0,po:0,bc:1300,by:1,py:1,jb:80,pl:.12},hyd:{cf:.42,fm:.55,fo:35,vo:1,co:0,po:0,bc:0,by:5,py:5,jb:60,pl:.4}},
 ENI={coal:.95,gas:.4},CRF=.09;
// generation mix by state [coal, gas, nuclear, wind, solar, hydro]: each state's share of its 2024 utility-scale net generation from these six sources
// (EIA electric power operational data, all sectors, https://www.eia.gov/electricity/state/), renormalised to one. Biomass, petroleum and other sources are
// left out, so a state such as Vermont (wood, small hydro imports aside) is shown by its hydro, wind and solar. Hawaii burns mostly oil (about 84%): the game has no oil
// plants, so its oil share is carried by the gas slot, the nearest dispatchable thermal fuel. See docs/research/state-energy-mix.md.
const EMIX={AK:[0.131,0.547,0,0.021,0.001,0.299],AL:[0.15,0.463,0.319,0,0.009,0.06],AR:[0.258,0.408,0.244,0,0.038,0.052],AZ:[0.085,0.475,0.279,0.022,0.093,0.046],CA:[0.001,0.436,0.092,0.079,0.244,0.148],CO:[0.281,0.306,0,0.3,0.084,0.028],CT:[0,0.595,0.386,0,0.011,0.008],DE:[0.032,0.931,0,0.001,0.037,0],FL:[0.03,0.786,0.112,0,0.072,0.001],GA:[0.132,0.422,0.356,0,0.068,0.022],HI:[0,0.84,0,0.072,0.077,0.011],IA:[0.206,0.139,0,0.631,0.009,0.015],ID:[0,0.323,0,0.155,0.052,0.47],IL:[0.146,0.163,0.538,0.135,0.017,0],IN:[0.43,0.423,0,0.11,0.033,0.004],KS:[0.227,0.092,0.16,0.518,0.002,0],KY:[0.674,0.26,0,0,0.004,0.062],LA:[0.039,0.786,0.153,0,0.013,0.009],MD:[0.071,0.403,0.426,0.016,0.03,0.054],ME:[0.002,0.505,0,0.193,0.075,0.225],MA:[0,0.836,0,0.009,0.11,0.045],MI:[0.213,0.462,0.218,0.082,0.015,0.01],MN:[0.2,0.278,0.207,0.259,0.04,0.015],MO:[0.584,0.137,0.158,0.102,0.003,0.015],MS:[0.044,0.789,0.14,0.005,0.022,0],MT:[0.374,0.038,0,0.222,0.014,0.352],NC:[0.128,0.417,0.326,0.004,0.089,0.036],ND:[0.546,0.058,0,0.348,0,0.049],NE:[0.441,0.037,0.164,0.321,0.005,0.032],NH:[0.014,0.273,0.598,0.027,0,0.087],NJ:[0,0.503,0.47,0,0.027,0],NM:[0.213,0.294,0,0.382,0.108,0.004],NV:[0.056,0.599,0,0.008,0.299,0.039],NY:[0,0.493,0.214,0.048,0.025,0.221],OH:[0.214,0.606,0.128,0.02,0.028,0.003],OK:[0.065,0.509,0,0.405,0.003,0.017],OR:[0,0.393,0,0.15,0.032,0.425],PA:[0.054,0.601,0.315,0.014,0.005,0.011],RI:[0,0.918,0,0.019,0.063,0],SC:[0.171,0.231,0.544,0,0.03,0.024],SD:[0.075,0.109,0,0.579,0.016,0.221],TN:[0.229,0.217,0.423,0,0.015,0.117],TX:[0.116,0.521,0.069,0.221,0.072,0.001],UT:[0.464,0.338,0,0.022,0.154,0.022],VA:[0.02,0.609,0.289,0,0.07,0.013],VT:[0,0.001,0,0.191,0.117,0.691],WA:[0.028,0.179,0.099,0.088,0.004,0.602],WI:[0.324,0.409,0.158,0.031,0.045,0.032],WV:[0.855,0.075,0,0.04,0.004,0.027],WY:[0.606,0.135,0,0.224,0.011,0.025]},
 // average price of electricity to all customers in 2024, cents per kilowatthour (EIA state electricity profiles, https://www.eia.gov/electricity/state/, released 2025-11-10, opened 2027-01-02)
 EPR={AL:11.9,AK:22.17,AZ:12.74,AR:9.59,CA:27.04,CO:12.07,CT:24.37,DE:13.56,FL:12.53,GA:11.4,HI:38,ID:9.51,IL:12.21,IN:11.38,IA:9.34,KS:11.21,KY:10.07,LA:8.8,ME:19.66,MD:15.04,MA:23.94,MI:14.16,MN:12.35,MS:10.93,MO:11.06,MT:10.83,NE:9.07,NV:11.47,NH:20.61,NJ:16.29,NM:9.18,NY:19.66,NC:11.65,ND:7.93,OH:11.29,OK:9.09,OR:11.11,PA:12.51,RI:24.15,SC:10.9,SD:10.87,TN:10.9,TX:9.79,UT:9.97,VT:18.41,VA:10.62,WA:10.13,WV:11.05,WI:12.72,WY:9.14};
const enYr=()=>2027+Math.floor(G.n.q/4),enSd=s=>s.id.charCodeAt(0)*26+s.id.charCodeAt(1),
 enBlank=()=>({sub:{},ct:0,rps:null,std:null,ps:{},pf:{},gi:0,ef:0,ab:0,rc:null,eqs:0}),
 enNat=()=>G.nrg||(G.nrg={g:3.5,c:2.3,gm:0,cum:0,ci:0,ev:[]}),
 enMix=id=>{const sd=id.charCodeAt(0)*26+id.charCodeAt(1),a=[.2,.4,.12,.08,.08,.12].map((v,i)=>v*(.5+hn(sd,i+3)*1.0)),t=a.reduce((x,y)=>x+y,0);return a.map(v=>v/t)};
const enX=X=>X.en||(X.en=enBlank()),enT=(s,X,it)=>it.fed?(s.enF||(s.enF=enBlank())):enX(X);
// industries that use electricity heavily feel its price and reliability in their margins (econ.js reads s.en.ix * EIK[k])
const EIK={agr:.5,mfg:1,con:.2,trd:.25,fin:.05,pro:.15,hed:.3,hos:.35,gov:0};
function enIw(s){let t=0;for(const z of s.ec.ind){const k=z.k||z.id;t+=(EIK[k]||0)*(z.sh||0)*(z.d||1)}return t}
function enInit(s,N=enNat()){const id=s.id,mx=EMIX[id]||enMix(id),pop=s.pop,iw0=s.ec?enIw(s):1,D0=pop*12.2,avg=D0/8.76,cap={};
 const cfa={coal:.55,gas:.42,nuc:.92,win:.35,sol:.24,hyd:.42};for(let i=0;i<6;i++){const k=ENS[i];cap[k]=mx[i]*D0/(8.76*cfa[k])}
 const peak=avg*1.55,firm=ENS.reduce((a,k)=>a+cap[k]*ENP[k].fm,0)+.08*avg*.6;if(firm<1.2*peak)cap.gas+=(1.2*peak-firm)/ENP.gas.fm;
 const E={c:cap,c0:{...cap},iw0,hf:1,pe:1,gq:1,cr:1,tr:.08*avg,wf:cap.nuc>0?1:.35,rg:5,p0:EPR[id]||+(10.5+hn(enSd(s),9)*3.5).toFixed(1),pj:[],h:[],rb:0,base:0,fcl:0,p:0,pa:.7,rc:null,lq:-9,lam:0,cs:{},rt:0,sd:enSd(s),pid:1,q0:G.n.q,dc:0,ix:0,H:4,H0:4,aq:70,eg:.5,hn:0,rl:[]};
 s.en=E;const R=enDisp(s,E,enBlank(),N,0,true),RR0=E.p0*10*R.D;E.mc0c=R.mcc;E.mc0g=R.mcg;{const tc=mx[0]/Math.max(1e-9,mx[0]+mx[1]),ac=R.g.coal/Math.max(1e-9,R.g.coal+R.g.gas),od=x=>cl(x,.01,.99)/(1-cl(x,.01,.99));E.bc=od(tc)/od(ac)}
 const nonCap=R.RRn;E.rb=Math.max(.25*RR0/.1,(RR0-nonCap)/.1);const RR=nonCap+.1*E.rb;E.base=(RR-R.fuelc)/(R.D*10);E.fcl=R.fuelc/(R.D*10);E.p=E.base+E.fcl;E.p0=E.p;E.bill0=110*E.p;E.pI0=.7*E.p;E.co20=R.co2;E.aq0=R.aq;E.H0=R.H;E.g=R.g;
 E.ut=EUN(id);return E}
const EUN=id=>{const A=["Heartland","Granite","Prairie","Lakeshore","Keystone","Harbor","Summit","Pioneer"],T=["Power & Light","Electric","Energy","Utilities"];return`${sn(id)} ${T[enSd({id})%4]}`};
// The physics and the money of one quarter for one state; pure given (s, E, policy P, fuel N, weather) so it can run on clones and at start-up.
function enDisp(s,E,P,N,w,init){const pop=s.pop,cap=E.c,yr=enYr(),q=G.n.q,sd=E.sd,iw=(s.ec?enIw(s):E.iw0)/E.iw0;
 const pe=init?1:E.pe,D=pop*(4.6*E.hf+7.6*iw)*pe,avg=D/8.76,hot=Math.max(0,w-.8)/.2,peak=avg*1.55*(1+.14*hot)*(E.dr>0?.95:1);
 const cfw=ENP.win.cf*(1+.25*(hn(sd,q+7)-.5)),cfs=ENP.sol.cf*(1+.1*(hn(sd,q+11)-.5)),hyf=.85+.3*hn(sd,Math.floor(q/4)+3);
 const trx=E.tr*(E.imx>0?2.2:1),firm=cap.coal*.9*(1-.06*hot)+cap.gas*.92*(1-.06*hot)+cap.nuc*.95+cap.hyd*.55*hyf+cap.win*.15*(1-.6*hot)+cap.sol*.3+trx*.6,rmH=firm/peak-1,peak0=avg*1.55*(E.dr>0?.95:1),firm0=firm+cap.coal*.9*.06*hot+cap.gas*.92*.06*hot+cap.win*.15*.6*hot,rm=firm0/peak0-1;
 const need=D/.96,g={coal:0,gas:0,nuc:0,win:0,sol:0,hyd:0};g.nuc=Math.min(cap.nuc*8.76*.92,need);g.hyd=Math.min(cap.hyd*8.76*.42*hyf,need-g.nuc);
 const ren={win:cap.win*8.76*cfw,sol:cap.sol*8.76*cfs},rt=ren.win+ren.sol,room=Math.max(0,need-g.nuc-g.hyd),rmax=cl(.38+.3*(E.gq-1),.2,.8)*need,use=Math.min(rt,rmax,room),cur=rt-use;
 if(rt>0){g.win=ren.win/rt*use;g.sol=ren.sol/rt*use}
 const R0=Math.max(0,need-g.nuc-g.hyd-use),cp=(P.ct||0)+(E.lam||0),rg=cl(E.rg+(P.ab||0),0,10),mcg=7*N.g+3+.4*cp+.5*Math.max(0,rg-5),mcc=10.5*N.c+5+.95*cp+2.2*Math.max(0,rg-5);
 const wc=cap.coal*.8*(E.bc||1)*Math.exp(-(mcc-(E.mc0c==null?mcc:E.mc0c))/9),wg=cap.gas*.9*Math.exp(-(mcg-(E.mc0g==null?mcg:E.mc0g))/9);
 let gc=R0*wc/(wc+wg||1),gg=R0-gc;const mc=cap.coal*8.76*.8,mg=cap.gas*8.76*.92;if(gc>mc){gg+=gc-mc;gc=mc}if(gg>mg){gc=Math.min(mc,gc+gg-mg);gg=mg}g.coal=gc;g.gas=gg;
 let U=Math.max(0,R0-gc-gg);const imp=Math.min(U,trx*8.76*.5);U-=imp;const ue=U/need;
 const pw=Math.min(400,Math.max(gg>.02*R0?mcg:0,gc>.02*R0?mcc:0,mcg*.9)+120*Math.max(0,.12-rmH)+(ue>0?150:0));
 // costs, $ million a year (TWh x $/MWh = $M; GW x $/kW-yr = $M)
 const sub={},subT=ENS.reduce((a,k)=>{sub[k]=P.sub[k]||0;return a+sub[k]*g[k]},0);
 const fuel=gc*10.5*N.c+gg*7*N.g,vc=ENS.reduce((a,k)=>a+g[k]*ENP[k].vo,0),carbon=cp*(gc*.95+gg*.4),env=(gc*2.2+gg*.5)*Math.max(0,rg-5),impc=imp*pw*1.3,fixed=ENS.reduce((a,k)=>a+cap[k]*ENP[k].fo,0),td=D*36/rPower(E.gq,.4)*(E.esc||1);
 const fuelc=fuel+carbon+impc,RRn=fuel+vc+carbon+env+impc+fixed+td-subT*(P.pass==null?1:P.pass),co2=gc*.95+gg*.4;
 const hz=3+40*Math.exp(-(rmH+.02)*14),H=cl((2.5/E.gq+hz)*(1+(ue>0?8*ue/.05:0)),2,400);
 const abt=cl(rg/10,0,1),PI=gc*(1-.6*abt)+gg*.12*(1-.4*abt),PIpc=PI/pop,aq=25+110*(1-Math.exp(-PIpc/3)),deaths=9*PI;
 return{D,peak,firm,rm,g,cur,pw,mcc,mcg,fuelc,RRn,co2,H,aq,PI,PIpc,deaths,imp,ue,U,hot,cp,sub,subT,carbon,vc,fixed,fuel,td,env,impc,cfw,cfs}}
// A renewable or clean standard (docs/research/law-effects.md): utilities build toward next years' target and buy credits for the part they have not built, and customers pay for both. Nobody outside the state pays for a
// standard, so its credits never count as a subsidy that lowers rates. RECP is dollars per megawatt-hour, set so that a typical standard costs a few percent of the bill.
const RECP=25,RPSAHEAD=12,rpsKs=r=>r.clean?["win","sol","hyd","nuc"]:["win","sol","hyd"],rpsShare=(E,r)=>enSh(E.g||{},0,rpsKs(r))*100;
// merge state policy (px.en) and federal policy (enF): subsidies and prices add, rules take the stricter or faster setting
// Coal closure and emissions reduction are independent obligations. Preserve the old primary field and its earliest-year ordering for single-rule saves and readers.
function enAddStandard(o,r){if(!r)return;if(!o.std){o.std=r;return}
 if(o.std.kind===r.kind){if(r.yr<o.std.yr)o.std=r;return}
 if(o.stdOther&&o.stdOther.kind===r.kind&&o.stdOther.yr<=r.yr)return;
 if(r.yr<o.std.yr){o.stdOther=o.std;o.std=r}else o.stdOther=r}
const enStandard=(P,kind)=>P.std&&P.std.kind===kind?P.std:P.stdOther&&P.stdOther.kind===kind?P.stdOther:null;
function enMerge(a,b){const o=enBlank();for(const x of[a,b]){if(!x)continue;for(const k in x.sub)o.sub[k]=(o.sub[k]||0)+x.sub[k];o.ct+=x.ct||0;o.gi+=x.gi||0;o.ef+=x.ef||0;o.ab+=x.ab||0;o.eqs+=x.eqs||0;
  if(x.rps&&(!o.rps||x.rps.pct>o.rps.pct))o.rps=x.rps;enAddStandard(o,x.std);enAddStandard(o,x.stdOther);if(x.rc!=null)o.rc=o.rc==null?x.rc:Math.min(o.rc,x.rc);
  for(const k in x.ps)o.ps[k]=Math.max(o.ps[k]||-9,x.ps[k]);for(const k in x.pf)o.pf[k]=Math.max(o.pf[k]||-9,x.pf[k])}return o}
const enFuelSnapshot=()=>G.nrg||{g:3.5,c:2.3,gm:0,cum:0,ci:0,ev:[]};
function enPreviewGrid(s){if(s.en)return s;const copy=JSON.parse(JSON.stringify(s)),N=enFuelSnapshot();enInit(copy,N);enStep(copy,G.n,N);return copy}
// Use the law’s effective quarter rather than the beginning of the campaign.
function enPolicyProgress(p,q=G.n.q){const start=Number.isFinite(p.fromQ)?p.fromQ:0,end=(p.yr-2027)*4;return end<=start?(q>=end?1:0):cl((q-start)/(end-start),0,1)}
const enSh=(g,D,ks)=>ks.reduce((a,k)=>a+g[k],0)/Math.max(1e-9,ENS.reduce((a,k)=>a+g[k],0));
function enPre(s,X){const E=s.en;if(!E)return;X.inv+=cl(.2*(E.p/E.p0-1)*.15+.004*Math.max(0,E.H-E.H0)/10,-.02,.05);X.co=(X.co||0)-.4/1000*((E.bill-E.bill0)||0)}
function enStep(s,n,N=enNat()){const E=s.en||enInit(s,N),real=G&&G.S&&G.S[s.id]===s,P=enMerge(s.px&&s.px.en,s.enF);s.enF=null;E.P=null;
 const q=G.n.q,yr=enYr(),pop=s.pop,w=hn(E.sd,q)*2-1;
 // renewable portfolio: the shadow price of a credit rises with the shortfall; a retirement rule or emissions cap raises a carbon-like cost until it is met
 E.rps=P.rps;if(P.rps){const t=P.rps.pct*enPolicyProgress(P.rps,q),sh=rpsShare(E,P.rps);if(E.rps0==null)E.rps0=sh;E.rsf=Math.max(0,(t-sh)/Math.max(5,t));P.rec={win:0,sol:0,hyd:0,nuc:0};const v=45*Math.min(1,E.rsf*3);for(const k of rpsKs(P.rps))P.rec[k]=v;E.rcc=RECP/1000*Math.max(0,t-E.rps0)}else{E.rsf=0;P.rec=null;delete E.rps0;delete E.rcc}
 // A zero target is satisfied at zero emissions; positive emissions still drive the price to its existing cap.
 const cut=enStandard(P,"cut");if(cut){const t=(E.co20||1)*(1-cut.pct/100*enPolicyProgress(cut,q)),emissions=E.co2??E.co20,excess=t>0?emissions/t-1:emissions>0?Infinity:-1;E.lam=cl((E.lam||0)+.35*excess*20,0,160)}else E.lam=Math.max(0,(E.lam||0)*.8-.5);
 E.esc=Math.min(1.5,(E.esc||1)*1.0012);E.hf*=1+.0015-.0012*Math.min(3,(P.ef||0)/20);E.gq+=.06*(cl(.6+.4*Math.min(1.1,E.cr)+.6*Math.tanh((P.gi||0)/25),.5,1.6)-E.gq);E.tr*=1+.001*Math.max(0,(P.gi||0))/10;
 const R=enDisp(s,E,P,N,w);E.P=P;E.g=R.g;E.rm=R.rm;E.co2=R.co2;E.H=R.H;E.aq+=.3*(R.aq-E.aq);E.deaths=R.deaths;E.pw=R.pw;E.D=R.D;E.cur=R.cur;E.hot=R.hot;E.imp=R.imp;E.ue=R.ue;E.PIpc=R.PIpc;E.sb=R.subT;E.ctr=P.ct*(R.g.coal*.95+R.g.gas*.4);
 // rate making: the fuel clause follows fuel and carbon costs at once; everything else changes only through a rate case
 const nonf=(R.RRn-R.fuelc)/(R.D*10)+.1*E.rb/(R.D*10),fcl=R.fuelc/(R.D*10)+(E.rcc||0);E.fcl+=.5*(fcl-E.fcl);E.nf=nonf;
 if(nonf<E.base)E.base+=.06*(nonf-E.base);
 if(!E.rc&&nonf-E.base>.012*E.p0&&q-E.lq>=8){E.rc={ask:+(nonf-E.base).toFixed(3),q,a:null,hold:0}}
 if(E.rc&&!E.rc.hold&&q-E.rc.q>=2)enRateDecide(s,E.rc.a==null?E.pa:E.rc.a,real);
 const sf=Math.max(0,(nonf-E.base)/E.p0);E.cr+=.1*(cl(1.12-3.2*sf,.4,1.15)-E.cr);E.p=E.base+E.fcl;E.pe+=.2*(rPower(E.p/E.p0,-.12)-E.pe);E.bill=110*E.hf*E.p;
 E.ixo=(E.ixo||0)*.9;E.ix=cl(8*(E.p/E.p0-1)*.7+.03*(E.H-E.H0)+(E.ixo||0),-3,8);if(E.imx>0)E.imx--;
 // money: health costs fall partly on the state; public plants under construction are paid by the state
 E.hc=9*E.PIpc;E.dc=E.pubq||0;
 E.h.push([...ENS.map(k=>+R.g[k].toFixed(2)),+E.p.toFixed(2),+(R.rm*100).toFixed(1),+R.co2.toFixed(2),Math.round(R.H),...ENS.map(k=>+E.c[k].toFixed(2))]);if(E.h.length>60)E.h.shift();
 E.pubq=E.pubq||0}
// a regulator's decision on a rate case: approve a share of the ask; a rate-cap law limits the increase
function enRateDecide(s,share,real){const E=s.en,rc=E.rc;if(!rc)return;const P=E.P||enBlank();let inc=rc.ask*cl(share,0,1);if(P.rc!=null)inc=Math.min(inc,P.rc/100*E.p);E.base+=inc;E.lq=G.n.q;rc.res=+(inc/rc.ask).toFixed(2);(E.rl=E.rl||[]).unshift({q:G.n.q,ask:rc.ask,got:+inc.toFixed(3),p:+E.p.toFixed(2)});if(E.rl.length>8)E.rl.pop();E.rc=null;
 if(real&&s.id==G.home&&inc>0)news(`${E.ut} wins a rate increase`,`The commission approved ${Math.round(rc.res*100)}% of the ${f2(rc.ask)}¢ per kWh requested; bills rise about ${f1(inc/E.p*100)}%.`);return inc}
// ---------------------------------------------------------------------------------------------------- slow institutions (called from story.js on the story stream)
const ENSITE=["Cedar Ridge","Blackwater","Prairie View","Iron Creek","Lakeshore","Harlan Flats","Stony Point","Marlow","Red Bluff","Pine Hollow","Eastgate","Ford’s Landing"];
function enGW(E,k){return E.c[k]}
function enLcoe(k,N,cp,sub){const p=ENP[k],cpq=cp*(ENI[k]||0),fu=k=="gas"?7*N.g:k=="coal"?10.5*N.c:k=="nuc"?9:0,cf=k=="gas"?.6:k=="coal"?.6:p.cf;return(p.bc*CRF+p.fo)/(8.76*cf)+p.vo+fu+cpq-(sub||0)}
function enStart(s,k,gw,own,why){const E=s.en,P=E.P||enBlank(),sd=E.sd,p=ENP[k],id=E.pid++,
 over=1+({nuc:.6,coal:.3,gas:.08,win:.1,sol:.08,hyd:.2}[k]||0)*hn(sd,id*7+q0(E)),pm=cl(1-.6*(P.ps[k]!=null?P.ps[k]:0),.35,1.5)*(1+.08*(cl(E.rg+(P.ab||0),0,10)-5)),fed=k=="nuc"?Math.round(4*cl(1-.6*(P.pf.nuc||0),.4,1.2)):0;
 const j={id,src:k,gw:+gw.toFixed(3),own,st:"permit",tp:Math.max(1,Math.round(p.py*4*pm)+fed),tb:Math.max(2,Math.round(p.by*4*over)),tb0:0,cost:Math.round(gw*1e6*p.bc*over/1e6),opp:+cl(p.pl+.3*(hn(sd,id*3)-.5)+.12*(E.rg-5)/5+.25*(E.eg-.5),.02,.95).toFixed(2),lit:0,nm:`${pick2(ENSITE,sd+id)} ${ENPN[k]}`,q:G.n.q,why:why||"",spent:0,fd:fed,ov:+(over-1).toFixed(2)};
 j.tb0=j.tb;E.pj.push(j);return j}
const q0=E=>G.n.q,pick2=(a,i)=>a[Math.abs(i)%a.length];
function enTick(){const N=enNat(),q=G.n.q,X=G.sx;let cum=0;
 // fuel markets: a seeded mean-reverting walk with occasional shocks
 N.g=cl(N.g*Math.exp(.12*(Math.log(3.5/N.g))+.07*gs()),1.6,12);N.c=cl(N.c*Math.exp(.1*(Math.log(2.3/N.c))+.04*gs()),1.4,5);
 if(rnd()<.018){N.g=cl(N.g*(1.5+rnd()*.7),1.6,12);N.gm=q;alog("crisis",`Natural gas prices spike to $${f1(N.g)} per million BTU.`,{w:2});news("Natural gas prices spike",`Wholesale gas is at $${N.g.toFixed(2)} per million BTU; utilities that burn it will pass the cost to customers.`)}
 for(const id in G.S){const s=G.S[id],E=s.en;if(!E)continue;const P=E.P||enBlank(),pop=s.pop,home=id==G.home;cum+=E.co2||0;
  // retirements: age, economics, and the law
  const g=E.g||{},hzc=.006*(1+cl(((E.mgc||0)),0,3)),cap=E.c;E.pubq=0;
  // The target year ends in its fourth quarter. Retire the remaining coal stock
  // over the remaining quarters; the statutory deadline is not an optional economic retirement.
  const coal=enStandard(P,"coal"),coalLeft=coal?Math.max(1,(coal.yr-2027+1)*4-q):null,
   coalDeadline=coalLeft===1;
  if(coalDeadline){for(const j of E.pj){if(j.src!="coal"||j.st=="dead"||j.st=="done")continue;
   if(j.st=="build"&&j.tb<j.tb0&&typeof sxJobs=="function"&&j.gw>.15)sxJobs(id,2,-Math.round(j.cost/.2/Math.max(1,j.tb0/4)));
   j.st="dead";j.why2="coal phaseout deadline";
   if(home)news(`${j.nm} cancelled`,`The statutory coal phaseout deadline ends the project; no new coal capacity enters service.`)}}
  for(const k of["coal","gas","nuc"]){const gg=g[k]||0,own=cap[k]>0&&gg>0?(ENP[k].fo*cap[k])/gg+(k=="coal"?10.5*N.c+5+.95*(P.ct+E.lam)+2.2*Math.max(0,E.rg+P.ab-5):k=="gas"?7*N.g+3+.4*(P.ct+E.lam):11):9e9,alt=k=="nuc"?E.pw+(P.sub.nuc||0)+(P.rec&&P.rec.nuc||0):lc2(E,N,P);
   const mg=cl((own-alt)/Math.max(10,alt),0,2),hz=({coal:.006,gas:.003,nuc:.002}[k])*(1+3*mg),statutory=k=="coal"&&coalLeft!=null;
   const rate=statutory?Math.max(Math.min(.25,hz),1/coalLeft):Math.min(.25,hz);
   const out=E.hold>0&&k!="nuc"&&!(statutory&&coalDeadline)?0:cap[k]*rate;if(out>.001||(statutory&&out>0)){cap[k]-=out;E.rt+=out}}
  // fuel-clause shocks aside, utilities plan to keep the reserve margin above 17% (five-year view, counting plants already being built)
  const pk=(E.D||1)/8.76*1.55,pj=E.pj,under=pj.filter(j=>j.st!="dead");let fut=ENS.reduce((a,k)=>a+cap[k]*ENP[k].fm,0)+E.tr*.6;for(const j of under)fut+=j.gw*ENP[j.src].fm;
  const need=(1.18-fut/(pk*(1+.012*5)))*pk,room=.012*ENS.reduce((a,k)=>a+cap[k],0),cp=P.ct+E.lam;let started=0;
  if(need>.02*pk&&E.cr>.55&&under.filter(j=>j.own!="merchant").length<5){const cand=ENS.filter(k=>k!="hyd"&&!(k=="coal"&&(P.std||cp>25||E.rg+P.ab>7))&&!(k=="nuc"&&E.wf<.3)).map(k=>{const sub=(P.sub[k]||0)+(P.rec&&P.rec[k]||0),sc=enLcoe(k,N,cp,sub)+(1-ENP[k].fm)*35+(k=="nuc"?10:0)+(P.ps[k]!=null?-8*P.ps[k]:0);return{k,sc}}).sort((a,b)=>a.sc-b.sc);
   const k=cand[0].k,gw=Math.min(need/ENP[k].fm,room*(k=="nuc"?.7:2));if(gw>.01*pk){enStart(s,k,gw,"util","the utility needs firm capacity: reserve margin is heading below 17%");started++}}
  // a clean or renewable standard is an order: utilities start wind and solar farms for the target three years out, as fast as crews and the grid allow
  if(P.rps){const t=P.rps.pct*enPolicyProgress(P.rps,q+RPSAHEAD),D=ENS.reduce((a,k)=>a+(g[k]||0),0),out=k=>8.76*ENP[k].cf,wip=pj.reduce((a,j)=>a+(j.st!="dead"&&(j.src=="win"||j.src=="sol")?j.gw*out(j.src):0),0);
   let gap=Math.max(0,t-rpsShare(E,P.rps))/100*D-wip;const tot=ENS.reduce((a,k)=>a+cap[k],0);
   for(const k of enLcoe("sol",N,0,P.sub.sol||0)<=enLcoe("win",N,0,P.sub.win||0)?["sol","win"]:["win","sol"]){const gw=Math.min(gap/out(k),.012*tot);if(gw<=.005*pk||pj.length>=28)break;enStart(s,k,gw,"util",`the ${P.rps.clean?"clean":"renewable"} electricity law requires it`);gap-=gw*out(k);started++}}
  // renewables follow the money: credits, credit prices and the wholesale price against what a wind or solar farm costs
  for(const k of["sol","win"]){if(started>1||under.filter(j=>j.src==k).length>1)continue;const sub=(P.sub[k]||0)+(P.rec&&P.rec[k]||0),val=E.pw*.75+sub,lc=enLcoe(k,N,0,0),mgn=(val-lc)/lc;if(mgn>0&&hn(E.sd,q*5+k.length)<.7){const gw=Math.min(room,(.004+.03*Math.min(1,mgn))*Math.max(.3,ENS.reduce((a,x)=>a+cap[x],0)));if(gw>.005*pk)enStart(s,k,gw,"merchant","wind and solar developers see credits and prices that cover their costs")}}
  // projects advance
  for(const j of pj){if(j.st=="permit"){if(j.lit>0){j.lit--;continue}
    if(j.opp>.35&&hn(E.sd,j.id*11+q)<.05*j.opp*(1+E.eg)){j.lit=4+Math.floor(hn(E.sd,j.id*13+q)*5);j.sued=(j.sued||0)+1;if(home)alog("state",`Environmental groups sue to stop ${j.nm}.`,{w:1,st:id});continue}
    j.tp--;if(j.tp<=0){if(hn(E.sd,j.id*17)<j.opp*.35*(E.rg+P.ab)/5*(j.own=="merchant"?1.2:1)&&j.opp>.4){j.st="dead";j.why2="permit denied";if(home){news(`${j.nm} is denied a permit`,`${f1(j.gw)} GW ${ENN[j.src].toLowerCase()}: regulators sided with local opponents.`);alog("state",`${sn(id)}: regulators deny the permit for ${j.nm}.`,{w:1,st:id})}}else j.st="build"}}
   else if(j.st=="build"){const fin=j.own=="pub"?s.res*pop>=j.cost/Math.max(1,j.tb0):E.cr>.55;if(!fin)continue;const wf=j.src=="nuc"?cl(E.wf/(.4+.25*j.gw),.2,1):1;if(hn(E.sd,j.id*19+q)>wf)continue;
    if(j.tb==j.tb0&&j.gw>.15&&typeof sxJobs=="function")sxJobs(id,2,Math.round(j.cost/.2/Math.max(1,j.tb0/4)));if(j.tb==j.tb0&&home&&j.gw>.15){news([`Construction starts on ${j.nm}`,`Work begins on ${j.nm}`,`${j.nm} breaks ground`][Math.floor(hn(j.nm.length,G.n.q)*3)%3],`${f1(j.gw)} GW of ${ENN[j.src].toLowerCase()}, about $${Math.round(j.cost)} million, due in ${Math.round(j.tb/4)<2?"about a year":Math.round(j.tb/4)+" years"}.`);}
    j.spent+=j.cost/j.tb0;if(j.own=="pub")E.pubq+=j.cost/j.tb0*4/pop;j.tb--;if(j.tb<=0){j.st="done";cap[j.src]+=j.gw;E.cm=(E.cm||0)+j.gw;if(j.own!="pub")E.rb+=j.cost;E.wf=Math.min(1.2,E.wf+(j.src=="nuc"?.35:0));
     if(home){news([`${j.nm} comes online`,`${j.nm} enters service`,`${j.nm} starts generating power`][Math.floor(hn(j.nm.length,G.n.q+3)*3)%3],`${f1(j.gw)} GW of ${ENN[j.src].toLowerCase()}${j.ov>.05?`, ${Math.round(j.ov*100)}% over budget`:""}.`);alog("state",`${sn(id)}: ${j.nm} (${f1(j.gw)} GW ${ENN[j.src].toLowerCase()}) enters service${j.ov>.05?` after ${aAn(Math.round(j.ov*100))} ${Math.round(j.ov*100)}% overrun`:""}.`,{w:j.gw>.8?2:1,st:id})}if(typeof sxJobs=="function"&&j.gw>.15)sxJobs(id,2,-Math.round(j.cost/.2/Math.max(1,j.tb0/4)))}}}
  E.pj=pj.filter(j=>j.st!="done"&&j.st!="dead"||G.n.q-(j.q+j.tp)<0&&j.st=="dead"&&0);if(E.pj.length>30)E.pj.length=30;
  E.wf=cl(E.wf*(under.some(j=>j.src=="nuc")?1.004:.9985),.15,1.3);E.rg=cl(E.rg+(P.eqs||0)*0,0,10);if(E.hold>0)E.hold--;if(E.dr>0)E.dr--;if(E.gxq>0){E.gxq--;E.gq=Math.min(1.7,E.gq+.01)}
  // regulators' leanings and the utility's record
  {const ch=home&&E.act&&E.act.puc?who(E.act.puc):null,pp=ch?ch.p:(sxGov(id)&&sxGov(id).p)||"D";E.pa=cl(.7+(pp=="R"?.08:-.08),.3,.95)}
  // climate: slow, national, and felt as disasters
  }
 N.cum+=cum/4;N.ci=N.cum/60000;for(const id in G.S){if(rnd()<.004*(1+1.2*N.ci)){const s=G.S[id];s.sh+=.9;if(id==G.home)news(`A storm batters ${sn(id)}`,`Damage and outages follow${N.ci>.3?"; forecasters link the rising frequency to a warming climate":""}.`)}}
 enPeople()}
const lc2=(E,N,P)=>enLcoe("gas",N,P.ct+E.lam,(P.sub.gas||0))*.95;
// persistent participants in the home state's energy politics (created once, then they remember how the player treated them)
function enPeople(){const s=G.S[G.home],E=s&&s.en;if(!E||!G.sx||!G.pool)return;E.act=E.act||{};const mk=(r,t,p,o)=>{const m=Object.assign(sxPerson(s.lean,p),{now:t+" of "+(o||sn(G.home)),st:G.home,hi:1,yrs:3+Math.floor(rnd()*10),ent:1});lifeSet(m,24);G.pool[m.id]=m;IX=null;chron(m,t);return m.id};
 const gv=sxGov(G.home),gp=gv?gv.p:"D";
 if(!E.act.ceo||!who(E.act.ceo)){E.act.ceo=mk("ceo","President and CEO",rnd()<.55?"R":"D",E.ut)}
 if(!E.act.env||!who(E.act.env)){E.act.env=mk("env","Executive director","D",sn(G.home)+" Clean Air Alliance")}
 if(!E.act.adv||!who(E.act.adv)){E.act.adv=mk("adv","Consumer advocate","D","the Ratepayers’ Council")}
 if(!E.act.puc||!who(E.act.puc)||E.pucP!=gp&&G.n.q-(E.pq||0)>=8){const old=E.act.puc&&who(E.act.puc);if(old&&E.pucP!=gp){old.out={q:G.n.q,how:"replaced"};delete old.now;chron(old,"Left the commission")}E.act.puc=mk("puc","Chair of the Public Utilities Commission",gp,sn(G.home));E.pucP=gp;E.pq=G.n.q}}
// Summary numbers used by stories, the UI and tests
const enShare=(s,ks)=>{const g=s.en&&s.en.g;if(!g)return 0;return enSh(g,0,ks)};
// ---------------------------------------------------------------------------------------------------- provisions
const enUsd=v=>usdM(Math.abs(v));
const enRows=(s,ks)=>{const g=(s.en&&s.en.g)||{};return ks.reduce((a,k)=>a+(g[k]||0),0)};
PROV.ecredit={sup:"full",stat:(s,p)=>-p.d*enRows(s,p.src)/Math.max(.1,s.pop)*-1,lean:p=>p.src.some(k=>k=="coal"||k=="gas")&&!p.src.some(k=>k=="sol"||k=="win"||k=="nuc")?-.5:.45,
 desc:p=>`pay a production credit of $${f1(p.d)} per megawatt-hour for ${p.src.map(k=>ENN[k].toLowerCase()).join(", ")} power`,val:(p,x)=>{if(!(p.d>0&&p.d<=80))return"a production credit must be between $0 and $80 per megawatt-hour";x.ec=(x.ec||0)+1;return x.ec>3?"at most three credits per bill":null},
 tk(s,it,X){const E=enT(s,X,it),p=it.p;for(const k of p.src)E.sub[k]=(E.sub[k]||0)+p.d;X.cost+=p.d*enRows(s,p.src)/Math.max(.1,s.pop)},
 msg:(p,s)=>`The credit pays developers and generators for each unit they produce, so it lowers the cost of ${p.src.map(k=>ENN[k].toLowerCase()).join(" and ")} against rivals, delays closures, and draws new projects only if the credit plus market price beats building costs. It costs the budget about ${enUsd(p.d*enRows(s,p.src))} a year at today’s output. New plants still take years.`};
PROV.ctax={sup:"full",stat:(s,p)=>-p.d*((s.en&&s.en.co2)||0)/Math.max(.1,s.pop)*1,lean:()=>.55,desc:p=>`charge power generators $${f1(p.d)} per ton of carbon dioxide`,val:(p,x)=>{if(!(p.d>0&&p.d<=150))return"a carbon price must be between $0 and $150 a ton";if(x.ct)return"only one carbon price per bill";x.ct=1;return null},
 tk(s,it,X){const E=enT(s,X,it);E.ct+=it.p.d;X.rev+=it.p.d*((s.en&&s.en.co2)||0)/Math.max(.1,s.pop)},
 msg:(p,s)=>`Coal costs about ${f1(p.d*.95)} dollars more per megawatt-hour and gas ${f1(p.d*.4)} more, so coal loses market share first and electricity bills rise (about ${f1((s.en&&s.en.co2||0)*p.d/Math.max(.1,(s.en&&s.en.D)||1)/10)} cents per kWh at today’s mix); the money raised is ${enUsd(p.d*((s.en&&s.en.co2)||0))} a year.`};
PROV.erps={sup:"full",stat:()=>0,lean:()=>.5,desc:p=>`require ${p.pct} percent ${p.clean?"clean (renewable and nuclear)":"renewable"} electricity by ${p.yr}`,val:(p,x)=>{if(!(p.pct>0&&p.pct<=100))return"the standard must be between 1 and 100 percent";if(p.yr<2028||p.yr>2060)return"the target year must be between 2028 and 2060";if(x.rp)return"only one portfolio standard per bill";x.rp=1;return null},
 tk(s,it,X){const E=enT(s,X,it);const r={...it.p,fromQ:it.start};if(!E.rps||r.pct>E.rps.pct)E.rps=r},
 msg:(p,s)=>`Utilities must meet the target by building or buying ${p.clean?"clean":"renewable"} power; a shortfall raises the price of credits, which pays developers and is passed to customers. Today ${Math.round(enShare(s,p.clean?["win","sol","hyd","nuc"]:["win","sol","hyd"])*100)}% qualifies. Wind and solar farms take one to two years to permit and build; nuclear takes much longer.`};
PROV.estd={sup:"full",stat:()=>0,lean:()=>.6,desc:p=>p.kind=="coal"?`close every coal plant by ${p.yr}`:`cut power-sector carbon dioxide ${p.pct} percent below today by ${p.yr}`,val:(p,x)=>{if(p.yr<2028||p.yr>2060)return"the target year must be between 2028 and 2060";if(p.kind=="cut"&&!(p.pct>0&&p.pct<=100))return"the cut must be between 1 and 100 percent";if(x.es)return"only one emissions rule per bill";x.es=1;return null},
 tk(s,it,X){const E=enT(s,X,it);enAddStandard(E,{...it.p,fromQ:it.start})},
 msg:(p,s)=>p.kind=="coal"?`Coal plants retire on a schedule whatever their cost, and their capacity must be replaced. Today coal is ${Math.round(enShare(s,["coal"])*100)}% of generation; if replacements are not permitted and built in time, the reserve margin falls and outages rise.`:`Utilities face a rising hidden carbon cost until emissions reach the path, which retires coal, then gas, and pays for replacements through rates. Reliability depends on what gets built.`};
PROV.epermit={sup:"full",stat:()=>0,lean:p=>p.d>0?-.45:.4,desc:p=>`${p.d>0?"streamline":"add review to"} permitting for ${p.srcs.map(k=>ENN[k].toLowerCase()).join(", ")} projects (${Math.round(Math.abs(p.d)*100)}% ${p.d>0?"faster":"slower"})`,val:(p,x)=>Math.abs(p.d)>.7?"permit times can change by at most 70% in one bill":null,
 tk(s,it,X){const E=enT(s,X,it),p=it.p;for(const k of p.srcs){const t=it.fed?E.pf:E.ps;t[k]=Math.max(t[k]!=null?t[k]:-9,p.d)}},
 msg:(p,s)=>`Applies to projects not yet permitted: those already in the queue keep their schedule. ${p.d>0?"Faster approval also means fewer reviews, so more local opposition and lawsuits.":"Slower approval delays every new plant."}${p.srcs.includes("nuc")?" Nuclear licensing has a federal stage and a state stage; each level can speed only its own.":""}`};
PROV.egrid={sup:"full",stat:(s,p)=>p.d,lean:()=>.3,desc:p=>`invest ${usd(p.d*1)} per person a year in the electric grid and transmission`,val:(p,x)=>p.d>0&&p.d<=200?null:"grid investment must be above zero and at most $200 per person a year",
 tk(s,it,X){const E=enT(s,X,it);E.gi+=it.p.d;X.cost+=it.p.d},msg:()=>`Better wires reduce outages and let more wind and solar reach customers without being wasted, and raise import capacity; the effect builds over several years.`};
PROV.eeff={sup:"full",stat:(s,p)=>p.d,lean:()=>.3,desc:p=>`spend ${usd(p.d)} per person a year on energy efficiency and weatherization`,val:(p,x)=>p.d>0&&p.d<=100?null:"efficiency spending must be above zero and at most $100 per person a year",
 tk(s,it,X){const E=enT(s,X,it);E.ef+=it.p.d;X.cost+=it.p.d},msg:()=>`Customers use less electricity, which lowers bills and postpones the need for new plants.`};
PROV.eenv={sup:"full",stat:()=>0,lean:p=>p.d>0?.5:-.5,desc:p=>`${p.d>0?"tighten":"relax"} air-pollution and environmental rules for power plants by ${f1(Math.abs(p.d))} points`,val:(p,x)=>Math.abs(p.d)>3?"environmental rules can change by at most 3 points in one bill":null,
 tk(s,it,X){const E=enT(s,X,it);E.ab+=it.p.d},msg:(p,s)=>`${p.d>0?"Scrubbers and controls cost money (coal most of all) and cut pollution, hospital visits and early deaths, but permits become harder to win":"Plants run cheaper and dirtier, and projects face less opposition"}. Air quality in ${sn(s.id)} is ${Math.round((s.en&&s.en.aq)||0)} on a 0-135 scale.`};
PROV.erate={sup:"full",stat:()=>0,lean:()=>.5,desc:p=>p.cap==0?"freeze electricity rates":`limit increases in electricity rates to ${p.cap} percent a year`,val:(p,x)=>p.cap<0||p.cap>10?"the cap must be between 0 and 10 percent a year":null,
 tk(s,it,X){const E=enT(s,X,it);E.rc=E.rc==null?it.p.cap:Math.min(E.rc,it.p.cap)},msg:(p,s)=>`Rate cases can no longer raise prices faster than the cap; if costs rise anyway the utility earns less than it needs, its credit weakens, it builds and maintains less, and reliability slips years later. Fuel costs still pass through.`};
PROV.eplant={sup:"full",stat:(s,p)=>p.own=="pub"?p.gw*1e3*ENP[p.src].bc/1e3/Math.max(.1,s.pop)/Math.max(1,ENP[p.src].by*4)*4*0:0,lean:p=>p.src=="coal"?-.55:p.src=="gas"?-.25:p.src=="nuc"?.05:.35,
 desc:p=>`authorize ${f2(p.gw)} GW of ${ENN[p.src].toLowerCase()} power ${p.own=="pub"?"owned and financed by the state":"built by the utility and paid for through rates"}`,val:(p,x,s)=>{if(!(p.gw>=.05&&p.gw<=5))return"a single plant must be between 50 megawatts and 5 gigawatts";if(p.src=="hyd")return"new large hydro is not modeled";return null},
 on(s,it){const E=s.en||enInit(s);if(it.rt.ap||!(G.S[s.id]===s))return;it.rt.ap=1;const j=enStart(s,it.p.src,it.p.gw,it.p.own,"authorized by law");j.law=1},off(){},
 msg:(p,s)=>{const pr=ENP[p.src],cost=p.gw*1e6*pr.bc/1e6;return`This only authorizes the project: it must still win a permit (about ${pr.py} years${p.src=="nuc"?", partly federal":""}, with opposition and possible lawsuits), then be financed (${p.own=="pub"?"the state pays about "+enUsd(cost)+" over construction":"the utility needs a healthy credit rating and adds about "+enUsd(cost)+" to the rate base on completion"}) and built (about ${pr.by} years, often late and over budget${p.src=="nuc"?"; it needs a trained nuclear workforce":""}). It cannot lower prices before it runs, and ratepayers will pay its capital cost afterwards. Operating, it would employ about ${Math.round(p.gw*pr.jb)} people.`}};
// ---------------------------------------------------------------------------------------------------- parser
const ENSRC=c=>{const o=[];if(/\b(solar|photovoltaic)\b/.test(c))o.push("sol");if(/\bwind\b/.test(c))o.push("win");if(/\b(nuclear|reactors?|atomic)\b/.test(c))o.push("nuc");if(/\b(natural gas|gas)\b/.test(c))o.push("gas");if(/\bcoal\b/.test(c))o.push("coal");if(/\b(hydro\w*)\b/.test(c))o.push("hyd");
 if(/\brenewables?\b/.test(c))for(const k of["win","sol","hyd"])if(!o.includes(k))o.push(k);if(/\b(clean (?:energy|electricity|power)|zero.carbon|carbon.free)\b/.test(c))for(const k of["win","sol","hyd","nuc"])if(!o.includes(k))o.push(k);if(/\bfossil\b/.test(c))for(const k of["coal","gas"])if(!o.includes(k))o.push(k);return ENS.filter(k=>o.includes(k))};
const ENW=/\b(electric\w*|power plants?|power stations?|generat\w*|utilit\w*|nuclear|reactors?|solar|wind|coal|natural gas|renewables?|clean (?:energy|electricity|power)|carbon|emissions?|power grid|the grid|transmission|energy|megawatt\w*|gigawatt\w*|air.pollution|scrubbers?)\b/;
PARSERS.unshift(function energy(c,ctx){const{cur}=ctx;if(!ENW.test(c))return null;const src=ENSRC(c),yrm=c.match(/\b(?:by|target)\s+(20\d\d)\b/),yr=yrm?+yrm[1]:null,dn=ctx.dn,fed=!!cur.$fed;
 if(/\b(repeal|rescind|revoke|amend|modify|revise|replace)\b/.test(c)&&/\b(act|law|statute|ordinance)\b/.test(c))return null;
 const isCt=/\b(carbon|co2|greenhouse)\b.*\b(tax|price|fee|charge)\b|\b(tax|price|fee|charge)\b.*\b(carbon|co2|emissions?)\b/.test(c),amtT=c.match(/\$\s?(\d+(?:\.\d+)?)\s*(?:per|a|\/)\s*(?:metric\s+)?ton/);
 if(isCt){if(!amtT)return{why:"give the carbon price per ton, e.g., “a carbon tax of $30 per ton on power plants”"};return{P:[{t:"ctax",d:+amtT[1]}],W:["The price applies to electricity generation only; other sectors are not modeled."]}}
 if(/\b(rates?|bills?|prices?)\b/.test(c)&&/\b(electric\w*|utility|utilities|power)\b/.test(c)&&/\b(freeze|cap|limit|hold|cut|reduce|lower)\b/.test(c)){if(fed)return{why:"retail electricity rates are set by state utility commissions; Congress cannot cap them"};
  if(/\b(freeze|hold)\b/.test(c))return{P:[{t:"erate",cap:0}],W:[]};const pc=pctOf(c);if(!pc||pc.v==null)return{why:"give the cap as a percentage a year, e.g., “limit increases in electricity rates to 3 percent a year”"};return{P:[{t:"erate",cap:+pc.v}],W:[]}}
 const subm=/\b(tax credits?|subsid\w*|production credits?|incentives?|rebates?)\b/.test(c);
 if(subm&&src.length){const m=c.match(/\$\s?(\d+(?:\.\d+)?)\s*(?:per|a|\/)\s*(?:megawatt.?hours?|mwh)/),k=c.match(/(\d+(?:\.\d+)?)\s*(?:cents?|¢)\s*(?:per|a|\/)\s*(?:kilowatt.?hours?|kwh)/),m2=c.match(/\$\s?(\d+(?:\.\d+)?)\s*(?:per|a|\/)\s*(?:kilowatt.?hours?|kwh)/);const d=m?+m[1]:k?+k[1]*10:m2?+m2[1]*1000:null;
  if(d==null)return{why:"give the credit per unit of electricity, e.g., “a production credit of $20 per megawatt-hour for solar power”"};if(dn)return{why:"to end a subsidy, repeal the law that created it"};return{P:[{t:"ecredit",src,d:+d.toFixed(2)}],W:[]}}
 if(/\b(renewable|clean)\b.*\b(standard|mandate|requirement|portfolio)\b|\b(\d+)\s*(?:percent|%)\s*(?:of (?:its |the )?(?:electricity|power)\s+)?(?:from\s+)?(?:renewables?|clean)/.test(c)){const pc=c.match(/(\d+(?:\.\d+)?)\s*(?:percent|%)/);if(!pc||!yr)return{why:"give the share and the year, e.g., “require 50 percent renewable electricity by 2040”"};return{P:[{t:"erps",pct:Math.round(+pc[1]),yr,clean:/\bclean\b|\bnuclear\b/.test(c)}],W:[]}}
 if(/\b(close|retire|phase.?out|shut(?: down)?|ban)\b/.test(c)&&/\bcoal\b/.test(c)){if(!yr)return{why:"say by when, e.g., “phase out coal power plants by 2035”"};return{P:[{t:"estd",kind:"coal",yr}],W:[]}}
 if(/\b(emissions?|carbon)\b/.test(c)&&/\b(cut|reduce|limit|cap|lower)\b/.test(c)&&/\b(power (?:plants?|sector)|electricity|utilit\w*|generat\w*)\b/.test(c)){const pc=c.match(/(\d+(?:\.\d+)?)\s*(?:percent|%)/);if(!pc||!yr)return{why:"give the cut and the year, e.g., “cut power-plant carbon emissions 60 percent by 2040”"};return{P:[{t:"estd",kind:"cut",pct:Math.round(+pc[1]),yr}],W:[]}}
 if(/\b(streamlin\w*|speed up|expedite|fast.?track|simplif\w*|shorten|accelerate|reform)\b/.test(c)&&/\b(permit\w*|licens\w*|siting|approval|review)\b/.test(c)){if(fed&&src.some(k=>k!=="nuc"))return{why:"Federal permitting reform can speed only nuclear licensing in this simulation; name nuclear alone or draft the other permit changes in the state legislature."};const pc=pctOf(c),srcs=fed?["nuc"]:src.length?src:["gas","sol","win","nuc"];if(pc&&/(?:[a-z0-9.+-]|\/\s*)$/i.test(c.slice(0,c.search(/\d+(?:\.\d+)?\s*(?:percent|percentage points?|points?|pts?)\b/))))return{why:"write the permit change as a positive decimal percentage"};if(!pc&&/\bby\s+(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|several|some|most|much|\d)\b/.test(c)&&!/\bby\s+(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:years?|months?|quarters?)\b/.test(c))return{why:"say how much faster as a percentage, e.g., “streamline solar permitting by 30 percent”"};if(pc&&pc.v===0)return{why:"give a positive percentage for permitting reform, or repeal the law that created an existing reform"};if(pc&&pc.v>70)return{why:"permit times can change by at most 70% in one bill"};return{P:[{t:"epermit",srcs,d:pc?pc.v/100:.3}],W:fed?["Federal permitting reform speeds only the federal stage (nuclear licensing); states still run their own permits."]:[]}}
 if(/\b(grid|transmission|power lines|distribution lines|electric infrastructure)\b/.test(c)&&/\b(invest\w*|fund\w*|spend\w*|build|upgrade|modernis\w*|modernize|harden)\b/.test(c)){const a=money(c);if(a==null)return{why:"give an amount for the grid, e.g., “invest $200 million a year in the electric grid”"};const pp=/\bper (?:person|resident|capita|citizen)\b/.test(c),per=period(c);if(per.bad&&!pp)return{why:per.bad};const d=pp?a*(per.m||1):a*per.m/(cur.pop*1e6);if(!(d>0))return{why:"amount is too small to matter"};return{P:[{t:"egrid",d:+d.toFixed(3)}],W:[]}}
 if(/\b(energy efficiency|weatheri[sz]ation|efficient appliances|efficiency programs?)\b/.test(c)){const a=money(c);if(a==null)return{why:"give an amount for efficiency, e.g., “$100 million a year for energy efficiency”"};const pp=/\bper (?:person|resident|capita|citizen)\b/.test(c),per=period(c);if(per.bad&&!pp)return{why:per.bad};const d=pp?a*(per.m||1):a*per.m/(cur.pop*1e6);if(!(d>0))return{why:"amount is too small to matter"};return{P:[{t:"eeff",d:+d.toFixed(3)}],W:[]}}
 if(/\b(air.pollution|emission|environmental|scrubber|pollution)\b.*\b(standards?|limits?|rules?|regulations?|controls?)\b/.test(c)&&/\b(power plants?|utilit\w*|coal|electric\w*)\b/.test(c)){const up=/\b(tighten|strengthen|stricter|toughen|raise|stronger|increase)\b/.test(c),dd=/\b(relax|weaken|ease|roll back|loosen|rescind|lower|reduce)\b/.test(c)||dn;return{P:[{t:"eenv",d:dd?-1.5:1.5}],W:[]}}
 if((/\b(authori[sz]e|approve|build|construct|finance|fund|license|site|commission)\b/.test(c)||/\d\s*(?:gigawatts?|gw|megawatts?|mw)\b/.test(c))&&src.length&&/\b(plants?|farms?|reactors?|stations?|facilit\w*|projects?|units?)\b/.test(c)){if(fed)return{why:"power plants are sited, permitted and financed by utilities and states; Congress can fund, subsidize or streamline them but cannot authorize one here"};
  if(src.length>1)return{why:"authorize one kind of plant at a time"};const m=c.match(/(\d+(?:\.\d+)?)\s*(gigawatts?|gw|megawatts?|mw)\b/);if(!m)return{why:"say how large, e.g., “authorize a 1 gigawatt nuclear plant”"};const gw=/^g/.test(m[2])?+m[1]:+m[1]/1000;if(!(gw>0))return{why:"the plant must be larger than zero"};
  return{P:[{t:"eplant",src:src[0],gw:+gw.toFixed(3),own:/\b(state.owned|publicly.owned|public power|state.financed|state bonds|owned by the state)\b/.test(c)?"pub":"util"}],W:[]}}
 return null});
