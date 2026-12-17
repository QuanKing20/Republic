"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {hash}=require("../../tools/qa/ch20-lib.cjs");
const {receipt,base}=require("./run.cjs");
const gold=require("../ch32/careers.json");
const names=Object.keys(require("../../tools/qa/ch32/math.cjs"));
function validate(rows){
 const drift=[];
 const identity=receipt();
 assert.equal(identity["../ch32/careers.json"],"2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9");
 assert.equal(rows.length,20,"missing trial");
 for(const [ix,r] of rows.entries()){
  const i=Math.floor(ix/4),j=ix%4,g=gold.rows[i];
  assert.deepEqual([r.i,r.j,r.arm,r.seed],[i,j,(i%2?"BAAB":"ABBA")[j],g.job.sd],"trial order");
  assert.equal(r.base,base);
  assert.deepEqual(r.identity,identity,"source receipt");
  assert.deepEqual([r.runtime,r.version],[gold.node,gold.browser],"runtime identity");
  for(const key of ["node","chrome","toNode","toBrowser"]){
   const a=r[key];
   const target=key==="toNode"?g.browserToNode:key==="toBrowser"?g.nodeToBrowser:
    g.direct.map(x=>x[key==="node"?"node":"browser"]);
   const trace=target.map(x=>[x.q,x.utf8,x.sha256,x.rng[0],x.rng[1],x.off,x.change,x.elections]);
   assert.equal(a.trace,hash(JSON.stringify(trace)),"state transcript");
   assert.equal(a.count,target.length,"checkpoint coverage");
   assert.equal(a.samples.length,target.length-1,"sample count");
   assert(a.samples.every(p=>p.length===2&&p.every(t=>Number.isFinite(t)&&t>0)),"invalid timings");
   assert([a.heap,a.rss].every(n=>Number.isSafeInteger(n)&&n>0),"memory receipt");
   assert.deepEqual(Object.keys(a.stats).sort(),names.slice().sort());
   for(const name of names){
    const {calls,hits,evicted,peak}=a.stats[name];
    assert([calls,hits,evicted,peak].every(n=>Number.isSafeInteger(n)&&n>=0),"invalid counter");
    // NGD() runs once before the player starts. See menu.cjs.
    const counts=rows.slice(i*4,i*4+4).map(t=>t[key].stats[name].calls);
    const delta=Math.max(...counts)-Math.min(...counts);
    if(j===0&&delta)drift.push({seed:r.seed,key,name,counts,delta});
    if(name!=="sin"||key==="node"||key==="toNode")assert.equal(delta,0,"different workload");
    assert(peak<=4096&&evicted%4096===0&&hits+evicted<=calls,"cache bounds");
    if(r.arm==="A")assert.equal(peak+evicted+hits,0,"uncached activity");
    else{
     const other=rows[i*4+(i%2?0:1)][key].stats[name];
     if(name!=="sin"||other.calls===calls)assert.deepEqual(a.stats[name],other,"cache replay");
     else {
      assert(peak===4096&&hits+evicted+4096>=calls,"sine miss accounting");
      assert.equal(calls-hits,other.calls-other.hits,"changed sine misses");
     }
     if(name==="sin")assert(hits>0&&peak>0,"inactive cache");
    }
   }
  }
 }
 return drift;
}
const round=x=>+x.toFixed(2);
function times(values){
 const a=values.slice().sort((a,b)=>a-b);
 return [round((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2),round(a[Math.ceil(a.length*.95)-1])];
}
function metrics(rows,key){
 const a=rows.map(r=>r[key]),samples=a.flatMap(x=>x.samples);
 const counters=a.flatMap(x=>Object.values(x.stats));
 const total=k=>counters.reduce((sum,c)=>sum+c[k],0);
 const peak=k=>round(Math.max(...a.map(x=>x[k]))/1048576);
 return {n:samples.length,step:times(samples.map(p=>p[0])),save:times(samples.map(p=>p[1])),
  sumMs:round(samples.reduce((sum,p)=>sum+p[0],0)),rssMiB:peak("rss"),heapMiB:peak("heap"),
  medianRssMiB:times(a.map(x=>x.rss/1048576))[0],medianHeapMiB:times(a.map(x=>x.heap/1048576))[0],
  calls:total("calls"),hits:total("hits"),evicted:total("evicted")};
}
function summarize(rows){
 const drift=validate(rows);
 const arms=group=>Object.fromEntries(["node","chrome"].map(key=>[key,
  Object.fromEntries(["A","B"].map(arm=>[arm,metrics(group.filter(r=>r.arm===arm),key)]))]));
 return {drift,all:arms(rows),pairs:[0,1].map(p=>arms(rows.filter(r=>Math.floor(r.j/2)===p))),
  jobs:gold.rows.map((g,i)=>({seed:g.job.sd,...arms(rows.filter(r=>r.i===i))}))};
}
module.exports={validate,summarize};
if(require.main===module){
 const dir=process.argv[2];
 const rows=dir?Array.from({length:20},(_,k)=>JSON.parse(fs.readFileSync(path.join(dir,Math.floor(k/4)+"-"+k%4+".json")))):require("./runs.json");
 const summary=summarize(rows);
 if(dir)fs.writeFileSync(path.join(__dirname,"runs.json"),"[\n"+rows.map(r=>JSON.stringify(r)).join(",\n")+"\n]\n",{flag:"wx"});
 console.log(JSON.stringify(summary,null,2));
}
