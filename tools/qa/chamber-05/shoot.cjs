"use strict";
// Usage: node shoot.cjs <outDir> [sizes]. Stories, Laws, Draft in original + each treatment, real game from file://.
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url");
const out=process.argv[2]||"docs/chamber-05/screens",sizes=(process.argv[3]||"1280x720,1440x900,1920x1080,2560x1440").split(",");
const ROLE=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;`;
const URL=pathToFileURL(path.resolve("chamber/stories-laws.html")).href;
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),errs=[];
for(const s of sizes){const [w,h]=s.split("x").map(Number);
 for(const [scr,key] of [["Stories","stories"],["Laws","laws"],["Draft","laws"]])for(const m of ["off","a","b"]){
  const p=await b.newPage({viewport:{width:w,height:h}});p.on("pageerror",e=>errs.push(e.message));
  await p.goto(URL+`?${key}=${m}&chamber=a`);await p.waitForTimeout(250);
  await p.evaluate(ROLE+`MN.on=0;PRO=null;tab="${scr}";render();`);await p.waitForTimeout(900);
  await p.screenshot({path:path.join(out,`${scr.toLowerCase()}-${m}-${s}.jpg`),type:"jpeg",quality:82});
  if(s==="1440x900"){const full=await p.evaluate(()=>document.querySelector("main").scrollHeight);await p.setViewportSize({width:w,height:Math.min(full+120,6000)});await p.waitForTimeout(300);await p.screenshot({path:path.join(out,`${scr.toLowerCase()}-${m}-${s}-full.jpg`),type:"jpeg",quality:80})}
  await p.close()}}
await b.close();console.log(errs.length?"ERRORS "+errs:"no page errors")})();
