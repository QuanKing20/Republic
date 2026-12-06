"use strict";
// Read-only audit of every tracked path. No network, package installs, local save reads,
// arbitrary commands, private logs, or automatic remediation. Reports are evidence, not approval.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const git=(...a)=>cp.execFileSync("git",a,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024,windowsHide:true});
const matchAll=(s,r)=>Array.from(s.matchAll(r),m=>m[1]);
const ext=p=>path.extname(p).toLowerCase()||"(none)";
function group(p){
 if(p.startsWith("assets/portraits/"))return "portrait-assets";
 if(p.startsWith("assets/"))return "other-assets";
 if(p.startsWith("qa/"))return "historical-qa-evidence";
 if(p.startsWith(".github/workflows/"))return "ci";
 if(p.startsWith("src/"))return /\.css$/.test(p)?"stylesheets":"game-source";
 if(p.startsWith("tests/"))return "regression-tests";
 if(p.startsWith("tools/qa/"))return "qa-tooling";
 if(p.startsWith("tools/"))return "other-tooling";
 if(/^(scripts|QA)\//.test(p))return "windows-launchers";
 if(p.startsWith("docs/"))return "documentation";
 return "root-and-legacy";
}
function inspect(p,s,findings){
 const add=(id,severity,evidence)=>findings.push({id,severity,file:p,evidence});
 if(/\.py[co]$|(?:^|\/)__pycache__\//.test(p))add("tracked-generated-cache","low","Generated Python bytecode is tracked; remove from future release trees after verifying source remains.");
 if(/\.ya?ml$/.test(p)&&p.startsWith(".github/workflows/")){
  for(const a of matchAll(s,/^\s*(?:-\s*)?uses:\s*["']?([^"'\s#]+)/gm))if(!a.startsWith("./")&&!/@[a-f0-9]{40}$/i.test(a))add("mutable-action-ref","medium",a);
  if(/^\s*pull_request_target\s*:/m.test(s))add("privileged-pr-trigger","review","Review trust boundary; do not execute untrusted PR code with credentials.");
  if(/runs-on:\s*(?:self-hosted|.*(?:larger|gpu))/i.test(s))add("runner-cost-trust","review","Check billing and trusted runner restrictions.");
  if(!/^\s*permissions\s*:/m.test(s))add("implicit-ci-permissions","medium","Workflow lacks explicit permissions; inspect repository defaults.");
  if(/\bnpm\s+(?:install|i)\b.*(?:playwright|axe-core|pngjs|pixelmatch)/.test(s))add("unpinned-tool-install","medium","Use reviewed exact dependency lock and npm ci for QA tools.");
 }
 if(/\.js$/.test(p)&&p.startsWith("src/")){
  if(s.split("\n").length>1100||s.length>50000)add("large-module","review","Review boundaries and measured maintenance burden; do not split blindly.");
  if(/\binnerHTML\s*=/.test(s))add("html-rendering-boundary","review","Inspect dynamic HTML escaping and intentional trusted markup; not evidence of a vulnerability.");
 }
 if(/\.ps1$/.test(p)&&/\bInvoke-Expression\b/.test(s))add("dynamic-powershell","review","Review provenance of any dynamically executed text.");
}
function selfTest(){const f=[];inspect(".github/workflows/x.yml","permissions: read-all\nsteps:\n - uses: actions/checkout@v4\n - run: npm install playwright",f);assert.equal(f.filter(x=>x.id==="mutable-action-ref").length,1);assert.equal(f.filter(x=>x.id==="unpinned-tool-install").length,1);assert.equal(group("assets/portraits/a.webp"),"portrait-assets");assert.equal(hash(Buffer.from("a")).length,64);const ids=(path,text)=>{const g=[];inspect(path,text,g);return g.map(x=>x.id).sort()};
 const sha="a".repeat(40),wf=".github/workflows/z.yml";
 assert.deepEqual(ids(wf,"permissions: read-all\nsteps:\n - uses: actions/checkout@"+sha+"\n - uses: ./local-action\n"),[],"a pinned action, a local action and explicit permissions raise nothing");
 assert.deepEqual(ids(wf,"on:\n  pull_request_target:\njobs:\n j:\n  runs-on: ubuntu-latest\n"),["implicit-ci-permissions","privileged-pr-trigger"],"a privileged trigger and no permissions block");
 assert.deepEqual(ids(wf,"permissions: read-all\njobs:\n j:\n  runs-on: self-hosted\n"),["runner-cost-trust"],"a self-hosted runner is a trust and cost question");
 assert.deepEqual(ids("tools/x.py__pycache__/y.pyc",""),["tracked-generated-cache"],"tracked bytecode");
 assert.deepEqual(ids("src/big.js","x\n".repeat(1200)),["large-module"],"over 1100 lines"); assert.deepEqual(ids("src/ui.js","a.innerHTML = b;"),["html-rendering-boundary"],"dynamic HTML is a review candidate");
 assert.deepEqual(ids("tools/p.ps1","Invoke-Expression $x"),["dynamic-powershell"]); assert.deepEqual(ids("tools/q.js","Invoke-Expression"),[],"only PowerShell files are judged for it");
 for(const [p,g] of [["qa/a.png","historical-qa-evidence"],[".github/workflows/a.yml","ci"],["src/a.js","game-source"],["src/a.css","stylesheets"],["tests/a.test.js","regression-tests"],["tools/qa/a.js","qa-tooling"],["tools/a.js","other-tooling"],["scripts/a.cmd","windows-launchers"],["docs/a.md","documentation"],["README.md","root-and-legacy"],["assets/a.png","other-assets"]])assert.equal(group(p),g,p);
 console.log("Repository audit classifier self-test passed");}
function check(cmd,args){const r=cp.spawnSync(cmd,args,{cwd:root,encoding:"utf8",windowsHide:true,timeout:30000,maxBuffer:1024*1024});return r.error?"unavailable":r.status===0?"pass":"fail";}
function run(){
 const revision=git("rev-parse","HEAD").trim(),tracked=git("ls-files","-z").split("\0").filter(Boolean).sort();
 const findings=[],inventory=[],groups={},caseMap=new Map(),duplicates=new Map(),external=new Map(),syntax={js:{pass:0,fail:0,unavailable:0},json:{pass:0,fail:0},python:{pass:0,fail:0,unavailable:0}},pythonFiles=[];
 const packageJson=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
 const py=process.env.REPUBLIC_AUDIT_PYTHON||(process.platform==="win32"?"python":"python3");
 const pyReady=check(py,["--version"])==="pass";
 for(const p of tracked){
  const full=path.join(root,p),g=group(p),e=ext(p);groups[g]??={files:0,bytes:0};groups[g].files++;
  const fold=p.toLowerCase();if(caseMap.has(fold))findings.push({id:"case-collision",severity:"high",file:p,evidence:caseMap.get(fold)});else caseMap.set(fold,p);
  const st=fs.lstatSync(full);if(!st.isFile()||st.isSymbolicLink()){inventory.push({file:p,group:g,type:"nonregular",bytes:0});findings.push({id:"nonregular-tracked-path",severity:"review",file:p,evidence:"Not read as a regular file"});continue}
  const b=fs.readFileSync(full),sha256=hash(b);groups[g].bytes+=b.length;const row={file:p,group:g,bytes:b.length,sha256,extension:e};inventory.push(row);
  if(b.length>=1024&&/^\.(?:png|webp|jpe?g|gif|zip|pyc)$/.test(e)){const prev=duplicates.get(sha256);if(prev)row.duplicateOf=prev;else duplicates.set(sha256,p)}
  if(!/^\.(?:js|cjs|mjs|json|py|css|html|md|txt|ya?ml|ps1|cmd|bat)$/.test(e)){if(e===".pyc")inspect(p,"",findings);continue}
  const s=b.toString("utf8");row.lines=s.split("\n").length;inspect(p,s,findings);
  if(/^\.(?:js|cjs|mjs)$/.test(e)){const status=check(process.execPath,["--check",full]);syntax.js[status]++;row.syntax=status;if(status==="fail")findings.push({id:"javascript-syntax",severity:"high",file:p,evidence:"node --check failed"});
   for(const dep of matchAll(s,/\brequire\(\s*["']([^"']+)["']\s*\)/g)){if(dep.startsWith(".")||dep.startsWith("node:")||require("node:module").builtinModules.includes(dep))continue;const name=dep.startsWith("@")?dep.split("/").slice(0,2).join("/"):dep.split("/")[0];if(!external.has(name))external.set(name,new Set());external.get(name).add(p)}
  }else if(e===".json"){try{JSON.parse(s);row.syntax="pass";syntax.json.pass++}catch(_){row.syntax="fail";syntax.json.fail++;findings.push({id:"json-syntax",severity:"high",file:p,evidence:"JSON.parse failed"})}}
  else if(e===".py"){pythonFiles.push(p)}
 }
 // Parse Python without importing it or creating pycache files.
 for(const p of pythonFiles){const status=pyReady?check(py,["-c","import ast,sys; ast.parse(open(sys.argv[1],encoding='utf-8-sig').read(),filename=sys.argv[1])",path.join(root,p)]):"unavailable";syntax.python[status]++;inventory.find(x=>x.file===p).syntax=status;if(status==="fail")findings.push({id:"python-syntax",severity:"high",file:p,evidence:"Python AST parsing failed"})}
 const declared={...packageJson.dependencies,...packageJson.devDependencies,...packageJson.optionalDependencies};
 const dependencies=[...external].sort(([a],[b])=>a.localeCompare(b)).map(([name,files])=>({name,declared:declared[name]||null,users:[...files].sort()}));
 if(dependencies.some(d=>!d.declared)&&!tracked.includes("package-lock.json"))findings.push({id:"no-qa-dependency-lock",severity:"medium",file:"package.json",evidence:"External QA modules are used without a committed lockfile; record exact versions before migrating CI to npm ci."});
 const bytecode=inventory.filter(x=>x.extension===".pyc").map(x=>x.file),evidence=groups["historical-qa-evidence"]||{bytes:0,files:0};
 const report={schema:1,revision,trackedFiles:tracked.length,groups,syntax,dependencies,bytecode,findings,inventory,limitations:["No gameplay, model inference, dependency advisory database, semantic security analysis, license approval or rendered-art judgment was performed by this script.","Regex findings are review candidates, not confirmed bugs. Git history and untracked private files are not read."]};
 const dir=path.join(root,"qa-report","repository-audit");fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"audit.json"),JSON.stringify(report,null,2)+"\n");
 const lines=["# Republic whole-repository audit","","Revision: "+revision,"Tracked files: "+tracked.length,"Historical QA evidence: "+(evidence.bytes/1048576).toFixed(1)+" MiB ("+evidence.files+" files)","","## Inventory","","| Area | Files | MiB |","|---|---:|---:|",...Object.entries(groups).map(([k,v])=>"| "+k+" | "+v.files+" | "+(v.bytes/1048576).toFixed(2)+" |"),"","## Syntax checks","","```json",JSON.stringify(syntax,null,2),"```","","## Review findings","",...findings.map(x=>"- "+x.severity+" / "+x.id+" / "+x.file+": "+x.evidence),"","## Limitations","",...report.limitations.map(x=>"- "+x)];
 fs.writeFileSync(path.join(dir,"REPORT.md"),lines.join("\n")+"\n");
 console.log(JSON.stringify({revision,trackedFiles:tracked.length,groups,syntax,findings:findings.length,high:findings.filter(x=>x.severity==="high").length},null,2));
 if(Object.values(syntax).some(x=>x.fail>0)||findings.some(x=>x.id==="case-collision"))process.exitCode=1;
}
if(process.argv.includes("--self-test"))selfTest();else run();
