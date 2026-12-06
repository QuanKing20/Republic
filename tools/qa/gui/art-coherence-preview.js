"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"../../.."),out=path.join(root,"qa-report","art-coherence"),css=path.join(root,"tools/qa/gui/art-coherence-preview.css"),url=pathToFileURL(path.join(root,"index.html")).href;
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({headless:true,args:["--no-sandbox"]}),report=[];
 try{
  for(const width of [1440,420]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));await page.goto(url);
   await page.addStyleTag({content:"*,*::before,*::after{animation:none!important;transition:none!important}"});
   await page.evaluate(()=>{ST.pf=1;newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"]});G.intro=0;render()});
   const tabs=["Office","People","Elections","Legislature"];
   for(const name of tabs){
    await page.evaluate(n=>{tab=n;render();scrollTo(0,0)},name);
    await page.evaluate(async()=>{await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(async i=>{i.loading="eager";try{await i.decode()}catch(e){}}))});
    const before=await page.evaluate(()=>({state:saveText(),buttons:[...document.querySelectorAll("button")].map(e=>e.textContent),portraits:[...document.querySelectorAll(".pt")].length}));
    await page.screenshot({path:path.join(out,width+"-"+name+"-before.png")});
    const style=await page.addStyleTag({path:css});
    await page.screenshot({path:path.join(out,width+"-"+name+"-after.png")});
    const after=await page.evaluate(()=>({state:saveText(),buttons:[...document.querySelectorAll("button")].map(e=>e.textContent),portraits:[...document.querySelectorAll(".pt")].length,header:(()=>{const e=document.querySelector(".top .who .pt.sq");if(!e)return null;const r=e.getBoundingClientRect();return {width:r.width,height:r.height,border:getComputedStyle(e).borderTopWidth}})()}));
    assert.equal(after.state,before.state,"style changed simulation");assert.deepEqual(after.buttons,before.buttons);assert.equal(after.portraits,before.portraits);
    if(after.header)assert.ok(Math.abs(after.header.width-after.header.height)<1,"header crop is not square");
    report.push({width,screen:name,portraits:after.portraits,header:after.header,controls:after.buttons.length});
    await style.evaluate(e=>e.remove());
   }
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close()}
 fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));console.log("Art preview:",JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
