"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test("impact CLI and regular runner share one test lock; plan is read-only; queued collection works",{timeout:90000},async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-shared-lock-")),root=path.join(tmp,"repo"),res=path.join(tmp,"resources"),mark=path.join(tmp,"events"),graph=path.join(tmp,"graph.json"),live=[];
 try{
  const dev=path.join(root,"tools/dev");fs.mkdirSync(dev,{recursive:true});fs.mkdirSync(path.join(root,"tests"));
  for(const f of ["impact.cjs","impact-trace.cjs","guard.js","run.js","paths.js","probe.js","plan.js","select.js"])fs.copyFileSync(path.join(__dirname,"../tools/dev",f),path.join(dev,f));
  fs.writeFileSync(path.join(root,"tests/slow.test.js"),'const {test}=require("node:test"),fs=require("node:fs");test("slow fixture",async()=>{fs.appendFileSync(process.env.MARK,"start\\n");const n=fs.readFileSync(process.env.MARK,"utf8").split("start").length-1;const until=Date.now()+30000;while(!fs.existsSync(process.env.MARK+n)){if(Date.now()>until)throw Error("fixture release timed out");await new Promise(r=>setTimeout(r,25))};fs.appendFileSync(process.env.MARK,"end\\n")});');
  fs.writeFileSync(graph,"{}");for(const a of [["init","-q"],["add","."],["-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-qm","fixture"]]){const r=cp.spawnSync("git",a,{cwd:root,encoding:"utf8"});assert.equal(r.status,0,r.stderr)}
  const env={...process.env,FEDERALIS_RESOURCES:res,MARK:mark};for(const k of Object.keys(env))if(k.toUpperCase()==="NODE_TEST_CONTEXT")delete env[k];
  function start(args){const p=cp.spawn(process.execPath,args,{cwd:root,env,stdio:["ignore","pipe","pipe"],windowsHide:true});live.push(p);let text="";p.stdout.on("data",d=>text+=d);p.stderr.on("data",d=>text+=d);return new Promise(r=>p.on("close",code=>r({code,text})))}
  const regular=()=>start(["tools/dev/run.js","test","--workers=1"]),impact=(cmd,...a)=>start(["tools/dev/impact.cjs",cmd,graph,...a]),events=()=>fs.existsSync(mark)?fs.readFileSync(mark,"utf8").trim().split(/\r?\n/):[];
  async function waitStart(n){for(let i=0;i<600;i++){if(events().filter(x=>x==="start").length>=n)return;await sleep(25)}throw Error("fixture did not start")}
  // Hold the lock until the competing commands have actually run, even on a busy CI host.
  const release=n=>fs.writeFileSync(mark+n,"");
  let a=regular();await waitStart(1);assert.equal((await impact("run")).code,3);assert.equal((await impact("collect")).code,3);assert.equal((await impact("plan")).code,0);assert.equal(fs.readFileSync(graph,"utf8"),"{}");
  let b=impact("run","--wait=10");release(1);await waitStart(2);release(2);assert.equal((await a).code,0);assert.equal((await b).code,0);assert.deepEqual(events(),["start","end","start","end"]);
  a=impact("run");await waitStart(3);assert.equal((await regular()).code,3);release(3);assert.equal((await a).code,0);
  a=regular();await waitStart(4);b=impact("collect","--wait=10");release(4);await waitStart(5);release(5);assert.equal((await a).code,0);assert.equal((await b).code,0);assert.equal(JSON.parse(fs.readFileSync(graph)).entries.length,1);
  for(const x of ["--wait=-1","--wait=3601","--wait=NaN"])assert.notEqual((await impact("run",x)).code,0);
  assert.deepEqual(events(),["start","end","start","end","start","end","start","end","start","end"]);assert.ok(!fs.existsSync(path.join(res,"locks/tests.lock")));
  }finally{
  for(let i=1;i<=5;i++)fs.writeFileSync(mark+i,"");
  await Promise.all(live.map(p=>p.exitCode!==null||p.signalCode!==null?null:new Promise(resolve=>{p.once("close",resolve);p.kill()})));
  fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:150});
 }
});
