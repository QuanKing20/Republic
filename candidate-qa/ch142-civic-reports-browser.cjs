"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:48055});
const configs=[[1280,800,100,100],[1440,900,125,120],[1920,1080,100,100],[1920,1080,125,120]];
const screens={Justice:[9,".just-brief p.m"],History:[14,".history-report .vrtiles small"],State:[10,".c103-comparison tbody td"],Courts:[8,".judicial-bench .judicial-profile-meta small"]},rows=[],errors=[];
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]});try{
 for(const [w,h,sc,ts] of configs){const p=await b.newPage({viewport:{width:w,height:h}});p.on("pageerror",e=>errors.push(String(e)));try{
  await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
  await p.evaluate(([sc,ts])=>{newGame({st:"OH",pt:"D",sd:45123,nm:"Civic report QA",start:"office",age:40});G.intro=0;MN.on=0;stSet("sc",sc,true);stSet("ts",ts,true);tab="Office";render()},[sc,ts]);
  if(w===1280){const proposal=fs.readFileSync(path.join(__dirname,"../tools/combined/ch142-age-correction/studio2040g.webp"));const dims=await p.evaluate(async data=>{const im=new Image();im.src="data:image/webp;base64,"+data;await im.decode();return [im.naturalWidth,im.naturalHeight]},proposal.toString("base64"));assert.deepEqual(dims,[1120,1400]);}
  for(const [screen,[idx,selector]] of Object.entries(screens)){
    await p.locator("nav button.nv").nth(idx).click();await p.locator('main.view[data-screen="'+screen+'"] '+selector).first().waitFor();
    const measure=async enabled=>{const data=await p.evaluate(([enabled,selector])=>{
      const s=[...document.styleSheets].find(s=>s.href?.endsWith("/ch142-civic-reports.css"));if(!s)throw Error("CH142 CSS missing");s.disabled=!enabled;
      const v=document.querySelector("main.view"),el=v.querySelector(selector),font=parseFloat(getComputedStyle(el).fontSize);
      const clipped=[...v.querySelectorAll("button,select,input,th,td,small")].filter(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+3).map(x=>x.textContent.trim().slice(0,80));
      return {font,text:v.textContent,save:saveText(),rng:R,clipped,rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,viewOverflow:v.scrollWidth-v.clientWidth};
    },[enabled,selector]);if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch142-"+screen+"-"+w+"-"+sc+"-"+(enabled?"after":"before")+".png")})}return data;};
    const before=await measure(false),after=await measure(true);
    assert.equal(after.text,before.text,screen);assert.equal(after.save,before.save,screen);assert.equal(after.rng,before.rng,screen);
    assert(after.font>before.font,screen+" font: "+before.font+" -> "+after.font);
    assert(after.rootOverflow<=3&&after.viewOverflow<=3,screen+" overflow");assert.deepEqual(after.clipped,[],screen+" clipped text or controls");
    rows.push({screen,w,h,sc,ts,beforeFont:before.font,afterFont:after.font,clipped:after.clipped,rootOverflow:after.rootOverflow,viewOverflow:after.viewOverflow});
  }
 }finally{await p.close()}}
}finally{await b.close();await new Promise(r=>server.server.close(r))}
assert.equal(rows.length,16);assert.deepEqual(errors,[]);fs.writeFileSync("ch142-civic-reports-receipt.json",JSON.stringify({rows,errors},null,2));console.log("PASS 16 civic report typography, fit, text, save and RNG comparisons");
})().catch(e=>{console.error(e);server.server.close();process.exitCode=1});
