"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview"),n=Number(process.argv[3]||16),st=process.argv[4]||"OH";
assert(Number.isSafeInteger(n)&&n>0);
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47959});
(async()=>{
 await server.listen();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const ready=()=>page.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending,null,{timeout:60000});
  await page.goto(server.url);await ready();
  await page.evaluate(st=>{
   newGame({st,pt:"D",sd:95124,ix:-40,se:"comp",nm:"Restart QA",start:"office",age:34,pri:["edu","hlt"]});
   G.intro=0;MN.on=0;tab="Office";render();
  },st);
  const snapshot=()=>page.evaluate(()=>[G.n.q,G.me.nm,R,G.home,G.off,G.cash,G.cap,G.yrs,G.me.id,G.S[G.home].u,G.n.inf,
   G.inbox.map(it=>[it.id,it.st]),G.dl.map(d=>[d.id,d.st]),G.camp?.id,G.camp?.ph,G.camp?.out,G.camp?.fl]);
  let rev=0;
  for(let i=1;i<=n;i++){
   await page.evaluate(()=>{if(G.en&&!G.en.seen)enClose();if(G.cap>0&&G.camp&&inRace(G.camp))fund();nq(1)});
   await ready();
   const d=await page.evaluate(async()=>{const row=await SB.store.peek("A");return [row?.revision,row?.text?.length,SB.errors.A]});
   assert(d[0]>rev&&!d[2],JSON.stringify(d));rev=d[0];
   if(i%4&&i!==n)continue;
   const before=await snapshot();assert.equal(before[0],i);
   await page.reload();await ready();
   const ok=await page.evaluate(async()=>await saveBrowserContinue()||SB.errors.A||SB.continueNotice);
   assert.equal(ok,true);
   const after=await snapshot();
   for(let j=0;j<after.length;j++)assert(JSON.stringify(before[j])===JSON.stringify(after[j]),"quarter "+i+" changed field "+j);
   assert.deepEqual(errors,[]);
   console.log("PASS",st,i,"quarters, revision",rev,"length",d[1]);
  }
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
