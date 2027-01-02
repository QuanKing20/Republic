"use strict";
// node docs/plugin-pilot-1230/balance.cjs ../Federalis-Returns-QA
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {Worker,isMainThread,workerData,parentPort}=require("node:worker_threads");
const out=path.resolve(process.argv[2]||"../Federalis-Returns-QA");
process.env.FEDERALIS_ENGINE ||= path.join(out,"desktop-preview");
const {play,states,ROOT}=require("./senate.cjs");
const plans=["standard","house","governor","governorSenate","moderate","noCampaign"];
function configs(){
 return Array.from({length:10},(_,j)=>states.flatMap(([st,,margin],i)=>plans.map(plan=>{
  const group=(i+j)%2?"favored":"underdog";
  const pt=(Number(margin)>0)===(group==="favored")?"D":"R";
  const route=plan==="house"?"ascender-house":plan==="noCampaign"?"coaster":
   plan.startsWith("governor")?"ascender-gov":"ascender";
  return {st,sd:51001+j*1000+i,group,pt,plan,route,age:30,se:"up",start:(i+Math.floor(j/2))%2?"organizer":"citizen",bg:"teacher",nm:"Jordan Ellis",ix:(pt==="D"?-1:1)*(plan==="moderate"?8:32)};
 }))).flat();
}
if(!isMainThread){
 const c=workerData;
 const {STRATEGIES:S}=require("../../tools/qa/play/strategies");
 const route=S[c.route].route;
 if(c.st==="NE")route[0]=["ush"];
 if(c.plan==="governorSenate")route[1]=["uss"];
 parentPort.postMessage(play(c,160));
}else if(require.main!==module)module.exports={configs,plans};
else {
 const queue=configs(),dir=path.join(out,"balance");
 assert.equal(queue.length,3000);
 const receipt=require(path.join(ROOT,"tools/runtime-profile/launch.cjs")).start(ROOT,{desktop:true,testPort:31076}).receipt;
 fs.mkdirSync(dir,{recursive:true});
 const pin=path.join(dir,"receipt.json");
 if(fs.existsSync(pin))assert.deepEqual(JSON.parse(fs.readFileSync(pin)),receipt);
 else fs.writeFileSync(pin,JSON.stringify(receipt));
 let n=0,fail=0;
 async function worker(){
  while(queue.length){
   const cfg=queue.shift(),file=path.join(dir,[cfg.st,cfg.sd,cfg.plan].join("-")+".json");
   try{
    if(fs.existsSync(file)){
     const r=JSON.parse(fs.readFileSync(file));assert.deepEqual(r.cfg,cfg);assert.equal(r.snapshots.at(-1).q,160);n++;continue;
    }
    const r=await new Promise((resolve,reject)=>{
     const w=new Worker(__filename,{workerData:cfg});
     w.once("message",resolve);w.once("error",reject);w.once("exit",code=>reject(Error("Worker exited "+code)));
    });
    fs.writeFileSync(file+".tmp",JSON.stringify(r));fs.renameSync(file+".tmp",file);
    console.log(++n,cfg.st,cfg.sd,cfg.plan,new Date().toISOString());
   }catch(e){console.error("ERROR",cfg,e.stack);fail++}
  }
 }
 Promise.all(Array.from({length:Number(process.env.BALANCE_JOBS)||8},worker)).then(()=>{console.log({n,fail});assert.equal(n,3000)});
}
