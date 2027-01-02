"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const {chromium}=require("playwright");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
test("report comparisons, seat math, starter margins and election years are read-only", {timeout:150000},async t=>{
 const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30672});
 await game.listen();t.after(()=>game.server.close());
 const b=await chromium.launch();t.after(()=>b.close());
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 p.setDefaultTimeout(7000);
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 await p.evaluate(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;tab="Office";render()});
 const snap=()=>p.evaluate(()=>[G.n.q,R,G.cap,G.cash,G.bills.length]);
 const go=async name=>{await p.locator(".rail nav").getByRole("button",{name,exact:true}).click();await p.waitForTimeout(350)};
 const shot=async name=>{if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+".png")})};
 const check=async selector=>{const el=p.locator(selector).first();await el.waitFor({state:"visible"});assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+1),selector+" horizontal overflow")};
 for(const width of [1440,1280,960]){
   await p.setViewportSize({width,height:width===1440?900:width===1280?720:600});
   for(const screen of ["Economy","Energy","Nation","Justice"]){
     await go(screen);const before=await snap();
     const peer=p.getByLabel("Comparison state",{exact:true});
     await peer.selectOption("TX");await peer.selectOption("CA");
     await check(".pair-grid");
     assert.equal(await p.locator(".pair-grid article").count(),4,screen);
     assert.equal(await p.locator(".pair-grid article > div:last-child span").first().innerText(),"CA");
     await shot(screen+width);
     await p.getByRole("button",{name:"Hide figures"}).click();
     assert.ok(await p.locator(".pair-grid").isHidden());
     assert.deepEqual(await snap(),before);
   }
   await go("Elections");const before=await snap();
   const picker=p.getByLabel("Filter election year");
   await picker.selectOption({index:1});
   assert.ok(await p.locator(".cp-road tr:not([hidden]) td.year-focus .cp-dot").count()>0);
   assert.equal(await p.locator(".cp-road tbody tr:not([hidden])").count(),await p.locator(".cp-road td.year-focus .cp-dot").count());
   await picker.evaluate(e=>e.scrollIntoView({block:"center"}));await p.waitForTimeout(350);await shot("Elections"+width);
   await picker.selectOption({index:0});assert.equal(await p.locator(".cp-road tr[hidden]").count(),0);
   assert.deepEqual(await snap(),before);
   await go("Chamber");await check(".seat-math");
   for(const ch of ["State House","State Senate","U.S. House","U.S. Senate"]){
     if(ch!=="State House")await p.locator(".lgx-chambers button").filter({hasText:ch}).first().click();
     await p.waitForTimeout(180);
     const n=await p.evaluate(()=>members(CHV).length);
     assert.equal(await p.locator(".seat-math strong").innerText(),(Math.floor(n/2)+1)+" for a majority");
     if(ch==="State House")await shot("Chamber"+width);
   }
   await p.locator(".lgx-chambers button").filter({hasText:"State House"}).first().click();
   for(const screen of ["Laws","Drafting"]){
     await go(screen);const start=await snap();
     await p.locator(".bill-math summary").first().click();
     await check(".bill-math");
     const margins=await p.evaluate(()=>starterIdeas().map(x=>x.yy-Math.floor(x.tot/2)-1));
     assert.deepEqual(await p.locator(".bill-math tbody td:last-child").allTextContents(),margins.map(m=>m===0?"Exactly enough":Math.abs(m)+(m>0?" above":" short")));
     await shot(screen+width);
     assert.deepEqual(await snap(),start);
   }
 }
 assert.deepEqual(errors,[]);t.diagnostic(JSON.stringify(game.receipt));
});
