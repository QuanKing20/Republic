"use strict";
// Controlled fictional briefing; same fixture for original and candidate, no user save or data.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path"), fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const root = path.resolve(process.argv[2] || ".");
const out = path.resolve(process.argv[3] || "qa-report/story-fold");
const reference = process.argv.includes("--reference");
const widths = [[1280,720],[1440,900],[1920,1080],[2560,1440],[3840,2160]];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser = await chromium.launch();
 const rows=[],errors=[];
 try {
 for(const [w,h] of widths) {
  for(const scale of (w===1440?[100,140]:[100])) {
   const page=await browser.newPage({viewport:{width:w,height:h}});
   page.on("pageerror",e=>errors.push(e.message));
   try {
    await page.goto(pathToFileURL(path.join(root,"index.html")).href);
    await page.waitForFunction(()=>typeof newGame==="function"&&typeof render==="function");
    await page.evaluate(()=>{
     newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
     G.intro=0;G.inbox=[];G.cap=4;G.en=null;PRO=null;HLP=0;MNU=0;
     const m=members("SH").filter(x=>!x.P).slice(0,3);
     G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home);
     STY.tst={gap:2,scan:()=>[],ask:s=>({t:"Constituent case: repair the bridge",body:"The county needs an answer.",why:"The bridge carries the school route. Calling works better when the agency trusts you and the backlog is small. Staff time is dependable but costs office money. Skipping the line helps one person and can look like favoritism.",dl:2,opts:[{id:"a",l:"Call the agency about the case (1 slot)"},{id:"b",l:"Put your own staff on the file ($500)",lock:"the office needs staff"},{id:"c",l:"Decline"}]}),act:()=>"The money was released and the work began.",auto:()=>"quiet"};
     const s=sxMake("tst",G.home,{p:{k:"p",id:m[0].id},q:{k:"p",id:m[1].id},r:{k:"p",id:m[2].id}},{},"The deck has been closed for inspection.");
     s.t="The Maple Street bridge";sxAsk(s,0);tab="Stories";render();window.scrollTo(0,0);
    });
    if(scale!==100)await page.addStyleTag({content:"html{zoom:"+scale+"%}"});
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    const button=page.locator('main.view[data-screen="Stories"] .case .dec .opts button:not(:disabled)').first();
    await button.waitFor({state:"visible"});
    const measure=()=>button.evaluate(el=>{
     const r=el.getBoundingClientRect(),bar=document.getElementById("bar"),top=bar?bar.getBoundingClientRect().top:innerHeight;
     const samples=[[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]];
     const hit=samples.every(([x,y])=>{const target=document.elementFromPoint(r.left+x*r.width,r.top+y*r.height);return target===el||el.contains(target);});
     return {top:r.top,bottom:r.bottom,barTop:top,full:r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=Math.min(top,innerHeight)-1,hit,focused:document.activeElement===el};
    });
    const initial=await measure();
    await page.screenshot({path:path.join(out,w+"-"+scale+"-initial.png"),animations:"disabled"});
    // A keyboard-reachable choice may naturally be below the fold in short/zoomed viewports.
    // Exercise real browser focus and a non-forced Playwright actionability check.
    await button.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const focused=await measure();
    let trialError=null;
    try { await button.click({trial:true,timeout:5000}); } catch(e) { trialError=String(e.message).split("\n")[0]; }
    const actionable=await measure();
    const mustFit=scale===100&&w>=1440;
    const pass=(!mustFit||(initial.full&&initial.hit))&&!trialError&&actionable.full&&actionable.hit&&focused.focused&&focused.full&&focused.hit;
    rows.push({width:w,height:h,scale,mustFit,initial,focused,actionable,trialError,pass});
   } finally {await page.close();}
  }
 }
 }finally{await browser.close();const report={revision:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),controlled:true,reference,rows,errors};fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
 if(!reference&&(rows.length!==6||rows.some(r=>!r.pass)||errors.length))process.exitCode=1;
 if(reference&&(rows.length!==6||errors.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
