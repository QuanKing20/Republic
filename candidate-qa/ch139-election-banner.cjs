"use strict";
// Compare the actual Elections banner before and after the background replacement.
// Zoomed Windows DOMRects can differ by 0.000031 CSS pixels across a repaint.
// Require identical layout pixels and less than 0.001 CSS pixels of floating-point drift.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 32055 });

const configs=[[1280,800,125,120],[1440,900,100,100],[1920,1080,100,100]],rows=[],errors=[];
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]});try{
for(const [width,height,scale,text] of configs){const p=await b.newPage({viewport:{width,height}});p.on("pageerror",e=>errors.push(String(e)));
try{await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
await p.evaluate(([sc,ts])=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Federalis browser QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;stSet("sc",sc,true);stSet("ts",ts,true);tab="Office";render()},[scale,text]);
for(let q=1;q<=2;q++){await p.locator("nav button.nv").nth(0).click();await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(q=>G.n.q===q,q)}
await p.locator("nav button.nv").nth(3).click();await p.locator("main.view[data-screen='Elections'] .rk-bar-head").waitFor();
await p.evaluate(()=>document.fonts.ready);
await p.waitForFunction(()=>typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy));
const measure=async on=>{const result=await p.evaluate(on=>{const sheet=[...document.styleSheets].find(s=>s.href&&s.href.endsWith("/ch138-report-refinement.css"));if(!sheet)throw Error("missing report style");sheet.disabled=!on;document.querySelector('link[href$="ch140-refinement.css"]').disabled=!on;const v=document.querySelector("main.view"),hero=v.querySelector(".rk-bar-head"),r=hero.getBoundingClientRect();return {save:saveText(),rng:R,text:v.textContent,background:getComputedStyle(hero).backgroundImage,height:r.height,width:r.width,layoutHeight:hero.offsetHeight,layoutWidth:hero.offsetWidth,overflow:v.scrollWidth-v.clientWidth,docOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}},on);
if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch139-elections-"+width+"-"+scale+"-"+(on?"after":"before")+".png")})}return result;};
const old=await measure(false),now=await measure(true);assert(old.background.includes("campaign-hq.webp"));assert(!now.background.includes("url("));assert(now.background.includes("linear-gradient"));assert.equal(old.save,now.save);assert.equal(old.rng,now.rng);assert.equal(old.text,now.text);assert.equal(old.layoutHeight,now.layoutHeight);assert.equal(old.layoutWidth,now.layoutWidth);for(const axis of ["width","height"])assert(Math.abs(old[axis]-now[axis])<.001,axis+" changed from "+old[axis]+" to "+now[axis]);assert(now.overflow<=3&&now.docOverflow<=3);delete old.save;delete now.save;delete old.text;delete now.text;rows.push({width,height,scale,text,old,now});console.log("PASS real election hero without unrelated photo",width,scale);
}finally{await p.close()}
}}finally{await b.close();await new Promise(r=>server.server.close(r))}
assert.equal(rows.length,3);assert.deepEqual(errors,[]);fs.writeFileSync("ch139-election-banner-receipt.json",JSON.stringify({rows,errors},null,2));
})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
