"use strict";
// Performance-only paired comparison: use unchanged gameplay policy modules in both trees.
// Each quarter must have identical serialized bytes and RNG; results are VM diagnostics.
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const roots=process.argv.slice(2,4),N=Number(process.argv[4]||60),repeat=Number(process.argv[5]||2);
const median=x=>x.slice().sort((a,b)=>a-b)[Math.floor(x.length/2)];
const sha=s=>crypto.createHash("sha256").update(s).digest("hex");
const results=[];
for(const [state,pt,seed] of [["OH","D",42],["TX","R",43]]){
 const runs=[];
 for(let rep=0;rep<repeat;rep++){
  const times=[[],[]],proc=[0,0],decays=[0,0],votes=[0,0],g=roots.map(r=>runtime(r));
  for(const x of g)x('render=()=>{};startFresh();newGame('+JSON.stringify({st:state,pt,sd:seed,nm:"Perf QA",start:"office",age:35})+');G.intro=0;MN.on=0;pid75Sync("test");globalThis.__proc=0;globalThis.__decays=0;globalThis.__votes=0;const __orig=procTick,__pow=rPower,__V=V;procTick=function(...a){const t=performance.now();try{return __orig.apply(this,a)}finally{__proc+=performance.now()-t}};rPower=function(x,y){if(x===.5)__decays++;return __pow(x,y)};V=function(...a){__votes++;return __V(...a)}');
  let hash;
  for(let q=1;q<=N;q++){
   for(const i of (q+rep)%2?[0,1]:[1,0]){const t=performance.now();g[i]('if(G.en&&!G.en.seen)enClose();if(G.cap>0&&G.camp&&inRace(G.camp))fund();tick(1);pid75Sync("test")');times[i].push(performance.now()-t);}
   const text=g.map(x=>x("saveText()"));assert.equal(sha(text[0]),sha(text[1]),state+" Q"+q+" state bytes");
   assert.equal(g[0]("R"),g[1]("R"),state+" Q"+q+" RNG");hash=sha(text[0]);
  }
  for(let i=0;i<2;i++){proc[i]=g[i]("__proc");decays[i]=g[i]("__decays");votes[i]=g[i]("__votes")}
  const caches=g[1]('typeof memoryDecayPower!=="undefined"?memoryDecayPower.size:0');assert.ok(caches<=512);
  const row={state,rep:rep+1,quarters:N,hash,medianMs:times.map(median),totalMs:times.map(x=>x.reduce((s,v)=>s+v,0)),procMs:proc,halfLifePowerCalls:decays,voteCalls:votes,cacheEntries:caches};
  runs.push(row);console.log(JSON.stringify(row));
 }
 results.push({state,medianTotalMs:[0,1].map(i=>median(runs.map(r=>r.totalMs[i]))),medianProcMs:[0,1].map(i=>median(runs.map(r=>r.procMs[i]))),runs});
}
console.log(JSON.stringify({results,exactParity:true}));
