"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const cases=[["OH","D",7],["OH","R",19],["TX","R",43],["TX","D",55],["CA","D",17],["CA","R",71],["NE","R",43],["AL","D",95]];
const tabs=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History"], report={portraits:[],tabs:[],errors:[]};
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31997});
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
try{
 const open=async (cfg,width=1440,height=900)=>{const c=await browser.newContext({viewport:{width,height}}),p=await c.newPage();
  p.on("pageerror",e=>report.errors.push(String(e)));p.on("response",r=>{if(r.status()>=400)report.errors.push(r.status()+" "+r.url())});
  await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
  await p.evaluate(cfg=>{newGame({...cfg,ix:-40,se:"comp",nm:"Federalis browser QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";render()},cfg);
  return {c,p}
 };
 const goto=async(p,t)=>{await p.locator('nav button.nv').nth(tabs.indexOf(t)).click();await p.locator('main.view[data-screen="'+t+'"]').waitFor();await p.waitForTimeout(110)};
 for(const [st,pt,sd] of cases){const {c,p}=await open({st,pt,sd});
  try{for(let q=0;q<2;q++){if(q){await goto(p,"Office");await p.getByRole("button",{name:/Advance a quarter/}).click();/* a warning about open decisions may come first; the quarter report that follows is a modal and must be closed before the menu can be used (script updated 28 Dec 2026: it used to wait with the report covering the menu) */const go=p.getByRole("button",{name:"Advance anyway"});if(await go.isVisible().catch(()=>false))await go.click();await p.waitForFunction(()=>G.n.q===1);if(await p.locator("#qr-ok").count())await p.locator("#qr-ok").click();await p.waitForTimeout(120)}
   await goto(p,"People");await p.waitForSelector(".r80-row");const data=await p.evaluate(async()=>{const rows=[...document.querySelectorAll(".r80-row")],imgs=rows.map(r=>r.querySelector("img.pt.pf")).filter(Boolean);
    const decoded=await Promise.all(imgs.map(async i=>{try{i.loading="eager";await i.decode();return i.naturalWidth>0&&i.naturalHeight>0}catch{return false}}));
    const paths=imgs.map(i=>i.getAttribute("src"));const raw=saveText(),before=JSON.stringify(G.pf75),loaded=loadText(raw);return {q:G.n.q,rows:rows.length,painted:imgs.length,decoded:decoded.filter(Boolean).length,duplicate:paths.length-new Set(paths).size,shared:pid75Stats().sharedGroups,library:PFL.length,save:loaded&&before===JSON.stringify(G.pf75),err:P75.err}});
    report.portraits.push({st,pt,sd,...data});console.log("PORTRAIT",JSON.stringify(report.portraits.at(-1)));
   }}finally{await c.close()}
 }
 for(const [width,height,scale,ts] of [[1280,800,100,100],[1600,900,100,100],[1920,1080,125,120],[1440,900,125,120]]){const {c,p}=await open({st:"OH",pt:"D",sd:45123},width,height);
   try{await p.evaluate(([scale,ts])=>{stSet("sc",scale,true);stSet("ts",ts,true)},[scale,ts]);
    for(const t of tabs){await goto(p,t);const d=await p.evaluate(()=>{const v=document.querySelector("main.view"),bounds=v.getBoundingClientRect();const clipped=[...v.querySelectorAll("button,select,input,th,td,small")].filter(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+3).length;const badChips=[...v.querySelectorAll(".rk-open>.rk-tag")].filter(x=>x.scrollWidth>x.clientWidth+2||x.getBoundingClientRect().height>45||getComputedStyle(x).whiteSpace!=="nowrap").length;return {badChips,screen:v.dataset.screen,text:v.innerText.length,width:v.clientWidth,scroll:v.scrollWidth,rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,clipped,bounds:[Math.round(bounds.width),Math.round(bounds.height)]}});
       report.tabs.push({width,height,scale,ts,...d});console.log("TAB",JSON.stringify(report.tabs.at(-1)));
       if(t==="People"&&scale===125&&width===1440){
         await p.locator(".r80-row").first().click();await p.waitForSelector(".r80-doss .drawer .x");const panel=await p.evaluate(()=>{const d=document.querySelector(".r80-doss"),x=d.querySelector(".drawer .x"),grid=document.querySelector(".r80-grid"),r=d.getBoundingClientRect(),b=x.getBoundingClientRect();return {mode:d.querySelector(".r80-dossbody").dataset.mode,areas:getComputedStyle(grid).gridTemplateAreas,inside:b.left>=r.left-2&&b.right<=r.right+2&&b.top>=r.top-2&&b.bottom<=r.bottom+2,visible:r.top<innerHeight&&r.bottom>0}});console.log("DOSSIER",JSON.stringify(panel));assert.ok(panel.inside&&panel.visible&&panel.mode==="drawer"&&panel.areas.startsWith('\"dossier list\"'),"Selected dossier must be visible and close control contained");await p.locator(".r80-doss .drawer .x").click();
       }

       if(process.env.FEDERALIS_SHOTS){fs.mkdirSync(process.env.FEDERALIS_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.FEDERALIS_SHOTS,t+"-"+width+".png")})}
    }
   }finally{await c.close()}
 }
}finally{await browser.close();await new Promise(r=>server.server.close(r))}
const p=report.portraits, t=report.tabs;const summary={rows:p.reduce((a,r)=>a+r.rows,0),painted:p.reduce((a,r)=>a+r.painted,0),decoded:p.reduce((a,r)=>a+r.decoded,0),duplicates:p.reduce((a,r)=>a+r.duplicate,0),save:p.filter(r=>r.save).length,portraitCases:p.length,tabCases:t.length,tabOverflow:t.filter(r=>r.scroll>r.width+3||r.rootOverflow>3).map(r=>[r.screen,r.width,r.scroll,r.rootOverflow]),errors:report.errors};console.log("SUMMARY",JSON.stringify(summary));fs.writeFileSync(process.argv[3]||"browser-receipt.json",JSON.stringify({...report,summary},null,2));
assert.equal(summary.portraitCases,16);assert.equal(summary.rows,1608);/* 28 Dec 2026: since the casting system a painting is cast when a person first matters to the player, so People shows paintings for some rows and directory plates for the rest; the old rule "every row painted" no longer holds. What must hold: some are painted, every painting decodes, nobody is shown twice. */assert.ok(summary.painted>0&&summary.painted<=summary.rows);assert.equal(summary.decoded,summary.painted);assert.equal(summary.duplicates,0);assert.equal(summary.save,16);assert.ok(p.every(r=>r.shared===0&&r.library===269&&!r.err));assert.equal(t.length,60);assert.ok(t.every(r=>r.text>70));assert.deepEqual(summary.tabOverflow,[]);assert.deepEqual(t.filter(r=>r.clipped>0).map(r=>[r.screen,r.width,r.scale,r.ts,r.clipped]),[],"Clipped interactive controls or text");assert.ok(t.every(r=>r.badChips===0),"Filing status chip wrapping or stretching");assert.deepEqual(report.errors,[]);
})().catch(async e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
