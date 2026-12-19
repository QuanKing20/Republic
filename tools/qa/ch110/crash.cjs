"use strict";
// Disposable Chromium process-group crash only, no owner profile or OS power-loss claim.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{spawn}=require("node:child_process"),{chromium}=require("playwright"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const root=path.resolve(process.argv[2]),{start}=require(path.join(root,"START-REPUBLIC.cjs")),profile=fs.mkdtempSync(path.join(os.tmpdir(),"republic-ch108-crash-")),sha=x=>crypto.createHash("sha256").update(x).digest("hex");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let proc,b,lab;
async function open(){
 const active=path.join(profile,"DevToolsActivePort");fs.rmSync(active,{force:true});
 proc=spawn(process.env.CHROMIUM_EXECUTABLE||"/tmp/chromium",["--headless","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port=0","--no-first-run","--no-default-browser-check","--user-data-dir="+profile,"about:blank"],{detached:true,stdio:"ignore"});
 let port;for(let i=0;i<100;i++){if(proc.exitCode!==null)throw Error("Chromium exited "+proc.exitCode);if(fs.existsSync(active)){port=Number(fs.readFileSync(active,"utf8").split("\n")[0]);if(port)break}await sleep(100)}
 assert.ok(port,"CDP port");b=await chromium.connectOverCDP("http://127.0.0.1:"+port);const ctx=b.contexts()[0];await ctx.route("**/*",r=>r.request().url().startsWith(new URL(lab.url).origin+"/")?r.continue():r.abort());const p=ctx.pages()[0]||await ctx.newPage();await p.goto(lab.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);return p;
}
async function kill(){if(!proc)return;const dead=new Promise(r=>proc.once("exit",r));try{process.kill(-proc.pid,"SIGKILL")}catch(e){if(e.code!=="ESRCH")throw e}if(proc.exitCode===null&&proc.signalCode===null)await Promise.race([dead,sleep(5000)]);proc=null;b=null;await sleep(250)}
(async()=>{try{
 lab=start(root,{testPort:47727});await lab.listen();let p=await open();
 await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:54,ix:-40,se:"comp",nm:"Crash fixture",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";render()});
 await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>SB.pending===0);assert.equal(await p.evaluate(()=>!!SBWorker&&!SB.errors.A),true);
 const old=await p.evaluate(()=>saveText());const oldQ=await p.evaluate(()=>G.n.q);
 // Hold the next worker reply before it enters the transaction queue.
 await p.evaluate(()=>{window.__hold=[];SBWorker.onmessage=e=>__hold.push(e)});
 await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>SB.pending===1&&__hold.length===1);const current=await p.evaluate(()=>saveText()),q=await p.evaluate(()=>G.n.q);assert.notEqual(current,old);
 await kill(); // actual SIGKILL, with exact known pre-commit pending snapshot
 p=await open();await p.getByRole("button",{name:/^Continue/}).first().click();await p.waitForFunction(()=>!SB.pending&&!SB.busy);const after=await p.evaluate(()=>saveText());assert.equal(after,old);assert.equal(await p.evaluate(()=>G.n.q),oldQ);
 await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>!SB.pending);const retry=await p.evaluate(()=>saveText());assert.equal(retry,current);assert.equal(await p.evaluate(()=>G.n.q),q);
 console.log(JSON.stringify({pass:true,actualProcessSIGKILL:true,heldPrecommitWorkerReply:true,priorAcknowledgedHash:sha(old),pendingHash:sha(current),restartHash:sha(after),retryHash:sha(retry),priorQuarter:oldQ,pendingQuarter:q,priorCommitPreserved:true,retryExact:true,scope:"Linux disposable Chromium profile; kill before transaction, not mid-transaction, power loss or Windows"},null,2));
 await b.close();await kill();
 }finally{await kill();if(lab)await new Promise(r=>lab.server.close(r));fs.rmSync(profile,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
