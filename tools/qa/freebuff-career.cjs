"use strict";
// Run with node tools/qa/freebuff-career.cjs <assembled-directory>. Uses a fresh Chromium context.
const {chromium}=require("playwright"), fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]), origin="http://127.0.0.1:41987";
const prof=path.join(root,"tools/runtime-profile");
const manifest=require(path.join(prof,"inventory.json"));
const receipt=require(path.join(prof,"launch.cjs")).snapshot(root,prof).receipt;
console.log(receipt);
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:!process.env.REVIEW_UI});
 try{
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:"block",acceptDownloads:false});
 const errors=[];
 await context.route("**/*",route=>{
  const u=new URL(route.request().url()),name=decodeURIComponent(u.pathname.slice(1));
  if(u.origin!==origin){errors.push(u.origin);return route.abort()}
  if(!Object.hasOwn(manifest,name))return route.fulfill({status:404,body:""});
  return route.fulfill({path:path.join(root,name)});
 });
 const p=await context.newPage();
 p.setDefaultTimeout(8000);
 p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
 await p.goto(origin+"/index.html?storage=idb");
 const ready=()=>p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&!SB.pending);
 await ready();
 await p.evaluate(()=>{
  newGame({st:"OH",pt:"D",sd:11,nm:"Alexandria Maxime Whitmore Caldwell",ix:-40,start:"office",se:"comp",pri:["edu","hlt"],age:35});
  G.intro=0;if(G.en)G.en.seen=1;MN.on=0;MNU=0;tab="Office";PRO=null;render();
 });
 await ready();
 if(process.env.REVIEW_UI){await p.evaluate(()=>document.title="Federalis Local QA 0101");await p.waitForEvent("close",{timeout:180000});return}
 const key=k=>p.keyboard.press(k), active=()=>p.evaluate(()=>[document.activeElement.tagName,document.activeElement.id,document.activeElement.getAttribute("aria-label"),document.activeElement.innerText.slice(0,44)]);
 const rail=p.locator("button.nv[aria-label]:visible").first();
 await rail.focus();const opener=await active();
 await key("Escape");assert.match((await active())[3],/Resume career/i);
 await key("Escape");assert.deepEqual(await active(),opener);
 console.log("Escape and resume passed");
 await key("m");await p.locator("#sv-save-1").focus();await key("Enter");await ready();
 assert.equal((await active())[1],"sv-save-1");
 await key("Escape");
 assert.equal(await p.evaluate(()=>saveBrowserLoad("1")),true);
 await ready();assert.ok(await p.evaluate(()=>document.activeElement.matches("#main-content, #main-content .focus-landing")));
 console.log("Save, reload and focus passed");
 await p.evaluate(()=>{SVFAIL="Synthetic autosave conflict";SVWARN=1;SB.errors.A=SVFAIL;SB.errors[2]="Separate manual error";qrClose()});
 assert.equal((await active())[1],"sv-retry");
 assert.equal(await p.locator(".sv-fail").count(),1);
 assert.equal(await p.locator("#sb-status").getByText(/Synthetic autosave conflict/).count(),0);
 assert.match(await p.locator("#sb-status").innerText(),/Separate manual error/);
 await key("Escape");assert.match(await p.locator("#sb-status").innerText(),/Synthetic autosave conflict/);await key("Escape");
 await p.evaluate(()=>{SVFAIL="";SVWARN=0;delete SB.errors.A;delete SB.errors[2];render()});
 console.log("Autosave warning, manual error and menu passed");
 const scale=async(sc,ts)=>p.evaluate(([sc,ts])=>{ST.sc=sc;ST.ts=ts;stApply();render()},[sc,ts]);
 for(const [width,height,sc] of [[1366,768,100],[1920,1080,100],[1440,900,150],[1440,900,100]]){
  await p.setViewportSize({width,height});await scale(sc,100);
  const metrics=await p.evaluate(()=>{
   const rect=q=>document.querySelector(q)?.getBoundingClientRect();
   const frame=document.querySelector(".shell > .main");
   return {overflow:frame.scrollWidth-frame.clientWidth,heading:rect(".office-head-id")?.width,guide:rect(".dossier-guide")?.width,main:rect(".shell > .main")?.height,
    bar:[...document.querySelectorAll("#bar button")].map(b=>[b.innerText.slice(0,14),Math.round(b.getBoundingClientRect().right),b.scrollWidth-b.clientWidth])}
  });
  console.log(width,height,sc,JSON.stringify(metrics));
  assert.equal(metrics.overflow,0,"Office must fit the available width");
  assert.ok(metrics.heading>0&&(metrics.guide>0||height<=450)&&metrics.main>0);
  assert.ok(metrics.bar.length>=2&&metrics.bar.every(([,right,over])=>right<=width+1&&over<=1));
  if(height<=450){
   await key("h");await p.locator(".drawer").waitFor();await key("Escape");
  }
  const heading=p.locator(".office-head-id h1").first();
  await p.mouse.move(width-60,100);
  for(let step=0;step<18;step++){
    const dy=await heading.evaluate(el=>{
     const frame=document.querySelector(".shell > .main").getBoundingClientRect();
     const r=el.getBoundingClientRect();
     return (r.top+r.bottom-frame.top-frame.bottom)/2;
    });
    if(Math.abs(dy)<10)break;
    await p.mouse.wheel(0,Math.max(-120,Math.min(120,dy)));
    await p.waitForTimeout(130);
  }
  await p.waitForTimeout(600);
  if(process.env.QA_SCREENSHOTS)await p.screenshot({path:path.join(process.env.QA_SCREENSHOTS,"office-"+width+"-"+height+".png")});
  await p.waitForFunction(()=>{
   const r=document.querySelector(".office-head-id h1").getBoundingClientRect();
   const frame=document.querySelector(".shell > .main").getBoundingClientRect();
   return r.top>=frame.top-1&&r.bottom<=frame.bottom+1&&r.left>=frame.left-1&&r.right<=frame.right+1;
  });
  await scale(sc,140);await key("m");
  const save=p.locator("#sv-save-1");await save.focus();await key("Enter");await ready();
  assert.equal((await active())[1],"sv-save-1");
  const r=await save.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1&&r.y>=0&&r.y+r.height<=height+1,JSON.stringify(r));
  await key("Escape");
 }
 // Competing tabs must never acknowledge an unseen revision just because the player retried.
 assert.equal(await p.evaluate(()=>saveBrowserWrite("A",1)),true);
 const other=await context.newPage();
 other.on("pageerror",e=>errors.push(e.message));
 await other.goto(origin+"/index.html?storage=idb");
 await other.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&!SB.pending);
 assert.equal(await other.evaluate(()=>saveBrowserLoad("A")),true);
 assert.equal(await other.evaluate(()=>{tick(1);return saveBrowserWrite("A",1)}),true);
 const committed=await other.evaluate(()=>SB.store.peek("A"));
 assert.equal(await p.evaluate(()=>saveBrowserWrite("A",1)),false);
 await p.evaluate(()=>qrClose());
 assert.equal((await active())[1],"sv-retry");
 await key("Enter");await ready();
 assert.equal((await active())[1],"sv-retry");
 assert.match(await p.locator(".sv-fail").innerText(),/changed in another tab/i);
 assert.equal(await p.locator("#sb-status").count(),0);
 assert.equal(await p.evaluate(()=>saveBrowserWrite("2",1)),true);
 assert.equal(await p.locator(".sv-fail").count(),1);
 assert.deepEqual(await other.evaluate(()=>SB.store.peek("A")),committed);
 await other.close();
 console.log("Competing autosave, keyboard retry and separate manual recovery passed");
 const filing=await p.evaluate(()=>{
  newGame({st:"TX",pt:"R",sd:43,start:"organizer",age:33,nm:"Taylor Reed",bg:"teacher",se:"comp",pri:["edu","hlt"]});
  MN.on=0;cdAsk("seat");cdFile("seat");CD.open=1;
  const filed=elFilingH("A",NEXTY());G.camp.fl=0;
  const pending=elFilingH("A",NEXTY());CD.ask="none";
  return [filed.includes("Your filed campaign is still running"),pending.includes("Filing is pending"),!pending.includes("Your filed campaign"),elSitOutConfirm("A").includes("End campaign and sit out")];
 });
 assert.deepEqual(filing,[true,true,true,true]);
 console.log("Pending and filed copy passed");
 assert.deepEqual(errors,[]);
 console.log("PASS");
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
