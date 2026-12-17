"use strict";
// Separate Node-only PA cost experiment. No cached values cross runs.
const fs=require("node:fs"),assert=require("node:assert/strict");
const {hash}=require("../ch20-lib.cjs"),adapter=require("./adapter.cjs");
const report=require("../../../docs/ch32/careers.json");
assert(process.argv.includes("--ch32"));
const {node,jobs,tmp,verify}=require("../../../docs/ch28/run.cjs");
const init=adapter.loadVM;
function measure(limit){
 const stats={};
 adapter.loadVM=load=>{
  const g=init(load);
  for(const k of Object.keys(require("./math.cjs"))){
   const f=g.ctx.Math[k],cache=new Map(),s=stats[k]={calls:0,hits:0};
   g.ctx.Math[k]=x=>{
    s.calls++;
    if(!limit||x===0)return f(x);
    if(cache.has(x)){s.hits++;return cache.get(x)}
    const v=f(x);
    if(cache.size===limit)cache.clear();
    cache.set(x,v);
    return v;
   };
  }
  return g;
 };
 const job=jobs[0],run=node(job,null),steps=[];
 for(let q=0;q<=job.q;q++){
  const r=run(q,q>0);
  assert.equal(hash(r.text),report.rows[0].direct[q].node.sha256,"PA Q"+q);
  if(q)steps.push(r.step);
 }
 steps.sort((a,b)=>a-b);
 return {limit,matched:job.q+1,medianMs:(steps[15]+steps[16])/2,p95Ms:steps[30],stats};
}
try{
 verify();
 console.log(JSON.stringify({node:process.version,sd:jobs[0].sd,arms:[measure(0),measure(4096)]},null,2));
}finally{adapter.loadVM=init;fs.rmSync(tmp,{recursive:true,force:true})}
