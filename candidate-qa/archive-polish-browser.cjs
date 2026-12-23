"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47995});
const shots=process.env.STUDIO_SHOTS||"studio-shots";
(async()=>{
 await server.listen();const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
 const errors=[],rows=[];fs.mkdirSync(shots,{recursive:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:"reduce"});
  p.on("pageerror",e=>errors.push(String(e)));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
  await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
  await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Archive QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";render()});
  await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>G.n.q===1);await p.waitForTimeout(100);
  await p.locator('nav button.nv').nth(14).click();await p.getByRole("button",{name:"The world",exact:true}).click();
  await p.locator(".c104-controls").waitFor();await p.locator("#c104-reset").click();
  const before=await p.evaluate(()=>({save:saveText(),rng:R,total:ch104All().length,events:[...document.querySelectorAll(".c104-event")].map(e=>e.dataset.eventId)}));
  assert.ok(before.total>0&&before.events.length>0,"Natural career produced actual records");
  for(const [width,height,scale,ts] of [[1280,800,100,100],[1440,900,125,120],[1920,1080,100,100]]){
   await p.setViewportSize({width,height});await p.evaluate(([sc,ts])=>{stSet("sc",sc,true);stSet("ts",ts,true)},[scale,ts]);
   for(const old of [true,false]){
    await p.evaluate(old=>{document.documentElement.dataset.archivePolish=old?"off":"on";document.querySelector("main.view").scrollTop=0},old);
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const d=await p.evaluate(()=>{
     const main=document.querySelector("main.view"),grid=document.querySelector(".c104-filtergrid"),controls=[...grid.querySelectorAll("input,select,button")],events=[...document.querySelectorAll(".c104-event")];
     const b=grid.getBoundingClientRect(),cs=controls.map(e=>{const r=e.getBoundingClientRect();return {id:e.id,width:r.width,height:r.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right,clipped:e.tagName==="BUTTON"&&e.scrollWidth>e.clientWidth+3}}),height=[...new Set(cs.filter(t=>t.id!=="c104-player").map(t=>Math.round(t.bottom)))].length;
     const result=events.map(e=>e.dataset.eventId);return {width:main.clientWidth,overflow:main.scrollWidth-main.clientWidth,gridHeight:b.height,columns:getComputedStyle(grid).gridTemplateColumns.split(" ").length,controls:cs,controlRows:height,contained:cs.every(c=>c.left>=b.left-2&&c.right<=b.right+2&&!c.clipped),eventFont:parseFloat(getComputedStyle(events[0].querySelector("p")).fontSize),result}
    });
    assert.deepEqual(d.result,before.events);assert.equal(d.controls.length,8);assert.ok(d.overflow<=3&&d.contained);
    if(!old){assert.ok(d.controls.filter(c=>c.id!=="c104-player").every(c=>c.height>=34));assert.ok(d.eventFont>=18);if(d.columns===18)assert.equal(d.controlRows,2,"Wide filter should form exactly two control rows")}
    rows.push({width,scale,ts,mode:old?"before":"after",...d});
    await p.locator(".c104-controls").screenshot({path:path.join(shots,"archive-filters-"+width+"-"+(old?"before":"after")+".png")});
    await p.screenshot({path:path.join(shots,"archive-"+width+"-"+(old?"before":"after")+".png")});
   }
  }
  await p.locator("#al-q").fill("No such event 000000000");
  assert.equal(await p.locator(".c104-event").count(),0);assert.ok(await p.locator(".c104-empty").isVisible());
  await p.locator("#c104-reset").click();assert.deepEqual(await p.locator(".c104-event").evaluateAll(l=>l.map(e=>e.dataset.eventId)),before.events);
  await p.locator("#c104-sort").selectOption("old");
  const sorted=await p.evaluate(()=>ch104Filtered(ch104All()).map(x=>x.q));assert.ok(sorted.every((x,i)=>i===0||x>=sorted[i-1]));
  await p.locator("#c104-reset").click();
  const after=await p.evaluate(()=>({save:saveText(),rng:R,total:ch104All().length,events:[...document.querySelectorAll(".c104-event")].map(e=>e.dataset.eventId)}));
  assert.deepEqual(after,before,"Read-only archive must preserve exact career state and RNG");
  assert.deepEqual(errors,[]);fs.writeFileSync("archive-polish-receipt.json",JSON.stringify({rows,total:before.total,errors},null,2));console.log("ARCHIVE",JSON.stringify({cases:rows.length,total:before.total,saveParity:true,errors}));
 }finally{await browser.close();await new Promise(r=>server.server.close(r))}
})().catch(e=>{console.error(e);try{server.server.close()}catch{}process.exitCode=1});
