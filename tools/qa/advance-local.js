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
 }catch(e){report.state="failed";throw e}finally{report.endedAt=new Date().toISOString();save();fs.closeSync(fd);fs.unlinkSync(lock)}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
