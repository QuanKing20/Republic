"use strict";
// A real file selection in disposable browser storage, never the player's profile.
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright"),{start}=require("../../runtime-profile/launch.cjs");
const {wizard}=require("../../../docs/tech-next/natural-walk.json").cases[0];
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
const guarded=p=>p.evaluate(()=>!window.dispatchEvent(new Event("beforeunload",{cancelable:true})));
const saved=p=>p.evaluate(()=>saveText());
async function open(p,game){
 await p.goto(game.origin+"/");
 await idle(p);
}
async function choose(p,text){
 await p.getByRole("button",{name:/^Load career/}).first().click();
 await p.locator("#imp").setInputFiles({name:"career.json",mimeType:"application/json",buffer:Buffer.from(text)});
 await p.waitForFunction(()=>G&&!MN.on);
 await idle(p);
}
async function exercise(browser,game,rollback){
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 try{
  const errors=[];
  ctx.on("weberror",e=>errors.push(e.error().message));
  const p=await ctx.newPage();
  await open(p,game);
  assert.equal(await p.evaluate(()=>saveWorkerEnabled()),!rollback);
  for(const [action,selector,value] of wizard.actions){
   const l=p.locator(selector);
   if(action==="click")await l.click();
   else if(action==="fill")await l.fill(value);
   else if(action==="select")await l.selectOption(value);
   else throw Error(action);
  }
  await p.waitForFunction(()=>G&&!MN.on);
  await idle(p);
  const q0=await saved(p);
  await p.locator('button[onclick="nq(1)"]').click();
  await idle(p);
  const q1=await saved(p);
  assert.notEqual(q0,q1);
  await p.reload();
  await idle(p);
  await choose(p,q0);
  assert.equal(await saved(p)===q0,true);
  assert.equal(await p.evaluate(async()=> (await SB.store.read("A")).text===saveText()),false);
  const status=p.getByRole("status").filter({hasText:"Imported career is not saved"});
  const before={warning:await status.isVisible(),guard:await guarded(p)};
  assert.deepEqual(before,{warning:true,guard:true},"occupied archive import protection "+JSON.stringify(before));
  await p.locator('button[onclick="tab=\'People\';PRO=null;render()"]').first().click();
  // A real navigation after a user gesture must also offer a chance to stay.
  const dialog=p.waitForEvent("dialog",{timeout:5000});
  await p.evaluate(()=>{setTimeout(()=>location.reload(),0)});
  const prompt=await dialog;
  await prompt.dismiss();
  assert.equal(prompt.type(),"beforeunload");
  assert.equal(await saved(p)===q0,true);
  await status.getByRole("button",{name:"Choose a save slot"}).click();
  await p.locator('button[onclick="sv(\'1\')"]').click();
  await idle(p);
  assert.equal(await guarded(p),false);
  assert.equal(await status.count(),0);
  assert.equal(await p.evaluate(async()=> (await SB.store.read("A")).text)===q1,true);
  await p.reload();
  await idle(p);
  await p.getByRole("button",{name:/^Continue/}).first().click();
  await idle(p);
  assert.equal(await saved(p)===q0,true);
  assert.equal(await guarded(p),false);
  // The same file in a fresh archive must still receive its first autosave.
  const clean=await browser.newPage();
  try{
   await open(clean,game);
   await choose(clean,q0);
   assert.equal(await clean.evaluate(async()=> (await SB.store.read("A")).text)===q0,true);
   assert.equal(await guarded(clean),false);
  }finally{await clean.close()}
  assert.deepEqual(errors,[]);
  console.log(rollback?"Rollback":"Worker","occupied import protected, original preserved, manual Continue and fresh autosave exact");
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 try{
  for(const rollback of [false,true]){
   const game=start(path.resolve(__dirname,"../../.."),{testPort:47859,ui:!rollback,worker:!rollback});
   await game.listen();
   try{await exercise(browser,game,rollback)}
   finally{await new Promise(done=>game.server.close(done))}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
