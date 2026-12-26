"use strict";
// Isolate each process so OS peak RSS and runtime caches do not carry across runs.
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),cp=require("node:child_process");
const assert=require("node:assert/strict"),crypto=require("node:crypto");
const p95=a=>a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
function career(root,st,resume){
 global.location={search:""};
 const read=f=>fs.readFileSync(path.join(root,f),"utf8");
 for(const [,file] of read("index.html").matchAll(/src="(src\/[^"]+\.js)/g)){
  if(file==="src/media.js")break;
  if(file!=="src/opening.js")vm.runInThisContext(read(file),{filename:file});
 }
 vm.runInThisContext("render=()=>{}");
 const [sd,pt,ix,se]={OH:[861271,"D",-40,"comp"],TX:[861277,"R",55,"safe"],PA:[928853,"R",35,"up"],CA:[928859,"D",-55,"comp"]}[st];
 newGame({st,pt,ix,se,sd,nm:"Alex Lee",age:40});
 const times=[],rss=[],heap=[],restored=[];
 for(let q=1;q<=120;q++){
  const start=performance.now();
  tick(true);
  if(q>8)times.push(performance.now()-start);
  assert.equal(G.n.q,q);
  if(resume&&q%30===0){
   const backup=saveText();
   assert.ok(loadText(backup));
   restored.push(q);
   assert.ok(saveText()===backup,"continuation changed save");
  }
  if(q%10===0){
   const m=process.memoryUsage();rss.push(m.rss);heap.push(m.heapUsed);
  }
 }
 return {st,resume,restored,times,p95:p95(times),rss,heap,peakKiB:process.resourceUsage().maxRSS,
  hash:crypto.createHash("sha256").update(saveText()).digest("hex")};
}
if(process.argv[2]==="--child"){
 console.log(JSON.stringify(career(process.argv[3],process.argv[4],process.argv[5]==="true")));
}else{
 const [base,current,output]=process.argv.slice(2);
 const results={node:process.version,platform:process.platform,cpu:require("node:os").cpus()[0].model,cases:[]};
 for(const st of ["OH","TX","PA","CA"])for(const resume of [false,true]){
  const pair={st,resume};
  for(const key of (resume!==["TX","CA"].includes(st))?["current","base"]:["base","current"]){
   pair[key]=JSON.parse(cp.execFileSync(process.execPath,[__filename,"--child",key==="base"?base:current,st,String(resume)],{encoding:"utf8",timeout:240000}));
  }
  results.cases.push(pair);
  console.log(st,resume,pair.base.p95,pair.current.p95,pair.base.peakKiB,pair.current.peakKiB);
  fs.writeFileSync(output,JSON.stringify(results,null,2));
  assert.equal(pair.current.hash,pair.base.hash,"presentation change altered simulation");
  assert.equal(pair.current.hash,results.cases.find(c=>c.st===st).current.hash,"continuation diverged");
 }
 for(const key of ["base","current"])results[key]={p95:p95(results.cases.flatMap(c=>c[key].times)),peakKiB:Math.max(...results.cases.map(c=>c[key].peakKiB))};
 // Flag sustained growth separately from normal heap sawtooth. Each window
 // spans 30 quarters. Compare post-warm-up low water marks within each process.
 const growth=[];
 for(const c of results.cases){
  for(const metric of ["rss","heap"]){
   const a=c.current[metric],floor=[0,3,6,9].map(i=>Math.min(...a.slice(i,i+3)));
   if(floor.every((v,i)=>!i||v>floor[i-1])&&floor[3]>floor[0]+32*1024*1024&&floor[3]>floor[0]*1.25)
    growth.push({st:c.st,resume:c.resume,metric,floor});
  }
 }
 results.growth=growth;
 console.log(results.base,results.current,growth);
 fs.writeFileSync(output,JSON.stringify(results,null,2));
 for(const metric of ["p95","peakKiB"])assert.ok(results.current[metric]<=results.base[metric]*1.1,"over 10% regression: "+metric);
}
