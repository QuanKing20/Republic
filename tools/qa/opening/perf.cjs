"use strict";
const fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{const b=await require("playwright").chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]}),report={};try{
for(const m of ['original','A','B','C']){
const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
await p.goto(pathToFileURL((m==='original'?process.env.BASE:process.cwd()+'/dist/FirstImpressions')+'/index.html').href+'?opening='+m);
const ctx=await p.context().newCDPSession(p);await ctx.send("HeapProfiler.collectGarbage");
report[m]=await p.evaluate(async()=>{
 startFresh();ngPid(PFL[4].i);NG.nm="Jordan Brooks";NG.age=36;
 const rows=[];
 for(let i=-1;i<6;i++){
  if(i<0)mnGo("main");else{MN.v="new";wzSet(i)}
  await Promise.all([...document.images].map(e=>{e.loading='eager';return e.decode()}));
  let times=[];for(let j=0;j<25;j++){
   let t=performance.now();render();void document.body.offsetHeight;
   if(j>=4)times.push(+(performance.now()-t).toFixed(2));
  }times.sort((a,b)=>a-b);
  rows.push({step:i,p50:times[10],p95:times[19],nodes:document.querySelectorAll('*').length})
 }
 return rows
});console.log(m,report[m].map(x=>x.p50));await p.close()}
fs.writeFileSync(require("node:path").join(process.env.OUT,"perf.json"),JSON.stringify(report,null,2))
}finally{await b.close()}})()
