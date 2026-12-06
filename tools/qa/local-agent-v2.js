"use strict";
// Local agent v2: fixed task catalog. Public requests are data, not authority.
// Only local CLI consent authorizes mutation or expensive work. No remote shell.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const A=require("./local-agent");
const REQUEST="https://raw.githubusercontent.com/QuanKing20/Republic/qa-agent-jobs/request.json";
const TASKS=["snapshot","art-plan","repair-artwork","prepare-artwork","model-check","artwork-batch"];
const READ_ONLY=["snapshot","art-plan"];
const STATE=path.join(A.OUT,"jobs-v2.json"),LOCK=path.join(A.OUT,"agent-v2.lock");
const MODEL="qwen3.5:9b";
const ID=/^[a-z0-9][a-z0-9-]{0,39}$/;
const STATUS=["running","complete","blocked","failed","interrupted"];
const ERRORS=["workspace-dirty","wrong-revision","service-unavailable","gpu-busy","memory-pressure","missing-model","missing-dependency","artwork-lock","preflight-failed","verification-failed","other"];
function validateRequest(x,now=Date.now()){
 if(x===null)return null;
 if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).sort().join(",")!=="action,expires,id,schema"||x.schema!==1||typeof x.id!=="string"||!ID.test(x.id)||!TASKS.includes(x.action)||typeof x.expires!=="string")throw Error("Invalid request");
 const t=Date.parse(x.expires);if(!Number.isFinite(t)||t<=now||t-now>86400000)throw Error("Request expired or outside 24-hour window");
 return {schema:1,id:x.id,action:x.action,expires:new Date(t).toISOString()};
}
async function remoteRequest(){
 try{
  const r=await fetch(REQUEST,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
  if(r.status===404)return {state:"empty",request:null};
  if(!r.ok)return {state:"unavailable",request:null};
  const b=await r.text();if(b.length>4096)throw Error("Oversized request");
  return {state:"available",request:validateRequest(JSON.parse(b))};
 }catch{return {state:"unavailable-or-invalid",request:null}}
}
function classify(msg){
 const x=String(msg||"");
 if(/exact.*revision|wrong.revision|detached/i.test(x))return "wrong-revision";
 if(/clean|dirty|outside the three|workspace changed/i.test(x))return "workspace-dirty";
 if(/service|ECONNREFUSED|fetch failed/i.test(x))return "service-unavailable";
 if(/active GPU|worker active|workload active|already busy|gpu-busy/i.test(x))return "gpu-busy";
 if(/memory pressure|memory-pressure/i.test(x))return "memory-pressure";
 if(/model unavailable|missing-model|model not installed/i.test(x))return "missing-model";
 if(/Cannot find module|node unavailable|missing-dependency|executable doesn't exist/i.test(x))return "missing-dependency";
 if(/lock|EEXIST/i.test(x))return "artwork-lock";
 if(/Verification failed|assertion|verification-failed/i.test(x))return "verification-failed";
 return "other";
}
function readiness(r){
 const w=r.workspaces.artwork,issues=[];
 if(w.state!=="available"||w.revision!==A.ART_REV||!w.detached)issues.push("wrong-revision");
 else if(w.count!==0)issues.push("workspace-dirty");
 if(!r.comfy.reachable||!r.ollama.reachable)issues.push("service-unavailable");
 else if(r.comfy.running||r.comfy.pending||r.ollama.loadedCount)issues.push("gpu-busy");
 if(r.memory.freeMiB<2048)issues.push("memory-pressure");
 if(!r.ollama.installed.includes("qwen3-vl:8b-instruct"))issues.push("missing-model");
 if(fs.existsSync(path.join(A.HOME,"artwork-autopilot-v1","run.lock")))issues.push("artwork-lock");
 return {ready:issues.length===0,issues};
}
function modelCheck(r){
 if(!r.ollama.reachable)return "service-unavailable";
 if(!r.ollama.installed.includes(MODEL))return "missing-model";
 if(!r.comfy.reachable||r.comfy.running||r.comfy.pending||r.ollama.loadedCount)return "gpu-busy";
 if(r.memory.freeMiB<2048)return "memory-pressure";
 return null;
}
async function smoke(r){
 const reason=modelCheck(r);if(reason)return {state:"blocked",error:reason};
 const start=Date.now();
 try{
  const res=await fetch("http://127.0.0.1:11434/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},redirect:"error",signal:AbortSignal.timeout(120000),body:JSON.stringify({model:MODEL,stream:false,keep_alive:0,think:false,format:{type:"object",properties:{ok:{type:"boolean"}},required:["ok"],additionalProperties:false},options:{temperature:0,num_ctx:2048,num_predict:32},messages:[{role:"user",content:'Respond with exactly {"ok":true}.'}]})});
  if(!res.ok)throw Error("Local inference unavailable");
  const v=await res.json(),j=JSON.parse(v.message?.content||"");
  return {state:j.ok===true&&Object.keys(j).length===1?"complete":"failed",elapsedMs:Date.now()-start,model:MODEL};
 }catch{return {state:"failed",error:"other",elapsedMs:Date.now()-start,model:MODEL}}
}
function readState(){
 try{
  const v=JSON.parse(fs.readFileSync(STATE,"utf8"));if(!Array.isArray(v.jobs))throw Error("Bad state");
  return {jobs:v.jobs.filter(j=>typeof j.id==="string"&&ID.test(j.id)&&TASKS.includes(j.action)&&STATUS.includes(j.state)).slice(-100).map(j=>({id:j.id,action:j.action,state:j.state==="running"?"interrupted":j.state,error:ERRORS.includes(j.error)?j.error:null}))};
 }catch(e){if(e.code==="ENOENT")return {jobs:[]};throw Error("Cannot read local job ledger; no tasks executed")}
}
function writeState(s){const f=STATE+"."+process.pid+".tmp";fs.writeFileSync(f,JSON.stringify(s,null,2)+"\n");fs.renameSync(f,STATE)}
function safeJobs(s){return s.jobs.slice(-12).map(j=>({id:j.id,action:j.action,state:j.state,error:ERRORS.includes(j.error)?j.error:null}))}
function begin(s,id,action){
 if(s.jobs.some(j=>j.id===id))throw Error("Job ID already recorded; use a new ID for an intentional retry");
 if(s.jobs.length>=100)throw Error("Job ledger full; review locally before extending");
 const j={id,action,state:"running",error:null};s.jobs.push(j);writeState(s);return j;
}
function finish(s,j,state,error=null){j.state=state;j.error=error;writeState(s)}
function artworkChild(){
 const dir=path.join(A.HOME,A.WORK.artwork);
 return new Promise((resolve,reject)=>{
  const child=cp.spawn(process.execPath,[path.join(dir,"tools","qa","artwork-autopilot.js"),"--expect-revision="+A.ART_REV,"--publish-candidates"],{cwd:dir,windowsHide:true,stdio:["ignore","pipe","pipe"],env:{...process.env,NODE_PATH:process.env.NODE_PATH||path.join(A.HOME,"Republic-LocalQA","node_modules")}});
  let tail="";
  for(const stream of [child.stdout,child.stderr])stream.on("data",b=>{tail=(tail+b.toString()).slice(-4096);process.stdout.write(b)});
  child.on("error",()=>reject(Error("missing-dependency")));
  child.on("close",code=>resolve({state:code===0?"complete":"failed",error:code===0?null:classify(tail)}));
 });
}
async function execute(action,r){
 switch(action){
  case "snapshot":return {state:"complete"};
  case "art-plan":return {state:"complete",artPlan:A.plan()};
  case "repair-artwork":{const repair=A.repairScreenshots();return {state:repair.state==="still-dirty"?"blocked":"complete",error:repair.state==="still-dirty"?"workspace-dirty":null,repair}}
  case "prepare-artwork":{const repair=A.repairScreenshots();if(repair.state==="still-dirty")return {state:"blocked",error:"workspace-dirty",repair};try{return {state:"complete",repair,artPlan:A.plan()}}catch(e){return {state:"blocked",error:classify(e.message),repair}}}
  case "model-check":return smoke(r);
  case "artwork-batch":{const g=readiness(r);if(!g.ready)return {state:"blocked",error:g.issues[0]};return artworkChild()}
  default:throw Error("Unknown local task");
 }
}
function safeResult(x){
 const out={state:STATUS.includes(x?.state)?x.state:"failed",error:ERRORS.includes(x?.error)?x.error:null};
 if(Number.isFinite(x?.elapsedMs))out.elapsedMs=Math.max(0,Math.min(120000,x.elapsedMs));
 if(x?.model===MODEL)out.model=MODEL;
 if(x?.repair&&["already-clean","restored-clean","still-dirty"].includes(x.repair.state))out.repair={state:x.repair.state,backedUp:x.repair.backedUp};
 if(x?.artPlan?.state==="complete")out.artPlan={state:"complete",missing:x.artPlan.missing,existing:x.artPlan.existing,unplanned:x.artPlan.unplanned};
 return out;
}
async function main(){
 const args=process.argv.slice(2),flags=new Set(args),value=p=>args.find(x=>x.startsWith(p))?.slice(p.length);
 const local=value("--run="),approval=value("--approve="),expected=value("--expect-action=");
 const allow=["--watch","--publish","--remote-readonly","--auto-artwork","--self-test"];
 if(args.some(x=>!allow.includes(x)&&!["--run=","--approve=","--expect-action="].some(p=>x.startsWith(p))))throw Error("Unknown option");
 if(flags.has("--self-test")){if(args.length!==1)throw Error("Self-test only");return selfTest()}
 if(local&&!TASKS.includes(local))throw Error("Unknown local job");
 if(approval&&(!ID.test(approval)||!TASKS.includes(expected)))throw Error("Approve requires request ID and exact expected action");
 if(expected&&!approval)throw Error("No approval ID");
 if(local&&approval)throw Error("Choose one explicit job");
 if((flags.has("--remote-readonly")||flags.has("--auto-artwork"))&&!flags.has("--watch"))throw Error("Automatic work requires watch mode");
 if(flags.has("--auto-artwork")&&(local||approval))throw Error("Start automatic artwork separately from explicit jobs");
 fs.mkdirSync(A.OUT,{recursive:true});
 let fd;try{fd=fs.openSync(LOCK,"wx")}catch{throw Error("Agent v2 already active or lock remains; inspect local process before removing lock")}
 try{
  fs.writeFileSync(fd,String(process.pid));const s=readState();writeState(s);
  let active=null,lastResult=null,lastSent=0,lastSig="",onceDone=false,stopping=false,remote={state:"not-checked",request:null};
  process.on("SIGINT",()=>{stopping=true;console.log("Stopping after active job; do not remove its lock while it runs.")});
  async function report(force=false){
   const r=await A.snapshot(lastResult?.repair||null,lastResult?.artPlan||null);
   r.agentVersion=2;r.jobs=safeJobs(s);r.lastResult=lastResult;r.remote=remote;r.artworkReadiness=readiness(r);
   A.save(r);console.log(JSON.stringify(r,null,2));
   const sig=JSON.stringify([A.signature(r),r.jobs,r.remote,r.artworkReadiness,r.lastResult]),now=Date.now();
   if(flags.has("--publish")&&(force||!lastSent||now-lastSent>=1800000||(sig!==lastSig&&now-lastSent>=300000))){
    try{console.log("Public diagnostic commit:",A.publish(r));lastSent=Date.now();lastSig=sig}catch{console.error("Publish failed; local report retained");if(!flags.has("--watch"))process.exitCode=1}
   }return r;
  }
  function launch(id,action,r){
   const j=begin(s,id,action);
   active=Promise.resolve().then(()=>execute(action,r)).then(x=>{lastResult=safeResult(x);finish(s,j,lastResult.state,lastResult.error)}).catch(e=>{lastResult={state:"failed",error:classify(e.message)};finish(s,j,"failed",lastResult.error);console.error("Local job failed:",e.message)}).finally(()=>{active=null});
  }
  do{
   remote=await remoteRequest();const r=await report();
   if(!onceDone&&(local||approval)){
    onceDone=true;
    if(local)launch("local-"+Date.now(),local,r);
    else if(remote.request?.id===approval&&remote.request.action===expected)launch(approval,expected,r);
    else {console.error("Request absent, expired, or does not match local approval");process.exitCode=1}
   }else if(!active&&!stopping&&flags.has("--auto-artwork")&&readiness(r).ready&&!s.jobs.some(j=>j.id==="auto-art-"+A.ART_REV.slice(0,12)))launch("auto-art-"+A.ART_REV.slice(0,12),"artwork-batch",r);
   else if(!active&&!stopping&&flags.has("--remote-readonly")&&remote.request&&READ_ONLY.includes(remote.request.action)&&!s.jobs.some(j=>j.id===remote.request.id))launch(remote.request.id,remote.request.action,r);
   if(active){
    if(!flags.has("--watch")){await active;await report(true);if(lastResult?.state!=="complete")process.exitCode=1}
    else {await report(true);while(active){await Promise.race([active,A.delay(60000)]);if(active)await report()}await report(true)}
   }
   if(flags.has("--watch")&&!stopping)for(let i=0;i<60&&!stopping;i++)await A.delay(1000);
  }while(flags.has("--watch")&&!stopping);
 }finally{fs.closeSync(fd);fs.unlinkSync(LOCK)}
}
function selfTest(){
 A.selfTest();
 const now=Date.now(),v={schema:1,id:"test-1",action:"art-plan",expires:new Date(now+60000).toISOString()};
 assert.equal(validateRequest(v,now).action,"art-plan");
 for(const bad of [{...v,command:"private-token"},{...v,action:"powershell"},{...v,id:"../x"},{...v,expires:new Date(now-1).toISOString()},{...v,expires:new Date(now+90000000).toISOString()}])assert.throws(()=>validateRequest(bad,now));
 assert.equal(validateRequest(null,now),null);
 assert.ok(!READ_ONLY.includes("artwork-batch")&&!READ_ONLY.includes("repair-artwork")&&!READ_ONLY.includes("prepare-artwork")&&!READ_ONLY.includes("model-check"));
 assert.equal(classify("Clean isolated worktree required"),"workspace-dirty");
 assert.equal(classify("Active GPU work; finish it first"),"gpu-busy");
 assert.equal(safeResult({state:"complete",model:"private-token",raw:"secret"}).state,"complete");
 assert.ok(!JSON.stringify(safeResult({state:"complete",raw:"secret"})).includes("secret"));
 const p=A.parseStatus("M  "+A.SHOTS[0]+"\0?? private-token\0");assert.equal(p.statusCounts["M "],1);assert.equal(p.statusCounts["??"],1);assert.equal(p.knownScreenshotPaths.length,1);assert.equal(p.repairEligible,false);
 console.log("Agent v2 tests passed: fixed catalog, expired/extra-field rejection, public request consent boundary, telemetry sanitization, Git classification.");
}
if(require.main===module)main().catch(e=>{console.error("Local agent v2:",e.message);process.exitCode=1});
module.exports={validateRequest,classify,modelCheck,safeResult,READ_ONLY,TASKS,selfTest};
