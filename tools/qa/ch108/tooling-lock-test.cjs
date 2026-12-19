"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),assert=require("node:assert/strict");
const [source,patched,output]=process.argv.slice(2).map(x=>path.resolve(x)),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"republic-impact-lock-")),results=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(kind){
 const root=path.join(tmp,kind),res=path.join(tmp,kind+"-resources"),marker=path.join(tmp,kind+"-events"),graph=path.join(tmp,kind+"-graph.json");
 fs.cpSync(source,root,{recursive:true});if(kind==="patched")fs.copyFileSync(patched,path.join(root,"tools/dev/impact.cjs"));
 fs.rmSync(path.join(root,"tests"),{recursive:true});fs.mkdirSync(path.join(root,"tests"));
 fs.writeFileSync(path.join(root,"tests/slow.test.js"),'const {test}=require("node:test"),fs=require("node:fs");test("real slow fixture",async()=>{fs.appendFileSync(process.env.MARK,"start "+Date.now()+"\\n");await new Promise(r=>setTimeout(r,900));fs.appendFileSync(process.env.MARK,"end "+Date.now()+"\\n")});');
 const git=(...a)=>{let r=cp.spawnSync("git",a,{cwd:root,encoding:"utf8"});assert.equal(r.status,0,r.stderr)};
 git("init","-q");git("add",".");git("-c","user.name=Test","-c","user.email=test@example.invalid","commit","-qm","fixture");fs.writeFileSync(graph,"{}");
 const env={...process.env,REPUBLIC_RESOURCES:res,MARK:marker};delete env.NODE_TEST_CONTEXT;
 const launch=args=>{const p=cp.spawn(process.execPath,args,{cwd:root,env,stdio:["ignore","pipe","pipe"]});let text="";p.stdout.on("data",d=>text+=d);p.stderr.on("data",d=>text+=d);return{p,done:new Promise(r=>p.on("close",(code,signal)=>r({code,signal,text})))}};
 const impact=(cmd,...a)=>launch(["tools/dev/impact.cjs",cmd,graph,...a]),regular=(...a)=>launch(["tools/dev/run.js","test","--workers=1",...a]);
 const events=()=>fs.existsSync(marker)?fs.readFileSync(marker,"utf8").trim().split("\n"):[];
 const waitStart=async n=>{for(let i=0;i<100;i++){if(events().filter(x=>x.startsWith("start")).length>=n)return;await sleep(25)}throw Error("no active test")};
 return{root,res,graph,marker,impact,regular,events,waitStart};
}
(async()=>{try{
 const old=fixture("original");
 let r=old.regular();await old.waitStart(1);let i=old.impact("run");await old.waitStart(2);const oldOverlap=old.events()[0].startsWith("start")&&old.events()[1].startsWith("start");
 assert.ok(oldOverlap,"baseline must expose overlap");assert.equal((await i.done).code,0);assert.equal((await r.done).code,0);results.push({case:"baseline actual overlap",pass:true,events:old.events()});
 const f=fixture("patched");
 r=f.regular();await f.waitStart(1);
 const deny=await f.impact("run").done;assert.equal(deny.code,3);assert.equal(f.events().length,1);
 const collectDeny=await f.impact("collect").done;assert.equal(collectDeny.code,3);assert.equal(fs.readFileSync(f.graph,"utf8"),"{}");assert.equal(f.events().length,1);
 const plan=await f.impact("plan").done;assert.equal(plan.code,0);assert.equal(f.events().length,1);
 i=f.impact("run","--wait=5");assert.equal((await r.done).code,0);assert.equal((await i.done).code,0);assert.deepEqual(f.events().map(x=>x.split(" ")[0]),["start","end","start","end"]);
 results.push({case:"regular owns, impact/collect refused, plan usable, queued run serialized",pass:true,events:f.events()});
 i=f.impact("run");await f.waitStart(3);const denied=await f.regular().done;assert.equal(denied.code,3);assert.equal((await i.done).code,0);
 results.push({case:"impact owns, regular refused",pass:true});
 r=f.regular();await f.waitStart(4);const c=f.impact("collect","--wait=5");assert.equal((await r.done).code,0);assert.equal((await c.done).code,0);assert.equal(JSON.parse(fs.readFileSync(f.graph)).entries.length,1);
 results.push({case:"queued dependency collection executes after regular suite",pass:true});
 for(const bad of ["--wait=-1","--wait=NaN","--wait=3601","--wait=1.5"]){const x=await f.impact("run",bad).done;assert.notEqual(x.code,0);assert.equal(f.events().filter(x=>x.startsWith("start")).length,5)}
 results.push({case:"four invalid waits rejected",pass:true});
 assert.ok(!fs.existsSync(path.join(f.res,"locks/tests.lock")));
 results.push({case:"shared lock released after all jobs",pass:true});
 fs.writeFileSync(output,JSON.stringify({pass:true,results},null,2));console.log("all",results.length,"cases pass");
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
