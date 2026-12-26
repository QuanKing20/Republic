"use strict";
// Verify party totals and filter counts against the simulated seats, including
// a caucus formed during an actual career. No fabricated committee fixtures.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const root=require("node:path").resolve(process.argv[2]||"desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49376});
(async()=>{
 let browser;
 try {
  await app.listen();
  browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(app.url);
  await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
  await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:42,nm:"Search Perf QA",start:"office",age:35});
   G.intro=0; MN.on=0; tab="People"; PCH="SH"; render();
  });
  const checkRows=async(count)=>{
   await p.waitForFunction(n=>document.querySelectorAll(".r80-row").length===n,count);
   assert.equal(await p.evaluate(()=>S80snap().shown),count);
  };
  await checkRows(98);
  assert.equal(await p.locator(".r80-chamber").innerText(),"46 D · 53 R · 99 seats");
  const committee=p.locator('[data-r80-grp="cm"]:has(.r80-you)').first();
  const peers=await committee.evaluate(el=>{
   const c=G.cm.SH.find(x=>String(x.id)===el.dataset.gid);
   return c.mem.filter(id=>id!==0).length;
  });
  assert.equal(Number(await committee.locator("b").innerText()),peers);
  await committee.click();
  await checkRows(peers);
  await committee.click();
  await checkRows(98);
  const caucusIds=await p.evaluate(()=>{
   const save=sv,draw=render;
   try {
    sv=()=>true; render=()=>{};
    for(let i=0;i<10&&!(G.cau||[]).length;i++){
     G.mm=[];if(G.en)enClose();tick(1);G.mm=[];if(G.en)enClose();
    }
   } finally {sv=save;render=draw;}
   tab="People";PCH="SH";render();
   return members("SH").filter(m=>!m.P&&G.cau[0].mem.includes(m.id)).map(m=>m.id).sort((a,b)=>a-b);
  });
  assert.ok(caucusIds.length>0&&caucusIds.length<98);
  const caucus=p.locator('[data-r80-grp="cau"]').first();
  assert.equal(Number(await caucus.locator("b").innerText()),caucusIds.length);
  await caucus.click();
  await checkRows(caucusIds.length);
  assert.deepEqual(await p.locator(".r80-row").evaluateAll(rows=>rows.map(b=>Number(b.dataset.r80Row)).sort((a,b)=>a-b)),caucusIds);
  const search=p.locator("#people-search");
  await search.fill("no such colleague here");
  await p.locator("[data-r80-clear]").first().waitFor();
  assert.equal(await caucus.getAttribute("aria-pressed"),"true");
  await search.fill("");
  await checkRows(caucusIds.length);
  await p.locator(".people-tabs button",{hasText:"U.S. House"}).click();
  await checkRows(435);
  assert.equal(await caucus.count(),0);
  assert.equal(await p.evaluate(()=>S80snap().grp.k),"all");
  assert.match(await p.locator(".r80-chamber").innerText(),/435 seats$/);
  // Count synchronous geometry requests made by the page itself during
  // a chamber switch. Keep Playwright's own actionability checks outside.
  const reads=await p.evaluate(async()=>{
   const original=Element.prototype.getClientRects;
   let count=0;
   try{
    Element.prototype.getClientRects=function(){
     if(this.closest(".r80-rail"))count++;
     return original.call(this);
    };
    [...document.querySelectorAll(".people-tabs button")].find(b=>b.textContent.trim()==="State House").click();
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
   }finally{Element.prototype.getClientRects=original;}
   return count;
  });
  assert.equal(reads,0,"changing chambers should not measure labels one by one");
  const labels=await p.locator(".r80-rail .r80-h,.r80-rail .r80-grp small,.r80-rail .r80-you")
   .evaluateAll(els=>els.map(el=>parseFloat(getComputedStyle(el).fontSize)));
  assert.ok(labels.length>4&&labels.every(size=>size>=12),"readable committee and caucus labels");
  await checkRows(98);
  assert.equal(await caucus.getAttribute("aria-pressed"),"false");
  assert.deepEqual(errors,[]);
  console.log("PASS Ohio player seat, committee peers, caucus formation, empty search, chamber round trip");
 } finally {
  if(browser)await browser.close();
  app.server.close();app.server.closeAllConnections();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
