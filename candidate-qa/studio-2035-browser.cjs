"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const cases=[["OH","D",7],["OH","R",19],["TX","R",43],["TX","D",55],["CA","D",17],["CA","R",71],["NE","R",43],["AL","D",95]];
const tabs=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History"], report={portraits:[],tabs:[],focus:[],errors:[]};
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
  try{for(let q=0;q<2;q++){if(q){await goto(p,"Office");await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>G.n.q===1);await p.waitForTimeout(120)}
   await goto(p,"People");await p.waitForSelector(".r80-row");const data=await p.evaluate(async()=>{const rows=[...document.querySelectorAll(".r80-row")],imgs=rows.map(r=>r.querySelector("img.pt.pf")).filter(Boolean);
    const decoded=await Promise.all(imgs.map(async i=>{try{i.loading="eager";await i.decode();return i.naturalWidth>0&&i.naturalHeight>0}catch{return false}}));
    const paths=imgs.map(i=>i.getAttribute("src"));const raw=saveText(),before=JSON.stringify(G.pf75),loaded=loadText(raw);return {q:G.n.q,rows:rows.length,painted:imgs.length,decoded:decoded.filter(Boolean).length,duplicate:paths.length-new Set(paths).size,shared:pid75Stats().sharedGroups,gaps:pid75Stats().gaps,roster:pid75Stats().roster,library:PFL.length,save:loaded&&before===JSON.stringify(G.pf75),err:P75.err}});
    report.portraits.push({st,pt,sd,...data});console.log("PORTRAIT",JSON.stringify(report.portraits.at(-1)));
   }}finally{await c.close()}
 }

 // Historical reported defect, exact same face in Field, matchup and profile.
 const {c:mc,p:mp}=await open({st:"OH",pt:"D",sd:1219});
 try{
  await mp.evaluate(()=>{newGame({st:"OH",sd:1219,pt:"D",nm:"Jordan Reed",start:"citizen"});G.intro=0;MN.on=0;tab="Elections";grPetition("rally");for(let i=0;i<3;i++)grPetition("walk");setRun("seat");G.cap=4;G.cash=120;render()});
  const row=mp.locator(".rk-fieldp .rk-who").filter({hasText:"Marcus Dietrich"}),hero=mp.locator(".pc-away").filter({hasText:"Marcus Dietrich"});
  async function face(box){const i=box.locator("img.pt.pf");await i.scrollIntoViewIfNeeded();return i.evaluate(async im=>{await im.decode();if(!im.naturalWidth)throw Error("Undecoded face");return im.getAttribute("src")})}
  const src=await face(row);assert.equal(await face(hero),src);
  for(const width of [1440,1280]){
    await mp.setViewportSize({width,height:900});await face(row);
    const d=await row.evaluate(r=>{const i=r.querySelector("img"),p=r.closest(".rk-fieldp"),b=i.getBoundingClientRect();return {width:b.width,height:b.height,overflow:p.scrollWidth-p.clientWidth,decoded:i.naturalWidth>0}});
    console.log("FIELD GEOMETRY",width,d);assert.ok(d.width>=44&&d.height>=56&&d.overflow<=3&&d.decoded);
    if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await mp.locator(".rk-fieldp").screenshot({path:path.join(process.env.STUDIO_SHOTS,"field-"+width+".png")})}
  }
  await mp.setViewportSize({width:1440,height:900});
  await row.getByRole("button",{name:"Marcus Dietrich"}).click();
  assert.equal(await face(mp.locator(".profile-identity").filter({hasText:"Marcus Dietrich"})),src);
  await mp.evaluate(()=>{closeDw();window.qaSaved=saveText()});
  await row.locator("img.pt.pf").evaluate(i=>i.dispatchEvent(new Event("error")));
  const retry=await face(row);assert.notEqual(retry,src);assert.equal(retry.slice(0,-6),src.slice(0,-6));assert.ok(await mp.evaluate(()=>saveText()===qaSaved));
  await mp.evaluate(()=>{loadText(qaSaved);tab="Elections";render()});assert.equal(await face(row),src);
  assert.ok(await mp.evaluate(()=>{let x=document.createElement("div");x.innerHTML=portrait({id:-1,nm:"Synthetic QA"},34);return !!x.querySelector("img.pt.pf")}));
  console.log("MARCUS PASS",src,retry);
  // Decode every new and existing catalog image in throttled batches.
  const images=await mp.evaluate(async()=>{const names=PFL.flatMap(e=>[...pfStages(e)].map(b=>e.i+b+".webp"));let n=0;
   for(let k=0;k<names.length;k+=12){const batch=await Promise.all(names.slice(k,k+12).map(async f=>{let i=new Image();i.src="assets/portraits/"+f;await i.decode();return i.naturalWidth>0&&i.naturalHeight>0}));n+=batch.filter(Boolean).length}return {files:n,expected:names.length}});
  assert.equal(images.expected,1540);assert.equal(images.files,1540);console.log("DECODE ALL",JSON.stringify(images));
 }finally{await mc.close()}

 for(const [width,height,scale,ts] of [[1280,800,100,100],[1600,900,100,100],[1920,1080,125,120],[1440,900,125,120]]){const {c,p}=await open({st:"OH",pt:"D",sd:45123},width,height);
   try{await p.evaluate(([scale,ts])=>{stSet("sc",scale,true);stSet("ts",ts,true)},[scale,ts]);
    for(const t of tabs){await goto(p,t);const d=await p.evaluate(()=>{const v=document.querySelector("main.view"),bounds=v.getBoundingClientRect();const clipped=[...v.querySelectorAll("button,select,input,th,td,small")].filter(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+3).length;const badChips=[...v.querySelectorAll(".rk-open>.rk-tag")].filter(x=>x.scrollWidth>x.clientWidth+2||x.getBoundingClientRect().height>45||getComputedStyle(x).whiteSpace!=="nowrap").length;const missingPortraits=v.querySelectorAll(".portrait-error,[data-portrait-kind=monogram],[data-ch57-face=initials],[data-r80-face=monogram]").length;return {missingPortraits,badChips,screen:v.dataset.screen,text:v.innerText.length,width:v.clientWidth,scroll:v.scrollWidth,rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,clipped,bounds:[Math.round(bounds.width),Math.round(bounds.height)]}});
       report.tabs.push({width,height,scale,ts,...d});console.log("TAB",JSON.stringify(report.tabs.at(-1)));
       if(t==="People"&&scale===125&&width===1440){
         await p.locator(".r80-row").first().click();await p.waitForSelector(".r80-doss .drawer .x");const panel=await p.evaluate(()=>{const d=document.querySelector(".r80-doss"),x=d.querySelector(".drawer .x"),grid=document.querySelector(".r80-grid"),r=d.getBoundingClientRect(),b=x.getBoundingClientRect();return {mode:d.querySelector(".r80-dossbody").dataset.mode,areas:getComputedStyle(grid).gridTemplateAreas,inside:b.left>=r.left-2&&b.right<=r.right+2&&b.top>=r.top-2&&b.bottom<=r.bottom+2,visible:r.top<innerHeight&&r.bottom>0}});console.log("DOSSIER",JSON.stringify(panel));assert.ok(panel.inside&&panel.visible&&panel.mode==="drawer"&&panel.areas.startsWith('\"dossier list\"'),"Selected dossier must be visible and close control contained");await p.locator(".r80-doss .drawer .x").click();
       }

       // Across every tab, verify the genuinely focused control is visible and has
       // an outline without changing geometry; the tab screenshots are taken after blur.
       await p.keyboard.press("Tab");
       const focus=await p.evaluate(()=>{const v=document.querySelector("main.view"),e=[...v.querySelectorAll("button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary")].find(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=v.getBoundingClientRect().top&&r.bottom<innerHeight-60});if(!e)return null;e.focus({preventScroll:true});const forced=e.matches(":focus-visible"),st=getComputedStyle(e),result={screen:v.dataset.screen,tag:e.tagName,classes:e.className,forced,outline:st.outlineWidth,style:st.outlineStyle};e.blur();return result});
       if(focus)report.focus.push(focus);
       await p.evaluate(()=>{document.querySelector("main.view").scrollTop=0;window.scrollTo(0,0)});
       if(process.env.FEDERALIS_SHOTS){fs.mkdirSync(process.env.FEDERALIS_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.FEDERALIS_SHOTS,t+"-"+width+"-"+scale+"-"+ts+".png")})}
    }
   }finally{await c.close()}
 }
}finally{await browser.close();await new Promise(r=>server.server.close(r))}
const p=report.portraits, t=report.tabs;const summary={rows:p.reduce((a,r)=>a+r.rows,0),painted:p.reduce((a,r)=>a+r.painted,0),decoded:p.reduce((a,r)=>a+r.decoded,0),duplicates:p.reduce((a,r)=>a+r.duplicate,0),save:p.filter(r=>r.save).length,portraitCases:p.length,tabCases:t.length,tabOverflow:t.filter(r=>r.scroll>r.width+3||r.rootOverflow>3).map(r=>[r.screen,r.width,r.scroll,r.rootOverflow]),errors:report.errors};console.log("SUMMARY",JSON.stringify(summary));fs.writeFileSync(process.argv[3]||"browser-receipt.json",JSON.stringify({...report,summary},null,2));
assert.equal(summary.portraitCases,16);assert.equal(summary.rows,1608);assert.equal(summary.painted,summary.rows);assert.equal(summary.decoded,summary.rows);assert.equal(summary.duplicates,0);assert.equal(summary.save,16);assert.ok(p.every(r=>r.gaps===0&&r.library===220&&!r.err));assert.equal(t.length,60);assert.ok(t.every(r=>r.text>70));assert.deepEqual(summary.tabOverflow,[]);assert.deepEqual(t.filter(r=>r.clipped>0).map(r=>[r.screen,r.width,r.scale,r.ts,r.clipped]),[],"Clipped interactive controls or text");assert.ok(t.every(r=>r.missingPortraits===0),"Unpainted visible person");assert.ok(t.every(r=>r.badChips===0),"Filing status chip wrapping or stretching");assert.deepEqual(report.errors,[]);assert.ok(report.focus.some(x=>x.forced),"keyboard mode exercised");assert.deepEqual(report.focus.filter(x=>x.forced&&(x.style==="none"||parseFloat(x.outline)<2)),[],"visible keyboard focus on actual controls");
})().catch(async e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
