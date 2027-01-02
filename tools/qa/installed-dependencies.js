"use strict";
// Inventory existing Federalis environments without installing, updating, importing
// GPU libraries, changing model settings or reading personal saves. Public publication
// is explicit opt-in and includes only sanitized version/model metadata.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process");
const ROOT=path.resolve(__dirname,"../.."),HOME=process.env.FEDERALIS_HOME||"D:\\Documents\\Federalis",USER=os.homedir();
const win=process.platform==="win32",opts=process.argv.slice(2),publish=opts.includes("--publish");
function cmd(exe,args,opts={}){try{return cp.execFileSync(exe,args,{encoding:"utf8",windowsHide:true,timeout:30000,maxBuffer:16*1024*1024,stdio:["ignore","pipe","ignore"],...opts}).trim()}catch(_){return null}}
const validName=s=>typeof s==="string"&&/^[a-zA-Z0-9@_./+:-]{1,180}$/.test(s)&&!s.includes("..")&&!s.startsWith("/");
const version=s=>typeof s==="string"&&/^[a-zA-Z0-9_.+:-]{1,100}$/.test(s)?s:null;
const sha=s=>typeof s==="string"&&/^[0-9a-f]{64}$/i.test(s)?s:null;
const exists=p=>{try{return fs.statSync(p).isDirectory()}catch(_){return false}};
function readPackages(root){
 const rows=new Map(),errors={unreadable:0,symlinks:0},seen=new Set();
 function scan(d){if(!exists(d))return;let files;try{files=fs.readdirSync(d,{withFileTypes:true})}catch(_){errors.unreadable++;return}
  for(const e of files){if(e.name.startsWith("."))continue;const p=path.join(d,e.name);if(e.isSymbolicLink()){errors.symlinks++;continue}if(!e.isDirectory())continue;
   if(e.name.startsWith("@")){scan(p);continue}
   if(seen.has(p))continue;seen.add(p);
   try{const j=JSON.parse(fs.readFileSync(path.join(p,"package.json"),"utf8"));if(validName(j.name)&&version(j.version))rows.set(j.name+"@"+j.version,{name:j.name,version:j.version})}catch(_){errors.unreadable++}
   scan(path.join(p,"node_modules"));
  }}
 scan(root);return {packages:[...rows.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.version.localeCompare(b.version)),...errors};
}
function python(exe,label){
 const v=cmd(exe,["--version"]);if(!v)return {label,state:"unavailable"};
 const p=cmd(exe,["-m","pip","list","--format=json","--disable-pip-version-check"]);
 if(!p)return {label,state:"pip-unavailable",python:v.replace(/^Python /,"").slice(0,50)};
 try{const rows=JSON.parse(p);return {label,state:"available",python:v.replace(/^Python /,"").slice(0,50),packages:rows.filter(x=>validName(x.name)&&version(x.version)).map(({name,version})=>({name,version})).sort((a,b)=>a.name.localeCompare(b.name))}}
 catch(_){return {label,state:"invalid-package-output"}}
}
async function api(port,endpoint){try{const r=await fetch("http://127.0.0.1:"+port+endpoint,{signal:AbortSignal.timeout(5000)});if(!r.ok)return null;return r.json()}catch(_){return null}}
function publicReport(data){
 const remote="https://github.com/QuanKing20/Federalis.git",ref="refs/heads/qa-dependency-reports",tmp=fs.mkdtempSync(path.join(os.tmpdir(),"Federalis-dependencies-"));
 const env={...process.env,GIT_AUTHOR_NAME:"Federalis Dependency QA",GIT_AUTHOR_EMAIL:"federalis-qa@users.noreply.github.com",GIT_COMMITTER_NAME:"Federalis Dependency QA",GIT_COMMITTER_EMAIL:"federalis-qa@users.noreply.github.com"};
 const g=(...a)=>cp.execFileSync("git",["-c","core.hooksPath="+path.join(tmp,"no-hooks"),...a],{cwd:tmp,env,encoding:"utf8",windowsHide:true,timeout:120000}).trim();
 try{g("init","-q");let parent=null;try{const ls=g("ls-remote","--exit-code",remote,ref);if(ls.split(/\s+/)[1]!==ref||! /^[0-9a-f]{40}$/.test(ls.split(/\s+/)[0]))throw Error("Unexpected report ref");g("fetch","--depth=1","--no-tags",remote,ref);parent=g("rev-parse","FETCH_HEAD")}catch(e){if(e.status!==2)throw e}
 fs.writeFileSync(path.join(tmp,"latest.json"),JSON.stringify(data,null,2)+"\n");g("add","--","latest.json");const t=g("write-tree"),a=["-c","commit.gpgsign=false","commit-tree",t];if(parent)a.push("-p",parent);a.push("-m","Federalis installed dependency inventory");const c=g(...a);g("push",remote,c+":"+ref);console.log("Published sanitized dependency inventory",c);
 }finally{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3})}
}
async function main(){
 const roots=[["audit-worktree",ROOT],["federalis-home",HOME],["integrated-qa",path.join(USER,"Projects","Federalis-IntegratedQA")],["primary-project",path.join(USER,"Projects","Federalis")],["graphics-dependencies",path.join(HOME,"Graphics-QA-Dependencies")],["freebuff-worktree",path.join(HOME,"Freebuff-PoliticalIntelligence")],["artwork-worktree",path.join(HOME,"LivingWorld-Artwork-Fixed")],["local-agent-worktree",path.join(HOME,"LocalAgent-V2-Fixed")],["vision-worktree",path.join(HOME,"Vision-Focused-QA")]];
 const nodeEnvs=roots.map(([label,d])=>({label,state:exists(d)?"available":"missing",...readPackages(path.join(d,"node_modules"))}));
 const pyCandidates=[["system-python",win?"python":"python3"]],seen=new Set();
 for(const [label,d] of roots)for(const n of [".venv-gpu",".venv","venv","env"]){const p=path.join(d,n,win?"Scripts/python.exe":"bin/python");if(fs.existsSync(p))pyCandidates.push([label+"-"+n,p])}
 if(win)for(const [label,p] of [["comfy-portable",path.join(HOME,"ComfyUI_windows_portable","python_embeded","python.exe")],["comfy-project",path.join(HOME,"ComfyUI",".venv","Scripts","python.exe")],["comfy-user",path.join(USER,"ComfyUI",".venv","Scripts","python.exe")]])if(fs.existsSync(p))pyCandidates.push([label,p]);
 // Inspect only the executable path of matching running ComfyUI Python processes.
 // Never include the process command line, executable path, user name or environment in output.
 if(win){const p=cmd("powershell",["-NoProfile","-NonInteractive","-Command","Get-CimInstance Win32_Process -Filter \"Name like 'python%'\" | Where-Object { $_.CommandLine -match 'ComfyUI' } | ForEach-Object { $_.ExecutablePath }"]);for(const x of (p||"").split(/\r?\n/).filter(Boolean))if(fs.existsSync(x))pyCandidates.push(["running-comfy-python",x])}
 let explicit=0;for(const a of opts.filter(x=>x.startsWith("--python="))){const p=a.slice(9);if(fs.existsSync(p))pyCandidates.push(["explicit-python-"+(++explicit),p])}
 const pythonEnvs=[];for(const [label,exe] of pyCandidates){const k=win?exe.toLowerCase():exe;if(seen.has(k))continue;seen.add(k);pythonEnvs.push(python(exe,label))}
 const [ollama,tags,comfy]=await Promise.all([api(11434,"/api/version"),api(11434,"/api/tags"),api(8188,"/system_stats")]);
 const system=comfy?.system||{},gpu=cmd("nvidia-smi",["--query-gpu=name,driver_version,memory.total","--format=csv,noheader,nounits"]);
 const gpus=(gpu||"").split(/\r?\n/).filter(Boolean).map(x=>{const [name,driver,mem]=x.split(",").map(x=>x.trim());return {name:/^[\w .()-]{1,100}$/.test(name||"")?name:null,driver:version(driver),memoryMiB:Number.isFinite(+mem)?+mem:null}});
 const data={schema:1,observedAt:new Date().toISOString(),revision:cmd("git",["rev-parse","HEAD"],{cwd:ROOT}),node:process.version,npm:version(win?cmd("cmd.exe",["/d","/s","/c","npm --version"]):cmd("npm",["--version"])),gitVersion:(cmd("git",["--version"])||"").replace(/^git version /,"").slice(0,80),platform:process.platform,arch:process.arch,ramMiB:Math.round(os.totalmem()/1048576),gpus,nodeEnvs,pythonEnvs,ollama:{version:version(ollama?.version),models:(tags?.models||[]).filter(x=>validName(x.name)).map(x=>({name:x.name,digest:sha(x.digest),bytes:Number.isFinite(x.size)?x.size:null,quantization:version(x.details?.quantization_level),parameterSize:version(x.details?.parameter_size)}))},comfy:{reachable:!!comfy,version:version(system.comfyui_version),frontend:version(system.required_frontend_version),python:version(system.python_version?.split(/\s+/)[0]),pytorch:version(system.pytorch_version),embeddedPython:typeof system.embedded_python==="boolean"?system.embedded_python:null},limitations:["Known Federalis environments and running ComfyUI interpreter only; arbitrary system packages, unlocated inactive virtual environments and custom-node source revisions are not assumed inspected.","Package metadata, not dependency advisories or functional GPU compatibility.","No filesystem paths, process commands, environment variables, personal saves or raw logs published."]};
 const out=path.join(ROOT,"qa-report","dependencies");fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"installed.json"),JSON.stringify(data,null,2)+"\n");
 console.log(JSON.stringify({node:data.node,pythonEnvs:pythonEnvs.map(x=>({label:x.label,state:x.state,packages:x.packages?.length||0})),nodeEnvs:nodeEnvs.map(x=>({label:x.label,state:x.state,packages:x.packages.length})),models:data.ollama.models.length,comfy:data.comfy,output:"qa-report/dependencies/installed.json"},null,2));
 if(publish)publicReport(data);
}
main().catch(e=>{console.error("Dependency inventory failed:",e.message);process.exitCode=1});
