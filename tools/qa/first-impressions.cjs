"use strict";
// Run from the candidate root. BASE is a clean checkout of 145e968a. OUT must be outside shipped paths.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const out=process.env.OUT||"qa-report/opening",base=process.env.BASE;
const sizes=[[1280,720],[1440,900],[1920,1080],[2560,1600]];
const url=(dir,m)=>pathToFileURL(path.resolve(dir,"index.html")).href+(m==="original"?"":"?opening="+m);
async function run(b,m,[width,height]){
 const dir=path.join(out,String(width)),errors=[],requests=[];
 fs.mkdirSync(dir,{recursive:true});
 const context=await b.newContext({viewport:{width,height},offline:true,deviceScaleFactor:1});
 const p=await context.newPage();
 p.setDefaultTimeout(5000);
 p.on("pageerror",e=>errors.push(e.message));
 p.on("console",x=>{if(x.type()==="error")errors.push(x.text().slice(0,145))});
 p.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 const preview=m!=="original",get=s=>p.locator(s),click=s=>get(s).first().click();
 const ev=fn=>p.evaluate(fn),go=()=>click("#wnext");
 const action=s=>click('[onclick="'+s+'"]');
 const target=url(preview?"dist/FirstImpressions":base,m);
 const shot=async name=>{
   await p.evaluate(async()=>{await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width).map(i=>{i.loading="eager";return i.decode()}));await document.fonts.ready});
   assert.deepEqual(await ev(()=>[...document.querySelectorAll(".op,#stp,#pv,.op-stage")].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className)),[],name);
   await p.screenshot({path:path.join(dir,m+"-"+name+".jpg"),type:"jpeg",quality:89});
 };
 const ctx=await context.newCDPSession(p);
 const memory=async()=>{await ctx.send("HeapProfiler.collectGarbage");return (await ctx.send("Runtime.getHeapUsage")).usedSize};
 await p.goto(target);await p.waitForTimeout(640);
 const dimensions=await ev(()=>[innerWidth,innerHeight,devicePixelRatio,document.body.style.zoom,document.getElementById("app").clientWidth]);
 await shot("title");const heapHome=await memory();
 await get('[onclick="mnNew()"]').focus();await p.keyboard.press("Enter");
 assert.ok(await get("#wnext").isDisabled());
 await click('[data-k="pf-next"]');assert.equal(await ev(()=>NG.pgp),1);
 if(preview){assert.equal(await get(".op-jump select").inputValue(),"1");await get(".op-jump select").selectOption({value:"8"});assert.equal(await get(".pfo").count(),4);await get(".op-jump select").selectOption("0")}
 else await click('[data-k="pf-prev"]');
 await get(".pfo").nth(4).press("Space");
 const pid=await ev(()=>NG.app.pid);
 assert.equal(await get('.pfo[aria-pressed=true]').count(),1);
 await go();assert.ok(await get("#wnext").isDisabled());
 await get("#ng-nm").fill("   ");assert.ok(await get("#wnext").isDisabled());
 await action("ngName()");assert.ok(await get("#wnext").isEnabled());
 await get("#ng-nm").fill("Jordan Brooks");
 await get("#ng-age").press("Home");await get("#ng-age").press("ArrowRight");
 assert.equal(await ev(()=>NG.age),26);
 await get("#ng-age").press("End");assert.equal(await ev(()=>NG.age),70);
 await get("#ng-age").evaluate(e=>{e.value=36;e.dispatchEvent(new Event("input",{bubbles:true}))});
 await action("wzGo(-1)");assert.equal(await ev(()=>NG.app.pid),pid);
 await shot("portrait");await go();await shot("identity");
 await get("#ng-nm").press("Enter");
 for(const party of ["R","I","D"]){
  await click('[data-g=pa][data-v='+party+']');assert.equal(await ev(()=>NG.pa),party);
  if(party==="I"){await action("ngCp('R')");assert.equal(await ev(()=>NG.cp),"R")}
 }
 if(preview)await click('#stp details summary');
 const radio=get('[data-g=pol0][aria-checked=true]');const old=Number(await radio.getAttribute("data-v"));
 await radio.press(old===2?"ArrowLeft":"ArrowRight");assert.notEqual(await ev(()=>NG.pos[0]),old);
 await click('[data-g=idn][data-v=mainD]');await click('[data-g=sty][data-v="0"]');
 await get("#stp").evaluate(e=>e.scrollTop=0);await shot("politics");await go();
 await get('[data-g=bg]').nth(1).click();assert.notEqual(await ev(()=>NG.bg),"teacher");
 await click('[data-g=bg][data-v=teacher]');await click('[data-g=pri].on');await click('[data-g=pri]:not(.on)');
 await shot("background");await go();
 for(const st of ["TX","NE","OH"])await get("#ng-st").selectOption(st);
 for(const k of ["citizen","organizer","office"])await click('[data-g=start][data-v='+k+']');
 for(const k of ["up","safe","comp"])await click('[data-g=se][data-v='+k+']');
 await get("#stp").evaluate(e=>e.scrollTop=0);await shot("state");await go();
 await get("#ng-sd").fill("42");await get("#stp").evaluate(e=>e.scrollTop=0);await shot("review");
 const heapReview=await memory();
 assert.deepEqual(await ev(()=>[NG.st,NG.se,NG.start,NG.nm,NG.age,NG.sd,NG.app.pid]),["OH","comp","office","Jordan Brooks",36,"42",pid]);
 await go();await p.waitForFunction(()=>!!G&&!MN.on);await p.waitForTimeout(400);
 assert.deepEqual(await ev(()=>[G.n.q,G.home,G.me.nm,G.me.app.pid]),[0,"OH","Jordan Brooks",pid]);
 await p.mouse.move(2,2);await shot("quarter");
 const save=await ev(()=>{sv("1",1);return saveText()});
 assert.ok(save.length>1000);
 await p.reload();await p.waitForTimeout(580);await shot("continue");
 await click('[onclick^="mnLoad("]');assert.ok(await ev(()=>!MN.on&&G.me.nm==="Jordan Brooks"));
 await p.reload();await action("mnGo('load')");await shot("load");await action("mnLoad('1')");
 assert.equal(await ev(()=>saveText()),save,"manual load changed the stored career");
 const fixture=path.join(out,"original-save.json");
 if(!preview)fs.writeFileSync(fixture,save);
 else{
  await p.reload();await action("mnGo('load')");await get("#imp").setInputFiles(fixture);
  await p.waitForFunction(()=>!!G&&!MN.on);
  assert.equal(await ev(()=>saveText()),fs.readFileSync(fixture,"utf8"),"base import");
  await p.reload();await action("mnNew()");await action("startReuse()");assert.equal(await ev(()=>NG.app.pid),pid);
  await p.keyboard.press("Escape");await get(".op-home").waitFor();
 }
 await context.close();
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 return {m,width,height,dimensions,heapHome,heapReview,pid,errors,requests};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  for(const size of sizes)for(const m of ["original","A","B","C"]){
   if(process.env.ONLY&&!process.env.ONLY.split(",").includes(m+size[0]))continue;
   console.log("Testing",m,size);
   const r=await run(b,m,size);
   fs.writeFileSync(path.join(out,m+size[0]+".json"),JSON.stringify({...r,browser:b.version()}));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,500),e.stack.split("\n").filter(s=>s.includes("first-impressions")).slice(-3));process.exitCode=1});
