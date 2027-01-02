"use strict";
// Natural careers. One worker per career, using desktop-preview scripts and real player actions.
const {Worker, isMainThread, workerData, parentPort}=require("node:worker_threads");
const fs=require("node:fs"), path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const OUT=path.resolve(process.argv[2]||"../Federalis-Senate-QA"),ROOT=path.resolve(process.env.FEDERALIS_ENGINE||path.join(OUT,"desktop-preview"));
const states=fs.readFileSync(path.join(ROOT,"src/data.js"),"utf8").match(/const RAW="([^"]+)"/)[1].split(",").map(s=>s.split(":"));
// Run from repo root against a frozen desktop-preview under the output directory.
const horizons=120;
// The worker has its own JS globals. Use the native JS context instead of a cross-context
// proxy for the simulation's heavy numerical loops. Only the shipped scripts are executed.
function load(){
 const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
 Object.assign(globalThis,{window:globalThis,MutationObserver:class{observe(){}disconnect(){}},location:{search:"",protocol:"http:",href:"http://localhost/"},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});
 for(const m of fs.readFileSync(path.join(ROOT,"index.html"),"utf8").matchAll(/<script src="([^"]+)"/g)){
  if(["src/main.js","src/install.js"].includes(m[1]))continue;
  vm.runInThisContext(fs.readFileSync(path.join(ROOT,m[1]),"utf8"),{filename:m[1]});
 }
 vm.runInThisContext("render=()=>{};MN.on=0;startFresh()");
 return {run(s,data){if(data===undefined)return vm.runInThisContext(s);
   globalThis.__qaData=JSON.parse(JSON.stringify(data));try{return vm.runInThisContext(s)}finally{delete globalThis.__qaData}
 }};
}
function play(cfg,horizons=120){
 const {Bot}=require("../../tools/qa/play/bot"),{STRATEGIES:S}=require("../../tools/qa/play/strategies");
 const b=new Bot(cfg,{load}), snapshots=[],campaigns=[],returns=[];
 assert.equal(b.errors.length,0,JSON.stringify(b.errors));assert.equal(b.state().off,-1);
 const opening=b.g.run("({party:G.me.p,state:G.home,lean:G.S[G.home].lean,dl:G.me.dl,home:G.me.dst?.dl,cit:G.me.cit})");
 assert.equal(opening.state,cfg.st);assert.equal(opening.party,cfg.pt);
 let presQ=0;
 for(let i=0;i<horizons;i++){
   S[cfg.route||"ascender"].quarter(b,i);
   const before=b.state();
   if(before.camp){
     const k=before.camp,yr=b.g.run("G.camp.yr");
     if(!campaigns.some(c=>c.k===k&&c.yr===yr))campaigns.push({q:i,k,yr});
     if(k==="uss")Object.assign(campaigns.at(-1),b.g.run("({ph:G.camp.ph,nom:G.camp.nom?.[G.me.p]?.nm})"));
   }
   b.tick();
   assert.equal(b.errors.length,0,JSON.stringify(b.errors.slice(0,1)));
   const s=b.state();assert.equal(s.q,i+1);assert.ok(s.cash>=0);
   const en=b.g.run("G.en?.pl&&G.en.k==='uss'?({yr:G.en.yr,D:G.en.D,R:G.en.R,w:G.en.w,v:G.en.fr.at(-1)}):null");
   if(en&&!returns.some(r=>r.yr===en.yr))returns.push(en);
   if(s.off===2)presQ++;
   if(s.q%4===0)snapshots.push({q:s.q,office:s.off,cash:s.cash,age:s.age,party:b.g.run("G.me.p")});
 }
 return {cfg,returns,opening,snapshots,campaigns,presQ,office:b.m.office,elections:b.m.elections,declared:b.m.declared||[],decisions:b.m.decisions.n};
}
if(require.main!==module)module.exports={play,states,ROOT,load};
else if(!isMainThread)parentPort.postMessage(play(workerData.cfg));
else {
 const receipt=require(path.join(ROOT,"tools/runtime-profile/launch.cjs")).start(ROOT,{desktop:true,testPort:30786}).receipt;
 const queue=[21001,31001,41001].flatMap(seed=>states.flatMap(([st,,margin],i)=>["underdog","favored"].map(group=>{
   const pt=(Number(margin)>0)===(group==="favored")?"D":"R";
   return {st,group,pt,sd:seed+i,age:30,se:"up",start:i%2?"organizer":"citizen",bg:"teacher",nm:"Jordan Ellis",ix:pt==="D"?-32:32,route:st==="NE"?"ascender-house":"ascender"};
 })));
 assert.equal(queue.length,300);
 const verify=process.argv.includes("--verify");
 if(verify)for(let i=queue.length-1;i>=0;i--)if(!["CT","NE","TX"].includes(queue[i].st))queue.splice(i,1);
 const dir=path.join(OUT,"runs");fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(OUT,verify?"candidate-receipt.json":"receipt.json"),JSON.stringify(receipt));
 let n=0;
 async function worker(){
   while(queue.length){
     const cfg=queue.shift(),file=path.join(dir,[cfg.st,cfg.group,cfg.sd].join("-")+".json");
     const r=await new Promise((resolve,reject)=>{
       const w=new Worker(__filename,{workerData:{cfg}});
       w.once("error",reject);w.once("message",resolve);
       w.once("exit",code=>reject(Error("Missing result "+code)));
     });
     if(verify)assert.deepEqual(JSON.parse(JSON.stringify(r)),JSON.parse(fs.readFileSync(file,"utf8")));
     else fs.writeFileSync(file,JSON.stringify(r));
     console.log(++n,cfg.st,cfg.group,cfg.sd,r.returns.length);
   }
 }
 Promise.all(Array.from({length:verify?4:10},worker)).then(()=>assert.equal(n,verify?18:300)).catch(e=>{console.error(e);process.exitCode=1});
}
