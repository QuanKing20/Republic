"use strict";
const path=require("node:path"),{chromium}=require("playwright"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47997});
const tabs=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History"];
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{const p=await b.newPage({viewport:{width:1440,height:900}}),review=await b.newPage({viewport:{width:960,height:930}});
await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Republic visual QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";render()});
await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>G.n.q===1);
for(let i=0;i<tabs.length;i++){const name=tabs[i];await p.locator("nav button.nv").nth(i).click();await p.locator('main.view[data-screen="'+name+'"]').waitFor();await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll("main img")].filter(i=>i.getBoundingClientRect().top<innerHeight).map(async i=>{i.loading="eager";try{await i.decode()}catch{}}))});await p.waitForTimeout(100);
if(name==="People"){await p.evaluate(()=>{stSet("sc",125,true);stSet("ts",120,true)});await p.waitForTimeout(120)}
const shot=await p.screenshot({type:"jpeg",quality:68});const scaled=await review.evaluate(async data=>{const im=new Image();im.src="data:image/jpeg;base64,"+data;await im.decode();const cv=document.createElement("canvas");cv.width=720;cv.height=450;cv.getContext("2d").drawImage(im,0,0,720,450);return cv.toDataURL("image/jpeg",0.68).split(",")[1]},shot.toString("base64"));
const pieces=scaled.match(/.{1,5000}/g);for(let k=0;k<pieces.length;k++)console.log("VISUAL "+name+" "+k+"/"+pieces.length+" "+pieces[k]);}
console.log("VISUAL_COUNT "+tabs.length);assert.equal(tabs.length,15);
}finally{await b.close();await new Promise(r=>server.server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
