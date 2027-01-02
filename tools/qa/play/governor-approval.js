"use strict";
// A governor's approval against the state, one line of JSON for each seed (docs/research/governor-approval.md).
// node tools/qa/play/governor-approval.js ROOT none|please|laws 0|1 <first seed> <last seed + 1>; the second figure adds a recession to the state
const [,,ROOT,mode,shock,a,b]=process.argv;const {previewLoader}=require("./preview-load");const load=previewLoader(ROOT);
const ST=["OH","PA","GA","MI","NC","CO","TX","CA","MN","WI","NY","FL"];
for(let sd=+a;sd<+b;sd++){const g=load();const o=g.run(`(()=>{MN.on=0;startFresh();newGame({st:"${ST[sd%12]}",pt:"${sd%2?"R":"D"}",sd:${sd},nm:"Rae Alder",start:"office",age:50,se:"comp",bg:"lawyer",pri:["edu"]});G.intro=0;render=()=>{};window.confirm=()=>true;
 const me=G.me;G.yrs=0;setExec("gov",me,"won");G.off=1;syncSeat();exStale();me.nid=80;const H=()=>G.S[G.home],out=[];G.pub=[];const nl=[];
 const lw=lawOf;lawOf=function(...z){const n=(G.pub||[]).length,x=appr();const r=lw.apply(this,z);if(appr()!=x)nl.push([G.n.q,x,appr(),z[0].t]);return r};
 const TX=["Spend $40 million a year on education.","Spend $30 million a year on healthcare.","Spend $40 million a year on infrastructure.","Spend $30 million a year on housing."];
 for(let i=0;i<16;i++){G.cap=4;me.pet={gov:999999};
  ${shock==1?`if(i>=3&&i<=8){H().ec.u0=(H().ec.u0||4)}`:""}
  if("${mode}"!="none"){
   if("${mode}"=="laws"&&i%4==0)try{ICH="SH";TTL="";TXT=TX[(i/4)%4|0];an();intro()}catch(e){out.err=String(e)}
   for(const s of sxOpen().slice()){const A=sxStatus(s).a;if(!A||G.cap<=0)continue;let bo=null,bw=-1e9;for(const o of A.opts){if(o.lock||CXNAV.has(o.id))continue;let w=0;try{const x=chxNow("s:"+s.id+":"+o.id),f=L=>(L||[]).filter(f=>f.t=="pub").reduce((a,f)=>a+(+f.w||0),0);w=f(x.sure)+.5*f(x.may)}catch(e){}if(w>bw){bw=w;bo=o}}if(bo)try{sxDo(s.id,bo.id)}catch(e){}}
   for(const it of G.inbox.slice()){if(it.st!="open"||it.k=="sx"||!officeInboxItem(it))continue;let bo=null,bw=-1e9;for(const o of it.opts||[]){if(o.lock||CXNAV.has(o.id))continue;let w=0;try{const x=chxNow("i:"+it.id+":"+o.id),f=L=>(L||[]).filter(f=>f.t=="pub").reduce((a,f)=>a+(+f.w||0),0);w=f(x.sure)+.5*f(x.may)}catch(e){}if(w>bw){bw=w;bo=o}}if(bo)try{inboxAct(it.id,bo.id)}catch(e){}}}
  G.mm=[];if(G.en)enClose();G.cap=4;const c0=H().cutT||0;
  ${shock==1?`if(i>=3&&i<=8){globalThis.__sh=.45}else globalThis.__sh=0;if(!globalThis.__w){globalThis.__w=1;const es=ecStep;ecStep=function(s,...r){const z=es.call(this,s,...r);if(s===G.S[G.home]&&globalThis.__sh){s.u+=globalThis.__sh;s.du+=globalThis.__sh;s.mood=cl(s.mood-.5*.6*globalThis.__sh*4,-3,3)}return z}}`:""}
  tick(1);if(G.off!=1)break;
  const K={};for(const e of G.pub||[])K[e.k]=(K[e.k]||0)+wt(e);const s=H();out.push({ap:appr(),K,u:s.u,nu:G.n.u,pov:s.pov,res:s.res,cut:(s.cutT||0)-c0,mood:s.mood,rwg:s.rwg})}
 return JSON.stringify({st:G.home,p:me.p,lean:H().lean,out,nl})})()`);console.log(JSON.stringify({sd,...JSON.parse(o)}))}
