"use strict";
// Run from a clean committed checkout with Playwright. Isolated browser context.
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const {start}=require("../../runtime-profile/launch.cjs");
const {wizard}=require("../../../docs/tech-next/natural-walk.json").cases[0];
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);
async function exercise(browser,game,rollback){
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 try{
  const errors=[];
  ctx.on("weberror",e=>errors.push(e.error().message));
  const old=await ctx.newPage(),desktop=await ctx.newPage();
  await old.goto(game.origin+"/index.html?storage=local");
  for(const [action,selector,value] of wizard.actions){
   const l=old.locator(selector);
   if(action==="click")await l.click();
   else if(action==="fill")await l.fill(value);
   else if(action==="select")await l.selectOption(value);
   else throw Error(action);
  }
  await old.waitForFunction(()=>G&&!MN.on);
  assert.equal(await old.evaluate(()=>!SB.enabled&&sv("A",1)),true);
  await desktop.goto(game.origin+"/");
  await idle(desktop);
  assert.equal(await desktop.evaluate(()=>saveWorkerEnabled()),!rollback);
  await desktop.getByRole("button",{name:/^Continue/}).first().click();
  await idle(desktop);
  assert.equal(await desktop.evaluate(()=>G.n.q===0&&saveText()===slotText("A")),true);

  // Both a changed autosave and a newly occupied manual slot lack IDB revisions.
  await old.locator('button[onclick="nq(1)"]').click();
  assert.equal(await old.evaluate(()=>G.n.q===1&&slotText("A")===saveText()&&sv("1",1)),true);
  for(const k of ["A","1"]){
   assert.equal(await desktop.evaluate(k=>sv(k,1),k),false,"stale write hid legacy slot "+k);
   assert.match(await desktop.evaluate(k=>SB.errors[k],k),/another tab/);
   assert.equal(await desktop.evaluate(k=>G.n.q===0&&JSON.parse(slotText(k)).G.n.q===1,k),true);
  }
  // Conflict display alone must not authorize retry. Explicit Continue must.
  assert.equal(await desktop.evaluate(()=>sv("A",1)),false);
  await desktop.reload();
  await idle(desktop);
  await desktop.getByRole("button",{name:/^Continue/}).first().click();
  await idle(desktop);
  assert.equal(await desktop.evaluate(()=>G.n.q===1&&saveText()===slotText("A")),true);
  assert.equal(await desktop.evaluate(()=>sv("A",1)),true);
  assert.equal(await desktop.evaluate(async()=>{
   const r=await SB.store.read("A");
   return r.source==="indexeddb"&&r.revision===1&&r.text===saveText()&&r.text===slotText("A");
  }),true);
  assert.deepEqual(errors,[]);
  console.log(rollback?"Rollback":"Worker","legacy conflict, retry and exact Continue passed");
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 try{
  for(const rollback of [false,true]){
   const game=start(path.resolve(__dirname,"../../.."),{testPort:47857,ui:!rollback,worker:!rollback});
   await game.listen();
   try{await exercise(browser,game,rollback)}
   finally{await new Promise(done=>game.server.close(done))}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
