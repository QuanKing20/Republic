"use strict";
// Natural careers. One worker per career, using desktop-preview scripts and real player actions.
const {Worker, isMainThread, workerData, parentPort}=require("node:worker_threads");
const fs=require("node:fs"), path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
// --verify compares both parties in CT, NE, NV and TX against the linked candidate.
const verify=process.argv.includes("--verify");
const ROOT=path.resolve(__dirname,verify?"../../desktop-preview":"../../../Federalis-Events-QA/unpacked/desktop-preview"), OUT=path.resolve(__dirname,"../../../Federalis-Presidency-QA");
const states=fs.readFileSync(path.join(ROOT,"src/data.js"),"utf8").match(/const RAW="([^"]+)"/)[1].split(",").map(s=>s.split(":"));
// Run node docs/plugin-pilot-1230/hard-careers.cjs. The state lean is D minus R.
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
function play(cfg){
 const {Bot}=require("../../tools/qa/play/bot"),{STRATEGIES:S}=require("../../tools/qa/play/strategies");
 const b=new Bot(cfg,{load}), snapshots=[],campaigns=[];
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
   }
   b.tick();
   assert.equal(b.errors.length,0,JSON.stringify(b.errors.slice(0,1)));
   const s=b.state();assert.equal(s.q,i+1);assert.ok(s.cash>=0);
   if(s.off===2)presQ++;
   if(s.q%4===0)snapshots.push({q:s.q,office:s.off,cash:s.cash,age:s.age,party:b.g.run("G.me.p")});
 }
 return {cfg,opening,snapshots,campaigns,presQ,office:b.m.office,elections:b.m.elections,declared:b.m.declared||[],decisions:b.m.decisions.n};
}
if(!isMainThread)parentPort.postMessage(play(workerData.cfg));
else if(process.argv.includes("--summarize"))summarize(JSON.parse(fs.readFileSync(path.join(OUT,"hard-careers.json"),"utf8")));
else {
 fs.mkdirSync(OUT,{recursive:true});
 const start=Date.now(),runs=[],errors=[];
 const receipt=require(path.join(ROOT,"tools/runtime-profile/launch.cjs")).start(ROOT,{desktop:true,testPort:30784}).receipt;
 const queue=states.flatMap(([st,,margin],i)=>["underdog","favored"].map(group=>{
   const pt=(Number(margin)>0)===(group==="favored")?"D":"R";
   return {st,group,pt,sd:21001+i,age:30,se:"up",start:i%2?"organizer":"citizen",bg:"teacher",nm:"Jordan Ellis",ix:pt==="D"?-32:32,route:st==="NE"?"ascender-house":"ascender"};
 }));
 assert.equal(queue.length,100);
 if(verify)for(let i=queue.length-1;i>=0;i--)if(!["CT","NE","NV","TX"].includes(queue[i].st))queue.splice(i,1);
 async function worker(){
   while(queue.length){
     const cfg=queue.shift();
     const file=path.join(OUT,"hard-"+cfg.group+"-"+cfg.st+".json");
     try{
       const r=await new Promise((resolve,reject)=>{
         const w=new Worker(__filename,{workerData:{cfg}});
         w.once("error",reject);w.once("message",resolve);
         w.once("exit",n=>{if(n)reject(Error("Worker exited "+n))});
       });
       runs.push(r);
       if(verify)assert.deepEqual(JSON.parse(JSON.stringify(r)),JSON.parse(fs.readFileSync(file,"utf8")));
       else fs.writeFileSync(file,JSON.stringify(r));
       console.log(Math.round((Date.now()-start)/1000),runs.length,cfg.st,cfg.group,r.opening.dl,r.presQ);
     }catch(e){console.error(cfg.st,cfg.group,e.stack);errors.push(cfg);process.exitCode=1}
   }
 }
 Promise.all(Array.from({length:6},worker)).then(()=>{
   runs.sort((a,b)=>a.cfg.st.localeCompare(b.cfg.st)||a.cfg.group.localeCompare(b.cfg.group));
   const report={receipt,errors,horizons,runs,seconds:(Date.now()-start)/1000};
   if(verify){fs.writeFileSync(path.join(OUT,"candidate-replays.json"),JSON.stringify(report,null,2));assert.equal(runs.length,8);assert.deepEqual(errors,[]);return}
   fs.writeFileSync(path.join(OUT,"hard-careers.json"),JSON.stringify(report,null,2));
   summarize(report);
 });
}

// Count distinct careers separately from races and wins. End-of-run losses
// do not erase previous service. Every outcome is derived from the engine.
function summarize(report,partial=false){
 const rows=report.runs.map(r=>{
   const {cfg,opening,office}=r;
   const sign=cfg.pt==="D"?1:-1;
   const lean=Number(states.find(([st])=>st===cfg.st)[2]);
   assert.equal(opening.lean,lean);
   assert.equal(sign*lean>0,cfg.group==="favored");
   assert.equal(opening.cit,cfg.start==="citizen"?1:2);
   assert.equal(opening.party,cfg.pt);
   assert.equal(opening.state,cfg.st);
   assert.equal(office[0].off,-1);
   assert.equal(r.snapshots.length,horizons/4);
   assert.equal(r.snapshots.at(-1).q,horizons);
   const has=off=>office.some(o=>o.off===off);
   const elections=r.elections.filter(x=>x.office==="pres"),wins=elections.filter(x=>x.won);
   const campaigns=r.campaigns.filter(x=>x.k==="pres");
   assert.equal(!!r.presQ,has(2));
   assert.ok(wins.length<=2);
   const furthest=has(2)?"President":elections.length?"Presidential election":campaigns.length?"Presidential campaign":
     has(5)?"US Senate":has(1)?"Governor":has(4)?"US House":has(3)?"State Senate":has(0)?"State House":"No office";
   return {state:cfg.st,group:cfg.group,start:cfg.start,seed:cfg.sd,party:cfg.pt,stateLeanD:lean,
     districtLeanForParty:Number((sign*opening.dl).toFixed(3)),route:cfg.route,quarters:horizons,
     firstOfficeQ:office.find(x=>x.off>=0)?.q??"",stateSenate:+has(3),usHouse:+has(4),usSenate:+has(5),
     presidentialCampaigns:campaigns.length,presidentialElectionNights:elections.length,presidentialWins:wins.length,
     presidentQuarters:r.presQ,firstWinYear:wins[0]?.yr??"",decisionAttempts:r.decisions,furthest};
 });
 const names=["underdog","favored"];
 const groups=Object.fromEntries(names.map(name=>{
   const cohort=rows.filter(r=>r.group===name);
   const count=k=>cohort.filter(r=>r[k]).length;
   const sum=k=>cohort.reduce((s,r)=>s+r[k],0);
   const list=fn=>cohort.filter(fn).map(r=>r.state);
   const districtMargins=cohort.map(r=>r.districtLeanForParty);
   return [name,{careers:cohort.length,quarters:sum("quarters"),decisionAttempts:sum("decisionAttempts"),
     citizens:cohort.filter(r=>r.start==="citizen").length,organizers:cohort.filter(r=>r.start==="organizer").length,
     statesWonOffice:count("firstOfficeQ"),statesStateSenate:count("stateSenate"),statesUSHouse:count("usHouse"),statesUSSenate:count("usSenate"),
     statesCampaignedForPresident:count("presidentialCampaigns"),statesWithPresidentialElection:count("presidentialElectionNights"),
     statesServedAsPresident:count("presidentQuarters"),presidentialCampaigns:sum("presidentialCampaigns"),
     presidentialElectionNights:sum("presidentialElectionNights"),presidentialWins:sum("presidentialWins"),presidentQuarters:sum("presidentQuarters"),
     districtMarginRange:[Math.min(...districtMargins),Math.max(...districtMargins)],nonAdverseDistrict:list(r=>r.districtLeanForParty>=0),
     withoutOffice:list(r=>!r.firstOfficeQ),withoutPresidency:list(r=>!r.presidentQuarters),
     lostAllPresidentialRaces:list(r=>r.presidentialElectionNights&&!r.presidentialWins),noPresidentialRace:list(r=>!r.presidentialElectionNights),
     byFurthest:Object.fromEntries([...new Set(cohort.map(r=>r.furthest))].map(label=>[label,list(r=>r.furthest===label)]))}];
 }));
 const pairs={both:[],favoredOnly:[],underdogOnly:[],neither:[]};
 for(const [st] of states){
   const [u,f]=names.map(name=>rows.find(r=>r.state===st&&r.group===name));
   if(partial&&(!u||!f))continue;
   assert.ok(u&&f,st);assert.equal(u.seed,f.seed);assert.equal(u.start,f.start);assert.equal(u.route,f.route);assert.notEqual(u.party,f.party);
   pairs[u.presidentQuarters?(f.presidentQuarters?"both":"underdogOnly"):(f.presidentQuarters?"favoredOnly":"neither")].push(st);
 }
 const summary={base:"b782421bc",receipt:report.receipt,seconds:report.seconds,errors:report.errors,partial,
   methodology:"Citizen or organizer, age 30, teacher. Both parties request an uphill district. State lean is Democratic minus Republican. Positive district margins favor the player. Paired seeds and starts, mirrored party and ideology. The engine selects actual districts separately. Nebraska uses the US House route. Annual snapshots, no graphical rendering or persistent saves. These runs check progression, not win probabilities.",groups,pairs};
 const fields=Object.keys(rows[0]);
 const stem=partial?"hard-progress":"hard";
 fs.writeFileSync(path.join(OUT,stem+"-careers.csv"),[fields.join(","),...rows.map(r=>fields.map(k=>r[k]).join(","))].join("\n")+"\n");
 fs.writeFileSync(path.join(OUT,stem+"-summary.json"),JSON.stringify(summary,null,2)+"\n");
 console.log("paired careers",rows.length,"presidencies",groups.underdog.statesServedAsPresident,groups.favored.statesServedAsPresident);
 if(!partial){
   assert.equal(rows.length,100);assert.deepEqual(report.errors,[]);
   assert.ok(Object.values(groups).every(g=>g.careers===50));
 }
}
