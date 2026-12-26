"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,"../desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49360});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 try{
  await app.listen();
  for(const [width,height] of [[1440,900],[1024,576]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
   await page.goto(app.url);
   await page.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
   await page.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:42,nm:"QA",start:"office",se:"comp",pri:["edu","hlt"]});
    MN.on=0;G.intro=0;PCH="SH";tab="People";render();
   });
   const rows=page.locator(".r80-list .r80-row");
   await rows.first().waitFor();
   const firstJump=await page.evaluate(()=>{
    const tab=name=>[...document.querySelectorAll(".people-tabs button")].find(b=>b.textContent.trim()===name).click();
    tab("U.S. House");
    const first=document.querySelector(".r80-row");
    first.focus();
    first.dispatchEvent(new KeyboardEvent("keydown",{key:"End",bubbles:true,cancelable:true}));
    const all=document.querySelectorAll(".r80-row");
    return [all.length,document.activeElement===all[434],!!all[434]?.querySelector(".r80-rel")];
   });
   assert.deepEqual(firstJump,[435,true,true]);
   await page.keyboard.press("Home");
   assert.ok(await rows.first().evaluate(el=>document.activeElement===el));
   // A sort renders the pending query immediately. The delayed search must
   // not replace those same buttons, which can discard the player's focus.
   const settled=await page.evaluate(async()=>{
    const input=document.querySelector("#people-search");
    input.value="anna";
    input.dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector('[data-r80-col="name"]').click();
    const first=document.querySelector(".r80-row");
    first.focus();
    await new Promise(resolve=>setTimeout(resolve,250));
    return [first.isConnected,document.activeElement===first,S80snap().sort];
   });
   assert.deepEqual(settled,[true,true,"name"],"a delayed search must preserve the sorted row and focus");
   await page.evaluate(()=>{
    const input=document.querySelector("#people-search");
    input.value="";
    input.dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector('[data-r80-col="role"]').click();
   });
   await page.waitForFunction(()=>document.querySelectorAll(".r80-row").length===435);
   await rows.first().focus();
   const chamberReads=await page.evaluate(()=>{
    const original=window.peopleChamber;
    let reads=0;
    window.peopleChamber=(...args)=>{reads++;return original(...args)};
    try{
     document.querySelector(".r80-row").click();
     const close=document.querySelector(".r80-doss .drawer .x");close.focus();close.click();
     return reads;
    }finally{window.peopleChamber=original}
   });
   assert.equal(chamberReads,0,"pin and close should not recompute chamber membership");
   // A real pointer close moves focus from the panel back to the roster.
   // Narrow desktop shells put the active panel above the filter rail.
   const grid=page.locator(".r80-grid");
   const areas=()=>grid.evaluate(el=>getComputedStyle(el).gridTemplateAreas);
   const initialAreas=await areas();
   await rows.first().click();
   assert.equal(await grid.getAttribute("data-r80-pinned"),"");
   if(width===1024) assert.match(await areas(),/^"dossier list"/);
   await page.locator(".r80-doss .drawer .x").click();
   assert.equal(await grid.getAttribute("data-r80-pinned"),null);
   assert.equal(await areas(),initialAreas);
   assert.ok(await rows.first().evaluate(el=>document.activeElement===el));
   // Closing during a sort must not restore the old selection when
   // the back half of the list is appended on the following frame.
   const duringFill=await page.evaluate(()=>{
    const last=[...document.querySelectorAll(".r80-row")].sort((a,b)=>
     who(+a.dataset.r80Row).nm.localeCompare(who(+b.dataset.r80Row).nm)).pop();
    last.click();
    const sort=document.querySelector('[data-r80-col="name"]');
    sort.focus();sort.click();
    const partial=document.querySelectorAll(".r80-row").length;
    const close=document.querySelector(".r80-doss .drawer .x");close.focus();close.click();
    return partial;
   });
   assert.ok(duringFill>0&&duringFill<435);
   await rows.nth(434).waitFor({state:"attached"});
   const lazy=await page.locator(".r80-row[data-r80-lazy]").evaluateAll(rows=>rows.map(row=>{
     const m=who(Number(row.dataset.r80Row)),label=row.getAttribute("aria-label")||"";
     return label.includes(m.nm)&&label.includes(m.job||"Public life")&&label.includes(m.aff==="I"?"Independent":m.p==="D"?"Democrat":"Republican");
   }));
   assert.ok(lazy.length>0&&lazy.every(Boolean),"all deferred members retain accessible names, jobs and parties");
   assert.equal(await page.locator('.r80-row.on,.r80-row[aria-pressed="true"]').count(),0);
   assert.equal(await page.locator('.r80-row[tabindex="0"]').count(),1);
   assert.ok(await page.evaluate(()=>document.activeElement.matches(".r80-row, .r80-cols button, .people-filters button")), "closing during deferred sort keeps keyboard focus on the roster");
   for(const index of [210,434,0]){
    const row=rows.nth(index);
    await row.scrollIntoViewIfNeeded();
    await row.locator("[data-r80-face]").waitFor({timeout:5000});
    assert.ok(await row.evaluate(el=>el.querySelector(".r80-who b").textContent===who(+el.dataset.r80Row).nm&&!!el.querySelector(".r80-rel")));
   }
   await page.evaluate(()=>{
    const tab=name=>[...document.querySelectorAll(".people-tabs button")].find(b=>b.textContent.trim()===name).click();
    const committee=document.querySelector('.r80-rail [data-r80-grp="cm"]');
    if(!committee) throw Error("missing committee fixture");
    committee.click();
    if (S80snap().grp.k!=="cm" || S80snap().shown>=435) throw Error("committee did not filter the roster");
    tab("State House");
    if (S80snap().grp.k!=="all" || S80snap().shown!==98) throw Error("stale committee carried across chambers");
    tab("U.S. House");tab("State House");
   });
   await rows.nth(97).waitFor({state:"attached"});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await rows.count(),98);
   const before=await page.evaluate(()=>{
    const sp=members(pch()).find(m=>!m.P&&m.p!==G.me.p);
    const b=mkB("Rival Act",[{t:"sp",k:"inf",d:20,o:1}],sp,h0(),G.bid++);
    fileBill(b,pch(),false);
    tab="Legislature";LGX.reset();render();
    return {cap:G.cap,id:b.id};
   });
   const join=page.locator('main.view .cir-refined button[aria-label="Co-sponsor Rival Act"]');
   await join.click({timeout:9000});
   assert.deepEqual(await page.evaluate(id=>[G.cap,bOf(id).cos.filter(x=>x===0).length],before.id),[before.cap-1,1]);
   assert.equal(await join.count(),0);
   assert.deepEqual(errors,[]);
   console.log(width,height,"PASS");
   await page.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
