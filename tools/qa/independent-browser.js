"use strict";
const { chromium }=require("playwright"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
(async()=>{
 const out="qa-report/independent";fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true}),p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(6000);
 const report={mode:"real browser: actual clicks and inputs",actions:[],errors:[],screens:[]};
 p.on("pageerror",e=>report.errors.push(e.message));
 const act=async(label,fn)=>{try{const v=await fn();report.actions.push({label,ok:true,result:v});}catch(e){report.actions.push({label,ok:false,error:String(e).slice(0,400)})}};
 const pic=async(name)=>{await p.screenshot({path:out+"/"+name+".png"});};
 try{
 await p.goto(pathToFileURL(path.resolve("index.html")).href);
 await act("Create ordinary citizen using actual wizard",async()=>{
  await p.click("text=New career");await p.fill("#ng-nm","Morgan Ellis");await p.click("#wnext");await p.click("#wnext");await p.locator('[data-g="pa"][data-v="R"]').click();await p.click("#wnext");await p.click("#wnext");
  await p.locator('.usmap path[data-id="OH"]').click();
  await p.locator('[data-g="start"][data-v="citizen"]').click();
  await p.click("#wnext");await p.click("#wnext");return await p.evaluate(()=>({name:G.me.nm,office:OFF(),q:G.n.q}));
 });
 if(!await p.evaluate(()=>!!G)){await p.evaluate(()=>newGame({st:"OH",pt:"R",sd:314,nm:"Morgan Ellis",ix:40,start:"citizen",se:"comp",pri:["edu","inf"]}));report.actions.push({label:"fallback setup through ordinary newGame action after wizard failure",ok:true});}
 await pic("01-office");
 await act("Open story and make one real grassroots choice",async()=>{
  await p.locator('button.nv[aria-label="Stories"]').click();
  const opts=await p.locator('button[onclick^="sxDo("]').count();
  if(!opts){const b=p.locator('button[onclick*="SXV="]').first();if(await b.count())await b.click();}
  const choice=p.locator('button[onclick^="sxDo("]:not([disabled])').first();const title=await choice.innerText();const before=await p.evaluate(()=>G.cap);await choice.click();
  return{choice:title,slotsBefore:before,slotsAfter:await p.evaluate(()=>G.cap)};
 });
 await act("Advance via quarter button",async()=>{const q=await p.evaluate(()=>G.n.q);await p.locator('button[onclick="nq(1)"]').click();return{before:q,after:await p.evaluate(()=>G.n.q)}});
 for(const nav of await p.locator("button.nv").evaluateAll(es=>es.map(e=>({name:e.getAttribute("aria-label"),click:e.getAttribute("onclick")})).filter(e=>e.click&&e.click.startsWith("tab=")))){
  await act("Open "+nav.name,async()=>{await p.locator('button.nv[aria-label="'+nav.name+'"]').click();const info=await p.evaluate(()=>({tab,buttons:document.querySelectorAll("main.view button").length,overflow:document.documentElement.scrollWidth>innerWidth+3}));report.screens.push(info);return info});
 }
 await act("Open and dismiss a politician dossier",async()=>{await p.locator('button.nv[aria-label="People"]').click();await p.locator('button[onclick^="openPro("]').first().click();const open=await p.locator("aside.drawer").count();await p.keyboard.press("Escape");return{opened:open,closed:await p.locator("aside.drawer").count()===0}});
 await act("Open and navigate handbook, then dismiss",async()=>{await p.locator('button[aria-label="How to play"]').click();const dialog=await p.locator('[role="dialog"]').count();const details=p.locator('aside.drawer details').first();if(await details.count())await details.locator("summary").click();await p.keyboard.press("Escape");return{dialog,closed:await p.locator('[role="dialog"]').count()===0}});
 await act("Draft from citizen: analyze, inspect rejected filing",async()=>{
  await p.evaluate(()=>{tab="Draft";render()});
  await p.locator("#ttl").fill("Education Investment Act");
  await p.locator("main.view textarea").first().fill("Spend $120 million on schools.");
  await p.getByRole("button",{name:"Analyze bill",exact:true}).click();
  return await p.evaluate(()=>({provisions:DR&&DR.P.length,ready:dfReady(),filingOffices:introOpts(),status:dfStatus()}));
 });
 await act("Save and reload using actual game functions",async()=>await p.evaluate(()=>{const a=saveText();sv("1",1);ld("1");return{same:a===saveText(),q:G.n.q,office:OFF()}}));
 await p.setViewportSize({width:420,height:860});
 for(const tabName of ["Office","Executive","Elections"]){await act("Narrow "+tabName,async()=>{await p.locator('button.nv[aria-label="'+tabName+'"]').click();await pic("narrow-"+tabName);return await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth+3}))})}
 }finally{console.log(JSON.stringify(report,null,2));fs.writeFileSync(out+"/browser.json",JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
