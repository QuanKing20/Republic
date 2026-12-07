"use strict";
// Republic local agent v1: read-only telemetry by default, opt-in public reporting,
// one explicitly requested, narrowly scoped repair. No downloaded commands or paid APIs.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const HOME=path.resolve(process.env.REPUBLIC_HOME||"D:\\Documents\\Republic");
const OUT=path.join(HOME,"local-agent"),REMOTE="https://github.com/QuanKing20/Republic.git",REF="refs/heads/qa-agent-reports";
const ART_REV="ce9d53086e0ee837d2b1738933c48d1947916acc";
const SHOTS=["qa/screenshots/ui/after/1440-Office.png","qa/screenshots/ui/after2/1440-Office.png","qa/screenshots/ui/before/1440-Office.png"];
const MODELS=["qwen3-vl:8b-instruct","qwen3-vl:4b-instruct","qwen3.5:9b","mimo-v2.6:9b","qwen3.8:27b"];
const WORK={artwork:"LivingWorld-Artwork-Fixed",freebuff:"Freebuff-PoliticalIntelligence",cinematic:"CinematicMenu-7409abf"};
const HASH=/^[a-f0-9]{40}$/;
const flags=new Set(process.argv.slice(2));
const num=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1e12?v:null;
const mb=v=>Math.round(v/1048576);
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function run(exe,args,cwd,extra={}){return cp.execFileSync(exe,args,{cwd,encoding:"utf8",windowsHide:true,timeout:15000,maxBuffer:4*1024*1024,stdio:["ignore","pipe","pipe"],env:{...process.env,GIT_TERMINAL_PROMPT:"0",GCM_INTERACTIVE:"Never",GIT_OPTIONAL_LOCKS:"0",...extra}})}
function git(dir,args,extra){return run("git",args,dir,extra)}
function parseStatus(raw){
 const rows=raw.split("\0").filter(Boolean);
 const parsed=rows.map(r=>({status:r.slice(0,2),file:r.slice(3)}));
 const known=parsed.filter(r=>SHOTS.includes(r.file)&&r.status===" M").map(r=>r.file);
 const codes=[" M","M ","MM","??"," D","D ","A ","AM","UU"," T","T "];
 return {statusCounts:Object.fromEntries(codes.map(c=>[c,parsed.filter(r=>r.status===c).length]).filter(([,n])=>n)),unknownStatusCount:parsed.filter(r=>!codes.includes(r.status)).length,knownScreenshotPaths:SHOTS.filter(f=>parsed.some(r=>r.file===f)),count:parsed.length,knownScreenshotChanges:SHOTS.filter(f=>known.includes(f)),otherChanges:parsed.length-known.length,repairEligible:parsed.length>0&&parsed.length===known.length&&new Set(known).size===known.length};
}
function screenshotDiagnostics(dir){
 const rows=[];
 for(const file of SHOTS){
  try{
   const p=path.join(dir,file),st=fs.lstatSync(p);if(st.isSymbolicLink()||!st.isFile()||fs.realpathSync(p)!==path.join(fs.realpathSync(dir),file)){rows.push({file,state:"unexpected-path"});continue}
   const opts={cwd:dir,windowsHide:true,timeout:10000,maxBuffer:8*1024*1024,stdio:["ignore","pipe","pipe"]};
   const head=cp.execFileSync("git",["cat-file","blob","HEAD:"+file],opts);
   const attr=git(dir,["check-attr","text","--",file]).trim().split(": ").pop();
   rows.push({file,state:"available",rawMatchesHead:sha(fs.readFileSync(p))===sha(head),textAttribute:["set","unset","auto","unspecified"].includes(attr)?attr:"other"});
  }catch{rows.push({file,state:"unavailable"})}
 }
 let autocrlf=null;try{const v=git(dir,["config","--get","core.autocrlf"]).trim();if(["true","false","input"].includes(v))autocrlf=v}catch{}
 return {autocrlf,rows};
}
function workspace(dir){
 try{
  if(!fs.existsSync(dir))return {state:"missing"};
  const actual=fs.realpathSync(dir),top=fs.realpathSync(git(dir,["rev-parse","--show-toplevel"]).trim());
  if(actual!==top)return {state:"not-worktree"};
  const rev=git(dir,["rev-parse","HEAD"]).trim(),branch=git(dir,["rev-parse","--abbrev-ref","HEAD"]).trim();
  const status=parseStatus(git(dir,["status","--porcelain=v1","-z","--no-renames","--untracked-files=all"]));
  return {state:"available",revision:HASH.test(rev)?rev:null,detached:branch==="HEAD",...status,...(path.basename(dir)===WORK.artwork?{screenshotDiagnostics:screenshotDiagnostics(dir)}:{})};
 }catch{return {state:"unavailable"}}
}
async function api(url){const response=await fetch(url,{signal:AbortSignal.timeout(5000),redirect:"error"});if(!response.ok)throw Error("service unavailable");return response.json()}
function ollamaSummary(tags,ps){
 const list=x=>Array.isArray(x?.models)?x.models:null;
 const installed=list(tags),loaded=list(ps);
 return {reachable:!!installed&&!!loaded,installed:installed?MODELS.filter(n=>installed.some(m=>m?.name===n)):[],installedCount:installed?installed.length:null,loaded:loaded?MODELS.filter(n=>loaded.some(m=>m?.name===n)):[],loadedCount:loaded?loaded.length:null};
}
function comfySummary(q){return {reachable:Array.isArray(q?.queue_running)&&Array.isArray(q?.queue_pending),running:Array.isArray(q?.queue_running)?q.queue_running.length:null,pending:Array.isArray(q?.queue_pending)?q.queue_pending.length:null}}
function gpu(){
 try{
  const raw=run("nvidia-smi",["--query-gpu=memory.total,memory.used,utilization.gpu","--format=csv,noheader,nounits"],HOME);
  return raw.trim().split(/\r?\n/).slice(0,8).map(line=>{const a=line.split(",").map(x=>/^\s*\d+\s*$/.test(x)?Number(x):null);return {totalMiB:num(a[0]),usedMiB:num(a[1]),utilizationPercent:typeof a[2]==="number"&&a[2]>=0&&a[2]<=100?a[2]:null}});
 }catch{return []}
}
function artSummary(){
 try{const s=JSON.parse(fs.readFileSync(path.join(HOME,"artwork-autopilot-v1","latest-status.json"),"utf8"));
  return {state:"available",revision:HASH.test(s.revision||"")?s.revision:null,missing:Array.isArray(s.missing)?s.missing.length:null,accepted:Array.isArray(s.accepted)?s.accepted.length:null,held:Array.isArray(s.held)?s.held.length:null,integrated:Array.isArray(s.integrated)?s.integrated.length:null};
 }catch{return {state:"unavailable"}}
}
async function snapshot(repair=null,artPlan=null){
 const [q,t,p]=await Promise.all([api("http://127.0.0.1:8188/queue"),api("http://127.0.0.1:11434/api/tags"),api("http://127.0.0.1:11434/api/ps")].map(x=>x.catch(()=>null)));
 let disk=null;try{if(typeof fs.statfsSync==="function"){const s=fs.statfsSync(HOME);disk=mb(s.bavail*s.bsize)}}catch{}
 return {schema:1,observedAt:new Date().toISOString(),memory:{totalMiB:mb(os.totalmem()),freeMiB:mb(os.freemem())},diskFreeMiB:disk,gpu:gpu(),comfy:comfySummary(q),ollama:ollamaSummary(t,p),workspaces:Object.fromEntries(Object.entries(WORK).map(([k,v])=>[k,workspace(path.join(HOME,v))])),artwork:artSummary(),repair,artPlan};
}
function repairScreenshots(){
 const dir=path.join(HOME,WORK.artwork),s=workspace(dir);
 if(s.state!=="available"||s.revision!==ART_REV||!s.detached)throw Error("Repair requires the exact detached artwork revision");
 if(!s.count)return {state:"already-clean",backedUp:0};
 if(!s.repairEligible||s.otherChanges)throw Error("Repair refused: changes outside the three known unstaged screenshots");
 fs.mkdirSync(OUT,{recursive:true});
 const real=fs.realpathSync(dir),files=s.knownScreenshotChanges.map(f=>{
  const file=path.join(dir,f);if(fs.lstatSync(file).isSymbolicLink()||!fs.statSync(file).isFile()||fs.realpathSync(file)!==path.join(real,f))throw Error("Unexpected screenshot path");
  return {f,file,bytes:fs.readFileSync(file)};
 });
 const backup=fs.mkdtempSync(path.join(OUT,"screenshot-backup-"));
 for(const x of files){const dest=path.join(backup,x.f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,x.bytes,{flag:"wx"});if(sha(fs.readFileSync(dest))!==sha(x.bytes))throw Error("Backup verification failed")}
 if(JSON.stringify(workspace(dir))!==JSON.stringify(s)||files.some(x=>sha(fs.readFileSync(x.file))!==sha(x.bytes)))throw Error("Workspace changed during backup; nothing restored");
 git(dir,["restore","--source=HEAD","--worktree","--",...files.map(x=>x.f)]);
 const after=workspace(dir);
 console.log("Verified screenshot backups retained locally:",backup);
 return {state:after.state==="available"&&after.count===0?"restored-clean":"still-dirty",backedUp:files.length};
}
function plan(){
 const dir=path.join(HOME,WORK.artwork),s=workspace(dir);
 if(s.state!=="available"||s.revision!==ART_REV||!s.detached||s.count!==0)throw Error("Artwork plan requires the exact clean detached checkout");
 const r=cp.spawnSync(process.execPath,[path.join(dir,"tools","qa","artwork-autopilot.js"),"--plan","--expect-revision="+ART_REV],{cwd:dir,encoding:"utf8",windowsHide:true,timeout:30000,maxBuffer:1024*1024});
 if(r.error||r.status!==0)throw Error("Artwork plan failed");
 const line=r.stdout.split(/\r?\n/).find(x=>x.startsWith("Scene inventory: "));if(!line)throw Error("Artwork plan output not found");
 const p=JSON.parse(line.slice("Scene inventory: ".length));if(!["missing","existing","unplanned"].every(k=>Array.isArray(p[k])))throw Error("Invalid artwork plan");
 console.log(line);return {state:"complete",missing:p.missing.length,existing:p.existing.length,unplanned:p.unplanned.length};
}
function save(r){fs.mkdirSync(OUT,{recursive:true});const p=path.join(OUT,"latest.json");const temp=p+"."+process.pid+".tmp";fs.writeFileSync(temp,JSON.stringify(r,null,2)+"\n");fs.renameSync(temp,p)}
function publish(r,files="latest.json"){
 // New report-only branch; no remote worktree checkout, no force push and no execution of remote instructions.
 if(!Array.isArray(files))files=[files];
 if(!files.length||files.some(f=>!/^(latest|monitor)\.json$/.test(f)))throw Error("Invalid report file");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"Republic-agent-"));
 const env={GIT_AUTHOR_NAME:"Republic QA",GIT_AUTHOR_EMAIL:"republic-qa@users.noreply.github.com",GIT_COMMITTER_NAME:"Republic QA",GIT_COMMITTER_EMAIL:"republic-qa@users.noreply.github.com"};
 const g=a=>git(dir,["-c","core.hooksPath="+path.join(dir,"no-hooks"),...a],env).trim();
 try{
  g(["init","-q"]);
  let parent=null,remote=null;try{remote=g(["ls-remote","--exit-code",REMOTE,REF])}catch(e){if(e.status!==2)throw e}
  if(remote!==null){if(!/^[a-f0-9]{40}\s+refs\/heads\/qa-agent-reports$/.test(remote))throw Error("Unexpected report ref");g(["fetch","--no-tags","--depth=1",REMOTE,REF]);parent=g(["rev-parse","FETCH_HEAD"]);if(!HASH.test(parent))throw Error("Invalid report parent")}
  const body=JSON.stringify(r,null,2)+"\n";
  for(const file of files)fs.writeFileSync(path.join(dir,file),body);
  g(["add","--",...files]);
  const tree=g(["write-tree"]),args=["-c","commit.gpgsign=false","commit-tree",tree];if(parent)args.push("-p",parent);
  args.push("-m","Republic local agent diagnostic snapshot");const commit=g(args);if(!HASH.test(commit))throw Error("Invalid report commit");
  g(["push",REMOTE,commit+":"+REF]);return commit;
 }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
function signature(r){return JSON.stringify({comfy:r.comfy,ollama:r.ollama,workspaces:r.workspaces,artwork:r.artwork,repair:r.repair,artPlan:r.artPlan})}
function selfTest(){
 const a=parseStatus(" M "+SHOTS[0]+"\0 M "+SHOTS[1]+"\0");assert.equal(a.repairEligible,true);assert.equal(a.count,2);
 for(const x of ["M  "+SHOTS[0],"?? private-token.txt"," D "+SHOTS[0]," M unrelated.txt"])assert.equal(parseStatus(x+"\0").repairEligible,false);
 const b=parseStatus(" M "+SHOTS[0]+"\0?? private-token.txt\0");assert.equal(b.otherChanges,1);assert.ok(!JSON.stringify(b).includes("private-token"));
 const o=ollamaSummary({models:[{name:MODELS[0],private:"private-token"},{name:"private-token"}]},{models:[]});assert.equal(o.installedCount,2);assert.deepEqual(o.installed,[MODELS[0]]);assert.ok(!JSON.stringify(o).includes("private-token"));
 assert.deepEqual(comfySummary({queue_running:[[1,"private-token"]],queue_pending:[]}),{reachable:true,running:1,pending:0});assert.equal(comfySummary(null).reachable,false);
 console.log("Local agent self-tests passed: repair scope, staged/untracked rejection, telemetry allowlists, service status.");
}
async function main(){
 const allowed=["--self-test","--publish","--watch","--repair-artwork-screenshots","--art-plan"];
 if([...flags].some(f=>!allowed.includes(f)))throw Error("Unknown option; no action taken");
 if(flags.has("--self-test")){if(flags.size!==1)throw Error("Self-test must be run alone");return selfTest()}
 if(flags.has("--watch")&&(flags.has("--repair-artwork-screenshots")||flags.has("--art-plan")))throw Error("Local repair and plan must be one-shot");
 let repair=null,artPlan=null;if(flags.has("--repair-artwork-screenshots"))try{repair=repairScreenshots();if(repair.state==="still-dirty")process.exitCode=1}catch(e){console.error(e.message);repair={state:"refused-or-failed"};process.exitCode=1}
 if(flags.has("--art-plan"))try{artPlan=plan()}catch(e){console.error(e.message);artPlan={state:"blocked"};process.exitCode=1}
 let lastSig=null,lastSent=0;
 do{
  const r=await snapshot(repair,artPlan);save(r);console.log(JSON.stringify(r,null,2));
  const sig=signature(r),now=Date.now();
  if(flags.has("--publish")&&(!lastSent||now-lastSent>=1800000||(sig!==lastSig&&now-lastSent>=300000))){
   try{console.log("Public diagnostic commit:",publish(r));lastSent=Date.now();lastSig=sig}catch{console.error("Publish failed; local report retained. Check existing Git credentials/network.");if(!flags.has("--watch"))process.exitCode=1}
  }
  if(flags.has("--watch"))await delay(60000);
 }while(flags.has("--watch"));
}
if(require.main===module)main().catch(e=>{console.error("Local agent:",e.message);process.exitCode=1});
module.exports={HOME,OUT,ART_REV,WORK,MODELS,SHOTS,workspace,parseStatus,repairScreenshots,plan,snapshot,publish,save,signature,selfTest,git,api,delay};
