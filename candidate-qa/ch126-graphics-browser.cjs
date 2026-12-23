"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47994});
const configs=[[1280,800,100,100],[1440,900,100,100],[1920,1080,100,100],[1280,800,125,120],[1440,900,125,120],[1920,1080,125,120]],rows=[],errors=[];
const screens={Laws:[6,".ch67-empty"],History:[14,".ch59-etop>.ch59-sheet"],Economy:[11,".ch76-trend"],Energy:[12,".ch76-bars"]};
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});try{
 for(const [width,height,scale,text] of configs){
 const c=await browser.newContext({viewport:{width,height}}),p=await c.newPage();p.on("pageerror",e=>errors.push(String(e)));
 p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
 try{await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
 await p.evaluate(([scale,text])=>{newGame({st:"OH",pt:"D",sd:45123,nm:"CH126 audit",start:"office",age:40});G.intro=0;MN.on=0;stSet("sc",scale,true);stSet("ts",text,true);tab="Office";render()},[scale,text]);
 for(const [screen,[idx,selector]] of Object.entries(screens)){
 await p.locator("nav button.nv").nth(idx).click();await p.locator('main.view[data-screen="'+screen+'"] '+selector).first().waitFor();
 const measure=async(enabled)=>{await p.evaluate(enabled=>{const sheet=[...document.styleSheets].find(s=>s.href&&new URL(s.href).pathname.endsWith("/ch126-graphics.css"));if(!sheet)throw Error("CH126 stylesheet missing");sheet.disabled=!enabled;if(sheet.disabled===enabled)throw Error("toggle failed")},enabled);
 await p.waitForTimeout(350);await p.evaluate(()=>document.querySelector("main.view").scrollTop=0);
 const data=await p.evaluate(selector=>{const v=document.querySelector("main.view"),x=v.querySelector(selector),b=x.getBoundingClientRect(),vb=v.getBoundingClientRect();const label=v.querySelector(".ch76-axis,.ch76-reading>span,.vrtiles small,.ch67-empty>p");return {text:v.textContent,rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,viewOverflow:v.scrollWidth-v.clientWidth,panelOverflow:x.scrollWidth-x.clientWidth,ratio:b.width/vb.width,font:label?parseFloat(getComputedStyle(label).fontSize):null,plotRatio:(()=>{let el=v.querySelector(".ch76-trend>svg");if(!el)return null;let r=el.getBoundingClientRect();return r.width/r.height})(),chartGrid:v.querySelector(".ch76-trend>svg>path")?getComputedStyle(v.querySelector(".ch76-trend>svg>path")).stroke:null,track:v.querySelector(".ch76-track")?getComputedStyle(v.querySelector(".ch76-track")).height:null,save:saveText(),rng:R}},selector);
 if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch126-"+screen+"-"+width+"-"+scale+"-"+(enabled?"after":"before")+".png")})}
 return data;};
 const before=await measure(false),after=await measure(true);
 assert.equal(after.save,before.save);assert.equal(after.rng,before.rng);assert.equal(after.text,before.text);
 console.log("CH126",JSON.stringify({screen,width,scale,before:{...before,save:undefined,text:undefined},after:{...after,save:undefined,text:undefined}}));
 assert.ok(after.rootOverflow<=3&&after.viewOverflow<=3&&after.panelOverflow<=3,screen+" horizontal fit");
 assert.ok(after.font>=12,screen+" readable labels");
 if(screen==="Laws"||screen==="History")assert.ok(after.ratio>=0.85,screen+" report width");
 if(screen==="Economy"){assert.equal(after.chartGrid,"rgb(81, 103, 115)");assert.ok(after.plotRatio<=3.65&&after.plotRatio>=2.5,"plot should use nearly its full width without letterbox");}
 if(screen==="Energy")assert.equal(after.track,"11px");
 delete before.save;delete after.save;delete before.text;delete after.text;rows.push({screen,width,height,scale,text,before,after});
 }
 }finally{await c.close()}
 }
 }finally{await browser.close();await new Promise(r=>server.server.close(r))}
 assert.equal(rows.length,24);assert.deepEqual(errors,[]);fs.writeFileSync(process.argv[3]||"ch126-graphics-receipt.json",JSON.stringify({rows,errors},null,2));console.log("PASS 24 same-state report graphics probes, text/save/RNG parity");
})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
