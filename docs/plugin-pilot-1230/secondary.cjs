"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const base=process.argv.includes("--before"),out=path.resolve(__dirname,"../../../Federalis-Events-QA",base?"before":"after");
const root=path.resolve(__dirname,base?"../../../Federalis-Fifty-QA/unpacked/desktop-preview":"../../desktop-preview");
const game=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:30771});
const report={receipt:game.receipt,checks:[],errors:[]};fs.mkdirSync(out,{recursive:true});
(async()=>{await game.listen();const browser=await chromium.launch();
try{
const p=await browser.newPage({reducedMotion:"reduce"});p.on("pageerror",e=>report.errors.push(e.message));
await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
const career=async start=>p.evaluate(start=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:9,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start});G.intro=0;tab="Office";render()},start);
async function shot(key,selector){
 await p.waitForTimeout(190);
 const loc=p.locator(selector).first();
 if(!await loc.count()){console.log("missing",key);report.errors.push(key);return}
 if(!base&&key!=="welcome")assert.ok(await loc.locator(".folio-art").count(),key+" missing art");
 if(base)console.log(key,await loc.evaluate(e=>[e.className,e.innerText.slice(0,50),[...e.querySelectorAll("div,header,section,h2,h3,article,main")].map(x=>x.className).filter((x,i,a)=>x&&a.indexOf(x)===i).slice(0,17).join("|")]));
 for(const [width,height] of [[1440,900],[1280,720],[1706,919],[960,600]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(90);
  if(key==="Filing"||key==="Declare")await loc.evaluate(e=>e.scrollIntoView({block:"center"}));
  const check=await loc.evaluate(e=>({width:e.clientWidth,overflow:e.scrollWidth-e.clientWidth,art:e.querySelectorAll(".folio-art").length,onscreen:[...e.querySelectorAll(".folio-art")].some(el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().top<innerHeight)}));
  report.checks.push({key,...check,viewport:width});
  await p.screenshot({path:path.join(out,key+width+".png")});
 }
}
await p.evaluate(()=>mnGo("set"));await shot("Settings",".set-mn");
await p.evaluate(()=>mnGo("load"));await shot("Load",".mn");
await career("office");
await p.evaluate(()=>{MNU=1;render()});await shot("Archive",".drawer");
for(const key of ["welcome","walk-law","candidacy","campaign","floor","press","slots","s-exec","s-courts","s-energy","s-history","s-justice","s-economy","s-stories","s-people","s-nation","s-press","s-draft","s-office","s-laws","s-chamber","s-elections"]){
 await p.evaluate(k=>{MNU=0;HLP=0;openGuide(k,0)},key);await shot(key,".gb");
}
if(!base){
 await p.locator(".folio-links button").first().press("Enter");
 assert.equal(await p.evaluate(()=>GCUR),"candidacy");
 await p.locator("#gq").fill("zzyyxxqq");await p.locator(".gph h2").filter({hasText:"No page"}).waitFor();
 await p.locator("#gq").fill("");
}
await p.evaluate(()=>{HLP=0;tab="Draft";render();starterUse(0);an();DRC=1;render()});await shot("Filing",".dfconf");
await p.evaluate(()=>{DRC=0;tab="Office";render()});
for(const [key,kicker,title] of [["law","Signed into law","Family Support Act"],["veto","Veto","Housing Access Act"],["office","Won the election","State Representative"],["lose","Defeat","You lost your seat"],["removed","Removed from office","Your term has ended"],["nompres","You won the nomination","Democratic nominee for President"]]){
 await p.evaluate(([k,h,t])=>{G.mm=[];moment(k+"42",h,t,[["Final vote","62 to 37"],["Record","Ohio · Q1 2027"]]);render()},[key,kicker,title]);await shot(key,".mmc");
}
await career("citizen");await p.evaluate(()=>{tab="Elections";render();cdAsk("seat")});await shot("Declare",".cd-step,.cd-ask,.el-confirm");
}finally{await browser.close();game.server.close();fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));console.log(report.checks.length,report.errors);assert.deepEqual(report.errors,[])}
})().catch(e=>{console.error(e);process.exitCode=1});
