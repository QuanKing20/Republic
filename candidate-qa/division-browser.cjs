"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47975});
(async()=>{
 await server.listen();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox","--disable-gpu","--disable-software-rasterizer"]});
  for(const [width,height,scale,ts,view] of [[1280,720,125,125,"A"],[1440,900,125,120,"B"]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
   p.on("console",e=>{if(e.text().includes("CH70 history failed"))errors.push(e.text())});
   await p.goto(server.url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy);p.setDefaultTimeout(5000);
   await p.evaluate(([scale,ts,view])=>{
    newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Record QA",start:"office",pri:["edu","hlt"]});
    G.intro=0;MN.on=0;tab="Legislature";window.__LG_FORCE_VARIANT__=view;
    stSet("sc",scale,true);stSet("ts",ts,true);
    const ch=pch(),other=CHALL.find(c=>c!==ch),ids=members(ch).filter(m=>!m.P).map(m=>m.id);
    G.done=[];G.bills=[];render();
    if(!document.querySelector(".lgx-division")||document.querySelector(".lgx-breakdown"))throw Error("Empty chamber");
    window.reads=0;
    G.done=Array.from({length:60},(_,i)=>({id:9000+i,sp:{id:1},ch,org:ch,t:i===58?"Transit <budget> & "+"A".repeat(90):"Bill "+i,st:"dead",
      rc:[{get q(){window.reads++;return "Q"+(i%4+1)+" "+(2027+Math.floor(i/4))}}],
      rcl:{kind:"Floor",ch:i===59?other:ch,y:ids.slice(0,50),n:ids.slice(50),p:i===58?[0]:[],nv:i===57?[0]:[]}})).reverse();
    window.reads=0;LGX.render(view);LGX.reset();window.cost=window.reads;
    render();window.snapshot=[saveText(),R];
   },[scale,ts,view]);
   const panel=p.locator(".lgx-division"),pick=panel.locator(".lgx-previous"),older=panel.locator("[data-previous-result]");
   console.log(view,"date reads",await p.evaluate(()=>cost));
   assert.equal(await p.evaluate(()=>cost),59,"read each matching date once");
   assert.equal(await panel.locator(".lgx-my-vote b").textContent({timeout:3000}),"Present");
   assert.equal(await pick.locator("option").count(),59);
   assert.equal(await panel.locator(".lgx-names").count(),0);
   await pick.selectOption("9057");
   assert.equal(await older.locator(".lgx-my-vote b").textContent(),"Not voting");
   await older.locator("summary").click();
   const search=older.locator("input");
   await search.fill("  record qa  ",{timeout:3000});
   assert.deepEqual(await older.locator(".lgx-names span:visible").allTextContents(),["Record QA"]);
   await search.fill("zzzxxyy");assert.match(await older.innerText(),/No matching members/);
   await search.fill("");assert.equal(await older.locator(".lgx-names span:visible").count(),99);
   await pick.selectOption("9000");assert.equal(await older.locator(".lgx-my-vote").count(),0);
   assert.equal(await older.locator(".lgx-div-title").textContent(),"Bill 0");
   assert(await p.evaluate(()=>snapshot[0]===saveText()&&snapshot[1]===R));
   assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   await pick.selectOption("");assert.equal(await older.innerText(),"");
   assert.deepEqual(errors,[]);console.log("PASS",width,view,"earlier division, vote identity, search, reset, parity");
   await p.close();
  }
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
