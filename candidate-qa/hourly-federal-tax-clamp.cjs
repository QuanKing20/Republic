"use strict";
// Run: node candidate-qa/hourly-federal-tax-clamp.cjs desktop-preview
function run(read){
 const src=["util.js","pack.js","data.js","helpers.js","parser.js","policy.js","economy.js","econ.js"].map(read).join("\n");
 return new Function(src+"\n"+(function suite(){
 const results=[],controls=[],metrics=[],eq=(a,b)=>Math.abs(a-b)<1e-9;
 const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  const other=home==="OH"?"TX":"OH";
  function setup(){
   R=seed;G={home,off:4,me:{id:0,p:party,P:1},n:{q:0},S:{},lid:1};
   for(const st of [home,other]){G.S[st]=mk(RAW.split(",").find(a=>a.startsWith(st+":")));G.S[st].tx={inc:4.5,sal:5.5,corp:6,prop:1.1}}
  }
  const states=()=>Object.values(G.S),rate=(k="exc")=>states().map(s=>s.ftx[k]),same=(a,b)=>a.every((v,i)=>eq(v,b[i]));
  function law(t,title,fed=true){const p=parse(t,G.S[home],fed);if(p.bad.length||p.P.length!==1)throw Error(JSON.stringify({t,bad:p.bad,P:p.P}));
   const fid=G.lid;return (fed?states():[G.S[home]]).map(s=>enact(s,{t:title,p:p.P,dl:p.dl},(fed?"[Federal] ":"")+title,G.n.q,fid))}
  function advance(q){G.n.q=q;for(const s of states())sched(s,q)}
  function clipped(cut=2){setup();const L=law("cut sales tax by 2 points for 2 quarters starting in 1 quarter","Holiday");law("cut sales tax by "+cut+" points","Permanent relief");const prior=rate(),rng=R;advance(1);return {L,prior,rng}}
  check(home+" delayed federal holiday preserves intervening permanent relief",()=>{
   const {L,prior,rng}=clipped(),active=rate();advance(3);metrics.push({home,prior,active,expired:rate()});
   return prior.every(x=>eq(x,.6))&&active.every(x=>x===0)&&same(rate(),prior)&&L.every(l=>l.st==="expired")&&R===rng;
  });
  check(home+" zero federal rate cannot become a tax on expiry",()=>{
   const {prior}=clipped(2.6);advance(3);return prior.every(x=>x===0)&&rate().every(x=>x===0);
  });
  check(home+" repeal restores only applied relief and is idempotent",()=>{
   const {L,prior}=clipped();states().forEach((s,i)=>repealLaw(s,L[i].id));const once=JSON.stringify({G,R});states().forEach((s,i)=>repealLaw(s,L[i].id));
   return same(rate(),prior)&&L.every(l=>l.st==="repealed")&&once===JSON.stringify({G,R});
  });
  check(home+" packed active-law reload expires identically",()=>{
   const {prior}=clipped(),save=packText(JSON.stringify({G,R}));advance(3);const after=JSON.stringify({G,R});
   const restored=JSON.parse(unpackText(save));G=restored.G;R=restored.R;advance(3);return after===JSON.stringify({G,R})&&same(rate(),prior);
  });
  check(home+" reactivation recalculates the clipped delta",()=>{
   const {L,prior}=clipped();states().forEach((s,i)=>{const it=L[i].items[0];PROV.tax.off(s,it);it.st="enj"});
   if(!same(rate(),prior))return false;
   law("raise sales tax by 3 points","Later revenue law");const next=rate();
   states().forEach((s,i)=>{const it=L[i].items[0];PROV.tax.on(s,it);it.st="active"});
   advance(3);return same(rate(),next)&&L.every(l=>!Object.hasOwn(l.items[0].rt,"taxDelta"));
  });
  check(home+" distinct state rates retain their own applied deltas",()=>{
   setup();const L=law("cut sales tax by 2 points for 2 quarters starting in 1 quarter","Holiday");
   // Controlled divergence represents different existing federal rate histories.
   G.S[home].ftx.exc=.5;G.S[other].ftx.exc=1.25;const prior=rate();advance(1);advance(3);
   return same(rate(),prior)&&L.every((l,i)=>eq(l.items[0].rt.taxDelta,-prior[i]));
  });
  check(home+" stacked delayed tax increases respect the upper clamp on expiry",()=>{
   setup();const start=rate("inc");
   for(let i=0;i<4;i++)law("raise income tax by 8 points starting in 1 quarter","Permanent increase "+i);
   const L=law("raise income tax by 8 points for 2 quarters starting in 1 quarter","Temporary increase");
   advance(1);const active=rate("inc");advance(3);
   return active.every(x=>x===60)&&same(rate("inc"),start.map(x=>x+32))&&L.every(l=>l.st==="expired");
  });
  check(home+" ordinary federal reduction remains unchanged",()=>{
   setup();const start=rate(),L=law("cut sales tax by 1 point for 2 quarters","Ordinary relief");const active=rate();advance(2);controls.push(JSON.stringify({G,R}));
   return same(active,start.map(x=>x-1))&&same(rate(),start)&&L.every(l=>!Object.hasOwn(l.items[0].rt,"taxDelta"));
  });
  check(home+" ordinary federal increase and repeal preserve receipts",()=>{
   setup();const start=rate(),L=law("raise sales tax by 1 point for 2 quarters","Ordinary increase");const active=rate();states().forEach((s,i)=>repealLaw(s,L[i].id));controls.push(JSON.stringify({G,R}));
   return same(active,start.map(x=>x+1))&&same(rate(),start);
  });
  check(home+" legacy active federal law without delta metadata still loads",()=>{
   setup();const start=rate(),L=law("cut sales tax by 1 point for 2 quarters","Legacy relief");L.forEach(l=>delete l.items[0].rt.taxDelta);
   const restored=JSON.parse(JSON.stringify({G,R}));G=restored.G;R=restored.R;advance(2);controls.push(JSON.stringify({G,R}));return same(rate(),start);
  });
  check(home+" state-only tax holiday retains previously qualified behavior",()=>{
   setup();const s=G.S[home],before=rate();law("cut sales tax by 5.5 points for 2 quarters starting in 1 quarter","State holiday",false);law("cut sales tax by 2.75 points","State permanent cut",false);
   advance(1);const active=s.tx.sal;advance(3);controls.push(JSON.stringify({G,R}));
   return active===0&&s.tx.sal===2.75&&same(rate(),before);
  });
  check(home+" ordinary federal spending retains existing behavior",()=>{
   setup();const s=G.S[home],start=s.fg.edu,L=law("raise education spending by 5 percent for 2 quarters","Education increase");
   const active=s.fg.edu;advance(2);controls.push(JSON.stringify({G,R}));
   return active>start&&eq(s.fg.edu,start)&&L.every(l=>l.st==="expired");
  });
 }
 return {results,controls,metrics};
 }).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";
 const {results,metrics}=run(m=>fs.readFileSync(path.join(root,"src",m),"utf8"));
 for(const x of results)console.log((x.pass?"PASS ":"FAIL ")+x.name+(x.error?" "+x.error:""));
 console.log(JSON.stringify(metrics));console.log(results.filter(x=>x.pass).length+"/"+results.length+" passed");
 if(results.some(x=>!x.pass))process.exitCode=1;
}
