"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const {chromium}=require("playwright");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
test("Office keyboard shortcuts and live story, wire and event filters",{timeout:180000},async t=>{
 const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30782});
 await game.listen();t.after(()=>game.server.close());
 const b=await chromium.launch();t.after(()=>b.close());
 const p=await b.newPage({reducedMotion:"reduce"});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 await p.evaluate(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:9,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
   G.intro=0;for(let n=0;n<6;n++){if(G.en)enClose();G.inbox=[];tick(1)}G.mm=[];tab="Office";render()});
 p.setDefaultTimeout(6500);
 const snap=()=>p.evaluate(()=>[G.n.q,R,G.cap,G.cash,G.bills.length,G.sx.st.length,G.al.ev.length]);
 for(const [width,height] of [[1440,900],[1280,720],[960,600]]){
   await p.setViewportSize({width,height});
   for(const name of ["Office","Stories","Press","History"]){
     await p.locator(".rail nav").getByRole("button",{name,exact:true}).click();
     await p.waitForTimeout(350);
     const before=await snap(),bar=p.locator(".rec-bar");
     await bar.waitFor({state:"visible"});
     assert.ok(await bar.evaluate(e=>e.clientWidth>300&&e.scrollWidth<=e.clientWidth+1),name+width);
     if(name!=="Office"){
       await bar.locator("summary").press("Enter");
       await bar.locator("article").first().waitFor();
       const choices=bar.locator("button");
       await choices.nth(1).press("Enter");
       const expected=await p.evaluate(()=>tab==="News"?pdNews().filter(x=>x.q===pdNews()[0].q).length:tab==="History"?G.al.ev.filter(x=>x.st===G.home).length:G.sx.st.filter(x=>x.open).length);
       assert.equal(await bar.locator("article").count(),Math.min(expected,12));
       await choices.first().press("Enter");
     }
     if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+width+".png")});
     if(name==="Office"){
       await bar.getByRole("button",{name:"Platform"}).press("Enter");
       assert.ok(await p.evaluate(()=>document.activeElement.matches("details.office-platform[open]")));
     }
     assert.deepEqual(await snap(),before);
   }
 }
 assert.deepEqual(errors,[]);t.diagnostic(JSON.stringify(game.receipt));
});
