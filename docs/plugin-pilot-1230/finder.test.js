"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
test("screen finder opens all destinations without advancing the clock", {timeout:90000}, async t=>{
  const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30668});
  await game.listen();
  t.after(()=>game.server.close());
  const b=await chromium.launch();
  t.after(()=>b.close());
  const p=await b.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(6500);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(game.origin);
  await p.waitForFunction(()=>typeof newGame==="function");
  await p.evaluate(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;tab="Office";render()});
  const open=p.getByRole("button",{name:"Find a screen",exact:true});
  const query=p.getByRole("searchbox",{name:"Search screens"});
  const rows=p.locator(".finder-list button:visible");
  await open.click();
  assert.equal(await rows.count(),15);
  if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,"finder.png")});
  await query.fill("unknownxyz");
  assert.equal(await rows.count(),0);
  await p.keyboard.press("Escape");
  await query.waitFor({state:"detached"});
  assert.ok(await open.evaluate(e=>e===document.activeElement));
  const screens=await p.evaluate(()=>TABS.map(t=>[t[0],t[2]]));
  const before=await p.evaluate(()=>G.n.q);
  for(const [i,[id,label]] of screens.entries()){
    if(i===5)await p.setViewportSize({width:1280,height:720});
    if(i===10)await p.setViewportSize({width:960,height:600});
    await p.keyboard.press("Control+k");
    await query.fill(id==="News"?"poll watch":id==="State"?"geography":id==="Draft"?"write bill":label);
    await p.keyboard.press("ArrowDown");
    assert.ok(await rows.first().evaluate(e=>e===document.activeElement),label+' focused result');
    await p.keyboard.press("Enter");
    await query.waitFor({state:"detached"});
    assert.equal(await p.locator("#main-content").getAttribute("data-screen"),id,label);
    assert.ok(await open.evaluate(el=>{
      const r=el.getBoundingClientRect(), office=document.querySelector(".rail nav button.nv").getBoundingClientRect();
      return r.bottom<=office.top && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),label+" search control is reachable and clear of Office");
  }
  assert.equal(await p.evaluate(()=>G.n.q),before);
  assert.deepEqual(errors,[]);
  t.diagnostic(JSON.stringify(game.receipt));
});
