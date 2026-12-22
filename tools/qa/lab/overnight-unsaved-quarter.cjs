"use strict";
// Two independent tabs in one disposable desktop browser profile.
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright"),{start}=require("../../runtime-profile/launch.cjs");
const {wizard}=require("../../../docs/tech-next/natural-walk.json").cases[0];
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
const saved=p=>p.evaluate(()=>saveText());
async function quarter(p){
 await p.locator('button[onclick="nq(1)"]').click();
 await idle(p);
}
async function resume(p){
 await p.getByRole("button",{name:/^Continue/}).first().click();
 await idle(p);
}
async function exercise(browser,game,rollback){
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 try{
  const errors=[];
  ctx.setDefaultTimeout(8000);
  ctx.on("weberror",e=>errors.push(e.error().message));
  const first=await ctx.newPage();
  await first.goto(game.origin+"/");
  await idle(first);
  assert.equal(await first.evaluate(()=>saveWorkerEnabled()),!rollback);
  for(const [action,selector,value] of wizard.actions){
   const l=first.locator(selector);
   if(action==="click")await l.click();
   else if(action==="fill")await l.fill(value);
   else if(action==="select")await l.selectOption(value);
   else throw Error(action);
  }
  await idle(first);
  await quarter(first);
  const p=await ctx.newPage();
  await p.goto(game.origin+"/");
  await idle(p);
  await resume(p);
  assert.equal(await saved(p)===await saved(first),true);
  await first.bringToFront();
  await quarter(first);
  await quarter(first);
  const q3=await saved(first);
  assert.equal(JSON.parse(q3).G.n.q,3);
  await p.bringToFront();
  await quarter(p);
  const q2=await saved(p);
  assert.equal(JSON.parse(q2).G.n.q,2);
  assert.match(await p.evaluate(()=>SVFAIL),/another tab/);
  // A reload after the pending count reaches zero must still warn.
  const outcome=Promise.race([
   p.waitForEvent("dialog").then(async d=>{await d.dismiss();return d.type()}),
   p.waitForEvent("framenavigated").then(()=>"lost unsaved quarter")
  ]);
  await p.evaluate(()=>{setTimeout(()=>location.reload(),0)});
  assert.equal(await outcome,"beforeunload");
  assert.equal(await saved(p)===q2,true);
  await p.getByRole("button",{name:"Main menu",exact:true}).click();
  await p.getByRole("button",{name:/^Save game/}).click();
  await p.locator('button[onclick="sv(\'1\')"]').click();
  await idle(p);
  assert.equal(await p.evaluate(()=>window.dispatchEvent(new Event("beforeunload",{cancelable:true}))),true);
  assert.equal(await p.evaluate(async()=> (await SB.store.read("A")).text)===q3,true);
  await p.reload();
  await idle(p);
  await resume(p);
  assert.equal(await saved(p)===q2,true);
  assert.deepEqual(errors,[]);
  console.log(rollback?"Rollback":"Worker","blocked unsaved reload, kept Q3 autosave and resumed Q2 manual slot exactly");
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 try{
  for(const rollback of [false,true]){
   const game=start(path.resolve(__dirname,"../../.."),{testPort:47865,worker:!rollback,ui:!rollback});
   await game.listen();
   try{await exercise(browser,game,rollback)}
   finally{await new Promise(done=>game.server.close(done))}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
