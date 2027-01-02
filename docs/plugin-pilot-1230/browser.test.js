"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {start}=require("../../desktop-preview/tools/runtime-profile/launch.cjs");
const {startFailureTrace}=require("../../tools/qa/gui/failure-trace");
const {chromium}=require("playwright");
test("private Chromium traces discard passes and retain a synthetic failure",async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-pilot-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const failed of [false,true]){
    const ctx=await browser.newContext();
    const trace=await startFailureTrace(ctx,{directory:dir,width:1440,height:900,seed:5,warn:assert.fail});
    const page=await ctx.newPage();
    await page.setContent("<button>Advance</button>");
    await page.getByRole("button").click();
    const file=await trace.finish(failed);
    if(failed){
      const zip=fs.readFileSync(file);
      assert.equal(zip.readUInt32LE(),0x04034b50);
      assert.ok(zip.includes("trace.trace"));
      assert.ok(zip.includes(".jpeg"));
    }else{assert.equal(file,null);assert.deepEqual(fs.readdirSync(dir),[])}
    await ctx.close();
  }
});
test("packaged Chamber plays one local loop on opt-in and pauses outside the Chamber", {timeout:90000},async t=>{
  const game=start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30789});
  await game.listen();
  t.after(()=>game.server.close());
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(9000);
  const errors=[],responses=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(r.url().endsWith(".ogg"))responses.push(r.headers()["content-type"])});
  await p.addInitScript(()=>{
    if(!localStorage.rpsSet)localStorage.rpsSet=JSON.stringify({fx:1,ts:100});
    window.samples=[];
    window.Audio=new Proxy(Audio,{construct(target,args){
      const a=new target(...args);samples.push(a);return a;
    }});
  });
  await p.goto(game.origin);
  await p.waitForFunction(()=>typeof newGame==="function");
  const openChamber=async()=>p.evaluate(()=>{
    MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;tab="Legislature";render();
  });
  await openChamber();
  const shot=async name=>{
    if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+".png")});
  };
  await p.waitForTimeout(650);await shot("after");
  assert.deepEqual(await p.evaluate(()=>[ST.amb,samples.length,chamberAmbience]),[0,0,null]);
  assert.deepEqual(responses,[]);
  const settings=p.getByRole("button",{name:"Settings",exact:true});
  const sw=p.getByRole("switch",{name:"Chamber ambience"});
  const back=p.locator(".set-mn .back");
  await settings.click();
  await sw.focus();await sw.press("Space");
  assert.equal(await sw.getAttribute("aria-checked"),"true");
  assert.ok(await sw.evaluate(el=>document.activeElement===el));
  await shot("settings");
  assert.deepEqual(responses,[]);
  await back.click();
  const playing=()=>p.waitForFunction(()=>samples.length===1&&!samples[0].paused&&samples[0].currentTime>0);
  await playing();
  assert.ok(responses.length&&responses.every(m=>m==="audio/ogg"));
  assert.ok(await p.evaluate(()=>samples[0].loop&&samples[0].volume===0.6));
  await p.evaluate(()=>{render();render();samples[0].currentTime=samples[0].duration-0.3});
  await p.waitForFunction(()=>samples[0].currentTime<2&&!samples[0].paused);
  const paused=()=>p.waitForFunction(()=>samples[0].paused);
  await p.evaluate(()=>{Object.defineProperty(document,"hidden",{value:true,configurable:true});document.dispatchEvent(new Event("visibilitychange"))});
  await paused();
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))});
  await playing();
  await p.getByRole("button",{name:"Office",exact:true}).click();await paused();
  await p.getByRole("button",{name:"Chamber",exact:true}).click();await playing();
  await settings.click();await paused();
  await p.setViewportSize({width:960,height:600});
  await sw.click();await shot("compact");
  assert.equal(await sw.getAttribute("aria-checked"),"false");
  await back.click();await paused();
  assert.deepEqual(await p.evaluate(()=>[samples.length,JSON.parse(localStorage.rpsSet).amb]),[1,0]);
  await p.reload();await p.waitForFunction(()=>typeof ST!=="undefined");
  assert.equal(await p.evaluate(()=>ST.amb),0);
  // A missing asset must leave navigation and the mute control usable.
  await p.route("**/chamber-ambience.ogg",route=>route.fulfill({status:404,body:""}));
  await openChamber();
  await settings.click();await sw.click();await back.click();
  await p.waitForFunction(()=>samples[0]?.error);
  await p.evaluate(()=>{render();render()});
  assert.equal(await p.evaluate(()=>samples.length),1);
  await p.getByRole("button",{name:"Office",exact:true}).click();
  await settings.click();await sw.click();
  assert.equal(await sw.getAttribute("aria-checked"),"false");
  assert.deepEqual(errors,[]);
  t.diagnostic(JSON.stringify(game.receipt));
});
