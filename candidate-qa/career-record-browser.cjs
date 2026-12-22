"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47974});
(async()=>{
 await server.listen();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox","--disable-gpu","--disable-software-rasterizer"]});
  for(const [width,height,scale,ts,view] of [[1280,800,100,100,"A"],[1440,900,125,120,"B"]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
   p.on("console",e=>{if(e.text().includes("CH70 history failed"))errors.push(e.text())});
   await p.goto(server.url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy);
   await p.evaluate(([scale,ts,view])=>{
    newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Record QA",start:"office",pri:["edu","hlt"]});
    G.intro=0;MN.on=0;G.n.q=20;
    G.dl=[{id:1,by:"me",k:"pledge",q:16,due:21,st:"open",t:"Act on education"},
     ...Array.from({length:9},(_,i)=>({id:i+2,by:"me",k:"vote",q:i+2,end:i+4,st:"kept",t:"Support measure "+i})),
     {id:11,by:"me",q:17,end:19,st:"won",k:"endorse",t:"Back the mayor",why:"Won the race."},
     {id:12,by:"me",q:19,end:20,st:"void",k:"trade",t:"Vote on transport",why:"The bill left the docket."}];
    G.me.vr=Array.from({length:30},(_,i)=>[i%19,900000+i,i%2,i===3?"Clinic expansion":"Transit bill "+i,i%2]);
    G.me.vs=[15,15,0,0];stSet("sc",scale,true);stSet("ts",ts,true);
    HSUB="me";tab="History";window.CH70.setHistory(view);
    window.snapshot=[saveText(),R];
   },[scale,ts,view]);
   assert(await p.evaluate(()=>document.querySelector(".ch70-hist .career-word")?.offsetHeight>0));
   const word=p.locator(".career-word");
   const metrics=await p.evaluate(()=>{
    const find=s=>document.querySelector(s),count=s=>document.querySelectorAll(s).length;
    const panel=find(".career-word"),first=panel.querySelector(".word-row").innerText;
    const outcomes=panel.innerText;
    panel.querySelector("summary").click();
    const visible=[...panel.querySelectorAll(".word-row")].filter(el=>el.offsetHeight>0).length;
    find(".ch70-chip[data-k=word]").click();
    const unrelated=count(".ch70-ev:not([hidden]):not(.k-word)");
    const ledger=find(".ch70-ledger").textContent;
    const search=find("#vq"),filter=find("#vt");
    search.value="clinic";search.dispatchEvent(new Event("input",{bubbles:true}));
    const matches=count("#vrl .vr");
    filter.value="0";filter.dispatchEvent(new Event("change",{bubbles:true}));
    const empty=find("#vrl").innerText;
    find("#vr-clear").click();
    const reset=count("#vrl .vr"),focus=document.activeElement===search;
    find("#vrl button").click();
    const total=count("#vrl .vr");
    panel.querySelector("summary").click();
    return {first,outcomes,visible,unrelated,ledger,matches,empty,reset,focus,total};
   });
   assert.match(metrics.first,/Act on education[\s\S]*Due next quarter/i);
   assert.match(metrics.outcomes,/Endorsement won/i);assert.match(metrics.outcomes,/Voided/i);
   assert.equal(metrics.visible,12);assert.equal(metrics.unrelated,0);
   assert.match(metrics.ledger,/Endorsement won/);assert.match(metrics.empty,/No matching votes/);
   assert.deepEqual([metrics.matches,metrics.reset,metrics.focus,metrics.total],[1,25,true,30]);
   await p.locator("#vq").fill("clinic");
   assert.equal(await p.locator("#vrl .vr").count(),1);
   await p.locator("#vr-clear").click();
   await p.locator("#vrl button").click();
   assert.equal(await p.locator("#vrl .vr").count(),30);
   await word.locator("summary").click();
   assert.equal(await word.locator(".word-row:visible").count(),12);
   await word.locator("summary").click();
   const overflow=await p.evaluate(()=>[...document.querySelectorAll(".career-word,.ch70-ledger,#vrl,main.view")].filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>[e.className,e.clientWidth,e.scrollWidth]));
   assert.deepEqual(overflow,[]);assert(await p.evaluate(()=>snapshot[0]===saveText()&&snapshot[1]===R));
   assert.deepEqual(errors,[]);

   console.log("PASS",width,scale,view,"deadlines, outcomes, history filter, vote search/reset, paging, layout, save/RNG");
   await p.close();
  }
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
