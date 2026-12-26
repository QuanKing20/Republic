"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,"../desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49358});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 try{
  await app.listen();
  for(const [width,height] of [[1024,576],[1280,720],[1440,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
   await p.goto(app.url);
   await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
   await p.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:45123,nm:"QA",start:"office",pri:["edu","hlt"]});
    MN.on=0;G.intro=0;G.inbox=[];G.n.q=5;G.cash=1;G.cap=1;tab="Office";render();
   });
   await p.evaluate(()=>document.fonts.ready);
   const card=p.locator(".dk-funding"),button=card.locator("button");
   await button.waitFor({timeout:5000});
   assert.equal(await card.count(),1);
   assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   assert.match(await card.innerText(),/5 slots remain/);
   if(process.env.SHOTS)await card.screenshot({path:path.join(process.env.SHOTS,width+".png")});
   await button.click({timeout:5000});
   assert.deepEqual(await p.evaluate(()=>[G.cap,G.cash>1,electionPrep().available]),[0,true,4]);
   assert.ok(await button.isDisabled());
   assert.equal(await card.locator("progress").evaluate(el=>el.value),await p.evaluate(()=>G.cash));
   assert.deepEqual(errors,[]);
   console.log(width,height,"PASS");
   await p.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
