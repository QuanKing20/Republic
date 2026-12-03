"use strict";
function mem(h,id,fp){const dl=h.lean+gs()*14,p=fp||((dl+gs()*4)>0?"D":"R");return{id,nm:pick(FN)+" "+pick(LN),p,ideo:cl((p=="D"?-.45:.45)+gs()*.27,-1,1),amb:rnd(),loy:rnd(),int:rnd(),rsk:rnd(),yrs:Math.floor(rnd()*8),cash:20+rnd()*30,rel:0,mem:[],cat:pick(Object.keys(CATS)),dl,sc:0}}
function vs(o){const{dl,ci,oi,mood,ps,iD,iR,sD,sR,ex=[],nz}=o,m=cl(-dl/40,-1,1),P=[["Partisan lean",dl/2],["Economic mood",(ps=="D"?1:-1)*mood*3.5],["Ideology fit",4*(Math.abs(m-oi)-Math.abs(m-ci))],["Incumbency",iD?2.5:iR?-2.5:0],["Campaign money",2.2*Math.log10(1+sD/25)-2.2*Math.log10(1+sR/25)],...ex,["Local factors",nz===undefined?gs()*1.6:nz]];return{sh:50+P.reduce((a,x)=>a+x[1],0),P}}
const hn=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)};
function vote(m,b){const sp=b.sp;let v=1-1.1*Math.abs(m.ideo-b.i);
 if(sp.id==0)v+=.004*m.rel+(m.p==sp.p?.3*m.loy:-.1*m.loy);else v+=(m.p==sp.p?.25:-.25)*(.5+m.loy/2);
 if(m.id==sp.id)v+=1;if(b.p.some(p=>p.k==m.cat))v+=.25;
 return v-7*.7*Math.max(0,b.def)*(m.ideo>0?1.2:.4)/7*7+(hn(m.id,b.id)-.5)*.3}
const BL=[["Minimum Wage Act",-.9,s=>s.mw<11?1.3:.1,s=>[{t:"mw",d:1.5}]],["Wage Uniformity Act",.7,s=>s.mw>8?.9:-1,s=>[{t:"mw",d:7.25-s.mw}]],["Taxpayer Relief Act",.8,s=>s.tx.inc>4?1:.4,s=>[{t:"tax",k:"inc",d:-.5}]],["Jobs Competitiveness Act",.7,s=>s.inv<1?1.4:.5,s=>[{t:"tax",k:"corp",d:-1}]],["Housing Supply Reform Act",.5,s=>s.h>5.5?1.5:.3,s=>[{t:"reg",d:-2}]],["Schools Investment Act",-.4,s=>s.sp.edu<s.b.edu*1.1?1:.3,s=>[{t:"sp",k:"edu",d:150},{t:"tax",k:"inc",d:.4}]],["Infrastructure Jobs Act",0,s=>s.u>5.5?1.5:.6,s=>[{t:"sp",k:"inf",d:120},{t:"tax",k:"sal",d:.25}]],["Family Support Act",-.7,s=>s.pov>12?1.4:.5,s=>[{t:"sp",k:"wel",d:150,means:1}]],["Affordable Homes Act",-.2,s=>s.h>5.8?1.5:.3,s=>[{t:"sp",k:"hou",d:80},{t:"reg",d:-1}]],["Health Access Act",-.6,s=>.7,s=>[{t:"sp",k:"hlt",d:160},{t:"tax",k:"prop",d:.1}]],["Property Tax Relief Act",.5,s=>s.tx.prop>1.1?.9:.2,s=>[{t:"tax",k:"prop",d:-.15}]]];
const mkB=(t,p,sp,s,id)=>({id:id??G.bid++,t,p,sp:{id:sp.id,p:sp.p},i:bi(p),def:stat(s,p)/rev(s),dl:0});
function genBill(s,i,sp){let best,bs=-9;BL.forEach(c=>{const v=c[2](s)-1.3*Math.abs(i-c[1])+.35*gs();if(v>bs){bs=v;best=c}});return mkB(best[0],best[3](s),sp,s)}
function proj(s0,P,dl,title){const A=JSON.parse(JSON.stringify(s0)),B=JSON.parse(JSON.stringify(s0)),n={gap:0,inf:2.5,r:3.8,u:s0.u,h:s0.h,tb:6.6,aw:s0.w};
 for(const c of[A,B]){c.laws=c.laws||[];shiftLaws(c,-G.n.q)}
 if(P.length)B.laws.push(mkLaw(-1,title||"Proposed bill",P,0,dl));
 for(let i=0;i<8;i++){sched(A,i);sched(B,i);stepS(A,n);stepS(B,n)}return{A,B}}
