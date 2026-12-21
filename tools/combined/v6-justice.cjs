"use strict";
// Real desktop launcher and player controls: check every ranked value, not just page width.
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {chromium}=require("playwright"),{cases}=require("../../docs/tech-next/natural-walk.json");
const root=path.resolve(process.argv[2]),out=process.argv[3]&&path.resolve(process.argv[3]);
const {start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
async function scenario(browser,game,state,width,scales){
 const ctx=await browser.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];let fails=0;
 p.setDefaultTimeout(8000);ctx.on("weberror",e=>errors.push(e.error().message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
 try{
  console.log("start",state,width);await p.goto(game.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  for(const [a,k,v] of cases.find(c=>c.wizard.config.home===state).wizard.actions){const l=p.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
  await p.waitForFunction(()=>G&&!MN.on);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  await p.locator('button[onclick="nq(1)"]').click();await p.waitForFunction(()=>G.n.q===1&&!SB.pending&&!SB.busy);await p.locator('button.nv[onclick*="tab=\'Justice\'"]').click();await p.getByRole("button",{name:"Compare states",exact:true}).click();
  const saved=await p.evaluate(()=>saveText());
  for(const [scale,text] of scales){
   console.log("settings",scale,text);await p.locator('button.nv[aria-label="Settings"]').click();
   for(const [name,val] of [["Interface scale",scale],["Text size",text]]){
    await p.getByLabel(name,{exact:true}).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},val);
   }
   await p.keyboard.press("Escape");await p.waitForFunction(()=>!MN.on);
   const states=await p.locator("#j109-state option").evaluateAll(es=>es.map(e=>({value:e.value,label:e.textContent})));
   assert.ok(states.length>=1);const selected=(states.filter(e=>e.value!==state).sort((a,b)=>b.label.length-a.label.length)[0]||states[0]).value;
   await p.locator("#j109-state").selectOption(selected);
   const metrics=await p.locator("#j109-sort option").evaluateAll(es=>es.map(e=>e.value));
   let worst=0,clipped=0,rows=0,columns=0,tableOverflow=0;
   for(const metric of metrics){
    await p.locator("#j109-sort").selectOption(metric);await p.waitForTimeout(100);
    const m=await p.evaluate(()=>{
     const l=document.querySelector(".j109-list"),pair=document.querySelector(".j109-pair"),table=document.querySelector(".j109-table"),rank=document.querySelector(".j109-ranks"),wrap=document.querySelector(".j109-wrap");
     return {overflow:l.scrollWidth-l.clientWidth,clipped:[...l.querySelectorAll("li>b")].filter(e=>e.getBoundingClientRect().right>l.getBoundingClientRect().left+l.clientWidth*Number(getComputedStyle(document.body).zoom)+1).length,rows:l.children.length,columns:Math.abs(pair.getBoundingClientRect().top-rank.getBoundingClientRect().top)<1?2:1,tableOverflow:Math.max(0,Math.ceil(table.getBoundingClientRect().right-pair.getBoundingClientRect().right)),documentOverflow:document.documentElement.scrollWidth>innerWidth,pair:pair.getBoundingClientRect().right,rank:rank.getBoundingClientRect().left}
    });
    assert.equal(m.documentOverflow,false);assert.equal(m.rows,states.length);worst=Math.max(worst,m.overflow);clipped=Math.max(clipped,m.clipped);rows=m.rows;columns=m.columns;tableOverflow=Math.max(tableOverflow,m.tableOverflow);
   }
   console.log("rank check",worst,clipped);await p.locator("#j109-"+selected).click();assert.equal(await p.locator("#j109-state").inputValue(),selected);
   assert.equal(await p.evaluate(()=>saveText()),saved);assert.deepEqual(errors,[]);
   console.log(JSON.stringify({state,width,scale,text,metrics:metrics.length,rows,columns,worst,clipped,tableOverflow}));
   if(out){fs.mkdirSync(out,{recursive:true});await p.locator(".j109-ranks").scrollIntoViewIfNeeded();await p.waitForTimeout(350);await p.screenshot({path:path.join(out,`justice-${state}-${width}-${scale}-${text}.png`)})}
   if(worst||clipped||tableOverflow||(scale===100&&columns!==2)||(width===1280&&scale===150&&columns!==1))fails++;
  }
  return fails;
 }finally{await ctx.close()}
}
(async()=>{const game=start(root,{desktop:true,testPort:Number(process.env.JUSTICE_TEST_PORT||47962)}),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});try{await game.listen();let n=0;for(const [state,w,scales] of [["OH",1280,[[100,100],[125,100],[150,140]]],["CA",1440,[[100,100],[150,140]]],["OH",1920,[[100,100],[150,140]]]])n+=await scenario(browser,game,state,w,scales);if(n){console.error(n+" failing layout scenarios");process.exitCode=1}}finally{await browser.close();await new Promise(r=>game.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
