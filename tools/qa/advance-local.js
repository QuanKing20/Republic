"use strict";
// One local launch sequence. All expensive GPU phases are sequential; existing jobs
// are never killed. New tools are candidates, not permission to merge/release.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process");
const ROOT=path.resolve(__dirname,"../.."),HOME=process.env.REPUBLIC_HOME||"D:\\Documents\\Republic";
const COMFY="http://127.0.0.1:8188",OLLAMA="http://127.0.0.1:11434";
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const run=(cmd,args)=>{const r=cp.spawnSync(cmd,args,{cwd:ROOT,stdio:"inherit",windowsHide:true,env:{...process.env,REPUBLIC_HOME:HOME}});if(r.error||r.status!==0)throw Error("Stage command failed: "+args[0]);};
function read(f){return JSON.parse(fs.readFileSync(f,"utf8"))}
async function api(url,body){const r=await fetch(url,{...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("Local service HTTP "+r.status);const t=await r.text();return t?JSON.parse(t):{}}
function activeQA(){const root=process.env.REPUBLIC_LOCAL_QA_HOME||path.join(process.env.LOCALAPPDATA||os.tmpdir(),"Republic","local-qa"),f=path.join(root,"latest.json");if(!fs.existsSync(f))return false;const p=read(f);if(!Number.isInteger(p.pid))return false;try{process.kill(p.pid,0);return true}catch(e){return e.code==="EPERM"}}
async function idle(){
 if(activeQA())throw Error("A local gameplay worker appears active.");
 if(fs.existsSync(path.join(HOME,"Republic-ArtworkBatch.lock")))throw Error("An artwork batch is active or its lock needs review.");
 const q=await api(COMFY+"/queue");if(q.queue_running?.length||q.queue_pending?.length)throw Error("ComfyUI has active work.");
 if((await api(OLLAMA+"/api/ps")).models?.length)throw Error("Ollama has a loaded model; finish that job before advancing.");
 if(os.freemem()<700*1024*1024)throw Error("Critical system memory pressure. No new GPU job started.");
}
async function waitModelUnload(){for(let i=0;i<45;i++){if(!(await api(OLLAMA+"/api/ps")).models?.length)return;await pause(2000)}throw Error("A model is still loaded; no competing job launched.")}
async function waitReference(){
 const f=path.join(HOME,"reference-edit-campaign-v1.json"),x=read(f);
 if(x.status==="complete")return;
 if(x.status!=="queued"||!x.promptId)throw Error("Reference submission is uncertain; preserve receipt and inspect queue.");
 let missing=0;
 for(let i=0;i<540;i++){const j=(await api(COMFY+"/history/"+encodeURIComponent(x.promptId)))[x.promptId];
  if(j?.status?.status_str==="error")throw Error("Reference edit failed. Original asset preserved.");
  if(j?.status?.completed){const imgs=Object.values(j.outputs||{}).flatMap(n=>n.images||[]).filter(o=>o.type==="output"&&String(o.subfolder).replace(/\\/g,"/")==="Republic/Refined01");if(!imgs.length)throw Error("Reference edit completed without expected artwork");fs.writeFileSync(f,JSON.stringify({...x,status:"complete",completedAt:new Date().toISOString()},null,2));return;}
  const q=await api(COMFY+"/queue");if(![...(q.queue_running||[]),...(q.queue_pending||[])].some(v=>v[1]===x.promptId)){if(++missing>=4)throw Error("Reference job no longer in queue or history; no duplicate submitted.")}else missing=0;
  await pause(5000);
 }
 throw Error("Reference job still pending; resume rather than resubmit.");
}
function pythonArgs(){for(const [c,a] of (process.platform==="win32"?[["py",["-3"]],["python",[]]]:[["python3",[]],["python",[]]])){const p=cp.spawnSync(c,[...a,"--version"],{stdio:"ignore",windowsHide:true});if(p.status===0)return [c,a]}throw Error("Existing Python runtime not available.")}
// The only fields that ever leave the machine: names, states and times of the stages, review counts and two experience counts. Error text, paths and model notes are never copied (tests/advance-local.test.js).
function statusSummary(report,reader=read){
  const summary={schema:1,revision:report.revision,startedAt:report.startedAt,endedAt:report.endedAt,state:report.state,stages:report.stages.map(s=>({name:s.name,state:s.state,startedAt:s.startedAt,endedAt:s.endedAt}))};
  for(const mode of ["game","artwork"]){try{const a=reader(path.join(HOME,"visual-qa","reviews-"+mode+".json")).results.filter(x=>x.revision===report.revision);summary[mode+"Review"]={reviewed:a.filter(x=>x.status==="reviewed").length,errors:a.filter(x=>x.status==="error").length};}catch(e){}}
  if(report.stages.some(s=>s.name==="private-experience"&&s.state==="complete")){try{const a=reader(path.join(HOME,"experience","next-goal.json"));summary.experience={newRecords:Number(a.newRecords)||0,retrieved:Array.isArray(a.notes)?a.notes.length:0}}catch(e){}}
 return summary;
}
// Explicit opt-in public status only, isolated git objects. No local paths, raw
// model observations, exception strings, machine identifiers or screenshots.
function publishStatus(report){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"Republic-infrastructure-status-"));
 const remote="https://github.com/QuanKing20/Republic.git",ref="refs/heads/qa-infrastructure-reports";
 const env={...process.env,GIT_TERMINAL_PROMPT:"0",GCM_INTERACTIVE:"Never",GIT_AUTHOR_NAME:"Republic QA",GIT_AUTHOR_EMAIL:"republic-qa@users.noreply.github.com",GIT_COMMITTER_NAME:"Republic QA",GIT_COMMITTER_EMAIL:"republic-qa@users.noreply.github.com"};
 const git=(a,allowMissing=false)=>{const r=cp.spawnSync("git",a,{cwd:dir,env,encoding:"utf8",windowsHide:true,timeout:90000,maxBuffer:1024*1024});if(allowMissing&&r.status===2)return null;if(r.error||r.status!==0)throw Error("Status publication failed at "+a[0]);return r.stdout.trim()};
 try{
  const summary=statusSummary(report);
  git(["init","-q"]);let parent=null;
  const old=git(["ls-remote","--exit-code",remote,ref],true);
  if(old!==null){if(!/^[a-f0-9]{40}\s+refs\/heads\/qa-infrastructure-reports$/.test(old))throw Error("Unexpected report ref");git(["fetch","--no-tags","--depth=1",remote,ref]);parent=git(["rev-parse","FETCH_HEAD"]);}
  fs.writeFileSync(path.join(dir,"latest.json"),JSON.stringify(summary,null,2)+"\n");
  git(["-c","core.hooksPath="+path.join(dir,"no-hooks"),"add","--","latest.json"]);
  const args=["-c","commit.gpgsign=false","commit-tree",git(["write-tree"])];if(parent)args.push("-p",parent);args.push("-m","Republic infrastructure status");
  const commit=git(args);git(["-c","core.hooksPath="+path.join(dir,"no-hooks"),"push",remote,commit+":"+ref]);console.log("Sanitized infrastructure status published:",commit);
 }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
async function main(){
 if(!process.argv.includes("--all"))throw Error("Use --all to run the isolated local candidate sequence; add --play only for a new disposable career.");
 const revision=process.argv.find(a=>a.startsWith("--expect-revision="))?.slice(18);
 require("./local-vision-playtest").requireExactRuntime(revision);
 fs.mkdirSync(HOME,{recursive:true});
 const lock=path.join(HOME,"Republic-Advance.lock"),fd=fs.openSync(lock,"wx"),report={schema:1,revision,startedAt:new Date().toISOString(),stages:[]};
 const out=path.join(HOME,"advance-local-status.json");
 const save=()=>fs.writeFileSync(out,JSON.stringify(report,null,2)+"\n");
 async function stage(name,fn){const s={name,state:"running",startedAt:new Date().toISOString()};report.stages.push(s);save();console.log("Republic:",name);try{await fn();s.state="complete"}catch(e){s.state="failed";s.error=String(e.message).slice(0,300);throw e}finally{s.endedAt=new Date().toISOString();save()}}
 const node=(file,...args)=>run(process.execPath,[path.join(__dirname,file),...args]);
 try{
  await stage("preflight",idle);
  await stage("reference-art",async()=>{node("local-reference-edit.js","--submit");await waitReference()});
  await stage("art-memory-handoff",async()=>{const q=await api(COMFY+"/queue");if(q.queue_running?.length||q.queue_pending?.length)throw Error("Queue is no longer idle.");await api(COMFY+"/free",{unload_models:true,free_memory:true});await pause(3000)});
  await stage("procedural-art",()=>node("procedural-art.js","--state=OH"));
  await stage("game-visual-qa",async()=>{await idle();node("local-visual-review.js","--game","--capture");await waitModelUnload()});
  await stage("artwork-visual-qa",async()=>{await idle();node("local-visual-review.js","--limit=30");await waitModelUnload()});
  await stage("private-experience",async()=>{await idle();const [c,a]=pythonArgs();run(c,[...a,path.join(__dirname,"local-experience.py"),"--prepare"]);await waitModelUnload()});
  if(process.argv.includes("--play"))await stage("launch-memory-career",async()=>{await idle();const data=read(path.join(HOME,"experience","next-goal.json"));if(typeof data.goal!=="string"||data.goal.length>1000)throw Error("Invalid prepared goal");node("local-vision-background.js","start","--model=qwen3.5:9b","--strategy=targeted","--action-protocol=choice","--steps=200","--context=8192","--goal="+data.goal,"--publish","--expect-revision="+revision)});
  report.state="complete";
 }catch(e){report.state="failed";throw e}finally{report.endedAt=new Date().toISOString();save();if(process.argv.includes("--publish-public-status"))try{publishStatus(report)}catch(e){console.error("Status publication unavailable; local report retained.");process.exitCode=1}fs.closeSync(fd);fs.unlinkSync(lock)}
}
module.exports={statusSummary,activeQA};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
