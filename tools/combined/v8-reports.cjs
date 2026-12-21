"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {chromium}=require("playwright"),{cases}=require("../../docs/tech-next/natural-walk.json");
const root=path.resolve(process.argv[2]),out=process.argv[3]&&path.resolve(process.argv[3]),{start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
const nav=(p,k)=>p.locator('button.nv[onclick*="tab=\''+k+'\'"]').click();
async function energy(p){
 await nav(p,"Energy");await p.getByRole("button",{name:"The nation",exact:true}).click();
 const states=await p.locator("#en107-state option").evaluateAll(es=>es.map(e=>e.value));assert.equal(states.length,50);
 let overflow=0,clipped=0,columns=0;const metrics=await p.locator("[data-en107-metric]").evaluateAll(es=>es.map(e=>e.dataset.en107Metric));assert.equal(metrics.length,5);
 for(const metric of metrics){
  await p.locator('[data-en107-metric="'+metric+'"]').click();
  for(const id of ["CA","TX","NY"]){
   await p.locator("#en107-state").selectOption(id);assert.equal(await p.locator('.c107-map path[data-id="'+id+'"]').getAttribute("aria-pressed"),"true");
   const m=await p.evaluate(()=>{
    const r=e=>e.getBoundingClientRect(),card=document.querySelector(".c107-record"),table=document.querySelector(".c107-table"),map=document.querySelector(".c107-map");
    return {overflow:Math.max(0,Math.ceil(r(table).right-r(card).right)),clipped:[...table.querySelectorAll("td")].filter(e=>r(e).right>r(card).right+1).length,columns:Math.abs(r(card).top-r(map).top)<1?2:1,rows:table.tBodies[0].rows.length,values:[...table.querySelectorAll("td")].map(e=>e.textContent),expected:en107Rows.flatMap(([key,label,unit,read,d])=>{const s=G.S[ENSEL],home=G.S[G.home],a=read(s.en,s),b=read(home.en,home);return[en107Num(a,d),en107Num(b,d),en107Delta(a-b,d)]})};
   });
   assert.equal(m.rows,6);assert.deepEqual(m.values,m.expected);overflow=Math.max(overflow,m.overflow);clipped=Math.max(clipped,m.clipped);columns=m.columns;
  }
 }
 const target=p.locator('.c107-map path[data-id="OH"]');await target.focus();await target.press("Enter");assert.equal(await p.locator("#en107-state").inputValue(),"OH");assert.equal(await target.getAttribute("aria-pressed"),"true");
 return {overflow,clipped,columns,states:states.length,metrics:metrics.length};
}
async function archive(p){
 await nav(p,"History");await p.getByRole("button",{name:"The world",exact:true}).click();await p.getByRole("button",{name:"Clear filters",exact:true}).click();
 const year=p.locator(".history-report .c").filter({has:p.getByRole("heading",{name:"Year by year",exact:true})});
 assert.equal(await year.count(),1);const chart=year.locator("table");assert.ok(await chart.locator("tr").count()>1);
 const m=await year.evaluate(e=>{let r=x=>x.getBoundingClientRect(),t=e.querySelector("table"),cols=document.querySelector(".history-report .cols"),[a,b]=cols.children;return {overflow:Math.max(0,Math.ceil(r(t).right-r(e).right)),clipped:[...t.querySelectorAll("th,td")].filter(x=>r(x).right>r(e).right+1).length,columns:getComputedStyle(cols).display==="contents"?Number(getComputedStyle(cols.closest(".history-report")).columnCount):Math.abs(r(a).top-r(b).top)<1?2:1,filterColumns:getComputedStyle(document.querySelector(".c104-filtergrid")).gridTemplateColumns.split(" ").length};});
 const initial=await p.locator("#c104-results").innerText(),ids=await p.locator(".c104-event").evaluateAll(es=>es.map(e=>e.dataset.eventId));assert.ok(ids.length>0);
 await p.getByLabel("Search the archive").fill("zz__no_such_record__zz");await p.locator(".c104-empty").waitFor();assert.equal(await p.locator(".c104-event").count(),0);
 await p.getByRole("button",{name:"Clear filters",exact:true}).click();assert.equal(await p.locator("#c104-results").innerText(),initial);assert.deepEqual(await p.locator(".c104-event").evaluateAll(es=>es.map(e=>e.dataset.eventId)),ids);
 return {...m,events:ids.length};
}
async function scenario(browser,game,state,width,scales){
 const ctx=await browser.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(10000);ctx.on("weberror",e=>errors.push(e.error().message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});let fail=0;
 try{
  await p.goto(game.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  for(const [a,k,v] of cases.find(c=>c.wizard.config.home===state).wizard.actions){const l=p.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
  await p.waitForFunction(()=>G&&!MN.on);await p.locator('button[onclick="nq(1)"]').click();await p.waitForFunction(()=>G.n.q===1&&!SB.pending&&!SB.busy);
  const saved=await p.evaluate(()=>saveText());
  for(const [scale,ts] of scales){
   await p.locator('button.nv[aria-label="Settings"]').click();
   for(const [name,v] of [["Interface scale",scale],["Text size",ts]])await p.getByLabel(name,{exact:true}).evaluate((e,x)=>{e.value=x;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},v);
   await p.keyboard.press("Escape");await p.waitForFunction(()=>!MN.on);
   const e=await energy(p);if(out){fs.mkdirSync(out,{recursive:true});await p.locator(".c107-record").scrollIntoViewIfNeeded();await p.waitForTimeout(350);await p.screenshot({path:path.join(out,`energy-${state}-${width}-${scale}.png`)})}
   const h=await archive(p);if(out){await p.getByRole("heading",{name:"Year by year",exact:true}).scrollIntoViewIfNeeded();await p.waitForTimeout(350);await p.screenshot({path:path.join(out,`history-${state}-${width}-${scale}.png`)})}
   assert.equal(await p.evaluate(()=>saveText()),saved);assert.deepEqual(errors,[]);
   console.log(JSON.stringify({state,width,scale,ts,energy:e,history:h}));
   if(e.overflow||e.clipped||h.overflow||h.clipped||(scale===100&&(e.columns!==2||h.columns!==2)))fail++;
  }
  return fail;
 }finally{await ctx.close()}
}
(async()=>{const game=start(root,{desktop:true,testPort:Number(process.env.REPORT_TEST_PORT||47972)}),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});try{await game.listen();let n=0;for(const [st,w,scales] of [["OH",1280,[[100,100],[150,140]]],["CA",1440,[[100,100],[150,140]]],["OH",1920,[[100,100],[150,140]]]])n+=await scenario(browser,game,st,w,scales);if(n){console.error(n+" failing report scenarios");process.exitCode=1}}finally{await browser.close();await new Promise(r=>game.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
