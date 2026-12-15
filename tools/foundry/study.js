"use strict";
// Evaluator only. Task statements and keys stay outside participant clones.
const {hash,check,exact,id}=require("./core");

const digest=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
function integer(v,min=1,max=Number.MAX_SAFE_INTEGER){check(Number.isSafeInteger(v)&&v>=min&&v<=max,"Invalid count or budget")}
function schedule(p){
 check(p.schema===1&&digest(p.salt)&&digest(p.environment)&&digest(p.grader)&&
  typeof p.model==="string"&&p.model.trim().length>=3&&typeof p.reviewer==="string"&&p.reviewer.trim(),"Missing registration");
 integer(p.repeats,2,20);integer(p.seconds);integer(p.attempts);integer(p.tokens);
 check(Array.isArray(p.tasks),"No tasks");integer(p.tasks.length,4,100);
 const ids=new Set(),jobs=[];
 for(const t of p.tasks){
  exact(t.base);id(t.id);check(digest(t.prompt)&&digest(t.key)&&!ids.has(t.id)&&!ids.has(t.prompt)&&!ids.has(t.key)&&t.key!==t.prompt,"Duplicate or incomplete task, or a reused prompt or key digest");
  ids.add(t.id);ids.add(t.prompt);ids.add(t.key);
  integer(t.checks);integer(t.claims);integer(t.proofs);integer(t.regressionTests);
  for(let i=0;i<p.repeats;i++){
   const order=(parseInt(hash(p.salt+t.id)[0],16)+i)%2?["control","foundry"]:["foundry","control"];
   for(const arm of order)jobs.push({trial:hash(JSON.stringify([p,t.id,i,arm])),task:t.id,repeat:i,arm});
  }
 }
 for(const type of ["visual","gameplay"])check(p.tasks.filter(t=>t.kind===type).length===p.tasks.length/2,"Unbalanced tasks");
 return jobs;
}
function warnings(p){
 const w=[],bases=new Set(p.tasks.map(t=>t.base));
 if(bases.size<2)w.push("All tasks share one base commit: results cannot generalise across code states.");
 if(p.tasks.length<8)w.push("Fewer than 8 tasks: the interval below is very wide and a win/loss count is not evidence.");
 return w;
}
// Deterministic task-clustered bootstrap: repeats of one task are not independent, so the unit is the task.
function interval(byTask,salt,B=2000){
 let x=parseInt(hash(salt+"|bootstrap").slice(0,8),16)||1;const rnd=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296};
 const means=[...byTask.values()].map(a=>a.reduce((u,v)=>u+v,0)/a.length),n=means.length,draws=[];
 for(let b=0;b<B;b++){let t=0;for(let i=0;i<n;i++)t+=means[Math.floor(rnd()*n)];draws.push(t/n)}
 draws.sort((u,v)=>u-v);
 return [+draws[Math.floor(B*0.025)].toFixed(4),+draws[Math.floor(B*0.975)].toFixed(4)];
}
function score(p,records,review){
 const jobs=schedule(p),all=new Map(),used=new Set();
 check(Array.isArray(records)&&records.length===jobs.length,"Incomplete arms");
 for(const r of records){
  const job=jobs.find(x=>x.trial===r.trial);
  check(job&&!all.has(r.trial)&&digest(r.receipt)&&!used.has(r.receipt),"Missing, duplicate or unassigned trial");
  used.add(r.receipt);
  const {receipt,...grade}=r;
  check(require("node:util").isDeepStrictEqual(review(r.trial,receipt),grade),"Trial grade differs from reviewer record");
  const t=p.tasks.find(x=>x.id===job.task);
  check(r.model===p.model&&r.environment===p.environment&&r.reviewer===p.reviewer&&r.grader===p.grader&&r.base===t.base,"Changed conditions");
  check(["submitted","timeout","failed"].includes(r.status),"Missing disposition");
  integer(r.seconds,1,p.seconds);integer(r.attempts,1,p.attempts);integer(r.tokens,0,p.tokens);/* 0 = not reported by a local runner */
  if(r.status==="timeout")check(r.seconds===p.seconds,"Missing timeout cost");
  for(const k of ["checks","claims","proofs","regressionTests"])integer(r[k],0,t[k]);
  integer(r.regressions,0,r.regressionTests);
  if(t.kind==="visual"){
   check(Array.isArray(r.rubric)&&r.rubric.length===5,"Missing visual grade");
   for(const v of r.rubric)integer(v,0,4);
  }else check(r.rubric===null,"Unexpected graphics rating");
  const complete=r.status==="submitted"&&r.checks===t.checks&&r.claims===t.claims&&r.proofs===t.proofs&&r.regressionTests===t.regressionTests&&!r.regressions;
  all.set(job.trial,{completion:+complete,quality:r.checks/t.checks,accuracy:r.claims/t.claims,evidence:r.proofs/t.proofs,
   attempts:r.attempts,seconds:r.seconds,tokens:r.tokens?r.tokens:NaN,regression:+(r.regressions>0),tested:r.regressionTests/t.regressionTests,
   visual:r.rubric?r.rubric.reduce((a,b)=>a+b,0)/20:null});
 }
 const paired=[];
 for(let i=0;i<jobs.length;i+=2){
  const [a,b]=jobs.slice(i,i+2),arm=Object.fromEntries([a,b].map(j=>[j.arm,all.get(j.trial)]));
  const delta={};
  for(const k in arm.control)if(arm.control[k]!==null)delta[k]=arm.foundry[k]-arm.control[k];
  paired.push({task:a.task,repeat:a.repeat,...arm,delta});
 }
 const aggregate={};
 for(const key of Object.keys(paired[0].control)){
  const rows=paired.filter(r=>Number.isFinite(r.delta[key])),a=rows.map(r=>r.delta[key]),byTask=new Map();
  for(const r of rows){if(!byTask.has(r.task))byTask.set(r.task,[]);byTask.get(r.task).push(r.delta[key])}
  aggregate[key]={pairs:a.length,tasks:byTask.size,meanDelta:a.length?a.reduce((x,y)=>x+y,0)/a.length:null,ci95:byTask.size?interval(byTask,p.salt):null,
   higher:a.filter(x=>x>0).length,tied:a.filter(x=>!x).length,lower:a.filter(x=>x<0).length};
 }
 return {aggregate,paired,warnings:warnings(p),interval:"95% task-clustered bootstrap of the mean paired difference",trust:"Reviewed inputs required. No inference of model capability or approval."};
}
module.exports={schedule,score,warnings};
