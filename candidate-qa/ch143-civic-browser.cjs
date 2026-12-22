"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47991});
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});const receipt=[];
try{
 for(const [width,height] of [[1280,800],[1440,900],[1920,1080]]){
  const c=await browser.newContext({viewport:{width,height}}),p=await c.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(String(e)));
  try{await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:7,ix:-40,se:"comp",nm:"Civic QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="People";render()});
   const header=p.locator('main.view[data-screen="People"] > header.scene');await header.waitFor();await p.waitForSelector(".r80-row");
   const snapshot=()=>p.evaluate(()=>{const h=document.querySelector('main.view[data-screen="People"] > header.scene'),s=h.querySelector(".scene-heading"),b=s.querySelector("h2"),k=s.querySelector("small"),bar=document.querySelector(".r80-bar");
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
    return {title:rect(b),kicker:rect(k),header:rect(h),background:getComputedStyle(h).backgroundImage,order:getComputedStyle(b).order,labels:[...bar.querySelectorAll(".people-filter span,.r80-seg-l")].map(e=>parseFloat(getComputedStyle(e).fontSize)),bar:[bar.clientWidth,bar.scrollWidth],save:saveText(),rng:R,rows:document.querySelectorAll(".r80-row").length};});
   const toggle=enabled=>p.evaluate(enabled=>{const sheet=[...document.styleSheets].find(s=>s.href?.endsWith("/src/ch143-civic-refinement.css"));if(!sheet)throw Error("CH143 stylesheet missing");sheet.disabled=!enabled;},enabled);
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('main.view[data-screen="People"] > header.scene h2')).order==="-1");
   await toggle(false);await p.waitForFunction(()=>getComputedStyle(document.querySelector('main.view[data-screen="People"] > header.scene h2')).order!=="-1");
   const before=await snapshot();fs.mkdirSync("studio-shots/ch143",{recursive:true});await p.screenshot({path:"studio-shots/ch143/People-"+width+"-before.png"});
   await toggle(true);await p.waitForFunction(()=>getComputedStyle(document.querySelector('main.view[data-screen="People"] > header.scene h2')).order==="-1");
   const after=await snapshot();await p.screenshot({path:"studio-shots/ch143/People-"+width+"-after.png"});
   assert.equal(after.order,"-1");assert.notEqual(after.background,before.background);assert(after.title.x<after.kicker.x||after.title.y<after.kicker.y);
   assert(after.labels.every(x=>x>=12));assert(after.bar[1]<=after.bar[0]+2);assert.equal(after.rows,before.rows);assert.equal(after.rng,before.rng);assert.equal(after.save,before.save);
   assert.equal(errors.length,0,errors.join("\n"));delete before.save;delete after.save;receipt.push({width,height,before,after});
  }finally{await c.close()}
 }
 fs.writeFileSync("ch143-civic-receipt.json",JSON.stringify(receipt,null,2));console.log("PASS 3 desktop People before/after, labels, geometry and exact save/RNG parity");
}finally{await browser.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
