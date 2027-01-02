"use strict";
// Actual launcher process, real browser storage, and real process restart on the fixed save origin.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict"),crypto=require("node:crypto"),{chromium}=require("playwright");
const [rootArg,traceArg,outArg]=process.argv.slice(2),root=path.resolve(rootArg),out=path.resolve(outArg),c=JSON.parse(fs.readFileSync(traceArg)).cases[0],origin="http://127.0.0.1:47725",profileDir=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-desktop-profile-")),r={platform:process.platform,node:process.version,launches:[],states:[],errors:[],workerRequests:0};
const sha=s=>crypto.createHash("sha256").update(s).digest("hex"),delay=ms=>new Promise(r=>setTimeout(r,ms));
let child,context;
function record(){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(r,null,2))}
async function start(rollback=false){
 const args=["--no-open",...(rollback?["--rollback"]:[])],entry=process.platform==="win32"?"START-FEDERALIS.cmd":"tools/runtime-profile/desktop.cjs";
 const p=process.platform==="win32"?cp.spawn("cmd.exe",["/d","/s","/c","START-FEDERALIS.cmd "+args.join(" ")],{cwd:root,windowsVerbatimArguments:true,windowsHide:true,stdio:["ignore","pipe","pipe"]}):cp.spawn(process.execPath,[path.join(root,entry),...args],{cwd:root,stdio:["ignore","pipe","pipe"]});
 child=p;let log="",err="";p.stdout.on("data",b=>log+=b);p.stderr.on("data",b=>err+=b);p.on("error",e=>err+=e.message);
 const deadline=Date.now()+45000;
 while(!log.includes("Snapshot ")){if(p.exitCode!==null||err||Date.now()>deadline)throw Error("Launcher failed: "+log+err);await delay(100)}
 const target=origin+"/index.html?storage=idb&saveworker="+(rollback?"0":"1&tfui=1")+"&pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1&ch89=1&ch57cat=1&ch92=1&ch94=1&ch95=1&ch96=1&ch97=1&ch98=1&ch100=1&ch101=1&ch102=1&ch103=1&ch104=1&ch105=1&ch106=1&ch107=1&ch109=1&techsave=1";
 for(const u of [origin+"/",origin+"/index.html"]){const res=await fetch(u,{redirect:"manual"});assert.equal(res.status,302);assert.equal(res.headers.get("location"),target)}
 r.launches.push({entry,rollback,rootRedirect:target,bareIndexRedirect:target,snapshot:log.match(/Snapshot ([a-f0-9]{64})/)?.[1],log});
 assert.match(r.launches.at(-1).snapshot,/^[a-f0-9]{64}$/);
}
async function stop(){
 if(!child)return;const p=child;child=null;
 if(p.exitCode===null&&p.signalCode===null){
  const exited=new Promise(resolve=>p.once("exit",resolve));
  if(process.platform==="win32")cp.execFileSync("taskkill.exe",["/pid",String(p.pid),"/t","/f"],{stdio:"ignore"});else p.kill("SIGTERM");
  let timeout;try{await Promise.race([exited,new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error("Launcher did not terminate")),10000))])}finally{clearTimeout(timeout)}
 }
 // Never proceed while another server is still on the fixed origin.
 let occupied=true;for(let i=0;i<30&&occupied;i++){try{await fetch(origin+"/",{redirect:"manual",signal:AbortSignal.timeout(500)});await delay(100)}catch{occupied=false}}assert.equal(occupied,false,"Fixed origin still occupied after stop");
}
async function open(){
 const options={viewport:{width:1440,height:900}};if(process.env.CHROMIUM_EXECUTABLE)options.executablePath=process.env.CHROMIUM_EXECUTABLE;if(process.platform==="linux")options.args=["--no-sandbox"];
 context=await chromium.launchPersistentContext(profileDir,options);const p=context.pages()[0]||await context.newPage();
 p.on("pageerror",e=>r.errors.push(String(e)));p.on("console",e=>{if(e.type()==="error")r.errors.push(e.text())});p.on("response",e=>{if(new URL(e.url()).origin===origin){if(e.status()>=400)r.errors.push(e.url()+" "+e.status());if(new URL(e.url()).pathname==="/src/save-worker.js"&&e.status()===200)r.workerRequests++}});
 await p.goto(origin+"/index.html");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await idle(p);return p;
}
async function idle(p){await p.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending)}
async function flags(p,rollback){assert.deepEqual(await p.evaluate(()=>({idb:SB.enabled,worker:saveWorkerEnabled(),ui:TF_UI_ON,power:TN_POWER_MODE||"off"})),{idb:true,worker:!rollback,ui:!rollback,power:"off"})}
async function wizard(p){for(const [type,sel,value] of c.wizard.actions){const l=p.locator(sel);if(type==="click")await l.click({timeout:5000});else if(type==="fill")await l.fill(value);else if(type==="select")await l.selectOption(value);else throw Error(type)}await p.waitForFunction(()=>G&&!MN.on);await idle(p)}
async function continueGame(p){await p.getByRole("button",{name:/^Continue/}).first().click();await idle(p)}
async function state(p,label){const s=await p.evaluate(()=>({q:G.n.q,full:saveText()}));r.states.push({label,q:s.q,hash:sha(s.full)});return s}
async function quarter(p){await p.locator('button[onclick="tab=\'Office\';PRO=null;render()"]').first().click();await idle(p);await p.locator('button[onclick="nq(1)"]').click();await idle(p)}
async function closeBrowser(){if(context){const x=context;context=null;await x.close()}}
(async()=>{try{
 await start();let p=await open();await flags(p,false);await wizard(p);await quarter(p);const q1=await state(p,"default Q1");assert.equal(q1.q,1);assert.ok(await p.evaluate(()=>!!SBWorker));await closeBrowser();await stop();
 await start(true);p=await open();await flags(p,true);await continueGame(p);assert.deepEqual(await state(p,"rollback Continue Q1"),q1);await closeBrowser();await stop();
 await start();p=await open();await flags(p,false);await continueGame(p);assert.deepEqual(await state(p,"default Continue Q1"),q1);await quarter(p);const q2=await state(p,"default Q2");assert.equal(q2.q,2);await closeBrowser();await stop();
 await start();p=await open();await flags(p,false);await continueGame(p);assert.deepEqual(await state(p,"new process Continue Q2"),q2);assert.equal(r.errors.length,0);assert.ok(r.workerRequests>=2);assert.equal(new Set(r.launches.map(x=>x.snapshot)).size,1);r.ok=true;record();console.log("Desktop startup + actual process/browser restart + Q1/Q2 durable continuation passed.");
 }catch(e){r.failure=String(e);record();throw e}finally{await closeBrowser();await stop();fs.rmSync(profileDir,{recursive:true,force:true})}})().catch(e=>{console.error(e.stack);process.exitCode=1});
