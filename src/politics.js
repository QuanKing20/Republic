"use strict";
function mem(h,id,fp){const dl=h.lean+gs()*14,p=fp||((dl+gs()*4)>0?"D":"R");return{id,nm:pick(FN)+" "+pick(LN),p,ideo:cl((p=="D"?-.45:.45)+gs()*.27,-1,1),amb:rnd(),loy:rnd(),int:rnd(),rsk:rnd(),yrs:Math.floor(rnd()*8),cash:20+rnd()*30,rel:0,mem:[],cat:pick(Object.keys(CATS)),dl,sc:0}}
function vs(o){const{dl,ci,oi,mood,ps,iD,iR,sD,sR,ex=[],nz}=o,m=cl(-dl/40,-1,1),P=[["Partisan lean",dl/2],["Economic mood",(ps=="D"?1:-1)*mood*3.5],["Ideology fit",4*(Math.abs(m-oi)-Math.abs(m-ci))],["Incumbency",iD?2.5:iR?-2.5:0],["Campaign money",2.2*Math.log10(1+sD/25)-2.2*Math.log10(1+sR/25)],...ex,["Local factors",nz===undefined?gs()*1.6:nz]];return{sh:50+P.reduce((a,x)=>a+x[1],0),P}}
const hn=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)};
function vote(m,b){const sp=b.sp;let v=1-1.1*Math.abs(m.ideo-b.i);
 if(sp.id==0)v+=.004*m.rel+(m.p==sp.p?.3*m.loy:-.1*m.loy);else v+=(m.p==sp.p?.25:-.25)*(.5+m.loy/2);
 if(m.id==sp.id)v+=1;if(b.p.some(p=>p.k==m.cat))v+=.25;
 return v-7*.7*Math.max(0,b.def)*(m.ideo>0?1.2:.4)/7*7+(hn(m.id,b.id)-.5)*.3}
const BL=[["Minimum Wage Act",-.9,s=>s.mw<11?1.3:.1,s=>[{t:"mw",d:1.5}]],["Wage Uniformity Act",.7,s=>s.mw>8?.9:-1,s=>[{t:"mw",d:7.25-s.mw}]],["Taxpayer Relief Act",.8,s=>s.tx.inc>4?1:.4,s=>[{t:"tax",k:"inc",d:-.5}]],["Jobs Competitiveness Act",.7,s=>s.inv<1?1.4:.5,s=>[{t:"tax",k:"corp",d:-1}]],["Housing Supply Reform Act",.5,s=>s.h>5.5?1.5:.3,s=>[{t:"reg",d:-2}]],["Schools Investment Act",-.4,s=>s.sp.edu<s.b.edu*1.1?1:.3,s=>[{t:"sp",k:"edu",d:150},{t:"tax",k:"inc",d:.4}]],["Infrastructure Jobs Act",0,s=>s.u>5.5?1.5:.6,s=>[{t:"sp",k:"inf",d:120},{t:"tax",k:"sal",d:.25}]],["Family Support Act",-.7,s=>s.pov>12?1.4:.5,s=>[{t:"sp",k:"wel",d:150,means:1}]],["Affordable Homes Act",-.2,s=>s.h>5.8?1.5:.3,s=>[{t:"sp",k:"hou",d:80},{t:"reg",d:-1}]],["Health Access Act",-.6,s=>.7,s=>[{t:"sp",k:"hlt",d:160},{t:"tax",k:"prop",d:.1}]],["Property Tax Relief Act",.5,s=>s.tx.prop>1.1?.9:.2,s=>[{t:"tax",k:"prop",d:-.15}]]];
const mkB=(t,p,sp,s)=>({id:G.bid++,t,p,sp:{id:sp.id,p:sp.p},i:bi(p),def:stat(s,p)/rev(s),dl:0});
function genBill(s,i,sp){let best,bs=-9;BL.forEach(c=>{const v=c[2](s)-1.3*Math.abs(i-c[1])+.35*gs();if(v>bs){bs=v;best=c}});return mkB(best[0],best[3](s),sp,s)}
function parse(t,s){const P=[],bad=[];let dl=0,m;t=t.toLowerCase();
 if(m=t.match(/(?:in|after) (\d+) years?/)){dl=4*m[1];t=t.replace(m[0],"")}
 t.split(/[;\n]|\.(?!\d)/).map(x=>x.trim()).filter(Boolean).forEach(c=>{
  const v=(c.match(/(\d+(?:\.\d+)?)/)||[])[1],dn=/cut|lower|reduce|decrease|repeal|abolish|eliminate|slash|deregulat|loosen|relax|streamline/.test(c),zr=/repeal|abolish|eliminate/.test(c),to=/\bto \$?\d/.test(c);let k;
  if(k=Object.keys(TX).find(z=>c.includes(TX[z])&&c.includes("tax"))){const d=zr?-s.tx[k]:v==null?0:to?v-s.tx[k]:dn?-v:+v;d?P.push({t:"tax",k,d:+(+d).toFixed(2)}):bad.push(c)}
  else if(c.includes("minimum wage")){const d=zr?7.25-s.mw:v==null?0:/\bby \$?\d/.test(c)?(dn?-v:+v):v-s.mw;d?P.push({t:"mw",d:+(+d).toFixed(2)}):bad.push(c)}
  else if(/regulat|permit|licens|zoning|red tape/.test(c)&&!/\$/.test(c))P.push({t:"reg",d:(dn?-2:2)*(/strict|sweeping|major/.test(c)?1.5:1)});
  else if(k=Object.keys(CK).find(z=>CK[z].test(c))){const a=c.match(/\$?(\d+(?:\.\d+)?)\s*(million|billion|m\b|b\b)/);a?P.push({t:"sp",k,d:+(a[1]*(/^b/.test(a[2])?1000:1)/s.pop*(dn?-1:1)).toFixed(1),means:/means.?tested|low.income|poor/.test(c)?1:0}):bad.push(c)}
  else bad.push(c)});
 return{P,bad,dl}}
function proj(s0,P,dl){const A=JSON.parse(JSON.stringify(s0)),B=JSON.parse(JSON.stringify(s0)),n={gap:0,inf:2.5,r:3.8,u:s0.u,h:s0.h,tb:6.6,aw:s0.w};
 for(let i=0;i<8;i++){if(i==dl)P.forEach(p=>ap(B,p));stepS(A,n);stepS(B,n)}return{A,B}}
function fl(b,pv){const h=G.S[G.home],T={D:[0,0],R:[0,0]},me=G.leg[0];let yy=0,nn=0;
 if(pv==null)pv=vote(me,b)>0?1:0;
 G.leg.forEach(m=>{const vp=m.P?(G.off==0?pv:null):(vote(m,b)>0?1:0);if(vp===null){m.v=null;return}m.v=vp;T[m.p][1]++;if(vp){T[m.p][0]++;yy++}else nn++});
 let pass=yy>nn,vt=G.off==1?pv==0:Math.abs(G.gov.ideo-b.i)>1.15;if(G.off==1&&b.sp.id==0)vt=false;
 if(pass&&vt)pass=yy>=(yy+nn)*2/3;
 G.leg.forEach(m=>{if(m.P||m.v==null)return;
  if(b.sp.id==0){m.rel=cl(m.rel+(m.v?3:-2),-100,100);m.mem.push(`${dt()}: ${m.v?"backed":"opposed"} your ${b.t}`)}
  else if(b.sp.id==m.id){m.rel=cl(m.rel+(pv?4:-3),-100,100);m.mem.push(`${dt()}: you voted ${pv?"for":"against"} their ${b.t}`)}
  if(m.mem.length>3)m.mem.shift()});
 if(pass){G.laws.unshift({q:dt(),t:b.t});b.p.forEach(p=>b.dl?h.pend.push({due:G.n.q+b.dl,p}):ap(h,p))}
 news(`${b.t} ${pass?(vt?"becomes law over a veto":"becomes law"):(vt&&yy>nn?"is vetoed":"fails")} (${yy}–${nn})`,`Sponsor: ${b.sp.id==0?"you":nmOf(b.sp.id)}. ${b.p.map(p=>D(p,h)).join("; ")}. Yes votes: Democrats ${T.D[0]} of ${T.D[1]}, Republicans ${T.R[0]} of ${T.R[1]}.${vt?` Governor ${G.gov.nm} ${G.off==1?"weighed a veto":"objected to its ideology"}.`:""}${pass&&b.dl?` Takes effect in ${b.dl/4} years.`:""}`);
 return pass}
function lbills(){const h=G.S[G.home],L=G.leg.filter(m=>!m.P);G.floor=[];for(let i=0;i<2;i++){let r=rnd()*L.reduce((a,m)=>a+m.amb+.1,0),m=L[0];for(const x of L){r-=x.amb+.1;if(r<=0){m=x;break}}G.floor.push(genBill(h,m.ideo,m))}}
