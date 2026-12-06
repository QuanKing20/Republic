"use strict";
// Adopted from chatgpt/save-storage-benchmark (0ea4dcf, BL-040) after running it unchanged against the integrated alpha fa3bf1b: four careers of 160-240 quarters (idle, networker, statesman, chaos),
// 33 MB of saves written to and read back from IndexedDB, every slot exact, the future after a reload identical, 0 errors (issue #65, branch reconciliation).
// BL-040: active scripted gameplay, not just idle growth. Disposable test data only.
// Existing Bot/strategy helpers are reused; Bot.file grants a minimum slot in its harness,
// so this is a scripted workload benchmark, not a claim of unassisted human gameplay.
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{pathToFileURL}=require("node:url"),{performance}=require("node:perf_hooks"),{gzipSync}=require("node:zlib");
const {chromium}=require("playwright"),{Bot}=require("../play/bot"),{STRATEGIES}=require("../play/strategies"),{load}=require("../../../tests/harness"),P=require("./provenance");
const ROOT=path.resolve(__dirname,"../../.."),URL=pathToFileURL(path.join(ROOT,"index.html")).href;
const scenarios=[{slot:"A",st:"OH",pt:"D",sd:42,strategy:"idle",quarters:160},{slot:"1",st:"OH",pt:"D",sd:42,strategy:"networker",quarters:160},{slot:"2",st:"TX",pt:"R",sd:9,strategy:"statesman",quarters:240},{slot:"3",st:"CA",pt:"D",sd:3,strategy:"chaos",quarters:240}];
// Compare semantic state, not only serialized property order. Report paths/types, not private save content.
function diffSummary(a,b,limit=24){
 const out=[],counts={};let total=0;
 function note(path,kind){total++;const group=path.split(".").slice(0,2).join(".");counts[group]=(counts[group]||0)+1;if(out.length<limit)out.push({path,kind})}
 function walk(x,y,p){
  if(Object.is(x,y))return;
  if(x===null||y===null||typeof x!=="object"||typeof y!=="object"||Array.isArray(x)!==Array.isArray(y)){note(p,"value/type");return}
  for(const k of new Set([...Object.keys(x),...Object.keys(y)])){
   const q=p+"."+k;if(!Object.hasOwn(x,k)||!Object.hasOwn(y,k)){note(q,"missing key");continue}walk(x[k],y[k],q)
  }
 }
 walk(a,b,"save");return {total,groups:counts,examples:out};
}
function career(c){
 const S=STRATEGIES[c.strategy],b=new Bot({...c,start:S.start,se:S.se||"comp",age:S.age},{label:"storage-stress",controlled:false}),samples=[];
 assert.equal(S.controlled,false);
 if(S.setup)S.setup(b);
 for(let i=0;i<c.quarters&&!b.crashed;i++){
  try{S.quarter(b,i)}catch(e){b.exception("strategy",e)}
  b.tick();
  if((i+1)%40===0||i+1===c.quarters){
   const t=performance.now(),text=b.g.run("saveText()"),serializeMs=performance.now()-t;
   const parsed=JSON.parse(text),g=parsed.G,top=Object.entries(g).map(([k,v])=>[k,JSON.stringify(v)?.length||0]).sort((a,b)=>b[1]-a[1]).slice(0,6);
   samples.push({q:g.n.q,chars:text.length,gzipBytes:gzipSync(Buffer.from(text)).length,serializeMs:+serializeMs.toFixed(2),office:b.g.run("OFF()"),retired:Object.keys(g.pool||{}).length,decisions:b.m.decisions.n,playerBills:b.m.bills.filed,actions:Object.values(b.m.actions).reduce((a,v)=>a+v,0),top});
  }
 }
 const raw=b.g.run("saveText()"),obj=JSON.parse(raw);assert.equal(obj.G.n.q,c.quarters,"career ended early "+c.strategy);
 const re=load();re.run("render=function(){}");assert.equal(re.run("loadText("+JSON.stringify(raw)+")"),true,"game rejected saved career");
 // Compare next quarter of the original and the loaded career, not only successful parsing.
 const afterLoad=re.run("saveText()"),loadDiff=diffSummary(obj,JSON.parse(afterLoad));
 b.g.run("render=function(){};tick(1)");re.run("tick(1)");
 const a=b.g.run("saveText()"),z=re.run("saveText()"),exactFuture=a===z,futureDiff=diffSummary(JSON.parse(a),JSON.parse(z));
 const result={...c,samples,errors:b.errors.length,errorExamples:b.errors.slice(0,3).map(e=>({check:e.check,actual:e.actual,q:e.q})),exactFuture,semanticFuture:futureDiff.total===0,loadDiff,futureDiff};
 console.log("Career stress:",JSON.stringify(result));return {raw,metrics:result};
}
(async()=>{
 const prov=P.capture("save-storage-active-stress"),careers=scenarios.map(career);
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),"republic-save-stress-"));let ctx;
 const launch=async()=>{ctx=await chromium.launchPersistentContext(profile,{headless:true,args:["--no-sandbox"]});const p=ctx.pages()[0]||await ctx.newPage();await p.goto(URL);await p.addScriptTag({path:path.join(ROOT,"src/save-store.js")});return p};
 const data=careers.map(({raw,metrics})=>({raw,slot:metrics.slot,q:metrics.quarters,people:metrics.samples.at(-1).retired}));
 let write,read;
 try{
  let p=await launch();
  write=await p.evaluate(async data=>{
   const store=RepublicSaveStore.create({name:"republic-active-stress"}),out=[];
   for(const d of data){const t=performance.now();await store.write(d.slot,d.raw,{q:d.q});out.push({slot:d.slot,chars:d.raw.length,writeMs:+(performance.now()-t).toFixed(2)})}
   const estimate=navigator.storage?.estimate?await navigator.storage.estimate().catch(()=>null):null;
   return {slots:out,totalChars:data.reduce((n,d)=>n+d.raw.length,0),estimate:estimate?{usage:estimate.usage,quota:estimate.quota}:null};
  },data);console.log("Four-slot write:",JSON.stringify(write));
  await ctx.close();ctx=null;p=await launch();
  read=await p.evaluate(async data=>{
   const store=RepublicSaveStore.create({name:"republic-active-stress"}),out=[];
   for(const d of data){const t=performance.now(),value=await store.read(d.slot),ms=performance.now()-t;const exact=value.text===d.raw,accepted=loadText(value.text);
    out.push({slot:d.slot,exact,accepted,q:G.n.q,people:Object.keys(G.pool||{}).length,metaExact:value.meta.q===d.q,readMs:+ms.toFixed(2)})}
   return out;
  },data);console.log("Four-slot restart and reload:",JSON.stringify(read));
  for(let i=0;i<data.length;i++){assert.equal(read[i].exact,true);assert.equal(read[i].accepted,true);assert.equal(read[i].q,data[i].q);assert.equal(read[i].people,data[i].people);assert.equal(read[i].metaExact,true)}
 }finally{if(ctx)await ctx.close();fs.rmSync(profile,{recursive:true,force:true})}
 const report={commit:prov.commit,gameHash:prov.gameHash,qaHash:prov.qaHash,careers:careers.map(x=>x.metrics),write,read,limits:["One idle and three scripted strategies; existing Bot.file has a minimum-slot harness adjustment","No production adapter integration or player data","Chromium only; no claim of unlimited capacity or power-loss durability","exactFuture compares serialized state after one quarter; failures are reported, not suppressed"]};
 fs.mkdirSync(path.join(ROOT,"qa-report"),{recursive:true});fs.writeFileSync(path.join(ROOT,"qa-report","storage-active-stress.json"),JSON.stringify(report,null,2)+"\n");
 console.log("STRESS SUMMARY:",JSON.stringify({totalChars:write.totalChars,slots:read,careers:report.careers.map(c=>({strategy:c.strategy,final:c.samples.at(-1),errors:c.errors,exactFuture:c.exactFuture}))}));
 // Storage can work even if the simulation has bugs. Report the evidence first, then fail the gate.
 assert.ok(report.careers.every(c=>c.errors===0&&c.exactFuture),"simulation/reload defect detected; see stress report");
})().catch(e=>{console.error(e);process.exitCode=1});
