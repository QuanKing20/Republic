"use strict";
// Run against both unmodified worktrees with identical QA dependencies.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {execFileSync:run}=require("node:child_process");
const tool=name=>require(path.resolve("tools/foundry",name));
const sha=tool("core").clean();
const legacy=sha==="30e276a0920e680a1c74b5940295a80a95109aa8";
assert(legacy||sha==="cbd62dcad577d9a47996fa868a2e64d05be1f07d");
const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"ch24-"));
const report={sha,node:process.version};
function cache(){
 const git=(...args)=>run("git",args,{cwd:tmp,encoding:"utf8"}).trim();
 const rank=()=>tool("rank").rankFiles(tmp,"caucusfixture").map(r=>r.file);
 git("init","-q");
 const src=path.join(tmp,"src");fs.mkdirSync(src);
 const put=(name,on)=>{
  const f=path.join(src,name+".js");
  fs.writeFileSync(f,on?"// caucusfixture":"// vacantfixture");
  fs.utimesSync(f,1700000000,1700000000);
 };
 put("upper",true);put("lower",false);
 git("add","src");git("-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-qm","snapshot");
 const initial=rank();assert.deepEqual(initial,["src/upper.js"]);
 put("upper",false);put("lower",true);
 for(const f of ["src/lower.js","src/upper.js"])assert.notEqual(git("hash-object",f),git("rev-parse",":"+f));
 const dirty=rank();
 git("add","--renormalize","src");assert.equal(git("diff","--cached","--name-only").split("\n").length,2);const staged=rank();
 fs.renameSync(path.join(src,"lower.js"),path.join(src,"floor.js"));
 const renamed=rank();
 put("floor",false);const removed=rank();
 const observed={dirty,staged,renamed,removed};
 const expected=legacy?{dirty:initial,staged:initial,renamed:initial,removed:initial}:
  {dirty:["src/lower.js"],staged:["src/lower.js"],renamed:["src/floor.js"],removed:[]};
 assert.deepEqual(observed,expected);
 report.cache={initial,...observed};
}
function identity(){
 const a=structuredClone(require(path.resolve("docs/foundry/results/election-proof/observations.json")).head[0]);
 a.audit.incomplete=[];
 a.audit.violations=[["label",2,[["iframe","#a"],["#b"]]],["contrast",1,[["#c"]]]];
 const results={};
 function probe(name,mutate,expected){
  const b=structuredClone(a);mutate(b);
  let actual="accepted";
  try{tool("evidence").sameVisualRow(a,b,"C","fixture")}catch(e){actual=e.message}
  assert.equal(actual,expected?"Reproduction differs at fixture: "+expected:"accepted");
  results[name]=actual;
 }
 probe("same",()=>{});
 probe("permutation",r=>{r.audit.violations[0][2].reverse();r.audit.violations.reverse()});
 const violation=legacy?null:"accessibility violations";
 probe("nonFirstTarget",r=>r.audit.violations[0][2][1]=["#d"],violation);
 probe("duplicateInsteadOfDistinct",r=>r.audit.violations[0][2][1]=["iframe","#a"],violation);
 probe("frameOrder",r=>r.audit.violations[0][2][0].reverse(),violation);
 probe("ruleOnly",r=>r.audit.violations[1][0]="button-name",violation);
 probe("zoomOnly",r=>r.measure.zoom="1.001",legacy?null:"zoom");
 probe("versionOnly",r=>r.audit.version="other",legacy?null:"axe version");
 report.identity=results;
}
function readiness(){
 const chrome=process.env.CHROME;
 assert(chrome&&fs.statSync(chrome).isFile());
 require.resolve("playwright");
 const check=(name,value,expected)=>{
  const env={...process.env,PLAYWRIGHT_BROWSERS_PATH:path.join(tmp,"empty")};
  if(value===undefined)delete env.CHROME;else env.CHROME=value;
  const d=JSON.parse(run(process.execPath,["tools/foundry","doctor"],{env,encoding:"utf8"}));
  const c=d.checks.find(x=>x.name.startsWith("chromium"));
  assert.equal(c.ok,expected,name);assert.equal(d.ready.visual,expected,name);
  return {check:c.ok,ready:d.ready.visual,detail:c.detail===chrome?"configured binary":c.detail};
 };
 const nonexec=path.join(tmp,"fixture.exe");fs.writeFileSync(nonexec,"fixture",{mode:0o600});
 report.browser={real:check("configured",chrome,true),missing:check("missing",nonexec+"-missing",legacy),
  directory:check("directory",tmp,legacy),absentDefault:check("uninstalled",undefined,legacy),
  executableOnly:check("not a browser",process.execPath,true)};
 if(process.platform!=="win32")report.browser.nonExecutable=check("permissions",nonexec,legacy);
}
try{cache();identity();readiness();assert.equal(tool("core").clean(),sha);console.log(JSON.stringify(report,null,2))}
finally{fs.rmSync(tmp,{recursive:true,force:true})}
