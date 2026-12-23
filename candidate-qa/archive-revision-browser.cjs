"use strict";
// Each run uses two pages in a fresh, isolated browser context.
const path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47973});
(async()=>{
 await server.listen();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const ctx=await browser.newContext({viewport:{width:1280,height:800}}),a=await ctx.newPage(),b=await ctx.newPage(),errors=[];
  async function open(p){
   p.on("pageerror",e=>errors.push(e.message));await p.goto(server.url);
   await p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&!SB.pending);
  }
  await open(a);
  await a.evaluate(async()=>{
   newGame({st:"OH",pt:"D",sd:42,nm:"First career",start:"office",age:35});
   G.intro=0;MN.on=0;
   if(!await saveBrowserWrite("1",1))throw Error("initial save failed");
  });
  await open(b);
  // Write a new revision with identical visible metadata. Only the saved funds change.
  await a.evaluate(async()=>{G.cash+=10;await SB.store.write("1",saveText(),SB.metas["1"])});
  const first=await b.evaluate(async()=>({loaded:await saveBrowserContinue(),active:!!G,notice:SB.continueNotice}));
  console.log("Continue after change",first.loaded,first.active);
  assert(!first.loaded&&!first.active&&first.notice,"Continue opened a replacement revision under the original label");
  assert(await b.evaluate(()=>saveBrowserContinue()));
  const before=await b.evaluate(()=>saveText());
  await a.evaluate(async()=>{G.cash+=20;G.me.nm="Other career";await SB.store.write("1",saveText(),{...SB.metas["1"],nm:G.me.nm})});
  const stale=await b.evaluate(async()=>{
   MN.on=1;MN.v="load";mnLoad("1");const loaded=await mnLoad("1",1);
   return {loaded,name:G.me.nm,notice:SB.errors["1"],view:MN.v,label:SB.metas["1"].nm};
  });
  assert(!stale.loaded&&stale.notice&&stale.view==="load"&&stale.label==="Other career","active career replaced from stale slot");
  assert(await b.evaluate(before=>saveText()===before,before),"live career changed");
  assert.equal(await b.evaluate(()=>saveBrowserWrite("1",1)),false,"refresh granted overwrite rights");
  assert(await b.evaluate(()=>saveBrowserLoad("1")));
  assert.equal(await b.evaluate(()=>G.me.nm),"Other career");
  console.log("PASS confirmation, active career, stale write rejection and deliberate reload");
  // A parseable record wrapper can contain a damaged career. Keep that exact revision
  // out of Continue after it fails once. Never silently load another slot.
  await a.evaluate(async()=>{await SB.store.write("2","{}",{...SB.metas["1"],nm:"Unreadable",ts:Date.now()+1e6})});
  await b.reload();await b.waitForFunction(()=>SB.ready&&!SB.busy);
  assert.equal(await b.evaluate(()=>saveBrowserContinue()),false);
  assert(await b.evaluate(()=>!G&&SB.metas["2"]?.bad&&bestSlot()?.[0]==="1"));
  assert(await b.evaluate(()=>saveBrowserContinue()),"manual retry should open the displayed healthy slot");
  assert.equal(await b.evaluate(()=>G.me.nm),"Other career");
  assert.equal(await b.evaluate(()=>saveBrowserWrite("2",1)),false);
  assert.equal(await a.evaluate(async()=>(await SB.store.peek("2")).text),"{}");
  await a.evaluate(async()=>{await SB.store.write("2",saveText(),{...SB.metas["1"],nm:G.me.nm,ts:Date.now()+1e6})});
  await b.evaluate(async()=>{G=null;MN.on=1;MN.v="main";await saveBrowserRefreshArchive()});
  assert.equal(await b.evaluate(()=>bestSlot()[0]),"2");
  assert(await b.evaluate(()=>saveBrowserContinue()));
  assert.deepEqual(errors,[]);console.log("PASS damaged revision, explicit fallback, replacement recovery");
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
