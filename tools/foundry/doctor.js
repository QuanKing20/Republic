"use strict";
// `node tools/foundry doctor`: what works here and the exact fix for what does not. Read-only; no network.
const {cp,git,fs,path,root}=require("./core");
function tryRun(cmd,args){const r=cp.spawnSync(cmd,args,{encoding:"utf8"});return r.error||r.status!==0?null:(r.stdout||r.stderr).trim().split("\n")[0]}
function resolves(id){try{require.resolve(id);return true}catch{return false}}
function doctor(){
 const rows=[],add=(name,ok,detail,fix)=>rows.push({name,ok,detail,fix:ok?undefined:fix});
 const major=+process.versions.node.split(".")[0];
 add("node",major>=22,process.version,"Install Node 22 or 24 (tests and tools were run on both)");
 add("git",!!tryRun("git",["--version"]),tryRun("git",["--version"])||"missing","Install Git");
 let shallow="unknown";try{shallow=git("rev-parse","--is-shallow-repository")}catch{}
 add("full history",shallow==="false",shallow==="true"?"shallow clone: brief, skills and scope on HEAD work; demos, run, verify need old commits":"complete","git fetch --unshallow origin");
 let clean="unknown";try{clean=git("status","--porcelain","--untracked-files=normal")?"dirty":"clean"}catch{}
 add("clean tree",clean==="clean",clean+" (run, verify, benchmark and pack need a clean tree)","Commit or move pending files; use a separate worktree");
 add("tar",!!tryRun("tar",["--version"])||!!tryRun("tar",["--help"]),(tryRun("tar",["--version"])||"missing").slice(0,60),"Install tar (bsdtar ships with Windows 10+)");
 let py=null;for(const n of ["python","python3","py"])py=py||(tryRun(n,["--version"])&&n+" "+tryRun(n,["--version"]));
 add("python 3 (pack only)",!!py||!!process.env.PYTHON,py||process.env.PYTHON||"missing","Install Python 3 or set PYTHON");
 add("playwright (visual demos only)",resolves("playwright"),resolves("playwright")?"found":"missing","npm install --no-save playwright  (or set NODE_PATH to a folder that has it)");
 add("axe-core (visual demos only)",resolves("axe-core/axe.min.js"),resolves("axe-core/axe.min.js")?"found":"missing","npm install --no-save axe-core@4.14.1");
 let chrome;
 try{chrome=require("./browser").chromiumPath()}catch{}
 add("chromium (visual demos only)",!!chrome,chrome?"executable present (launch untested)":process.env.CHROME!==undefined?"invalid CHROME override":"Playwright binary unavailable","Install Chromium or set CHROME to a usable Chromium executable");
 add("platform",true,process.platform+" "+process.arch,"");
 const core=rows.filter(r=>["node","git","tar"].includes(r.name));
 return {ready:{brief:core.every(r=>r.ok),verifyDefect:rows.filter(r=>["node","git","full history","clean tree"].includes(r.name)).every(r=>r.ok),
  visual:rows.filter(r=>/playwright|axe|chromium|full history|clean tree/.test(r.name)).every(r=>r.ok),pack:rows.filter(r=>/python|full history|clean tree|tar/.test(r.name)).every(r=>r.ok)},checks:rows};
}
module.exports={doctor};
