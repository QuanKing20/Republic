"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {chromium}=require("playwright"),{cases}=require("../../docs/tech-next/natural-walk.json");
const root=path.resolve(process.argv[2]),out=process.argv[3]&&path.resolve(process.argv[3]),{start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
const nav=(p,k)=>p.locator('button.nv[onclick*="tab=\''+k+'\'"]').click();
async function scenario(browser,game,state,width,scales){
 const ctx=await browser.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(10000);ctx.on("weberror",e=>errors.push(e.error().message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});let fail=0;
 try{
  await p.goto(game.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  for(const [a,k,v] of cases.find(c=>c.wizard.config.home===state).wizard.actions){const l=p.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
  await p.waitForFunction(()=>G&&!MN.on);await p.locator('button[onclick="nq(1)"]').click();await p.waitForFunction(()=>G.n.q===1&&!SB.pending&&!SB.busy);
  const saved=await p.evaluate(()=>saveText());
  for(const [scale,ts] of scales){
   await p.locator('button.nv[aria-label="Settings"]').click();
   for(const [name,value] of [["Interface scale",scale],["Text size",ts]])await p.getByLabel(name,{exact:true}).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},value);
   await p.keyboard.press("Escape");await p.waitForFunction(()=>!MN.on);await p.waitForTimeout(350);
   await p.mouse.move(width-20,400);await p.waitForTimeout(300);
   for(const mode of ["Race","Original","Office","News","Classic"]){
    const screen=["Race","Original"].includes(mode)?"Elections":mode==="Classic"?"News":mode;
    await nav(p,screen);await p.mouse.move(width-20,400);
    const view=p.locator('.view[data-screen="'+screen+'"]');
    await view.waitFor();
    if(mode==="Classic"||mode==="Original")await view.getByRole("button",{name:"Original",exact:true}).click();await p.waitForTimeout(200);
    const m=await view.evaluate(v=>{
     const all=q=>[...v.querySelectorAll(q)];
     const problems=all("*").filter(e=>e instanceof HTMLElement&&!e.closest(".sr")&&e.clientWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX!=="auto").map(e=>[e.tagName,e.className,e.textContent.slice(0,36),e.parentElement.className,e.outerHTML.slice(0,90),e.scrollWidth-e.clientWidth]).slice(0,12);
     const facts=[...document.querySelectorAll(".hq-facts strong")].map(e=>e.textContent);
     return {visiblePlate:!!v.querySelector(".press-plate")?.getBoundingClientRect().width,columns:new Set(all(".hq-facts strong").map(e=>e.parentElement.getBoundingClientRect().left)).size,mapCount:all("svg.usmap.sm-map + p.m:last-child").length,hero:[...document.querySelectorAll(".scene")].map(e=>e.dataset.k),maps:all(".c > p.m:last-child").filter(e=>getComputedStyle(e,"::before").content.includes("Republican")).map(e=>e.parentElement.querySelector("svg")?.getAttribute("class")),problems,facts,expected:[String(NEXTY()),hqMoney(G.cash),Math.round(pwNid())+"%",String(G.cap)],plate:document.querySelectorAll(".press-plate").length,legend:all(".c > p.m:last-child").filter(e=>getComputedStyle(e,"::before").content.includes("Republican")).length,css:!!document.querySelector("link[data-vw-civic]")?.sheet,overflow:v.scrollWidth-v.clientWidth};
    });
    console.log(JSON.stringify({width,scale,mode,...m}));
    if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,mode+"-"+width+"-"+scale+".png")})}
    if(!m.css||m.overflow>1||m.problems.length||m.legend!==m.mapCount)fail++;
    if(mode==="Race"&&(![2,4].includes(m.columns)||m.mapCount!==1||JSON.stringify(m.facts)!==JSON.stringify(m.expected)))fail++;
    if(mode==="Classic"&&!m.visiblePlate)fail++;
    assert.ok(await p.evaluate(()=>saveText())===saved,"career changed");
    assert.deepEqual(errors,[]);
    if(mode==="Classic")await p.evaluate(()=>{Preview.press="A";render()});
    if(mode==="Original")await p.evaluate(()=>stSet("elx",1));
   }
  }
  return fail;
 }finally{await ctx.close()}
}
(async()=>{const game=start(root,{desktop:true,testPort:Number(process.env.SHELL_TEST_PORT||47995)}),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});try{await game.listen();let n=0;await Promise.all([["OH",1280,[[100,100],[150,140]]],["CA",1440,[[100,100],[150,140]]],["OH",1920,[[100,100],[150,140]]]].map(async ([state,width,scales])=>{const failures=await scenario(browser,game,state,width,scales);n+=failures}));if(n){console.error(n+" failed civic checks");process.exitCode=1}}finally{await browser.close();await new Promise(r=>game.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
