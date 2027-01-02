"use strict";
// Explicit opt-in public telemetry. Only allowlisted fields; never publish raw logs, screenshots,
// prompts, saves, model text, filesystem paths, credentials, or personal browser data.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const {promisify}=require("node:util"),exec=promisify(cp.execFile);
const REMOTE="https://github.com/QuanKing20/Federalis.git",REF="refs/heads/qa-local-reports";
const STATES=["running","stopped","model-stopped","step-budget-reached","stalled","error","incomplete"];
const KINDS=["click","fill","select","hover","scroll","key","note","done"];
const OFFICES=["Private citizen","Community organizer","Former official","State Representative","State Senator","U.S. Representative","U.S. Senator","Governor","President","State legislator"];
const LABELS=["Office","Stories","People","Elections","State","Economy","Justice","Energy","Legislature","Draft","Laws","Press","Executive","Courts","History","Advance a quarter","Advance a year","Knock doors in your district (1 slot)","Host a house meeting on your top issue (1 slot)","Work the county party committees (1 slot)","Hold a kitchen-table fundraiser (1 slot)","Speak at the public meeting (1 slot)","Back","← Back","Close","Return to office"];
const HANDLERS=["sxDo","inboxAct","cdAsk","cdFile","cdCancel","cdSel","balDrive","fund","nq","outreach","prepDebate","appear","fieldBuy","openPro","platToggle","platSet","tab","dfAccept","dfReview","an","focusBill","talk","cvAct","offerAm","rally"];
const TAGS=["button","input","textarea","select","summary","a","path","g","div","span"];
const n=x=>Number.isFinite(x)&&x>=0?Math.min(x,1e12):null;
const allow=(x,list)=>list.includes(x)?x:null;
const stamp=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)?x:null;
function category(x){
 x=String(x||"");
 if(/unsupported scroll/i.test(x))return "invalid-scroll";
 if(/unknown current control|unknown current action choice/i.test(x))return "unknown-control-id";
 if(/missing or invalid action value|unexpected click or hover payload|unexpected action text/i.test(x))return "invalid-action-value";
 if(/unterminated|unexpected end|expected property/i.test(x))return "malformed-json";
 if(/invalid model reply|malformed action/i.test(x))return "invalid-model-reply";
 if(/incompatible with control/i.test(x))return "control-type-mismatch";
 if(/repeated ineffective|repeated cycle|navigation alternative/i.test(x))return "navigation-loop";
 if(/intercepts pointer|not receiving pointer/i.test(x))return "pointer-obstruction";
 if(/not visible|outside of the viewport/i.test(x))return "visibility";
 if(/not editable|not an input|not a select/i.test(x))return "control-type-mismatch";
 if(/detached|not attached/i.test(x))return "detached-control";
 if(/timeout|timed out/i.test(x))return "timeout";
 if(/four consecutive browser/i.test(x))return "consecutive-action-failures";
 if(/inference failed/i.test(x))return "inference-failure";
 if(/guided setup/i.test(x))return "setup-failure";
 return "other";
}
function summary(r){
 const h=Array.isArray(r.history)?r.history:[],a=h.filter(x=>x.action);
 const errors=h.filter(x=>x.stage==="model/validation"||x.result?.startsWith("action failed:")).slice(-40);
 const career=r.currentCareer||r.startCareer||{};
 const metrics=a.filter(x=>Number.isFinite(x.metrics?.totalMs)).map(x=>x.metrics.totalMs).sort((a,b)=>a-b);
 return {schema:1,revision:typeof r.revision==="string"&&/^[a-f0-9]{40}$/.test(r.revision)?r.revision:null,
 model:allow(r.model,["qwen3-vl:4b-instruct","qwen3-vl:8b-instruct","qwen3.5:9b","mimo-v2.6:9b","qwen3.8:27b"]),context:[4096,8192,12288,16384].includes(r.context)?r.context:null,thinking:allow(r.thinking,["on","off"]),strategy:allow(r.strategy,["career","coverage","targeted"]),actionProtocol:allow(r.actionProtocol,["legacy","choice"]),setup:allow(r.setup,["guided","legislator","explore"]),
 startedAt:stamp(r.startedAt),updatedAt:stamp(r.updatedAt),endedAt:stamp(r.endedAt),
 state:allow(r.state,STATES),step:n(r.step),actions:a.length,careerStarted:r.careerStarted===true,paintedSceneVerified:r.paintedSceneVerified===true,paintedPortraitVerified:r.paintedPortraitVerified===true,
 career:{quarter:n(career.quarter),office:allow(career.office,OFFICES),slots:n(career.slots),filing:typeof career.filing==="boolean"?career.filing:null,campaign:allow(career.campaign,["none","seat","ss","ush","uss","gov","pres"]),home:typeof career.home==="string"&&/^(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)$/.test(career.home)?career.home:null},
 changedActions:n(r.changedActions),novelActions:n(r.novelActions),distinctObservedStates:n(r.distinctObservedStates),quarterAdvances:n(r.quarterAdvances),scrollActions:a.filter(x=>x.action.kind==="scroll").length,
 assistedActions:n(r.assistedActions)||0,recoveryActions:n(r.recoveryActions)||0,
 actionFailures:a.filter(x=>x.result?.startsWith("action failed:")).length,modelErrors:h.filter(x=>x.stage==="model/validation").length,normalizedReplies:a.filter(x=>x.metrics?.ignoredActionText===true).length,browserErrors:Array.isArray(r.errors)?r.errors.length:0,
 medianInferenceMs:metrics.length?n(metrics[Math.floor(metrics.length/2)]):null,
 failure:r.failure?category(r.failure):null,
 actionCounts:Object.fromEntries(KINDS.map(k=>[k,a.filter(x=>x.action.kind===k).length])),
 outcomes:r.outcomes?{...Object.fromEntries(["storyDecisions","platformIssues","playerBills","activeBills","billsEnacted","policiesReviewed","commitmentsRecorded","commitmentsKept","electionsWon","petitions","organization"].map(key=>[key,n(r.outcomes[key])])),campaignDebated:typeof r.outcomes.campaignDebated==="boolean"?r.outcomes.campaignDebated:null,heldOffice:r.outcomes.heldOffice===true,office:Number.isInteger(r.outcomes.office)&&r.outcomes.office>=-1&&r.outcomes.office<=5?r.outcomes.office:null}:null,
 screenVisits:Object.fromEntries(["Office","Stories","People","Elections","Draft","Legislature","Economy","Justice","Energy","Courts","Executive","State","News","History","Laws"].map(k=>[k,a.filter(x=>x.afterScreen===k&&x.beforeScreen!==k).length])),
 actionSources:Object.fromEntries(["model","recovery","scripted-assist"].map(k=>[k,a.filter(x=>x.source===k).length])),
 handlerCounts:Object.fromEntries(HANDLERS.map(k=>[k,a.filter(x=>x.handler===k).length])),
 changedHandlerCounts:Object.fromEntries(HANDLERS.map(k=>[k,a.filter(x=>x.handler===k&&x.result==="ok"&&x.observedChange===true).length])),
 recentActions:a.slice(-25).map(x=>({step:n(x.step),kind:allow(x.action.kind,KINDS),control:allow(x.control,LABELS),handler:allow(x.handler,HANDLERS),controlTag:allow(x.controlTag,TAGS),controlId:n(x.action.id),source:allow(x.source,["model","recovery","scripted-assist"]),changed:x.observedChange===true,quarter:n(x.afterCareer?.quarter),failed:!!x.result?.startsWith("action failed:")})),
 recentFailures:errors.map(x=>({step:n(x.step),kind:allow(x.action?.kind,KINDS),control:allow(x.control,LABELS),handler:allow(x.handler,HANDLERS),controlTag:allow(x.controlTag,TAGS),controlId:n(x.action?.id),category:category(x.error||x.result),inputTokens:n(x.metrics?.inputTokens),outputTokens:n(x.metrics?.outputTokens),doneReason:allow(x.metrics?.doneReason,["stop","length"])}))};
}

/* Local evidence extraction only. Never replay transient control IDs blindly.
 * The complete original history stays on disk; this index links to it. */
function failureEvidence(r){
 const h=Array.isArray(r.history)?r.history:[], errors=Array.isArray(r.errors)?r.errors:[], actionFailures=[],browserFailures=[], modelCategories={};
 const step=x=>Number.isInteger(x)&&x>=1&&x<=500?x:null;
 const hash=x=>typeof x==="string"&&/^[a-f0-9]{24}$/.test(x)?x:null;
 const entry=(x,kind)=>{
  const k=step(x.step), prefix=k===null?null:String(k).padStart(3,"0");
  return {kind,step:k,category:kind==="browser"?allow(x.kind,["pageerror","console"])||"other":category(x.result),
   actionKind:allow(x.action?.kind,KINDS),handler:allow(x.handler,HANDLERS),beforeState:hash(x.beforeState),afterState:hash(x.afterState),
   screenshot:prefix?prefix+".png":null,observation:prefix?prefix+".json":null};
 };
 for(const x of h){
  if(x.stage==="model/validation"){const k=category(x.error);modelCategories[k]=(modelCategories[k]||0)+1}
  if(typeof x.result==="string"&&x.result.startsWith("action failed:"))actionFailures.push(entry(x,"action"));
 }
 for(const x of errors)browserFailures.push(entry(x,"browser"));
 const attempted=HANDLERS.filter(k=>h.some(x=>x.handler===k&&x.action));
 const changed=HANDLERS.filter(k=>h.some(x=>x.handler===k&&x.action&&x.result==="ok"&&x.observedChange===true));
 return {schema:1,revision:typeof r.revision==="string"&&/^[a-f0-9]{40}$/.test(r.revision)?r.revision:null,state:allow(r.state,STATES),
  endedAt:stamp(r.endedAt),actionFailures,browserFailures,modelCategories,coverage:{attempted,changed,notAttempted:HANDLERS.filter(k=>!attempted.includes(k))},
  evidence:["report.json","trace.zip"],replayStatus:"not-replayed"};
}
function localReproPlan(){
 const root=path.resolve(process.env.FEDERALIS_LOCAL_QA_HOME||path.join(process.env.LOCALAPPDATA||os.tmpdir(),"Federalis","local-qa"));
 const ptr=JSON.parse(fs.readFileSync(path.join(root,"latest.json"),"utf8"));
 if(typeof ptr.dir!=="string")throw Error("Missing run directory");
 const dir=fs.realpathSync(ptr.dir),realRoot=fs.realpathSync(root);
 if(path.dirname(dir)!==realRoot||!/^run-[A-Za-z0-9_-]+$/.test(path.basename(dir)))throw Error("Invalid local QA run directory");
 const r=JSON.parse(fs.readFileSync(path.join(dir,"report.json"),"utf8"));
 if(!r.endedAt||r.state==="running")throw Error("Run is not complete; wait for finalized trace");
 const plan=failureEvidence(r);
 if(!plan.revision)throw Error("No verified-format source revision in report");
 const present=name=>fs.existsSync(path.join(dir,name));
 for(const entry of [...plan.actionFailures,...plan.browserFailures]){
  if(entry.screenshot&&!present(entry.screenshot))entry.screenshot=null;
  if(entry.observation&&!present(entry.observation))entry.observation=null;
 }
 plan.evidence=plan.evidence.filter(present);
 // A trace can still be finalizing after endedAt was written. Do not call it present/ready without a file.
 console.log(JSON.stringify(plan,null,2));
 console.log("Local evidence folder:",dir);
 console.log("Review the trace and original action history at the listed steps. This is a reproduction index, not a reproduced defect.");
}

async function publish(r){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"Federalis-telemetry-"));
 const env={...process.env,GIT_TERMINAL_PROMPT:"0",GCM_INTERACTIVE:"Never",GIT_AUTHOR_NAME:"Federalis QA",GIT_AUTHOR_EMAIL:"federalis-qa@users.noreply.github.com",GIT_COMMITTER_NAME:"Federalis QA",GIT_COMMITTER_EMAIL:"federalis-qa@users.noreply.github.com"};
 // Never run git against the primary checkout. No force pushes, no checkout of remote content.
 const git=async(args)=>(await exec("git",args,{cwd:dir,env,timeout:20000,windowsHide:true,maxBuffer:1024*1024})).stdout.trim();
 try{
  await git(["init","-q"]);
  let parent=null;
  let remote=null;
  try{remote=await git(["ls-remote","--exit-code",REMOTE,REF]);}catch(e){if(e.code!==2)throw e}
  if(remote!==null){if(!/^[a-f0-9]{40}\s+refs\/heads\/qa-local-reports$/.test(remote))throw Error("Unexpected remote response");await git(["fetch","--no-tags","--depth=1",REMOTE,REF]);parent=await git(["rev-parse","FETCH_HEAD"]);}
  fs.writeFileSync(path.join(dir,"latest.json"),JSON.stringify(summary(r),null,2)+"\n");
  await git(["-c","core.hooksPath="+path.join(dir,"no-hooks"),"add","--","latest.json"]);
  const tree=await git(["write-tree"]),args=["-c","commit.gpgsign=false","commit-tree",tree];
  if(parent)args.push("-p",parent);
  args.push("-m","Federalis local QA diagnostic snapshot");
  const commit=await git(args);
  await git(["-c","core.hooksPath="+path.join(dir,"no-hooks"),"push",REMOTE,commit+":"+REF]);
  return commit;
 }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});}
}

/* Read-only storage inventory. No automated deletion of traces, reports or saves. */
function diskInventory(root){
 const real=fs.realpathSync(root);
 let latest=null,pointer="unavailable";
 try{const p=JSON.parse(fs.readFileSync(path.join(real,"latest.json"),"utf8"));const dir=fs.realpathSync(p.dir);if(path.dirname(dir)===real){latest=dir;pointer="resolved"}}catch{}
 const totals={bytes:0,files:0,skipped:0},runs=[];
 const scan=(dir,t,visited)=>{
  const current=fs.realpathSync(dir);
  if(!current.startsWith(real+path.sep)||visited.has(current)){t.skipped++;return}
  visited.add(current);
  for(const name of fs.readdirSync(dir)){
   const file=path.join(dir,name);
   try{const st=fs.lstatSync(file);if(st.isSymbolicLink()){t.skipped++;continue}
    if(st.isDirectory())scan(file,t,visited);
    else if(st.isFile()){t.bytes+=st.size;t.files++}
   }catch{t.skipped++}
  }
 };
 for(const e of fs.readdirSync(real,{withFileTypes:true})){
  if(!/^(run|replay)-[A-Za-z0-9_-]+$/.test(e.name)||!e.isDirectory()||e.isSymbolicLink())continue;
  const dir=path.join(real,e.name);
  try{if(path.dirname(fs.realpathSync(dir))!==real)continue;
   const t={bytes:0,files:0,skipped:0};scan(dir,t,new Set());
   let endedAt=null,state=null,revision=null;
   try{const file=path.join(dir,e.name.startsWith("run-")?"report.json":"replay-result.json");if(!fs.lstatSync(file).isSymbolicLink()){const j=JSON.parse(fs.readFileSync(file,"utf8"));endedAt=stamp(j.endedAt);state=allow(j.state,[...STATES,"matched-prefix","diverged-or-error","runtime-changed"]);revision=typeof j.revision==="string"&&/^[a-f0-9]{40}$/.test(j.revision)?j.revision.slice(0,12):null}}catch{}
   runs.push({name:e.name,...t,state,endedAt,revision,latest:latest===fs.realpathSync(dir),retention:"preserve"});
   totals.bytes+=t.bytes;totals.files+=t.files;totals.skipped+=t.skipped;
  }catch{totals.skipped++}
 }
 runs.sort((a,b)=>b.bytes-a.bytes||a.name.localeCompare(b.name));
 return {schema:1,scope:"local generated QA run/replay folders only",pointer,...totals,runs,note:"Logical file sizes, not actual disk allocation. Live runs may change during scan. Nothing deleted."};
}
function localDiskUsage(){
 const root=path.resolve(process.env.FEDERALIS_LOCAL_QA_HOME||path.join(process.env.LOCALAPPDATA||os.tmpdir(),"Federalis","local-qa"));
 console.log(JSON.stringify(diskInventory(root),null,2));
}

function selfTest(){
 const assert=require("node:assert/strict");
 const secret="PRIVATE-SECRET-PATH-TOKEN";
 const r={revision:"a".repeat(40),model:"qwen3-vl:4b-instruct",state:"error",goal:secret,currentCareer:{name:secret,office:"Private citizen",home:"OH",quarter:2},history:[{step:3,action:{kind:"fill",id:7,value:secret,reason:secret},control:secret,result:"action failed: timeout "+secret,metrics:{totalMs:300}},{step:4,stage:"model/validation",error:"Invalid model reply: "+secret,metrics:{inputTokens:4093,outputTokens:3,doneReason:"length"}}],errors:[{message:secret}],failure:"Four consecutive browser failures; "+secret};
 const s=summary(r),j=JSON.stringify(s);
 assert.ok(!j.includes(secret));assert.equal(s.career.quarter,2);assert.equal(s.actionFailures,1);assert.equal(s.modelErrors,1);assert.equal(s.recentFailures[0].category,"timeout");assert.equal(s.recentFailures[1].inputTokens,4093);assert.equal(s.failure,"consecutive-action-failures");assert.equal(s.browserErrors,1);assert.equal(s.recentActions[0].control,null);assert.equal(summary({currentCareer:{home:"XX",office:secret}}).career.home,null);
 assert.equal(summary({history:[{action:{kind:"click",id:1},handler:secret,controlTag:secret,result:"action failed: timeout"}]}).recentFailures[0].handler,null);assert.equal(summary({history:[{action:{kind:"click",id:1},handler:"cdFile",controlTag:"button"}]}).handlerCounts.cdFile,1);
 const c=summary({strategy:"coverage",history:[{action:{kind:"click",id:1},handler:"fund",result:"ok",observedChange:true},{action:{kind:"click",id:2},handler:"fund",result:"action failed: timeout",observedChange:true},{action:{kind:"click",id:3},handler:"fund",result:"ok",observedChange:false}]});
 assert.equal(summary({actionProtocol:"choice"}).actionProtocol,"choice");assert.equal(summary({actionProtocol:secret}).actionProtocol,null);
 assert.equal(summary({outcomes:{storyDecisions:2,playerBills:1,organization:8,office:0,heldOffice:true,secret}}).outcomes.storyDecisions,2);assert.ok(!JSON.stringify(summary({outcomes:{secret}})).includes(secret));
 const outcomes=summary({setup:"legislator",outcomes:{activeBills:2,billsEnacted:1,policiesReviewed:1,commitmentsKept:3,electionsWon:2,campaignDebated:true,secret}});
 assert.equal(outcomes.setup,"legislator");assert.equal(outcomes.outcomes.commitmentsKept,3);assert.equal(outcomes.outcomes.campaignDebated,true);assert.ok(!JSON.stringify(outcomes).includes(secret));
 assert.equal(summary({model:"qwen3.8:27b",context:4096,thinking:"on"}).model,"qwen3.8:27b");assert.equal(summary({model:secret}).model,null);
 assert.equal(c.strategy,"coverage");assert.equal(c.handlerCounts.fund,3);assert.equal(c.changedHandlerCounts.fund,1);assert.equal(summary({strategy:"PRIVATE"}).strategy,null);
 const e=failureEvidence({revision:"b".repeat(40),state:"error",history:[{step:4,stage:"model/validation",error:"Unknown current action choice "+secret},{step:5,action:{kind:"click",value:secret},handler:"fund",beforeState:"c".repeat(24),afterState:"d".repeat(24),result:"action failed: timeout "+secret},{step:6,action:{kind:"click"},handler:"nq",result:"ok",observedChange:true}],errors:[{step:5,kind:"pageerror",message:secret},{kind:"console",message:secret}]});
 assert.ok(!JSON.stringify(e).includes(secret));assert.equal(e.modelCategories["unknown-control-id"],1);assert.equal(e.actionFailures.length,1);assert.equal(e.actionFailures[0].observation,"005.json");assert.equal(e.actionFailures[0].beforeState,"c".repeat(24));assert.equal(e.browserFailures[0].screenshot,"005.png");assert.equal(e.browserFailures[1].step,null);assert.equal(e.browserFailures[1].screenshot,null);assert.deepEqual(e.coverage.changed,["nq"]);assert.ok(e.coverage.notAttempted.includes("inboxAct"));assert.equal(e.replayStatus,"not-replayed");assert.equal(failureEvidence({revision:secret}).revision,null);
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-disk-test-"));
 try{
  const run=path.join(root,"run-fixture"),replay=path.join(root,"replay-fixture"),unrelated=path.join(root,"unrelated");
  for(const p of [run,replay,unrelated])fs.mkdirSync(p);
  fs.writeFileSync(path.join(run,"001.png"),Buffer.alloc(80));fs.writeFileSync(path.join(replay,"trace.zip"),Buffer.alloc(120));fs.writeFileSync(path.join(unrelated,"save.json"),Buffer.alloc(1000));
  fs.writeFileSync(path.join(root,"latest.json"),JSON.stringify({dir:run}));
  const disk=diskInventory(root);
  assert.equal(disk.bytes,200);assert.equal(disk.files,2);assert.equal(disk.runs.length,2);assert.equal(disk.runs.find(x=>x.name==="run-fixture").latest,true);assert.ok(disk.runs.every(x=>x.retention==="preserve"));assert.equal(fs.statSync(path.join(unrelated,"save.json")).size,1000);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
 console.log("6 local disk inventory checks passed (temporary fixtures; read only).");
 console.log("12 local failure-evidence checks passed (synthetic; no replay).");
 console.log("16 public-report allowlist and diagnostic checks passed (no network).");
}
if(require.main===module){
 if(process.argv[2]==="--self-test")selfTest();
 else if(process.argv[2]==="--repro-plan"){try{localReproPlan()}catch(e){console.error(e.message);process.exitCode=1}}
 else if(process.argv[2]==="--disk-usage"){try{localDiskUsage()}catch(e){console.error(e.message);process.exitCode=1}}
 else {console.error("Use the background launcher with --publish; no raw report upload is supported.");process.exitCode=1}
}
module.exports={summary,publish,selfTest,failureEvidence,diskInventory};
