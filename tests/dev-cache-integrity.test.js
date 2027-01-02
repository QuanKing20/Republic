"use strict";
const assert = require("node:assert/strict"), {test} = require("node:test");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const {fingerprint} = require("../tools/dev/guard");
const tools = path.resolve(__dirname, "../tools/dev");
const argv = ["--test", "all", "only.test.js"];
function write(root, name, contents) { const p = path.join(root, name); fs.mkdirSync(path.dirname(p), {recursive:true}); fs.writeFileSync(p, contents); }
function git(root, ...args) {
  const r = cp.spawnSync("git", args, {cwd:root, encoding:"utf8", windowsHide:true});
  assert.equal(r.status, 0, r.stderr); return r.stdout;
}
function fixture(t, {runner=false, script="require('node:test')('true',()=>{});"}={}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-cache-integrity-"));
  const root = path.join(tmp,"repo"), resources = path.join(tmp,"resources");
  fs.mkdirSync(root); fs.mkdirSync(resources);
  // Windows keeps a child process's working directory open until it exits.
  const guards=new Set();
  t.after(async()=>{
    await Promise.all([...guards].map(c=>new Promise(resolve=>{
      c.once("close",resolve);
      if(c.exitCode===null&&c.signalCode===null)c.kill();
    })));
    fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100});
  });
  write(root,"tracked.txt","original\n");
  write(root,".gitignore","node_modules/\nignored/\n");
  if (runner) {
    for (const f of ["run.js","guard.js","paths.js","probe.js","plan.js","select.js"]) write(root,"tools/dev/"+f,fs.readFileSync(path.join(tools,f)));
    write(root,"tests/only.test.js",script);
  }
  git(root,"init","-q");
  git(root,"add",".");
  git(root,"-c","user.name=Test","-c","user.email=test@example.invalid","commit","-qm","fixture");
  return {tmp,root,resources,guards};
}
function run(f, overrides={}, root=f.root, workers=1) {
  const env={...process.env,FEDERALIS_RESOURCES:f.resources};delete env.NODE_TEST_CONTEXT;
  return cp.spawnSync(process.execPath,["tools/dev/run.js","test","--workers="+workers,"--cache"],{
    cwd:root,encoding:"utf8",windowsHide:true,timeout:90000,env:{...env,...overrides}
  });
}
const duplicate = r => /Skipping the duplicate run/.test(r.stdout || "");
function pass(r) { assert.equal(r.status,0,(r.stdout||"")+"\n"+(r.stderr||"")); }
test("stable exact ordinary Git fixture produces a reusable key",t=>{
  const {root}=fixture(t); const a=fingerprint(argv,root);
  assert.ok(a); assert.equal(fingerprint(argv,root),a);
  write(root,"tracked.txt","next\n"); assert.notEqual(fingerprint(argv,root),a);
});
test("environment changes invalidate a fingerprint without exposing values",t=>{
  const {root}=fixture(t); const key="FEDERALIS_CACHE_TEST_INPUT", old=process.env[key];
  try {process.env[key]="opaque-alpha";const a=fingerprint(argv,root);process.env[key]="opaque-beta"; const b=fingerprint(argv,root);assert.ok(a&&b);assert.notEqual(a,b);assert.doesNotMatch(b,/opaque/);}
  finally {if(old===undefined)delete process.env[key];else process.env[key]=old;}
});
test("two same-HEAD working directories do not share a key",t=>{
  const {root,tmp}=fixture(t), clone=path.join(tmp,"clone");git(tmp,"clone","-q",root,clone);
  assert.equal(git(root,"rev-parse","HEAD"),git(clone,"rev-parse","HEAD"));
  assert.notEqual(fingerprint(argv,root),fingerprint(argv,clone));
});
test("ignored dependency bytes invalidate the key",t=>{
  const {root}=fixture(t);write(root,"node_modules/example/index.js","module.exports=1;");const a=fingerprint(argv,root);
  write(root,"node_modules/example/index.js","module.exports=2;");const b=fingerprint(argv,root);
  assert.ok(a&&b);assert.notEqual(a,b);
});
test("Git assume-unchanged and skip-worktree make evidence uncacheable",t=>{
  const {root}=fixture(t);git(root,"update-index","--assume-unchanged","tracked.txt");write(root,"tracked.txt","hidden\n");
  assert.equal(fingerprint(argv,root),null);
  git(root,"update-index","--no-assume-unchanged","tracked.txt");git(root,"update-index","--skip-worktree","tracked.txt");
  assert.equal(fingerprint(argv,root),null);
});
test("an external untracked symlink cannot be treated as exact input",t=>{
  const {root,tmp}=fixture(t);write(tmp,"outside.txt","x");
  try{fs.symlinkSync(path.join(tmp,"outside.txt"),path.join(root,"link.txt"),"file")}catch(e){if(["EPERM","EACCES","ENOSYS"].includes(e.code))return t.skip("symlink creation unavailable");throw e;}
  assert.equal(fingerprint(argv,root),null);
});
test("ignored input budget fails closed instead of hashing an unbounded tree",t=>{
  const {root}=fixture(t);write(root,"ignored/huge.bin","");fs.truncateSync(path.join(root,"ignored/huge.bin"),65*1024*1024);
  assert.equal(fingerprint(argv,root),null);
});
test("real run cache hits unchanged input but reruns when environment changes",t=>{
  const f=fixture(t,{runner:true,script:"require('node:test')('env',()=>require('node:assert/strict').equal(process.env.FEDERALIS_CACHE_CASE,'pass'));"});
  const a=run(f,{FEDERALIS_CACHE_CASE:"pass"});pass(a);assert.equal(duplicate(a),false);assert.match(a.stdout,/tests\s+1/);
  const b=run(f,{FEDERALIS_CACHE_CASE:"pass"});pass(b);assert.equal(duplicate(b),true);
  const c=run(f,{FEDERALIS_CACHE_CASE:"fail"});assert.notEqual(c.status,0,c.stdout);assert.equal(duplicate(c),false);
});
test("real pass cannot be stored for inputs modified during execution",t=>{
  const f=fixture(t,{runner:true,script:"require('node:test')('mutates fixture',()=>require('node:fs').writeFileSync('tracked.txt','changed during test\\n'));"});
  const a=run(f);pass(a);assert.equal(duplicate(a),false);assert.match(a.stdout,/tests\s+1/);
  write(f.root,"tracked.txt","original\n");
  const b=run(f);pass(b);assert.equal(duplicate(b),false,b.stdout);
});
test("real run does not reuse a pass made in a different checkout",t=>{
  const f=fixture(t,{runner:true});const a=run(f);pass(a);
  const clone=path.join(f.tmp,"clone");git(f.tmp,"clone","-q",f.root,clone);
  const b=run(f,{},clone);pass(b);assert.equal(duplicate(b),false,b.stdout);
});
test("real cache hit does not accept a future-dated success record",t=>{
  const f=fixture(t,{runner:true});pass(run(f));
  const p=path.join(f.resources,"cache","runs.json"), data=JSON.parse(fs.readFileSync(p)); 
  for(const v of Object.values(data))v.at=Date.now()+86400000;
  fs.writeFileSync(p,JSON.stringify(data));const r=run(f);pass(r);assert.equal(duplicate(r),false,r.stdout);
});

test("raw tracked bytes invalidate even with Git newline normalization",t=>{
  const {root}=fixture(t);git(root,"config","core.autocrlf","true");
  const a=fingerprint(argv,root);write(root,"tracked.txt","original\r\n");
  assert.equal(git(root,"diff","--name-only","HEAD").trim(),"");
  const b=fingerprint(argv,root);assert.ok(a&&b);assert.notEqual(a,b);
});
test("different actual worker configurations require a separate run",t=>{
  const f=fixture(t,{runner:true});pass(run(f));
  const r=run(f,{},f.root,2);pass(r);assert.equal(duplicate(r),false,r.stdout);
});
test("nested runner marker cannot turn a failing test into an empty success",t=>{
  const f=fixture(t,{runner:true,script:"require('node:test')('must fail',()=>{throw Error('fixture failure')});"});
  const r=run(f,{NODE_TEST_CONTEXT:"child-v8"});assert.notEqual(r.status,0,r.stdout+"\n"+r.stderr);
  assert.match(r.stdout+r.stderr,/fixture failure/);
});
test("real ignored dependency failure cannot reuse a success",t=>{
  const f=fixture(t,{runner:true,script:"require('node:test')('dependency',()=>require('node:assert/strict').equal(require('../node_modules/example'),1));"});
  write(f.root,"node_modules/example/index.js","module.exports=1;");const a=run(f);pass(a);assert.match(a.stdout,/tests\s+1/);
  write(f.root,"node_modules/example/index.js","module.exports=2;");const b=run(f);assert.notEqual(b.status,0,b.stdout);assert.equal(duplicate(b),false);
});

test("project-local runner metadata does not invalidate an otherwise unchanged pass",t=>{
  const f=fixture(t,{runner:true});f.resources=path.join(f.root,"resources");
  const a=run(f);pass(a);assert.match(a.stdout,/tests\s+1/);const b=run(f);pass(b);assert.equal(duplicate(b),true,b.stdout);
});
function launchGuard(f, script) {
  const env={...process.env,FEDERALIS_RESOURCES:f.resources};delete env.NODE_TEST_CONTEXT;
  const child=cp.spawn(process.execPath,["-e",script],{cwd:f.root,env,windowsHide:true,stdio:["pipe","pipe","pipe"]});
  f.guards.add(child);child.once("close",()=>f.guards.delete(child));
  child.stdin.on("error",()=>{});return child;
}
function guardChild(f, script, observe=()=>{}) {
  const child=launchGuard(f,script);return new Promise((resolve,reject)=>{
    let stdout="",stderr="";child.stdout.on("data",d=>{stdout+=d;observe(stdout)});child.stderr.on("data",d=>stderr+=d);
    child.on("error",reject);child.on("close",status=>resolve({status,stdout,stderr}));
  });
}
function holder(f, label) {
  const child=launchGuard(f,`const g=require("./tools/dev/guard");const label=${JSON.stringify(label)};const r=g.acquire(label);if(!r.ok)process.exit(3);console.log("READY");const release=()=>{g.release(label);process.exit(0)};process.stdin.on("end",release);process.stdin.resume();setTimeout(release,15000);`);
  return new Promise((resolve,reject)=>{
    let out="",err="";child.stderr.on("data",d=>err+=d);child.stdout.on("data",d=>{out+=d;if(out.includes("READY"))resolve(child)});
    child.on("error",reject);child.on("close",code=>{if(!out.includes("READY"))reject(Error("holder failed: "+code+" "+err))});
  });
}
test("waiter actually waits for live test owner instead of immediately refusing",async t=>{
  const f=fixture(t,{runner:true}), h=await holder(f,"queue");t.after(()=>{if(h.exitCode===null)h.kill()});
  let release=false;
  const r=await guardChild(f,`const g=require("./tools/dev/guard");console.log("ATTEMPT");const t=Date.now(),a=g.acquire("queue",{waitMs:3000,pollMs:20});console.log(JSON.stringify({ok:a.ok,ms:Date.now()-t}));if(a.ok)g.release("queue");`,
      stdout=>{if(!release&&stdout.includes("ATTEMPT")){release=true;setTimeout(()=>h.stdin.end(),200)}});
  assert.equal(r.status,0,r.stderr);const obj=JSON.parse(r.stdout.trim().split("\n").at(-1));assert.equal(obj.ok,true);assert.ok(obj.ms>=40&&obj.ms<3000,obj.ms);
});
test("bounded wait times out without removing live ownership",async t=>{
  const f=fixture(t,{runner:true}),h=await holder(f,"busy");t.after(()=>{if(h.exitCode===null)h.kill()});
  const r=await guardChild(f,`const g=require("./tools/dev/guard");const t=Date.now(),a=g.acquire("busy",{waitMs:200,pollMs:20});console.log(JSON.stringify({ok:a.ok,reason:a.reason,ms:Date.now()-t,pid:g.readLock("busy").pid}));`);
  assert.equal(r.status,0,r.stderr);const obj=JSON.parse(r.stdout);assert.equal(obj.ok,false);assert.equal(obj.reason,"held");assert.ok(obj.ms>=170&&obj.ms<2500,obj.ms);assert.equal(obj.pid,h.pid);
  h.stdin.end();
});
test("concurrent recovery of a stale lock leaves exactly one live owner",async t=>{
  const f=fixture(t,{runner:true});write(f.resources,"locks/dead.lock",JSON.stringify({label:"dead",pid:1073741831,expires:0}));
  const script=`const g=require("./tools/dev/guard");const a=g.acquire("dead",{waitMs:300,pollMs:10});console.log(a.ok?"WON":a.reason);if(a.ok){const release=()=>{g.release("dead");process.exit(0)};process.stdin.on("end",release);process.stdin.resume();setTimeout(release,15000)}`;
  const children=Array.from({length:6},()=>launchGuard(f,script));t.after(()=>children.forEach(c=>{if(c.exitCode===null)c.kill()}));
  const announced=children.map(child=>new Promise((resolve,reject)=>{let stdout="";child.stdout.on("data",d=>{stdout+=d;if(stdout.includes("\n"))resolve(stdout.trim().split("\n")[0])});child.on("error",reject);child.on("close",()=>{if(!stdout.trim())reject(Error("no lock outcome"))})}));
  const outcomes=await Promise.all(announced);
  assert.equal(outcomes.filter(x=>x==="WON").length,1,JSON.stringify(outcomes));
  for(const child of children)if(child.exitCode===null)child.stdin.end();
});
test("overlapping identical real runners queue, then reuse one exact result",async t=>{
  const f=fixture(t,{runner:true,script:"require('node:test')('slow fixture',async()=>{await new Promise(r=>setTimeout(r,500))});"});
  const env={...process.env,FEDERALIS_RESOURCES:f.resources};delete env.NODE_TEST_CONTEXT;
  const start=()=>cp.spawn(process.execPath,["tools/dev/run.js","test","--workers=1","--cache","--wait=5"],{cwd:f.root,env,windowsHide:true,stdio:["ignore","pipe","pipe"]});
  let second,first=start();
  t.after(()=>[first,second].forEach(c=>{if(c&&c.exitCode===null)c.kill()}));
  const finish=(child,observe=()=>{})=>new Promise((resolve,reject)=>{let stdout="",stderr="";child.stdout.on("data",d=>{stdout+=d;observe(stdout)});child.stderr.on("data",d=>stderr+=d);child.on("error",reject);child.on("close",status=>resolve({status,stdout,stderr}))});
  let secondDone;
  const a=await finish(first,stdout=>{if(!second&&stdout.includes("testing 1 files")){second=start();secondDone=finish(second)}});
  pass(a);assert.ok(secondDone,"first suite should execute");const b=await secondDone;pass(b);assert.equal(duplicate(a),false);assert.equal(duplicate(b),true,b.stdout);
});

test("a signaled generic command cannot be reported as success",t=>{
  const f=fixture(t,{runner:true});
  const env={...process.env,FEDERALIS_RESOURCES:f.resources};delete env.NODE_TEST_CONTEXT;
  const r=cp.spawnSync(process.execPath,["tools/dev/run.js","cmd","--label=fixture","--",process.execPath,"-e","process.kill(process.pid,'SIGTERM')"],{cwd:f.root,encoding:"utf8",windowsHide:true,env,timeout:30000});
  assert.notEqual(r.status,0,r.stdout+"\n"+r.stderr);
});

test("real referenced prose is not silently skipped by changed-file selection",t=>{
  const f=fixture(t,{runner:true,script:"require('node:test')('read docs',()=>require('node:fs').readFileSync('docs/RESOURCES.md','utf8'));"});
  write(f.root,"docs/RESOURCES.md","first");git(f.root,"add",".");git(f.root,"-c","user.name=Test","-c","user.email=test@example.invalid","commit","-qm","referenced doc");
  write(f.root,"docs/RESOURCES.md","changed");
  const d=require("../tools/dev/select").decide(f.root).decision;
  assert.equal(d.none,undefined);assert.deepEqual(d.files,["tests/only.test.js"]);
});
test("unreadable reference inventory cannot authorize a prose-only skip",t=>{
  const f=fixture(t,{runner:true});write(f.root,"docs/guide.md","first");git(f.root,"add",".");git(f.root,"-c","user.name=Test","-c","user.email=test@example.invalid","commit","-qm","docs");
  write(f.root,"docs/guide.md","changed");
  // Simulate an actual test read failure consistently on Windows/POSIX,
  // even when the executor owns the file and can ignore permissions.
  const orig=fs.readFileSync;
  try {
    fs.readFileSync=function(name,...args){if(String(name)===path.join(f.root,"tests/only.test.js"))throw Object.assign(Error("fixture unreadable"),{code:"EACCES"});return orig.call(this,name,...args)};
    const d=require("../tools/dev/select").decide(f.root).decision;
    assert.equal(d.full,true);assert.deepEqual(d.files,["tests/only.test.js"]);
  }finally{fs.readFileSync=orig}
});

// Git core.filemode=false and untracked files hide permission changes from Git diff.
test("cache key binds real tracked and untracked executable modes even with core.filemode disabled",t=>{
  if(process.platform==="win32")return t.skip("POSIX execute bits not meaningful on Windows");
  const {root}=fixture(t);git(root,"config","core.filemode","false");
  const tracked="tracked.sh",extra="untracked.sh";
  write(root,tracked,"#!/bin/sh\nexit 0\n");fs.chmodSync(path.join(root,tracked),0o755);
  git(root,"add",tracked);git(root,"-c","user.name=Test","-c","user.email=test@example.invalid","commit","-qm","executable");
  write(root,extra,"#!/bin/sh\nexit 0\n");fs.chmodSync(path.join(root,extra),0o755);
  for(const name of [tracked,extra]){const p=path.join(root,name),a=fingerprint(argv,root);assert.match(a,/^v3-/);assert.equal(fingerprint(argv,root),a);assert.equal(cp.spawnSync(p,[],{cwd:root}).status,0);
    const diff=git(root,"diff","HEAD");fs.chmodSync(p,0o644);const b=fingerprint(argv,root);assert.ok(b);assert.notEqual(a,b);assert.equal(git(root,"diff","HEAD"),diff);assert.equal(cp.spawnSync(p,[],{cwd:root}).error?.code,"EACCES");fs.chmodSync(p,0o755);assert.equal(fingerprint(argv,root),a);}
});
test("cached real test must rerun and fail after executable permissions are revoked",t=>{
  if(process.platform==="win32")return t.skip("POSIX execute bits not meaningful on Windows");
  const f=fixture(t,{runner:true,script:"require('node:test')('script',()=>{const p=require('node:child_process').spawnSync('./tool.sh');require('node:assert/strict').equal(p.status,0)});"});
  git(f.root,"config","core.filemode","false");write(f.root,"tool.sh","#!/bin/sh\nexit 0\n");fs.chmodSync(path.join(f.root,"tool.sh"),0o755);
  const a=run(f);pass(a);assert.equal(duplicate(a),false);const b=run(f);pass(b);assert.equal(duplicate(b),true);
  fs.chmodSync(path.join(f.root,"tool.sh"),0o644);const c=run(f);assert.notEqual(c.status,0,c.stdout);assert.equal(duplicate(c),false);
});
