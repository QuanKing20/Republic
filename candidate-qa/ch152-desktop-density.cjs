"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),out=path.resolve(process.argv[3]||"ch152-shots");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:48026});
const digest=s=>crypto.createHash("sha256").update(s).digest("hex");
const configs=[{w:1280,h:720,sc:100,ts:100},{w:1280,h:720,sc:100,ts:125},{w:1280,h:720,sc:125,ts:125},{w:1440,h:900,sc:125,ts:125},{w:1920,h:1080,sc:100,ts:125}];
async function settle(p,screen){await p.evaluate(async t=>{
 const el=document.querySelector("main.view");if(!el||el.dataset.screen!==t)throw Error("Wrong tab "+t);
 await document.fonts.ready;
 await Promise.all([...el.querySelectorAll("img")].filter(x=>x.loading!=="lazy").map(x=>x.decode().catch(()=>{})));
 await Promise.allSettled(el.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished));
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 if(!el.isConnected||el.dataset.screen!==t)throw Error("Replaced view "+t);
},screen)}
async function capture(p,screen,mode,cfg){
 await p.evaluate(([screen,mode])=>{const sheet=[...document.styleSheets].find(x=>x.href?.endsWith("/ch152-desktop-density.css"));if(!sheet)throw Error("Missing stylesheet");sheet.disabled=mode==="before";tab=screen;PRO=null;ESUB="ov";ENSUB="st";HSUB="me";CTV="F";CTC=null;render();if(screen==="History"&&window.CH70?.setHistory)CH70.setHistory("A");document.querySelector(".shell>.main").scrollTop=0;},[screen,mode]);await settle(p,screen);
 if(screen==="Laws"){
   const row=p.locator(".ch67-row").filter({hasText:"for 2 quarters"});assert.equal(await row.count(),1,"actual Lawbook clipped law row");await row.click();
   await p.waitForFunction(()=>[...document.querySelectorAll(".ch67-detail:not([hidden]) .law-record-applied")].some(e=>e.getClientRects().length));
 }
 const d=await p.evaluate(()=>{
 const v=document.querySelector("main.view"),bar=document.getElementById("bar").getBoundingClientRect(),main=document.querySelector(".shell>.main"),box=(e)=>{if(!e)return null;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {top:r.top,bottom:r.bottom,w:r.width,h:r.height,visible:cs.display!=="none"&&cs.visibility!=="hidden"&&r.width>0&&r.height>0,opacity:+cs.opacity,overflow:e.scrollWidth-e.clientWidth}};
 const actions=[...v.querySelectorAll(".dk-clear .dk-powers button")].map(box),hero=v.querySelector(".report-hero"),title=hero?.querySelector("h2"),image=hero?.querySelector("img.scene-paint"),dat=v.querySelector(".ch59-dateline"),office=v.querySelector(".dk-id"),kpi=v.querySelector(".economic-report .kpis"),receipt=[...v.querySelectorAll(".law-record-applied")].find(e=>e.getClientRects().length);
 return {save:saveText(),rng:R,controls:[...v.querySelectorAll("button,input,select,textarea,a[href]")].map(e=>[e.tagName,e.textContent.trim(),e.getAttribute("onclick"),e.disabled||false]),rawText:v.textContent.replace(/\s+/g," ").trim(),bar:bar.top,mainOverflow:main.scrollWidth-main.clientWidth,
    office:box(office),metrics:box(v.querySelector(".dk-meters")),actions,fullActions:actions.filter(x=>x.visible&&x.bottom<=bar.top+1&&x.top>=0).length,
    hero:box(hero),title:box(title),image:box(image),natural:image?.naturalWidth||0,scene:image?.dataset.scene||null,dat:box(dat),period:box(hero?.querySelector("time")),kpi:box(kpi),opacity:+getComputedStyle(v).opacity,court:box(v.querySelector(".court-strip")),justice:box(v.querySelector(".judicial-bench .jus")),filters:box(v.querySelector(".ch70-chips")),chips:[...v.querySelectorAll(".ch70-chips>.ch70-chip")].map(box),ledger:box(v.querySelector(".ch70-ledger")),receipt:box(receipt),receiptText:receipt?.textContent||null};
 });
 const file=path.join(out,mode,`${cfg.w}x${cfg.h}-sc${cfg.sc}-ts${cfg.ts}-${screen}.png`);fs.mkdirSync(path.dirname(file),{recursive:true});await p.screenshot({path:file,animations:"disabled"});
 d.saveHash=digest(d.save);d.textHash=digest(d.rawText);delete d.save;delete d.rawText;return d;
}
(async()=>{await server.listen();const browser=await chromium.launch({headless:true}),results=[];try{
 for(const cfg of configs){const ctx=await browser.newContext({viewport:{width:cfg.w,height:cfg.h}}),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));try{
 await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy&&!SB.pending);
 await p.evaluate(c=>{newGame({st:"OH",pt:"D",sd:45123,nm:"Desktop QA",start:"office",age:35});G.intro=0;MN.on=0;stSet("sc",c.sc,true);stSet("ts",c.ts,true);stSet("ofx",1,true);render()},cfg);
 for(const screen of ["Office","Energy","Economy","Courts","History","Laws"]){
  if(screen==="History")await p.evaluate(()=>{G.dl=[{id:1,by:"me",k:"pledge",q:0,due:1,st:"open",t:"Act on education"},{id:2,by:"me",k:"vote",q:0,end:0,st:"kept",t:"Support measure"}]});
  if(screen==="Laws")await p.evaluate(()=>{const s=G.S[G.home];s.mw=20;const line="raise minimum wage by $10",apply=text=>{const r=parse(text,s,false);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));enact(s,{t:text,p:r.P,dl:r.dl},text,G.n.q)};apply(line+" for 2 quarters starting in 1 quarter");apply(line);G.n.q++;sched(s,G.n.q);});
  const before=await capture(p,screen,"before",cfg),after=await capture(p,screen,"after",cfg),label=`${cfg.w}x${cfg.h}/${cfg.sc}/${cfg.ts} ${screen}`;
  assert.equal(after.saveHash,before.saveHash,label+" save bytes");assert.equal(after.rng,before.rng,label+" RNG");assert.deepEqual(after.controls,before.controls,label+" controls");assert.equal(after.textHash,before.textHash,label+" text");
  assert.ok(after.mainOverflow<=2,label+" no horizontal overflow "+after.mainOverflow);assert.equal(after.opacity,1,label+" stable opacity");
  if(screen==="Office"&&cfg.h<=900){
   assert.ok(after.office.h<before.office.h,label+" compact hero");
   assert.ok(after.actions.length>0,label+" real desk controls");
   assert.ok(after.actions[0].top<before.actions[0].top-20,label+" bring actions up");
   if(cfg.sc===100)assert.ok(after.fullActions>0,label+" visible action above bar");
  }
  if(screen==="Energy"||screen==="Economy"){
   assert.ok(after.hero.visible&&after.title.visible&&after.image.visible&&after.natural>0,label+" actual masthead art/title");
   assert.equal(after.scene,screen==="Energy"?"power-grid":"economic-office",label+" appropriate scene");
   assert.ok(after.period.visible&&!after.dat.visible,label+" single masthead with period");
   assert.ok(after.hero.overflow<=2,label+" header no overflow");
  }
  if(screen==="Courts"&&cfg.h<=900){
    assert.ok(after.court.h<before.court.h,label+" compact caseload summary");
    assert.ok(after.justice.top<before.justice.top,label+" first justice earlier");
  }
  if(screen==="History"){
    assert.equal(after.chips.length,5,label+" all five record filters kept");
    if(after.ledger.w<=690&&after.chips.length===5){
      assert.ok(Math.abs(after.chips[3].top-after.chips[4].top)<2,label+" balanced last row");
      assert.ok(after.chips.every(c=>c.overflow<=2),label+" no chip overflow");
    }
  }
  if(screen==="Laws"){
    assert.ok(after.receipt.visible&&after.receipt.overflow<=2,label+" visible applied receipt");
    assert.match(after.receiptText,/Last activation: 0 dollars per hour/,label+" real clipped law receipt");
    const normal=p.locator(".ch67-row").filter({hasText:"raise minimum wage by $10"}).filter({hasNotText:"for 2 quarters"});await normal.click();
    assert.equal(await p.locator(".ch67-detail:not([hidden]) .law-record-applied").count(),0,label+" ordinary law has no invented receipt");
    await p.evaluate(()=>CH67.setLaws("B"));await settle(p,"Laws");
    const clipped=p.locator("details.ch67-law").filter({hasText:"for 2 quarters"});
    assert.equal(await clipped.count(),1,label+" statute-book variant law");
    if(!await clipped.evaluate(e=>e.open))await clipped.locator("summary").click();
    const note=clipped.locator(".law-record-applied");assert.ok(await note.isVisible(),label+" statute-book variant receipt");
    assert.match(await note.textContent(),/Last activation: 0 dollars per hour/);
    assert.equal(digest(await p.evaluate(()=>saveText())),after.saveHash,label+" variants preserve save bytes");
    assert.equal(await p.evaluate(()=>R),after.rng,label+" variants preserve RNG");
    await p.evaluate(()=>CH67.setLaws("A"));
  }
  results.push({cfg,screen,before,after});console.log("PASS",label,JSON.stringify({officeHeight:after.office?.h,firstActionY:after.actions[0]?.top,fullActions:after.fullActions,heroHeight:after.hero?.h,scene:after.scene}));
 }
 assert.equal(errors.length,0,errors.join("; "));
 }finally{await ctx.close()}}
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"density-receipt.json"),JSON.stringify({configurations:configs.length,views:results.length,results},null,2));console.log("PASS",results.length,"view/configuration pairs");
 }finally{await browser.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e.stack);process.exitCode=1});
