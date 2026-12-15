"use strict";
// Chamber 01 capture harness: drives the real game from file://, desktop sizes only.
// Usage: node shoot.cjs <entryHtml> <outDir> <mode|original> [roles=leg,gov,pres] [sizes=1280x720,1440x900,1920x1080,2560x1440]
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url");
const [,, entry, out, mode="original", rolesArg="leg,gov", sizesArg="1280x720,1440x900,1920x1080,2560x1440"]=process.argv;
const ROLES={
 leg:`newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.off=0;syncSeat();G.cap=4;`,
 gov:`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;`,
 pres:`newGame({st:"OH",pt:"D",sd:9,ix:-40,se:"comp",nm:"Dana Whitfield",age:50,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<6;i++)tick(1);G.en=null;G.off=2;syncSeat();setExec("pres",G.me);G.cap=4;`,
};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch(),errs=[];
 for(const size of sizesArg.split(",")){
  const [w,h]=size.split("x").map(Number);
  for(const role of rolesArg.split(",")){
   const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:w>=2560?1:1});
   p.on("pageerror",e=>errs.push(`${role}@${size}: ${e.message}`));p.on("console",m=>{if(m.type()==="error")errs.push(`${role}@${size} console: ${m.text()}`)});
   await p.addInitScript(m=>{try{localStorage.setItem("republic.chamber01.mode",m)}catch(e){}},mode);
   await p.goto(pathToFileURL(path.resolve(entry)).href);await p.waitForTimeout(300);
   await p.evaluate(ROLES[role]+`tab="Office";MN.on=0;PRO=null;render();`);await p.waitForTimeout(500);
   await p.screenshot({path:path.join(out,`office-${mode}-${role}-${size}.png`)});
   const full=await p.evaluate(()=>{const m=document.querySelector(".main");return m?m.scrollHeight:0});
   if(full>h){await p.setViewportSize({width:w,height:Math.min(full+90,6000)});await p.waitForTimeout(250);await p.screenshot({path:path.join(out,`office-${mode}-${role}-${size}-full.png`)})}
   await p.close();
  }
 }
 await b.close();
 console.log(errs.length?"ERRORS\n"+errs.join("\n"):"no page errors");
})();
