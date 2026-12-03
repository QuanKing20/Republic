"use strict";
const dt=()=>"Q"+(G.n.q%4+1)+" "+(2027+Math.floor(G.n.q/4)),act=m=>!m.P||G.off==0,nmOf=id=>(G.leg.find(m=>m.id==id)||{nm:"unknown"}).nm,news=(h,b)=>{G.news.unshift({q:dt(),h,b});if(G.news.length>70)G.news.pop()};
const bi=P=>cl(P.reduce((a,p)=>a-(p.t=="sp"&&p.k=="inf"?0:Math.sign(p.d)*.5),0)*1.3,-1,1),stat=(s,P)=>P.reduce((a,p)=>a+(p.t=="sp"?p.d:p.t=="tax"?-p.d/100*y(s)*RF[p.k]:0),0);
const D=(p,s)=>p.t=="tax"?`${p.d>0?"raise":"cut"} ${TX[p.k]} tax by ${Math.abs(p.d)} pts`:p.t=="mw"?`${p.d>0?"raise":"cut"} minimum wage by $${f2(Math.abs(p.d))} (to $${f2(s.mw+p.d)})`:p.t=="sp"?`${p.d>0?"add":"cut"} about $${Math.round(Math.abs(p.d)*s.pop)}M a year for ${CATS[p.k]}${p.means?" (means-tested)":""}`:`${p.d>0?"tighten":"loosen"} business regulation by ${f1(Math.abs(p.d))} pts`;
const why=(P,s)=>"Biggest factors: "+[...P].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).map(x=>`${x[0]} ${sg(x[1]*s)}`).join(", ")+" (points, from your side).";
