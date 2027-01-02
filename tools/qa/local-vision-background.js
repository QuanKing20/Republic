"use strict";
// Local background supervisor. No task scheduler installation, no external listener, no process killing.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process");
const {parse,requireExactRuntime}=require("./local-vision-playtest");
const root=process.env.FEDERALIS_LOCAL_QA_HOME||path.join(process.env.LOCALAPPDATA||os.tmpdir(),"Federalis","local-qa");
const pointer=path.join(root,"latest.json");
function latest(){try{return JSON.parse(fs.readFileSync(pointer,"utf8"))}catch{return null}}
function alive(pid){if(!Number.isInteger(pid)||pid<=0)return false;try{process.kill(pid,0);return true}catch(e){return e.code==="EPERM"}}
function tail(file){try{const fd=fs.openSync(file,"r");try{const size=fs.fstatSync(fd).size,b=Buffer.alloc(Math.min(6000,size));fs.readSync(fd,b,0,b.length,size-b.length);return b.toString("utf8").split(/\r?\n/).slice(-12).join("\n")}finally{fs.closeSync(fd)}}catch{return "(no output yet)"}}
async function main(args){
 const cmd=args.shift()||"status";
 if(!["start","status","stop","publish"].includes(cmd))throw Error("Use start, status, stop or publish");
 fs.mkdirSync(root,{recursive:true});
 if(cmd==="start"){
  const opts=args.length?args:["--steps=100"];const parsed=parse(opts);
  if(parsed.selfTest||parsed.headed||parsed.replayLatest||parsed.benchmarkLatest)throw Error("Background start only supports headless exploratory runs; use direct CLI for replay.");
  requireExactRuntime(parsed.expectRevision);
  const lock=path.join(root,"starting.lock");
  const guard=fs.openSync(lock,"wx");
  try{
   const old=latest();if(old&&alive(old.pid))throw Error("Previous local QA worker appears active. Use status or stop; do not start duplicates.");
   const dir=fs.mkdtempSync(path.join(root,"run-"));
   const stdout=fs.openSync(path.join(dir,"stdout.log"),"a"),stderr=fs.openSync(path.join(dir,"stderr.log"),"a");
   let child;
   try{
    child=cp.spawn(process.execPath,[path.join(__dirname,"local-vision-playtest.js"),...opts],{cwd:path.resolve(__dirname,"../.."),detached:true,windowsHide:true,stdio:["ignore",stdout,stderr],env:{...process.env,FEDERALIS_QA_RUN_DIR:dir}});
    await new Promise((resolve,reject)=>{child.once("spawn",resolve);child.once("error",reject)});
    fs.writeFileSync(pointer,JSON.stringify({pid:child.pid,dir,startedAt:new Date().toISOString(),options:opts},null,2));child.unref();
   }finally{fs.closeSync(stdout);fs.closeSync(stderr)}
   console.log("Background worker launched (not proof of successful inference). PID:",child.pid,"\nEvidence:",dir,"\nUse status to inspect progress; stop to request cleanup.");
  }finally{fs.closeSync(guard);fs.unlinkSync(lock)}
 }else{
  if(args.length)throw Error("No extra options for "+cmd);
  const r=latest();if(!r){console.log("No background run yet.");return}
  if(cmd==="publish"){
   if(alive(r.pid))throw Error("Worker is active; use automatic publishing on future runs or publish when it finishes.");
   const x=JSON.parse(fs.readFileSync(path.join(r.dir,"report.json"),"utf8"));
   const commit=await require("./local-vision-report").publish(x);
   console.log("Sanitized report published:",commit,"\nhttps://github.com/QuanKing20/Federalis/blob/qa-local-reports/latest.json");return;
  }
  if(cmd==="stop"){
   fs.writeFileSync(path.join(r.dir,"STOP"),"stop requested\n");
   console.log("Stop requested. Worker will cancel inference or stop at next safe boundary. No process was forcibly killed.");return;
  }
  console.log("PID:",r.pid,"Process present:",alive(r.pid),"\nEvidence:",r.dir);
  try{const x=JSON.parse(fs.readFileSync(path.join(r.dir,"report.json"),"utf8"));console.log(JSON.stringify({state:x.state,stage:x.stage,step:x.step,updatedAt:x.updatedAt,actions:x.history?.filter(h=>h.action).length,changedActions:x.changedActions,unchangedActions:x.unchangedActions,distinctObservedStates:x.distinctObservedStates,novelActions:x.novelActions,quarterAdvances:x.quarterAdvances,scrollActions:x.scrollActions,assistedActions:x.assistedActions||0,actionFailures:x.history?.filter(h=>h.result?.startsWith("action failed:")).length,recentActionFailures:x.history?.filter(h=>h.result?.startsWith("action failed:")).slice(-4).map(h=>({step:h.step,kind:h.action?.kind,control:h.control,result:h.result})),careerStarted:x.careerStarted||false,paintedSceneVerified:x.paintedSceneVerified===true,paintedPortraitVerified:x.paintedPortraitVerified===true,currentCareer:x.currentCareer,startCareer:x.startCareer,setupActions:x.setupActions?.length,recoveryActions:x.recoveryActions||0,modelErrors:x.history?.filter(h=>h.stage==='model/validation').length,errors:x.errors?.length,failure:x.failure,publishedAt:x.publishedAt,reportCommit:x.reportCommit,publishFailure:x.publishFailure,endedAt:x.endedAt},null,2))}catch{console.log("Report not initialized. Check logs below.")}
  console.log("\nRecent output:\n"+tail(path.join(r.dir,"stdout.log"))+"\nRecent errors:\n"+tail(path.join(r.dir,"stderr.log")));
 }
}
main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
