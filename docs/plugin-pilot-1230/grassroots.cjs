"use strict";
// Natural careers. One worker per career, using desktop-preview scripts and real player actions.
const {Worker, isMainThread, workerData, parentPort}=require("node:worker_threads");
const fs=require("node:fs"), path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const ROOT=path.resolve(__dirname,"../../desktop-preview"), OUT=process.env.GRASS_OUT?path.resolve(process.env.GRASS_OUT):path.resolve(__dirname,"../../../Federalis-Gallery-QA/careers");
const states=fs.readFileSync(path.join(ROOT,"src/data.js"),"utf8").match(/const RAW="([^"]+)"/)[1].split(",").map(s=>s.split(":"));
// Default reaches state Senate first. --house selects the U.S. House path for states
// without a separate state senate or for a second, explicitly recorded attempt.
// node docs/plugin-pilot-1230/grassroots.cjs
// node docs/plugin-pilot-1230/grassroots.cjs --house ND NE NJ OK
// node docs/plugin-pilot-1230/grassroots.cjs --governor NJ
// node docs/plugin-pilot-1230/grassroots.cjs --extended NJ
// node docs/plugin-pilot-1230/grassroots.cjs --citizen NJ
// node docs/plugin-pilot-1230/grassroots.cjs --competitive NJ
// node docs/plugin-pilot-1230/grassroots.cjs --verify TX NY DE
// node docs/plugin-pilot-1230/grassroots.cjs --summarize
const competitive=process.argv.includes("--competitive"),citizen=process.argv.includes("--citizen"),extended=process.argv.includes("--extended"),gov=process.argv.includes("--governor"), alternate=process.argv.includes("--house"),verify=process.argv.includes("--verify");
// --jubilee runs a new 50-year cohort, all starting at age 26 in competitive seats.
// Paired cohort, the same seats, seeds and horizon as Hall, reversing only the entry path.
// Two matched 60-year cohorts. Use separate GRASS_OUT directories.
const folio=process.argv.includes("--folio");
const mosaic=folio||process.argv.includes("--mosaic");
const hall=mosaic||process.argv.includes("--hall");
const jubilee=hall||process.argv.includes("--jubilee");
const holdout=process.argv.includes("--holdout")||jubilee;
const union=process.argv.includes("--union")||holdout;
const horizons=isMainThread?(folio?240:hall?220:jubilee?200:union?180:extended?180:120):workerData.horizons;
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
 // A direct challenge is still subject to the game's ordinary ballot and viability checks.
 if(cfg.route==="direct") {
   S["ascender-house"].route[4]=["pres","uss","gov"];
   S.direct=S["ascender-house"];
 }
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
 return {cfg,snapshots,campaigns,presQ,office:b.m.office,elections:b.m.elections,declared:b.m.declared||[],decisions:b.m.decisions.n};
}
if(!isMainThread)parentPort.postMessage(play(workerData.cfg));
else if(process.argv.includes("--summarize"))summarize();
else{
 fs.mkdirSync(OUT,{recursive:true});
 const start=Date.now(),runs=[], errors=[];
 const selected=process.argv.slice(2).filter(x=>!x.startsWith("--"));
 const rerun=process.argv.includes("--direct")||holdout;
 const prefix=mosaic?"mosaic-":hall?"hall-":jubilee?"jubilee-":holdout?"holdout-":rerun?"direct-":union?"union-":competitive?"competitive-":citizen?"citizen-":extended?"extended-":gov?"governor-":alternate?"house-":"career-";
 const queue=states.map(([st,,lean],i)=>({st,...(rerun?{route:"direct"}:union&&["ND","NE","NJ","OK"].includes(st)?{route:"ascender-house"}:gov?{route:"ascender-gov"}:alternate?{route:"ascender-house"}:{}),pt:Number(lean)>=0?"D":"R",sd:hall?79001+i:jubilee?64001+i:holdout?38501+i:rerun?26501+i:union?24501+i:competitive?16001+i:st==="NY"?7:15001+i,age:hall?24:jubilee?26:30,se:holdout||competitive?"comp":"safe",start:folio?(process.argv.includes("--organizer")?"organizer":"citizen"):mosaic?(i%2&&st!=="NY"?"citizen":"organizer"):!citizen&&i%2&&st!=="NY"?"organizer":"citizen",bg:"teacher",nm:"Jordan Ellis",ix:Number(lean)>=0?-32:32})).filter(c=>!selected.length||selected.includes(c.st));
 const goal=queue.length;
 assert.equal(new Set(states.map(s=>s[0])).size,50);assert.ok(goal>0);assert.ok(Number.isInteger(horizons)&&horizons>0);
 async function worker(){
   while(queue.length){
     const c=queue.shift();
     try{
       const r=await new Promise((resolve,reject)=>{const w=new Worker(__filename,{workerData:{cfg:c,horizons}});w.once("error",reject);w.once("message",resolve);w.once("exit",n=>{if(n)reject(Error("Worker exited "+n))})});
       runs.push(r);
       console.log(Math.round((Date.now()-start)/1000),runs.length,c.st,r.office.map(a=>a.off).join("/"),r.campaigns.filter(a=>a.k==="pres").length,r.presQ);
       const file=path.join(OUT,prefix+c.st+".json");
       if(verify)assert.deepEqual(JSON.parse(JSON.stringify(r)),JSON.parse(fs.readFileSync(file,"utf8")),"Replay mismatch "+c.st);
       else fs.writeFileSync(file,JSON.stringify(r));
     }catch(e){console.error(c.st,e.stack);errors.push(c.st);process.exitCode=1}
   }
 }
 Promise.all(Array.from({length:Math.min(jubilee?2:holdout?3:6,goal)},worker)).then(()=>{
   runs.sort((a,b)=>a.cfg.st.localeCompare(b.cfg.st));
   const report={goal,errors,horizons,runs,seconds:(Date.now()-start)/1000};
   fs.writeFileSync(path.join(OUT,verify?"verified-"+prefix+selected.join("-")+".json":mosaic?"mosaic.json":hall?"hall.json":jubilee?"jubilee.json":holdout?"holdout.json":rerun?"direct.json":union?"union.json":competitive?"competitive.json":citizen?"citizen.json":extended?"extended.json":gov?"governor.json":alternate?"house.json":selected.length?"partial.json":"grassroots.json"),JSON.stringify(report,null,2));
 });
}
// Keep unsuccessful first attempts in the denominator. A second route uses its own
// recorded starting configuration and must earn the office independently.
function summarize(){
 const read=file=>JSON.parse(fs.readFileSync(path.join(OUT,file),"utf8"));
 const first=read(mosaic?"mosaic.json":hall?"hall.json":jubilee?"jubilee.json":holdout?"holdout.json":"grassroots.json");
 assert.deepEqual(first.errors,[]);assert.equal(first.runs.length,50);
 assert.equal(new Set(first.runs.map(r=>r.cfg.st)).size,50);
 const attempts=[...first.runs];
 if(!holdout)for(const r of first.runs.filter(r=>!r.presQ)){
  for(const [prefix,route] of [["house-","ascender-house"],["governor-","ascender-gov"],["extended-","ascender"],["citizen-","ascender"],["competitive-","ascender"]]){
  const file=prefix+r.cfg.st+".json";
  if(fs.existsSync(path.join(OUT,file))){
   const second=read(file);
   if(prefix==="competitive-"){
    assert.deepEqual(second.cfg,{...r.cfg,se:"comp",sd:r.cfg.sd+1000});
   }else if(prefix==="citizen-"){
    assert.deepEqual(second.cfg,{...r.cfg,start:"citizen"});
   }else if(prefix==="extended-"){
    assert.deepEqual(second.cfg,r.cfg);
    assert.deepEqual(second.snapshots.slice(0,r.snapshots.length),r.snapshots);
    second.extended=true;
   }else assert.deepEqual(second.cfg,{...r.cfg,route});
   attempts.push(second);
  }
  }
 }
 const rows=attempts.map(r=>{
   const wins=r.elections.filter(e=>e.office==="pres"&&e.won),pres=r.office.find(x=>x.off===2);
   const played=r.extended?180:first.horizons;
   assert.equal(r.snapshots.length,played/4);
   assert.equal(r.office[0].off,-1);
   assert.equal(!!wins.length,!!r.presQ);
   assert.ok(wins.length<=2);
   if(pres)assert.equal(wins[0].q,pres.q);
   return {state:r.cfg.st,seed:r.cfg.sd,start:r.cfg.start,party:r.cfg.pt,district:r.cfg.se,
     route:r.extended?"ascender-extended":r.cfg.route||"ascender",quarters:played,decisionAttempts:r.decisions,
     firstOfficeQ:r.office.find(x=>x.off>=0)?.q||"",stateSenate:+r.office.some(x=>x.off===3),
     usHouse:+r.office.some(x=>x.off===4),usSenate:+r.office.some(x=>x.off===5),
     presidentialCampaigns:r.campaigns.filter(c=>c.k==="pres").length,
     presidentialElectionNights:r.elections.filter(e=>e.office==="pres").length,
     presidentialWins:wins.length,firstWinYear:wins[0]?.yr||"",presidentQuarters:r.presQ};
 });
 function stats(set){
   const count=k=>new Set(set.filter(x=>x[k]).map(x=>x.state)).size;
   const total=k=>set.reduce((n,x)=>n+x[k],0);
   return {careers:set.length,quarters:total("quarters"),decisionAttempts:total("decisionAttempts"),
     statesWonOffice:count("firstOfficeQ"),statesUSSenate:count("usSenate"),statesCampaignedForPresident:count("presidentialCampaigns"),
     statesWithPresidentialElection:count("presidentialElectionNights"),statesServedAsPresident:count("presidentQuarters"),
     presidentialCampaigns:total("presidentialCampaigns"),presidentialElectionNights:total("presidentialElectionNights"),
     presidentialWins:total("presidentialWins"),presidentQuarters:total("presidentQuarters"),
     withoutPresidency:[...new Set(set.map(x=>x.state))].filter(s=>!set.some(x=>x.state===s&&x.presidentQuarters))};
 }
 const report=holdout?{engineBase:folio?"66e60b235":mosaic?"9be653d1c":hall?"937d2ab7f":jubilee?"bee232fa5 + b15c5ae53":"b8742573b",player:"Age "+(hall?24:jubilee?26:30)+". Citizen or organizer, state-favored party in a competitive district. Direct presidential route. No retries, grants, browser saves or UI.",first:stats(rows)}:{engineBase:"faea93fcc",player:"Natural ascender via public game actions in an isolated desktop runtime. Age 30 teacher in a safe district (except the explicitly marked competitive follow-up), party favored by state lean. No granted offices or campaign funds. Headless, no browser rendering or persisted saves.",
   first:stats(rows.slice(0,50)),withRetries:stats(rows),alternate:rows.slice(50)};
 fs.writeFileSync(path.join(OUT,mosaic?"mosaic-summary.json":hall?"hall-summary.json":jubilee?"jubilee-summary.json":holdout?"holdout-summary.json":"grassroots-summary.json"),JSON.stringify(report,null,2));
 fs.writeFileSync(path.join(OUT,mosaic?"mosaic.csv":hall?"hall.csv":jubilee?"jubilee.csv":holdout?"holdout.csv":"grassroots.csv"),[Object.keys(rows[0]).join(","),...rows.map(x=>Object.values(x).join(","))].join("\n")+"\n");
 console.log(report);
}
