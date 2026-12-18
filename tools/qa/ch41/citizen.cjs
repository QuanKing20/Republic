"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  const errors=[],out={browser:browser.version(),errors};
  for(const start of ["citizen","organizer"]){
   const p=await browser.newPage({viewport:{width:1440,height:900},offline:true});
   p.on("pageerror",e=>errors.push(e.message));
   await p.goto(require("node:url").pathToFileURL(process.cwd()+"/index.html").href);
   await p.evaluate(start=>newGame({st:"OH",pt:"D",sd:8,nm:"Tester",ix:-40,start,pri:["edu","hlt"],se:"comp"}),start);
   await p.click('nav button[title="Stories"]',{timeout:3000});
   const card=p.locator('article[data-kind="out"]');
   out[start]={category:await card.locator(".tab").innerText(),title:await card.locator("h3").innerText(),
    cause:await card.locator(".cause").textContent(),actions:await card.locator("button").allTextContents(),
    conflicts:(await card.textContent()).match(/rebuilding|out of office|comeback/gi)||[]};
  }
  console.log(JSON.stringify(out,null,2));
  assert.deepEqual(errors,[]);
  for(const start of ["citizen","organizer"]){
   assert.deepEqual(out[start].conflicts,[]);assert.match(out[start].cause,/never held office/);
   assert(out[start].actions.length>1);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
