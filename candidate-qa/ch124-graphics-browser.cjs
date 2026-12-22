"use strict";
// Same-state before/after CH112 overlay, independent of author screenshots.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47995});
const configs=[[1280,800,100,100],[1440,900,100,100],[1920,1080,100,100],[1280,800,125,120],[1440,900,125,120],[1920,1080,125,120]],rows=[],errors=[];
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});try{
 for(const [width,height,scale,text] of configs){
 const c=await browser.newContext({viewport:{width,height}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(String(e)));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
 try{
 await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
 await p.evaluate(([scale,text])=>{newGame({st:"OH",pt:"D",sd:45123,nm:"CH124 audit",start:"office",age:40});G.intro=0;MN.on=0;stSet("sc",scale,true);stSet("ts",text,true);tab="Office";render()},[scale,text]);
 await p.locator("nav button.nv").nth(4).click();await p.locator(".lgx-chambers button").first().waitFor();
 const measure=async(enabled)=>{await p.evaluate(enabled=>{const link=[...document.querySelectorAll('link[rel=stylesheet]')].find(l=>new URL(l.href).pathname.endsWith('/ch112-graphics.css'));if(!link)throw Error('Overlay link missing: '+[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.href).join(', '));const sheet=[...document.styleSheets].find(s=>s.href&&new URL(s.href).pathname.endsWith('/ch112-graphics.css'));if(!sheet)throw Error('Overlay CSSOM missing: '+link.outerHTML);sheet.disabled=!enabled;if(sheet.disabled===enabled)throw Error('Overlay toggle ineffective');},enabled);await p.waitForTimeout(350);return p.evaluate(()=>{const tabs=[...document.querySelectorAll(".lgx-chambers button.lgx-chamber")],active=tabs.filter(x=>x.classList.contains("on")),seat=document.querySelector(".lgx-seating");return {tabs:tabs.length,active:active.length,activePressed:active[0]?.getAttribute("aria-pressed"),gold:tabs.filter(x=>getComputedStyle(x).backgroundColor==="rgb(244, 205, 133)").length,activeBorder:getComputedStyle(active[0]).borderBottomColor,seatOverflow:seat.scrollWidth-seat.clientWidth,rootOverflow:document.documentElement.scrollWidth-innerWidth,save:saveText(),rng:R,heights:tabs.map(x=>x.getBoundingClientRect().height)}});};
 const before=await measure(false),after=await measure(true);
 console.log("CH124 pre-assert",JSON.stringify({width,height,scale,text,before:{...before,save:undefined},after:{...after,save:undefined}}));
 assert.equal(after.save,before.save);assert.equal(after.rng,before.rng);
 assert.equal(after.tabs,4);assert.equal(after.active,1);assert.equal(after.activePressed,"true");assert.equal(after.gold,0);assert.equal(after.activeBorder,"rgb(244, 205, 133)");assert.ok(after.seatOverflow<=3);assert.ok(after.rootOverflow<=3);assert.ok(after.heights.every(x=>x>=33.5));
 delete before.save;delete after.save;rows.push({width,height,scale,text,before,after});
 console.log("CH124",JSON.stringify(rows.at(-1)));
 if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch124-legislature-"+width+"-"+scale+".png")});}
 }finally{await c.close()}
 }
 }finally{await browser.close();await new Promise(r=>server.server.close(r))}
 assert.equal(rows.length,6);assert.deepEqual(errors,[]);fs.writeFileSync(process.argv[3]||"ch124-graphics-receipt.json",JSON.stringify({rows,errors},null,2));console.log("PASS six same-state overlay probes, visible chamber selection, seating fit, save/RNG parity");
})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
