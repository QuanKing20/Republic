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
 await p.evaluate(([screen,mode])=>{const sheet=[...document.styleSheets].find(x=>x.href?.endsWith("/ch152-desktop-density.css"));if(!sheet)throw Error("Missing stylesheet");sheet.disabled=mode==="before";tab=screen;PRO=null;ESUB="ov";ENSUB="st";render();document.querySelector(".shell>.main").scrollTop=0;},[screen,mode]);await settle(p,screen);
 const d=await p.evaluate(()=>{
 const v=document.querySelector("main.view"),bar=document.getElementById("bar").getBoundingClientRect(),main=document.querySelector(".shell>.main"),box=(e)=>{if(!e)return null;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {top:r.top,bottom:r.bottom,w:r.width,h:r.height,visible:cs.display!=="none"&&cs.visibility!=="hidden"&&r.width>0&&r.height>0,opacity:+cs.opacity,overflow:e.scrollWidth-e.clientWidth}};
 const actions=[...v.querySelectorAll(".dk-clear .dk-powers button")].map(box),hero=v.querySelector(".report-hero"),title=hero?.querySelector("h2"),image=hero?.querySelector("img.scene-paint"),dat=v.querySelector(".ch59-dateline"),office=v.querySelector(".dk-id"),kpi=v.querySelector(".economic-report .kpis");
 return {save:saveText(),rng:R,controls:[...v.querySelectorAll("button,input,select,textarea,a[href]")].map(e=>[e.tagName,e.textContent.trim(),e.getAttribute("onclick"),e.disabled||false]),rawText:v.textContent.replace(/\s+/g," ").trim(),bar:bar.top,mainOverflow:main.scrollWidth-main.clientWidth,
    office:box(office),metrics:box(v.querySelector(".dk-meters")),actions,fullActions:actions.filter(x=>x.visible&&x.bottom<=bar.top+1&&x.top>=0).length,
    hero:box(hero),title:box(title),image:box(image),natural:image?.naturalWidth||0,scene:image?.dataset.scene||null,dat:box(dat),period:box(hero?.querySelector("time")),kpi:box(kpi),opacity:+getComputedStyle(v).opacity};
 });
 const file=path.join(out,mode,`${cfg.w}x${cfg.h}-sc${cfg.sc}-ts${cfg.ts}-${screen}.png`);fs.mkdirSync(path.dirname(file),{recursive:true});await p.screenshot({path:file,animations:"disabled"});
 d.saveHash=digest(d.save);d.textHash=digest(d.rawText);delete d.save;delete d.rawText;return d;
}
(async()=>{await server.listen();const browser=await chromium.launch({headless:true}),results=[];try{
 for(const cfg of configs){const ctx=await browser.newContext({viewport:{width:cfg.w,height:cfg.h}}),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));try{
 await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy&&!SB.pending);
 await p.evaluate(c=>{newGame({st:"OH",pt:"D",sd:45123,nm:"Desktop QA",start:"office",age:35});G.intro=0;MN.on=0;stSet("sc",c.sc,true);stSet("ts",c.ts,true);stSet("ofx",1,true);render()},cfg);
 for(const screen of ["Office","Energy","Economy"]){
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
  results.push({cfg,screen,before,after});console.log("PASS",label,JSON.stringify({officeHeight:after.office?.h,firstActionY:after.actions[0]?.top,fullActions:after.fullActions,heroHeight:after.hero?.h,scene:after.scene}));
 }
 assert.equal(errors.length,0,errors.join("; "));
 }finally{await ctx.close()}}
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"density-receipt.json"),JSON.stringify({configurations:configs.length,views:results.length,results},null,2));console.log("PASS",results.length,"view/configuration pairs");
 }finally{await browser.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e.stack);process.exitCode=1});
