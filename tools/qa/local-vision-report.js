"use strict";
// Explicit opt-in public telemetry. Only allowlisted fields; never publish raw logs, screenshots,
// prompts, saves, model text, filesystem paths, credentials, or personal browser data.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const {promisify}=require("node:util"),exec=promisify(cp.execFile);
const REMOTE="https://github.com/QuanKing20/Republic.git",REF="refs/heads/qa-local-reports";
const STATES=["running","stopped","model-stopped","step-budget-reached","stalled","error","incomplete"];
const KINDS=["click","fill","select","hover","scroll","key","note","done"];
const OFFICES=["Private citizen","Community organizer","Former official","State Representative","State Senator","U.S. Representative","U.S. Senator","Governor","President","State legislator"];
const LABELS=["Office","Stories","People","Elections","State","Economy","Justice","Energy","Legislature","Draft","Laws","Press","Executive","Courts","History","Advance a quarter","Advance a year","Knock doors in your district (1 slot)","Host a house meeting on your top issue (1 slot)","Work the county party committees (1 slot)","Hold a kitchen-table fundraiser (1 slot)","Speak at the public meeting (1 slot)","Back","← Back","Close","Return to office"];
const HANDLERS=["sxDo","inboxAct","cdAsk","cdFile","cdCancel","cdSel","balDrive","fund","nq","outreach","prepDebate","appear","fieldBuy","openPro","platToggle","platSet","tab"];
const TAGS=["button","input","textarea","select","summary","a","path","g","div","span"];
const n=x=>Number.isFinite(x)&&x>=0?Math.min(x,1e12):null;
const allow=(x,list)=>list.includes(x)?x:null;
const stamp=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)?x:null;
function category(x){
 x=String(x||"");
 if(/unsupported scroll/i.test(x))return "invalid-scroll";
 if(/unknown current control/i.test(x))return "unknown-control-id";
 if(/missing or invalid action value|unexpected click or hover payload/i.test(x))return "invalid-action-value";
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
 model:allow(r.model,["qwen3-vl:4b-instruct","qwen3-vl:8b-instruct"]),strategy:allow(r.strategy,["career","coverage"]),actionProtocol:allow(r.actionProtocol,["legacy","choice"]),
 startedAt:stamp(r.startedAt),updatedAt:stamp(r.updatedAt),endedAt:stamp(r.endedAt),
 state:allow(r.state,STATES),step:n(r.step),actions:a.length,careerStarted:r.careerStarted===true,paintedSceneVerified:r.paintedSceneVerified===true,paintedPortraitVerified:r.paintedPortraitVerified===true,
 career:{quarter:n(career.quarter),office:allow(career.office,OFFICES),slots:n(career.slots),filing:typeof career.filing==="boolean"?career.filing:null,campaign:allow(career.campaign,["none","seat","ss","ush","uss","gov","pres"]),home:typeof career.home==="string"&&/^(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)$/.test(career.home)?career.home:null},
 changedActions:n(r.changedActions),novelActions:n(r.novelActions),distinctObservedStates:n(r.distinctObservedStates),quarterAdvances:n(r.quarterAdvances),scrollActions:a.filter(x=>x.action.kind==="scroll").length,
 assistedActions:n(r.assistedActions)||0,recoveryActions:n(r.recoveryActions)||0,
 actionFailures:a.filter(x=>x.result?.startsWith("action failed:")).length,modelErrors:h.filter(x=>x.stage==="model/validation").length,browserErrors:Array.isArray(r.errors)?r.errors.length:0,
 medianInferenceMs:metrics.length?n(metrics[Math.floor(metrics.length/2)]):null,
 failure:r.failure?category(r.failure):null,
 actionCounts:Object.fromEntries(KINDS.map(k=>[k,a.filter(x=>x.action.kind===k).length])),
 handlerCounts:Object.fromEntries(HANDLERS.map(k=>[k,a.filter(x=>x.handler===k).length])),
 changedHandlerCounts:Object.fromEntries(HANDLERS.map(k=>[k,a.filter(x=>x.handler===k&&x.result==="ok"&&x.observedChange===true).length])),
 recentActions:a.slice(-25).map(x=>({step:n(x.step),kind:allow(x.action.kind,KINDS),control:allow(x.control,LABELS),handler:allow(x.handler,HANDLERS),controlTag:allow(x.controlTag,TAGS),controlId:n(x.action.id),source:allow(x.source,["model","recovery","scripted-assist"]),changed:x.observedChange===true,quarter:n(x.afterCareer?.quarter),failed:!!x.result?.startsWith("action failed:")})),
 recentFailures:errors.map(x=>({step:n(x.step),kind:allow(x.action?.kind,KINDS),control:allow(x.control,LABELS),handler:allow(x.handler,HANDLERS),controlTag:allow(x.controlTag,TAGS),controlId:n(x.action?.id),category:category(x.error||x.result),inputTokens:n(x.metrics?.inputTokens),outputTokens:n(x.metrics?.outputTokens),doneReason:allow(x.metrics?.doneReason,["stop","length"])}))};
}
async function publish(r){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"Republic-telemetry-"));
 const env={...process.env,GIT_TERMINAL_PROMPT:"0",GCM_INTERACTIVE:"Never",GIT_AUTHOR_NAME:"Republic QA",GIT_AUTHOR_EMAIL:"republic-qa@users.noreply.github.com",GIT_COMMITTER_NAME:"Republic QA",GIT_COMMITTER_EMAIL:"republic-qa@users.noreply.github.com"};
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
  args.push("-m","Republic local QA diagnostic snapshot");
  const commit=await git(args);
  await git(["-c","core.hooksPath="+path.join(dir,"no-hooks"),"push",REMOTE,commit+":"+REF]);
  return commit;
 }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});}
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
 assert.equal(c.strategy,"coverage");assert.equal(c.handlerCounts.fund,3);assert.equal(c.changedHandlerCounts.fund,1);assert.equal(summary({strategy:"PRIVATE"}).strategy,null);
 console.log("16 public-report allowlist and diagnostic checks passed (no network).");
}
if(require.main===module){
 if(process.argv[2]==="--self-test")selfTest();
 else {console.error("Use the background launcher with --publish; no raw report upload is supported.");process.exitCode=1}
}
module.exports={summary,publish,selfTest};
