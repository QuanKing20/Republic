"use strict";
// Use the shipped desktop renderer, including the CH76 overlay and CH107
// national map. Synthetic readings exercise rounding and missing denominators.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const root=require("node:path").resolve(process.argv[2]||"desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49378});
(async()=>{
 let browser;
 try{
  await app.listen();
  browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(app.url);
  await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
  await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:42,nm:"Grid QA",start:"office",age:35});
   G.intro=0; MN.on=0; tab="Energy"; ENSUB="st"; render();
  });
  const bars=p.locator(".ch76-bars .ch76-bar b");
  const shares=async()=>{
   await p.locator(".ch76-workspace").waitFor();
   return (await bars.allTextContents()).map(x=>parseFloat(x));
  };
  assert.equal((await shares()).reduce((a,b)=>a+b,0),100);
  assert.match(await p.locator(".ch76-head").innerText(),/inherited/i);
  assert.ok(await p.evaluate(()=>!G.S.OH.en));
  await p.evaluate(()=>{
   const save=sv,draw=render;
   try {
    sv=()=>true;render=()=>{};G.mm=[];if(G.en)enClose();tick(1);G.mm=[];if(G.en)enClose();
   } finally {sv=save;render=draw;}
   G.S.OH.en.g={coal:1,gas:1,nuc:1};
   tab="Energy";ENSUB="st";render();
  });
  assert.deepEqual(await shares(),[34,33,33,0,0,0]);
  const ring = p.locator(".grid-ring");
  assert.equal(await ring.locator("b").innerText(),"33.3%");
  assert.equal(await ring.locator("span").innerText(),"Joint leaders");
  await p.evaluate(()=>{G.S.OH.en.g={coal:504,nuc:496};render()});
  assert.deepEqual(await shares(),[50,0,50,0,0,0]);
  assert.equal(await ring.locator("b").innerText(),"50.4%");
  assert.equal(await ring.locator("span").innerText(),"Coal");
  await p.evaluate(()=>{G.S.OH.en.g={coal:1,gas:1};render()});
  await p.locator(".ch76-workspace").waitFor();
  assert.equal(await ring.locator("span").innerText(),"Joint leaders");
  await p.evaluate(()=>{G.S.OH.en.g={};render()});
  await p.locator(".ch76-workspace").waitFor();
  assert.equal(await ring.count(),0,"no ring without generation");
  await p.evaluate(()=>{
   G.S.OH.en.g={coal:506,nuc:494};G.S.TX.en.g={coal:504,nuc:496};
   window.gridCheckpoint=[R,saveText()];ENMET="clean";ENSEL="OH";render();
  });
  await p.locator('.economic-report button',{hasText:"The nation"}).first().click();
  await p.selectOption("#en107-state","TX");
  const row=k=>p.locator('[data-en107-key="'+k+'"] td').allTextContents();
  assert.deepEqual(await row("clean"),["49.6","49.4","+0.2"]);
  assert.deepEqual(await row("coal"),["50.4","50.6","-0.2"]);
  await p.locator('[data-en107-metric="coal"]').click();
  assert.ok(await p.evaluate(()=>R===gridCheckpoint[0]&&saveText()===gridCheckpoint[1]));
  await p.evaluate(()=>{G.S.OH.en.g={};render();});
  assert.deepEqual(await row("clean"),["49.6","—","—"]);
  await p.evaluate(()=>{for(const s of Object.values(G.S))if(s.en)s.en.g={};render();});
  assert.deepEqual(await row("coal"),["—","—","—"]);
  assert.match(await p.locator(".c107-map").innerText(),/No measured values/);
  assert.doesNotMatch(await p.locator(".c107-energy").innerHTML(),/NaN|Infinity|—%/);
  await p.locator('.economic-report button',{hasText:"Your grid"}).first().click();
  assert.deepEqual(await shares(),[]);
  assert.match(await p.locator(".economic-report").innerText(),/no electricity generation/i);
  assert.deepEqual(errors,[]);
  console.log("PASS opening grid, measured shares, fractional differences, missing output, save and RNG parity");
 } finally {
  if(browser)await browser.close();
  app.server.close();app.server.closeAllConnections();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
