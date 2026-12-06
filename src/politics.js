"use strict";
// ---- districts (M11): every seat belongs to a place with its own character; state lean is only the average of them
const dkw=u=>[.30*u,.32*u,.38*u,.32*(1-u),.48*(1-u),.20*(1-u)];
const ideoFor=(p,dl)=>cl((p=="D"?-1:1)*(.22+.5*Math.min(1,Math.abs(dl)/45))+gs()*.2,-1,1);
function distBuild(lean,n,id){const u=(URB[id]||70)/100,w=dkw(u),T=w.reduce((a,b)=>a+b,0),mu=DK.reduce((a,k,i)=>a+w[i]*k.off,0)/T,sd=Math.sqrt(DK.reduce((a,k,i)=>a+w[i]*(k.off-mu)*(k.off-mu),0)/T+100),out=[];
 for(let i=0;i<n;i++){let r=rnd()*T,ai=0;for(let k=0;k<6;k++){r-=w[k];if(r<=0){ai=k;break}}const raw=DK[ai].off+gs()*10;out.push({ar:DK[ai].k,dl:cl(lean+(raw-mu)/sd*DSIG,-85,85),inc:+(DK[ai].inc*(.93+rnd()*.14)).toFixed(2),ind:pick(DK[ai].ind),nm:pick(DK[ai].nm)})}return out}
const partyOf=dl=>(dl+gs()*3)>0?"D":"R";
function mem(h,id,fp,pf){pf=pf||distBuild(h.lean,1,h.id)[0];const dl=pf.dl,p=fp||partyOf(dl);return dec({id,nm:pick(FN)+" "+pick(LN),p,ideo:ideoFor(p,dl),amb:rnd(),loy:rnd(),int:rnd(),rsk:rnd(),yrs:Math.floor(rnd()*8),cash:20+rnd()*30,rel:0,mem:[],cat:pick(DK.find(k=>k.k==pf.ar).pri),dl,sc:0,ar:pf.ar})}
function vs(o){const{dl,ci,oi,mood,ps,iD,iR,sD,sR,ex=[],nz}=o,m=cl(-dl/40,-1,1),P=[["Partisan lean",dl/2],["Economic mood",(ps=="D"?1:-1)*mood*3.5],["Ideology fit",4*(Math.abs(m-oi)-Math.abs(m-ci))],["Incumbency",iD?2.5:iR?-2.5:0],["Campaign money",2.2*Math.log10(1+sD/25)-2.2*Math.log10(1+sR/25)],...ex,["Local factors",nz===undefined?gs()*1.6:nz]];return{sh:50+P.reduce((a,x)=>a+x[1],0),P}}
const hn=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)};
// the "uniform" wage a conservative reform returns to: the 2027 federal floor, kept in step with inflation, set as a level so a late-passing bill can never push wages below it
const MWFLOOR=()=>Math.round(7.25*Math.pow(1.025,G.n.q/4)*4)/4;
const BL=[["Minimum Wage Act",-.9,s=>s.mw<11*Math.pow(1.025,G.n.q/4)?1.3:-1.2,s=>[{t:"mw",d:1.5}]],["Wage Uniformity Act",.7,s=>s.mw>1.15*MWFLOOR()?.9:-1,s=>[{t:"mw",d:MWFLOOR()-s.mw,lvl:MWFLOOR()}]],["Taxpayer Relief Act",.8,s=>s.tx.inc>4?1:.4,s=>[{t:"tax",k:"inc",d:-.5}]],["Jobs Competitiveness Act",.7,s=>s.inv<1?1.4:.5,s=>[{t:"tax",k:"corp",d:-1}]],["Housing Supply Reform Act",.5,s=>s.h>5.5?1.5:.3,s=>[{t:"reg",d:-2}]],["Schools Investment Act",-.4,s=>s.sp.edu<s.b.edu*1.1?1:.3,s=>[{t:"sp",k:"edu",d:150},{t:"tax",k:"inc",d:.4}]],["Infrastructure Jobs Act",0,s=>s.u>5.5?1.5:.6,s=>[{t:"sp",k:"inf",d:120},{t:"tax",k:"sal",d:.25}]],["Family Support Act",-.7,s=>s.pov>12?1.4:.5,s=>[{t:"sp",k:"wel",d:150,means:1}]],["Affordable Homes Act",-.2,s=>s.h>5.8?1.5:.3,s=>[{t:"sp",k:"hou",d:80},{t:"reg",d:-1}]],["Health Access Act",-.6,s=>.7,s=>[{t:"sp",k:"hlt",d:160},{t:"tax",k:"prop",d:.1}]],["Property Tax Relief Act",.5,s=>s.tx.prop>1.1?.9:.2,s=>[{t:"tax",k:"prop",d:-.15}]],
 ["Safe Streets Act",.7,s=>.35+jxRise(s)*1.2,s=>[{t:"jus",k:"police",d:jb(s,"p",.14)},{t:"sent",cat:"v",m:1.2}]],["Justice Reinvestment Act",-.6,s=>.35+jxCrowdN(s)*1.4,s=>[{t:"jus",k:"prev",d:jb(s,"v",.5)},{t:"jus",k:"rehab",d:jb(s,"r",.4)},{t:"divert",cats:["d","p"]}]]];
const mkB=(t,p,sp,s,id)=>({id:id??G.bid++,t,p,sp:{id:sp.id,p:sp.p},i:bi(p),def:stat(s,p)/rev(s),dl:0});
// a named politician files the bill their own beliefs favor (their strongest areas first), not just the one that matches their left-right number
// ex: titles that may not be filed again yet (the same law is already in force or was enacted recently)
function genBill(s,i,sp,ex,hard){let best,bs=-9,ba=-1;const mm=sp&&sp.id>0&&sp.ideo!==undefined&&typeof beliefTerm=="function"?sp:null;
 BL.forEach(c=>{if(ex&&ex.has(c[0]))return;let v,a=-1;if(mm){const bt=beliefTerm(mm,pvOf(c[3](s)));const nd=c[2](s);v=nd+1.3*bt[0]*(nd>.35?1:.35)+.35*gs();a=bt[0]>0?bt[1]:-1}else v=c[2](s)-1.3*Math.abs(i-c[1])+.35*gs();if(v>bs){bs=v;best=c;ba=a}});
 if(!best)return genBill(s,i,sp,hard);const b=mkB(best[0],best[3](s),sp,s);if(ba>=0)b.ag=ba;return b}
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
function proj(s0,P,dl,title,fed,em){const A=pjBase(s0,G.n.q,em),B=JSON.parse(JSON.stringify(s0)),nB={...NATD(),u:s0.u,h:s0.h,aw:s0.w},Tq=i=>P.reduce((a,p)=>{if(p.t!="tariff")return a;const st=p.dl??dl??0,en=p.len!=null?st+p.len:p.until!=null?p.until:null;return a+(i>=st&&(en==null||i<en)?p.d:0)},0),T=P.some(p=>p.t=="tariff"),Iq=i=>P.reduce((a,p)=>{if(p.t!="immig")return a;const st=p.dl??dl??0;return a+(i>=st?p.d:0)},0),TI=P.some(p=>p.t=="immig");
 B.laws=B.laws||[];shiftLaws(B,-G.n.q);
 if(P.length){const L=mkLaw(-1,title||"Proposed bill",P,0,dl);if(fed){L.fed=1;L.items.forEach(i=>i.fed=1)}B.laws.push(L)}
 const em0=EL.m;if(em)EL.m=em;
 try{for(let i=0;i<8;i++){sched(B,i);if(T){nB.tf+=.35*(Tq(i)-nB.tf);nB.inf=2.5+.11*nB.tf;nB.gap=-.08*nB.tf}if(TI)nB.im=(nB.im||0)+.3*(Iq(i)-(nB.im||0));stepS(B,nB)}}finally{EL.m=em0}return{A,B}}
