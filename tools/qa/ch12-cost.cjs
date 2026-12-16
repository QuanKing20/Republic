"use strict";
// Capture selector-only timings without stack traces or audit arrays. No game ticks.
const assert=require("node:assert/strict");
const {performance}=require("node:perf_hooks");
const {load}=require("../../tests/harness");
const input=require("../../docs/ch12/results.json").oh.decisions[22];
const g=load();g.ctx.clock=()=>performance.now();
const result=g.run("("+experiment.toString()+")(__qaData)",{roster:input.roster,state:input.state});
assert.equal(result.first.native,process.versions.node.startsWith("22.")?result.first.binary:result.first.plain);
console.log(JSON.stringify({node:process.version,v8:process.versions.v8,...result},null,1));
function experiment({roster,state}){
 const cmp=(a,b)=>b[1]*rnd()-a[1]*rnd();
 function insert(scan){
  const a=roster.slice();let n=1;
  if(scan){
   const desc=cmp(a[1],a[0])<0;
   for(n=2;n<a.length&&(cmp(a[n],a[n-1])<0)===desc;n++){}
   if(desc)a.splice(0,n,...a.slice(0,n).reverse());
  }
  for(let i=n;i<a.length;i++){
   const x=a[i];let l=0,r=i;
   while(l<r){const m=(l+r)>>1;if(cmp(x,a[m])<0)r=m;else l=m+1}
   a.splice(i,1);a.splice(l,0,x);
  }
  return a[0][0];
 }
 const choices={native:()=>roster.slice().sort(cmp)[0][0],binary:()=>insert(true),plain:()=>insert(false),
  keys:()=>{const scores=roster.map(x=>x[1]*rnd());return roster[scores.indexOf(Math.max(...scores))][0]}};
 const names=Object.keys(choices),first={},counts={},times={},samples=10000;
 for(const name of names){R=state;first[name]=choices[name]();times[name]=[]}
 // Rotate order. Same deterministic stream origin each batch. Only one batch contributes counts.
 for(let round=0;round<=8;round++)for(let i=0;i<names.length;i++){
  const name=names[(i+round)%names.length],fn=choices[name],tally={};
  R=state;const start=clock();
  for(let n=0;n<samples;n++){const id=fn();tally[id]=(tally[id]||0)+1}
  const us=(clock()-start)*1000/samples;
  if(round)times[name].push(us);
  counts[name]=tally;
 }
 return {first,samples,counts,times};
}
