"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:48053});
const rows=[],errors=[];
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{for(const [width,height,scale,text] of [[1280,800,100,100],[1440,900,125,120],[1920,1080,100,100]]){
 const p=await browser.newPage({viewport:{width,height}});p.on("pageerror",x=>errors.push(String(x)));try{
 await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
 await p.evaluate(([sc,ts])=>{newGame({st:"OH",pt:"D",sd:45123,nm:"Report QA",start:"office",age:40});G.intro=0;MN.on=0;stSet("sc",sc,true);stSet("ts",ts,true);render()},[scale,text]);
 for(const screen of ["Economy","Energy","Justice"]){
  await p.evaluate(screen=>{tab=screen;render()},screen);await p.locator('main.view[data-screen="'+screen+'"]').waitFor();
  const target=screen==="Justice"?".just-draft > .n":".ch76-trend";await p.locator("main.view "+target).first().waitFor();await p.evaluate(()=>document.fonts.ready);
  const measure=async on=>p.evaluate(on=>{const sheet=[...document.styleSheets].find(s=>s.href&&s.href.endsWith("/ch138-report-refinement.css"));sheet.disabled=!on;const main=document.querySelector("main.view"),visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
   const trend=[...main.querySelectorAll(".ch76-trend")],empty=[...main.querySelectorAll(".ch76-trend[data-ch76-count='0'] .ch76-empty")];
   const cards=[...main.querySelectorAll(".just-draft > .n")],buttons=cards.flatMap(c=>[...c.querySelectorAll("button")]);
   return {save:saveText(),rng:R,text:main.textContent,over:main.scrollWidth-main.clientWidth,root:document.documentElement.scrollWidth-document.documentElement.clientWidth,trend:trend.map(t=>({n:t.dataset.ch76Count,h:t.getBoundingClientRect().height,w:t.getBoundingClientRect().width})),empty:empty.map(e=>e.getBoundingClientRect().height),cards:cards.map(c=>({border:getComputedStyle(c).borderLeftWidth,width:c.clientWidth,scroll:c.scrollWidth})),buttons:buttons.filter(visible).map(b=>({h:b.getBoundingClientRect().height,txt:b.textContent}))}
  },on);
  const a=await measure(false),b=await measure(true);assert.equal(a.save,b.save);assert.equal(a.rng,b.rng);assert.equal(a.text,b.text);assert(b.over<=3&&b.root<=3,screen+" fit");
  if(screen==="Economy"){assert(a.trend.length>0);assert.deepEqual(a.trend.map(x=>x.n),b.trend.map(x=>x.n));}
  if(screen==="Energy"){assert(b.empty.length>0,"early no-data case");assert(b.empty.every((h,i)=>h<=a.empty[i]),"no-data box not taller");}
  if(screen==="Justice"){assert(b.cards.length>0);assert(b.cards.every(c=>parseFloat(c.border)>=2),JSON.stringify(b.cards));assert(b.cards.every(c=>c.scroll<=c.width+3),JSON.stringify(b.cards));assert(b.buttons.every(b=>b.h>=34),JSON.stringify(b.buttons));assert.deepEqual(a.buttons.map(b=>b.txt),b.buttons.map(b=>b.txt));}
  rows.push({screen,width,height,scale,text,trendBefore:a.trend,trendAfter:b.trend,emptyBefore:a.empty,emptyAfter:b.empty,cards:b.cards.length,overflow:b.over});
  if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch140-"+screen+"-"+width+".png")});}
 }
 const first=p.locator(".just-draft button").first();await first.click();await p.locator('main.view[data-screen="Draft"]').waitFor();console.log("PASS report refinement and real draft action",width,scale);
 }finally{await p.close()}
}}finally{await browser.close();await new Promise(r=>server.server.close(r))}
assert.deepEqual(errors,[]);assert.equal(rows.length,9);fs.writeFileSync("ch140-report-receipt.json",JSON.stringify({rows,errors},null,2)+"\n");
})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
