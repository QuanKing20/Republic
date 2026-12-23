"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),{start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
const {wizard}=require("../../docs/tech-next/natural-walk.json").cases[0];
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
const snap=p=>p.evaluate(()=>saveText());
async function run(browser,rollback){
 const game=start(root,{desktop:true,worker:!rollback,ui:!rollback,testPort:47951});
 await game.listen();const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 try{
  const errors=[];ctx.on("weberror",e=>errors.push(e.error().message));
  const empty=await ctx.newPage();await empty.goto(game.url);await idle(empty);assert.equal(await empty.evaluate(()=>bestSlot()),null);
  const first=await ctx.newPage();await first.goto(game.url);await idle(first);
  for(const [a,k,v] of wizard.actions){const l=first.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
  await first.waitForFunction(()=>G&&!MN.on);await idle(first);
  await first.locator('button[onclick="nq(1)"]').click();await idle(first);const q1=await snap(first);
  const stale=await ctx.newPage();await stale.goto(game.url);await idle(stale);
  assert.equal(await stale.evaluate(()=>bestSlot()[0]),"A");
  // Simulate an actual failed autosave, then recover Q2 via manual slot 1.
  await first.evaluate(()=>{const write=SB.store.write;SB.store.write=(k,...a)=>k==="A"?Promise.reject(Error("injected storage failure")):write(k,...a)});
  await first.locator('button[onclick="nq(1)"]').click();await idle(first);
  const q2=await snap(first);assert.equal(JSON.parse(q2).G.n.q,2);
  await first.getByRole("button",{name:"Main menu",exact:true}).click();
  await first.locator("button[onclick=\"mnGo('load')\"]").click();
  await first.locator("button[onclick=\"sv('1')\"]").click();await idle(first);
  assert.equal(await first.evaluate(async()=> (await SB.store.read("A")).text),q1);
  // Stale title has not been reloaded. First click must check the archive;
  // a changed label is presented for explicit confirmation, not silently loaded.
  const old=await stale.evaluate(()=>bestSlot()[0]);assert.equal(old,"A");
  await stale.getByRole("button",{name:/^Continue/}).click();await idle(stale);
  assert.equal(await stale.evaluate(()=>!!G),false,"must not silently open stale or changed career");
  assert.equal(await stale.evaluate(()=>bestSlot()[0]),"1");
  assert.equal(await stale.evaluate(async()=>{try{await SB.store.write("1","never overwrite",null);return "unexpected write"}catch(e){return e.name}}),"SaveConflictError");
  assert.match(await stale.getByRole("status").filter({hasText:"Newer saved career"}).innerText(),/select Continue again/i);
  await stale.getByRole("button",{name:/^Continue/}).click();await idle(stale);
  assert.equal(await snap(stale),q2);assert.equal(await stale.evaluate(async()=> (await SB.store.read("A")).text),q1);
  // A previously empty title can discover saves without a page reload.
  await empty.locator("button[onclick=\"mnGo('load')\"]").click();await idle(empty);
  assert.equal(await empty.evaluate(()=>bestSlot()[0]),"1");
  assert.deepEqual(errors,[]);
  console.log(rollback?"rollback":"worker","stale A Q1 -> confirmed slot 1 Q2; both exact saves preserved");
 }finally{await ctx.close();await new Promise(r=>game.server.close(r))}
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});let fail=0;try{for(const mode of [false,true])try{await run(browser,mode)}catch(e){fail++;console.error(mode?"rollback":"worker",e)}}finally{await browser.close()}if(fail)process.exitCode=1})()
