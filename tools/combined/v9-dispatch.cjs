"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {chromium}=require("playwright"),{cases}=require("../../docs/tech-next/natural-walk.json");
const root=path.resolve(process.argv[2]),out=process.argv[3]&&path.resolve(process.argv[3]),{start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
async function measure(p){
 return p.evaluate(()=>{
  const header=document.querySelector("header.top"),bar=document.querySelector("#bar"),main=document.querySelector(".main");
  const rect=e=>e.getBoundingClientRect(),inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
  const range=(node,start,end)=>{const r=document.createRange();r.setStart(node,start);r.setEnd(node,end);return [...r.getClientRects()]};
  let split=0,labels=0,metricOutside=0;
  for(const m of header.querySelectorAll(".dossier-metric")){
   const l=m.querySelector(".dossier-label"),v=m.querySelector(".dossier-value");labels++;
   const n=l.firstChild;
   for(const w of n.textContent.matchAll(/\S+/g))if(range(n,w.index,w.index+w[0].length).length>1)split++;
   if(m.scrollWidth>m.clientWidth+1||!inside(rect(l),rect(m))||!inside(rect(v),rect(m)))metricOutside++;
  }
  const date=bar.querySelector(".when"),next=bar.querySelector(".nx"),controls=[...bar.querySelectorAll("button")],visibleNext=getComputedStyle(next).display!=="none";
  const dateOutside=!range(date.firstChild,0,date.textContent.length).every(r=>r.left>=rect(date).left-1&&r.right<=rect(date).right+1);
  const hit=controls.filter(e=>{const r=rect(e),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(t)&&inside(r,rect(bar))}).length;
  const overlap=Array.from(bar.children).filter(e=>getComputedStyle(e).display!=="none").reduce((n,a,i,all)=>n+all.slice(i+1).filter(b=>{let x=rect(a),y=rect(b);return Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1}).length,0);
  const covered=[...header.querySelectorAll(".dossier-metric")].some(e=>{
   const r=rect(e);return !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  return{labels,split,metricOutside,dateOutside,dateOverflow:Math.max(0,date.scrollWidth-date.clientWidth),nextWidth:Math.round(rect(next).width),visibleNext,hit,controls:controls.length,overlap,covered,header:Math.round(rect(header).height),bar:Math.round(rect(bar).height),work:Math.round(rect(main).height-rect(header).height),viewport:innerHeight,documentOverflow:document.documentElement.scrollWidth>innerWidth,shell:document.body.dataset.shell};
 })
}
async function scenario(browser,game,state,width,scales){
 const ctx=await browser.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(10000);ctx.on("weberror",e=>errors.push(e.error().message));p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});let fail=0;
 try{
  await p.goto(game.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  for(const [a,k,v] of cases.find(c=>c.wizard.config.home===state).wizard.actions){const l=p.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
  await p.waitForFunction(()=>G&&!MN.on);await p.locator('button[onclick="nq(1)"]').click();await p.waitForFunction(()=>G.n.q===1&&!SB.pending&&!SB.busy);
  await p.getByLabel("Designs",{exact:true}).click();
  await p.locator("#designs select[name=shell]").selectOption("B");
  await p.getByRole("button",{name:"Apply designs"}).click();
  const saved=await p.evaluate(()=>saveText());
  for(const [scale,ts] of scales){
   await p.locator('button.nv[aria-label="Settings"]').click();
   for(const [name,value] of [["Interface scale",scale],["Text size",ts]])await p.getByLabel(name,{exact:true}).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},value);
   await p.keyboard.press("Escape");await p.waitForFunction(()=>!MN.on);await p.waitForTimeout(350);
   await p.mouse.move(width-20,400);await p.waitForTimeout(300);const m=await measure(p);console.log(JSON.stringify({state,width,scale,ts,...m}));
   assert.equal(m.shell,"b");assert.equal(m.labels,5);assert.equal(m.controls,3);assert.equal(await p.evaluate(()=>saveText()),saved);assert.deepEqual(errors,[]);
   if(m.split||m.metricOutside||m.dateOutside||m.dateOverflow||m.overlap||m.hit!==m.controls||m.covered||m.header>180||(scale===100&&m.header>65)||(width===1280&&scale===125&&m.header>85)||m.documentOverflow||m.work<m.viewport/2)fail++;
   if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,`shell-${state}-${width}-${scale}-${ts}.png`)})}
   await p.locator("#bar .dec").click();assert.equal(await p.evaluate(()=>tab),"Office");assert.equal(await p.evaluate(()=>saveText()),saved);
  }
  return fail;
 }finally{await ctx.close()}
}
(async()=>{const game=start(root,{desktop:true,testPort:Number(process.env.SHELL_TEST_PORT||47981)}),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});try{await game.listen();let n=0;for(const [state,width,scales] of [["OH",1280,[[100,100],[125,125],[150,140]]],["CA",1440,[[100,100],[125,125],[150,140]]],["OH",1920,[[100,100],[125,125],[150,140]]]])n+=await scenario(browser,game,state,width,scales);if(n){console.error(n+" failing shell scenarios");process.exitCode=1}}finally{await browser.close();await new Promise(r=>game.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
