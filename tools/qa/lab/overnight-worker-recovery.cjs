"use strict";
// The real script server stops between Continue and the first worker request.
// No intercepts, game-state edits, mocked worker or player storage.
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright"),{start}=require("../../runtime-profile/launch.cjs");
const {wizard}=require("../../../docs/tech-next/natural-walk.json").cases[0];
const root=path.resolve(__dirname,"../../.."),testPort=47863;
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
const stop=game=>game.server.listening?new Promise(done=>game.server.close(done)):Promise.resolve();
const saved=p=>p.evaluate(()=>saveText());
const record=p=>p.evaluate(async()=>{const r=await SB.store.read("A");return {revision:r.revision,text:r.text}});
async function resume(p,game){
 await p.goto(game.origin+"/");
 await idle(p);
 await p.getByRole("button",{name:/^Continue/}).first().click();
 await idle(p);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 const rollback=start(root,{testPort,ui:false,worker:false}),desktop=start(root,{testPort});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await rollback.listen();
  await p.goto(rollback.origin+"/");
  await idle(p);
  for(const [action,selector,value] of wizard.actions){
   const l=p.locator(selector);
   if(action==="click")await l.click();
   else if(action==="fill")await l.fill(value);
   else if(action==="select")await l.selectOption(value);
   else throw Error(action);
  }
  await idle(p);
  assert.equal(await p.evaluate(()=>sv("A",1)),true);
  const prior=await record(p);
  await stop(rollback);
  await desktop.listen();
  await resume(p,desktop);
  assert.equal(await saved(p)===prior.text,true);
  assert.equal(await p.evaluate(()=>saveWorkerEnabled()&&!SBWorker),true);
  await stop(desktop);
  await p.locator('button[onclick="nq(1)"]').click();
  await idle(p);
  const q1=await saved(p),kept=await record(p);
  assert.equal(JSON.parse(q1).G.n.q,1);
  assert.equal(kept.revision,prior.revision);
  assert.equal(kept.text===prior.text,true);
  assert.equal(await p.evaluate(()=>SBWorkerId),1);
  assert.match(await p.getByRole("alert").first().innerText(),/Background saving is unavailable/);
  await p.getByRole("button",{name:"Retry autosave",exact:true}).click();
  await idle(p);
  const retry=await record(p);
  console.log("Prior, failed, retry revisions:",prior.revision,kept.revision,retry.revision);
  assert.equal(retry.revision,prior.revision+1,"Retry must commit once without the worker script");
  assert.equal(retry.text===q1,true);
  assert.equal(await p.evaluate(()=>!SVFAIL&&!SB.errors.A&&!SBWorker&&!saveWorkerEnabled()),true);
  await desktop.listen();
  await resume(p,desktop);
  assert.equal(await saved(p)===q1,true);
  assert.equal(await p.evaluate(()=>saveWorkerEnabled()),true);
  await p.locator('button[onclick="nq(1)"]').click();
  await idle(p);
  assert.equal(await p.evaluate(()=>!!SBWorker&&!SVFAIL&&G.n.q===2),true);
  assert.equal((await record(p)).text===await saved(p),true);
  assert.deepEqual(errors,[]);
  console.log("Recovered exact Q1 via Continue and saved Q2 with a real worker after reload.");
 }finally{await browser.close();await stop(rollback);await stop(desktop)}
})().catch(e=>{console.error(e);process.exitCode=1});
