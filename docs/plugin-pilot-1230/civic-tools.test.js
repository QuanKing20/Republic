"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
test("committee, agency and judicial selectors work by keyboard without changing the career",{timeout:150000},async t=>{
  const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30783});
  await game.listen();t.after(()=>game.server.close());
  const b=await chromium.launch();t.after(()=>b.close());
  const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(game.origin);
  await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
  await p.evaluate(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;tab="Office";render()});
  const snapshot=()=>p.evaluate(()=>[G.n.q,R,G.cap,G.cash,G.bills.length,JSON.stringify([G.ex.ag,G.ct.sc,G.cm])]);
  for(const [width,height] of [[1440,900],[1280,720],[960,600]]){
    await p.setViewportSize({width,height});
    for(const name of ["Executive","Courts","People"]){
      await p.locator(".rail nav").getByRole("button",{name,exact:true}).click();
      await p.waitForTimeout(300);
      const overview=p.locator(".capitol-lookup:not([open]) summary");
      if(await overview.count())await overview.click();
      const before=await snapshot(),picker=p.locator(".civic-panel select"),panel=p.locator(".civic-panel");
      await picker.press("ArrowDown",{timeout:5000});
      assert.equal(await picker.evaluate(el=>el.selectedIndex),1);
      assert.ok(await panel.evaluate(el=>el.clientWidth>300&&el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight),name+" at "+width);
      if(name==="Executive"){
        assert.deepEqual(await p.locator(".civic-agencies>div>div strong").allTextContents(),await p.evaluate(()=>ags("S").flatMap(a=>[a,agOf("F",a.id)].map(v=>String(Math.round(v.stf))))));
      }else if(name==="Courts"){
        assert.equal(await p.locator(".civic-dots .hit").count(),await p.evaluate(()=>sitting(CTV).filter(j=>j.me==="purp").length));
      }else{
        const total=(await p.locator(".civic-coalition span").allTextContents()).reduce((n,s)=>n+parseInt(s,10),0);
        assert.equal(total,await p.evaluate(()=>G.cm[PCH][1].mem.length));
      }
      assert.deepEqual(await snapshot(),before);
      if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+width+".png")});
    }
  }
  assert.deepEqual(errors,[]);t.diagnostic(JSON.stringify(game.receipt));
});
