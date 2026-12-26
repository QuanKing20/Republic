"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,"../desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49360});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 try{
  await app.listen();
  for(const [width,height] of [[1440,900],[1024,576]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
   await page.goto(app.url);
   await page.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
   await page.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:42,nm:"QA",start:"office",se:"comp",pri:["edu","hlt"]});
    MN.on=0;G.intro=0;PCH="SH";tab="People";render();
   });
   const rows=page.locator(".r80-list .r80-row");
   await rows.first().waitFor();
   const firstJump=await page.evaluate(()=>{
    const tab=name=>[...document.querySelectorAll(".people-tabs button")].find(b=>b.textContent.trim()===name).click();
    tab("U.S. House");
    const first=document.querySelector(".r80-row");
    first.focus();
    first.dispatchEvent(new KeyboardEvent("keydown",{key:"End",bubbles:true,cancelable:true}));
    const all=document.querySelectorAll(".r80-row");
    return [all.length,document.activeElement===all[434],!!all[434]?.querySelector(".r80-rel")];
   });
   assert.deepEqual(firstJump,[435,true,true]);
   await page.keyboard.press("Home");
   assert.ok(await rows.first().evaluate(el=>document.activeElement===el));
   for(const index of [210,434,0]){
    const row=rows.nth(index);
    await row.scrollIntoViewIfNeeded();
    await row.locator("[data-r80-face]").waitFor({timeout:5000});
    assert.ok(await row.evaluate(el=>el.querySelector(".r80-who b").textContent===who(+el.dataset.r80Row).nm&&!!el.querySelector(".r80-rel")));
   }
   await page.evaluate(()=>{
    const tab=name=>[...document.querySelectorAll(".people-tabs button")].find(b=>b.textContent.trim()===name).click();
    tab("State House");tab("U.S. House");tab("State House");
   });
   await rows.nth(97).waitFor({state:"attached"});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await rows.count(),98);
   assert.deepEqual(errors,[]);
   console.log(width,height,"PASS");
   await page.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
