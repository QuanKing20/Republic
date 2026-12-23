"use strict";
// Actual desktop launcher, native controls, real career and rendering.
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {chromium}=require("playwright");
const root=path.resolve(process.argv[2]),out=process.argv[3]&&path.resolve(process.argv[3]);
const {start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
const {cases}=require("../../docs/tech-next/natural-walk.json");
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
const nav=(p,k)=>p.locator('button.nv[onclick*="tab=\''+k+'\'"]').click();
const labels=["original","M1","M2","A","B"];
async function check(p,mode){
 // Capture settled graphics, not a transitional fade frame.
 await p.waitForTimeout(350);
 const got=await p.evaluate(()=>({idx:ST.lg,preview:Preview.legislature,variant:lgxVariant(),a:!!document.querySelector(".lgx-a"),b:!!document.querySelector(".lgx-b"),m1:!!document.querySelector(".lgs-M1"),m2:!!document.querySelector(".lgs-M2"),fallback:!!document.querySelector(".lgx-recovery"),overflow:document.documentElement.scrollWidth>innerWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length}));
 assert.equal(got.idx,labels.indexOf(mode));assert.equal(got.preview,mode);
 assert.equal(got.variant,["A","B"].includes(mode)?mode:"base");
 assert.deepEqual([got.a,got.b,got.m1,got.m2],[mode==="A",mode==="B",mode==="M1",mode==="M2"]);
 assert.equal(got.fallback,false);assert.equal(got.overflow,false);assert.equal(got.broken,0);
 if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,`layout-${mode}-${await p.evaluate(()=>G.home)}-${p.viewportSize().width}.png`)})}
}
async function setup(browser,game,state,width,bookmark){
 const ctx=await browser.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(8000);ctx.on("weberror",e=>errors.push(e.error().message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url()+" "+r.status())});
 try{
  await p.goto(game.url+bookmark);await idle(p);
  for(const [a,k,v] of cases.find(c=>c.wizard.config.home===state).wizard.actions){const l=p.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
  await p.waitForFunction(()=>G&&!MN.on);await idle(p);await nav(p,"Legislature");
  return {ctx,p,errors};
 }catch(e){await ctx.close();throw e}
}
async function settings(browser,game,state,width,bookmark){
 const {ctx,p,errors}=await setup(browser,game,state,width,bookmark);
 try{
  const expected=bookmark.includes("leg=B")?"B":"A";
  await check(p,expected);
  const saved=await p.evaluate(()=>saveText());
  for(const mode of ["B","A","M1","M2","original",expected]){
   await p.locator('button.nv[aria-label="Settings"]').click();
   const select=p.getByLabel("Legislature layout",{exact:true});
   const listed=await select.locator("option").evaluateAll(els=>els.map(x=>x.value));
   assert.deepEqual(listed,["0","1","2","3","4"],"all five shipped layouts must be selectable");
   assert.equal(await select.inputValue(),await p.evaluate(()=>String(ST.lg)),"visible selection must match active layout");
   await select.selectOption(String(labels.indexOf(mode)));
   await p.keyboard.press("Escape");await p.waitForFunction(()=>!MN.on);
   await check(p,mode);
   assert.equal(await p.evaluate(()=>saveText()),saved,"changing presentation must not change saved career or RNG");
  }
  assert.deepEqual(errors,[]);
  console.log(state,width,bookmark||"default","all five chamber layouts selectable, exact saved state, no faults");
 }finally{await ctx.close()}
}
async function designs(browser,game){
 const {ctx,p,errors}=await setup(browser,game,"OH",1440,"&leg=A");
 try{
  await check(p,"A");const saved=await p.evaluate(()=>saveText());
  await p.locator('button.nv[aria-label="Designs"]').click();
  await p.locator('#designs select[name="legislature"]').selectOption("B");
  await p.getByRole("button",{name:"Apply designs"}).click();
  await check(p,"B");
  assert.equal(await p.evaluate(()=>saveText()),saved);
  assert.deepEqual(errors,[]);console.log("bookmark A -> Designs B: rendered B, state unchanged");
 }finally{await ctx.close()}
}
(async()=>{const game=start(root,{desktop:true,testPort:47961}),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});let fail=0;try{await game.listen();for(const fn of [()=>settings(browser,game,"OH",1280,""),()=>settings(browser,game,"CA",1920,"&leg=B"),()=>settings(browser,game,"OH",1440,"&leg=A"),()=>designs(browser,game)])try{await fn()}catch(e){fail++;console.error(e)}}finally{await browser.close();await new Promise(r=>game.server.close(r))}if(fail)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=1});
