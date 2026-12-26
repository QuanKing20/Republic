"use strict";
// Local diagnostic only. Retain the old ally count to compare without a Git checkout.
const {runtime,ROOT}=require("../tests/lib/desktop-runtime.js");
const run=runtime(ROOT);
run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:45123,nm:"QA",start:"office"})');
const result=run(`(()=>{
 function reference(k,r){
  const ally=CHALL.flatMap(members).filter(m=>!m.P&&m.rel>20).length;
  const gs2=GROUPS.reduce((a,g)=>a+Math.max(0,G.grp[g[0]].rel)/25,0);
  return Math.round((12+r*18+ally*1.2+gs2)*FS[k]*(G.off<0?.7:1)*(G.n.pp==G.me.p&&k=="pres"?1.1:1)*(1+instLead().pts*.025));
 }
 const rates=["seat","gov","pres","ss","uss","ush"];
 for(const k of rates)for(const r of [0,.25,.5,.99]){
  if(fundAmt(k,r)!==reference(k,r))throw Error("Mismatch for "+k);
 }
 function batch(f){
  let sum=0;
  const start=performance.now();
  for(let i=0;i<2500;i++)sum+=f(rates[i%6],.5);
  return [performance.now()-start,sum];
 }
 const old=[],now=[];
 for(let i=0;i<13;i++){
  let a,b;
  if(i%2){b=batch(fundAmt);a=batch(reference)}
  else{a=batch(reference);b=batch(fundAmt)}
  if(a[1]!==b[1])throw Error("different results");
  if(i>=2){old.push(a[0]);now.push(b[0])}
 }
 const median=x=>x.sort((a,b)=>a-b)[5];
 return {calls:2500,pairs:11,referenceMs:median(old),candidateMs:median(now)};
})()`);
console.log(JSON.stringify(result));
