"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const {chromium}=require("playwright");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
test("illustrated vote, requests, story, receipt and actual quarter changes",{timeout:210000},async t=>{
 const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:31994});
 await game.listen();t.after(()=>game.server.close());
 const browser=await chromium.launch();t.after(()=>browser.close());
 const p=await browser.newPage({reducedMotion:"reduce"});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 p.setDefaultTimeout(12000);
 const shot=async(name,width)=>{await p.waitForTimeout(320);
   if(process.env.PILOT_SHOTS)await p.waitForFunction(()=>![...document.querySelectorAll("[data-chx]:not([data-done])")].some(e=>e.offsetParent),null,{timeout:30000});
   if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+width+".png")})};
 for(const [width,height] of [[1280,720],[1440,900],[960,600]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:9,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
     G.intro=0;for(let n=0;n<6;n++){if(G.en)enClose();G.inbox=[];tick(1)}G.mm=[];tab="Office";render()});
   const subject=async(selector,name)=>{
     const item=p.locator(selector+" .da-print").first();
     await item.waitFor({state:"visible"});
     assert.ok(await item.evaluate(el=>el.clientWidth>=65&&el.clientHeight>35&&el.getAttribute("aria-hidden")==="true"));
     await shot(name,width);
   };
   await subject(".dk-staged","Vote");
   for(const [text,name] of [["Safe Streets","JusticeVote"],["offers its endorsement","CampaignRequest"],[/Letter from/i,"Letter"]]){
     await p.locator(".dk-q").filter({hasText:text}).first().click();
     await subject(".dk-staged",name);
   }
   const go=name=>p.locator(".rail nav").getByRole("button",{name,exact:true}).click();
   await p.locator(".dk-q").filter({hasText:"Property Tax"}).first().click();
   await p.locator(".dk-staged button[onclick^='inboxAct']").first().press("Enter");
   await subject(".chr","Receipt");
   await p.evaluate(()=>{const prior=qrSnap();if(G.en)enClose();tick(1);G.mm=[];if(G.en)enClose();ST.qr="full";QREP=qrBuild(prior,1,G.inbox.filter(i=>i.st==="open").length,[],"");render()});
   await p.locator(".qr .da-chart").first().waitFor({state:"visible"});
   await shot("QuarterReport",width);
   await p.locator("#qr-ok").press("Enter");
   // This seed has read-only stories in Q6 and an open decision in Q8.
   await p.evaluate(()=>{if(G.en)enClose();G.inbox=[];tick(1);G.mm=[];if(G.en)enClose();render()});
   await go("Stories");await subject(".ch67-card.decide","StoryDecision");
 }
 assert.deepEqual(errors,[]);t.diagnostic(JSON.stringify(game.receipt));
});
