"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url"),{execFileSync}=require("node:child_process"),{chromium}=require("playwright");
const root=path.resolve(__dirname,"../.."),out=path.join(root,"qa/screenshots/targeted-office-election");
fs.mkdirSync(out,{recursive:true});
const revision=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
if(process.env.GITHUB_SHA)assert.equal(revision,process.env.GITHUB_SHA);
(async()=>{
 const b=await chromium.launch({args:["--allow-file-access-from-files"]}),errors=[],evidence={revision,width:2560,seed:21,errors};
 try{
 const p=await b.newPage({viewport:{width:2560,height:1440}});
 p.on("pageerror",e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.join(root,"index.html")).href);
 await p.waitForFunction(()=>typeof newGame==="function"&&typeof render==="function");
 await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
   G.intro=0;G.plat=["edu","hlt"];G.foc=null;for(let i=0;i<9;i++)tick(1);
   G.off=0;syncSeat();G.me.oo=0;G.me.held=1;G.bud=Math.max(G.bud||0,OFFB[0]||0);G.sx.st=(G.sx.st||[]).filter(s=>s.k!=="out");
   G.en=null;G.intro=0;PRO=null;HLP=0;MNU=0;tab="Office";render();
 });
 const rows=p.locator(".office-people .office-person");
 await rows.first().waitFor({state:"visible"});
 evidence.relationships=await rows.evaluateAll(async els=>Promise.all(els.map(async e=>{
   const f=e.querySelector(".office-person-face"),rect=f?.getBoundingClientRect();
   if(f?.tagName==="IMG")await f.decode();
   return {face:!!f,tag:f?.tagName,w:rect?.width,h:rect?.height,decoded:f?.tagName==="IMG"?f.naturalWidth>0:!!f,link:!!e.querySelector("button[aria-label]")};
 })));
 assert.ok(evidence.relationships.length>0);
 for(const r of evidence.relationships)assert.ok(r.face&&r.decoded&&r.link&&r.w>=30&&r.h>=30,JSON.stringify(r));
 await p.locator(".office-people").screenshot({path:path.join(out,"relationships.png")});
 await p.evaluate(()=>{tab="Elections";PRO=null;HLP=0;MNU=0;render()});
 const hires=p.locator(".hq-role button");
 await hires.first().waitFor({state:"visible"});
 async function capture(){return hires.evaluateAll(els=>els.map(e=>{
  const s=getComputedStyle(e),parse=v=>(v.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
  const lum=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((x,v,i)=>x+v*[.2126,.7152,.0722][i],0);
  const cr=(a,b)=>(Math.max(lum(parse(a)),lum(parse(b)))+.05)/(Math.min(lum(parse(a)),lum(parse(b)))+.05);
  return {text:e.textContent.trim(),disabled:e.disabled,color:s.color,fill:s.backgroundColor,border:s.borderTopColor,borderWidth:parseFloat(s.borderTopWidth),opacity:Number(s.opacity),textRatio:cr(s.color,s.backgroundColor),borderRatio:cr(s.borderTopColor,s.backgroundColor)};
 }))}
 evidence.initial=await capture();
 assert.ok(evidence.initial.length>=4,"expected campaign staff controls");
 const disabled=evidence.initial.filter(r=>r.disabled&&/^Hire/.test(r.text));
 assert.ok(disabled.length>0,"fixture must reproduce unaffordable hires");
 for(const r of disabled)assert.ok(r.borderWidth>=2&&r.opacity===1&&r.textRatio>=4.5&&r.borderRatio>=3,JSON.stringify(r));
 await p.locator(".hq-role").first().scrollIntoViewIfNeeded();
 await p.screenshot({path:path.join(out,"elections.png")});
 const noChange=await p.evaluate(()=>{const a=saveText();for(const e of document.querySelectorAll(".hq-role button:disabled"))e.click();return a===saveText()});
 assert.ok(noChange,"disabled click must not mutate saved state");
 evidence.disabledClickPreservedSave=noChange;
 // Separate disposable funded fixture for the enabled control; no persisted player save is used.
 await p.evaluate(()=>{G.cash=Math.max(G.cash,1000000);render()});
 evidence.funded=await capture();
 const enabled=evidence.funded.filter(r=>!r.disabled&&/^Hire/.test(r.text));
 assert.ok(enabled.length>0,"funded fixture must expose a real enabled hire");
 for(const r of enabled)assert.ok(r.borderWidth>=1&&r.opacity===1&&r.textRatio>=4.5&&r.borderRatio>=3,JSON.stringify(r));
 assert.equal(errors.length,0,JSON.stringify(errors));
 console.log("TARGETED_DESKTOP_EVIDENCE "+JSON.stringify(evidence));
 }finally{fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(evidence,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
