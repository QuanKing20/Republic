"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47971});
(async()=>{
 await server.listen();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const ready=()=>page.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);
  await page.goto(server.url);await ready();
  const expected=await page.evaluate(async()=>{
   newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Save QA",start:"office",pri:["edu","hlt"]});
   G.intro=0;MN.on=0;tab="Office";render();
   if(!await saveBrowserWrite("1",1))throw Error("save failed");
   return [G.me.nm,G.n.q,R];
  });
  await page.reload();await ready();
  const actual=await page.evaluate(async()=>{
   if(!await saveBrowserContinue())throw Error("continue failed "+SB.continueNotice);
   return [G.me.nm,G.n.q,R];
  });
  assert.deepEqual(actual,expected);assert.deepEqual(errors,[]);
  console.log("PASS fresh Chromium profile, IndexedDB save, page reload, Continue, name, quarter and RNG");
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
