"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const {chromium}=require("playwright");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
test("presidential cabinet, Congress, executive orders and budget tools", {timeout:240000},async t=>{
 const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30801});
 await game.listen();t.after(()=>game.server.close());
 const b=await chromium.launch();t.after(()=>b.close());
 const p=await b.newPage({reducedMotion:"reduce"});
 p.setDefaultTimeout(12000);
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 const shot=async name=>{await p.waitForTimeout(270);if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+p.viewportSize().width+".png")})};
 const setup=async()=>p.evaluate(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"safe",nm:"Dana Whitfield",age:52,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.mm=[];setExec("pres",G.me,"defeated");G.me.tm=1;G.off=2;syncSeat();exStale();officeStaffing();tab="Office";render()});
 const snap=()=>p.evaluate(()=>[G.n.q,G.cap,R,G.off,G.ex.ord.length,G.ex.nom.length,G.bills.length]);
 const route=async name=>{await p.locator('.potus-rail [data-route="'+name+'"]').press("Enter");await p.waitForTimeout(170)};
 for(const [width,height] of [[1280,720],[1440,900],[1706,919],[960,600]]){
   await p.setViewportSize({width,height});await setup();
   await p.locator(".potus-link").press("Enter");await p.locator(".potus-rail").waitFor();
   const before=await snap();
   assert.equal(await p.locator(".potus-rail button").count(),5);
   assert.ok(await p.locator(".potus-rail button").evaluateAll(els=>els.every(e=>e.scrollWidth<=e.clientWidth+2&&e.querySelector("svg").clientHeight>=40)));
   await shot("WhiteHouse");
   await route("agency");assert.ok(await p.locator(".potus-compare").isVisible());await shot("FederalAgencies");
   await route("agency");await route("cabinet");await shot("Cabinet");
   await route("prog");await p.locator(".potus-votes").first().waitFor();await shot("Congress");
   await p.locator(".potus-back").first().press("Enter");
   await route("ord");await p.locator(".potus-gauge").first().waitFor();await shot("Orders");
   assert.deepEqual(await snap(),before);
   await p.evaluate(()=>{bOpen();render()});await route("bud");
   const step=p.locator(".stp [onclick^='bSet']").nth(1);
   await step.press("Enter");await p.waitForTimeout(200);
   const changes=await p.evaluate(()=>[G.ex.bud.req[BAREA[0]],document.querySelector(".potus-change u")?.style.width,G.ex.bud.tally.ch.USS.need]);
   assert.deepEqual(changes,[1,"12.5%",60]);await shot("Budget");
 }
 assert.deepEqual(errors,[]);t.diagnostic(JSON.stringify(game.receipt));
});
