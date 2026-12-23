"use strict";
// Alternate execution order after warmup. Compare exact career snapshots, not just summary stats.
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview",n=Number(process.argv[3]||32);
assert(Number.isSafeInteger(n)&&n>4);
const state=process.argv[4]||"OH",candidate=process.argv[5]||"&tfpower=partition";
const paths=[runtime(process.argv[6]||root,"&tfpower=off"),runtime(root,candidate==="default"?"":candidate)],times=[[],[]];
for(const g of paths)g('render=()=>{};startFresh();newGame('+JSON.stringify({sd:1931,st:state,nm:"Quarter QA",pt:"D",start:"office",age:30})+');G.intro=0;MN.on=0;pid75Sync("test")');
function parity(i){assert(paths[0]("saveText()")===paths[1]("saveText()"),"replay divergence at quarter "+i)}
parity(0);
for(let i=0;i<n;i++){
 for(const j of i%2?[1,0]:[0,1]){
  const t=performance.now();
  paths[j]('if(G.en&&!G.en.seen)enClose();if(G.cap>0&&G.camp&&inRace(G.camp))fund();tick(1);pid75Sync("test")');
  if(i>=4)times[j].push(performance.now()-t)
 }
 parity(i+1);
 if((i+1)%8===0)console.log(state,i+1,"identical");
}
const results=times.map(x=>{x.sort((a,b)=>a-b);return {p50:x[x.length>>1],p95:x[Math.floor(x.length*.95)],sum:x.reduce((a,b)=>a+b,0)}});
const cache=JSON.parse(paths[1]("JSON.stringify(TF_POWER_STATS)"));
assert(cache.entries<=8192);
const tax=paths[1]('typeof erosionPowers==="undefined"?-1:erosionPowers.size');
if(tax>=0){
 assert(tax<=64);
 assert(paths[1]('(()=>{for(let i=-20;i<180;i++){const r=i/7;for(const [k,x] of [[.02,6],[.025,5],[.03,7]])if(!Object.is(base(r,k,x),Math.max(.3,1-k*rPower(Math.max(0,r-x),1.25))))return false}return erosionPowers.size<=64})()'));
}
console.log(JSON.stringify({state,n,candidate,results,cache,tax}));
