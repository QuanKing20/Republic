"use strict";
const { chromium }=require("playwright"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),out=path.resolve(process.argv[2]||"qa-report/portrait-preview");
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],observations=[];
 page.on("pageerror",e=>errors.push(e.message));
 const checkImages=async(label,requirePainted=true)=>{
  const result=await page.evaluate(async()=>{
   const imgs=[...document.querySelectorAll("img.pf")];
   await Promise.all(imgs.map(async i=>{i.loading="eager";try{await i.decode()}catch(_){}}));
   const visible=imgs.filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0);
   return{painted:visible.length,broken:visible.filter(i=>!i.naturalWidth).map(i=>i.getAttribute("src")),dimensions:[...new Set(visible.map(i=>i.naturalWidth+"x"+i.naturalHeight))],overflow:document.documentElement.scrollWidth>innerWidth+3};
  });
  observations.push({label,...result});
  assert.equal(result.broken.length,0,label+": broken painted images");
  if(requirePainted)assert.ok(result.painted>0,label+": no painted portraits");
  await page.screenshot({path:path.join(out,label+".png")});
 };
 const checkMissing=async(selector,label)=>{
  const loc=page.locator(selector).first();
  await loc.waitFor({state:"visible"});
  const result=await loc.evaluate(async(img)=>{
   const parent=img.parentElement, count=parent.querySelectorAll("svg.pf-fallback").length;
   img.loading="eager";
   img.src="assets/portraits/__qa_missing_portrait__.webp";
   await new Promise((resolve,reject)=>{
    let tries=0;function check(){if(!img.isConnected)return resolve();if(++tries>180)return reject(Error("missing image was not replaced"));requestAnimationFrame(check)}check();
   });
   return {replaced:!img.isConnected,drawn:parent.querySelectorAll("svg.pf-fallback").length===count+1};
  });
  assert.deepEqual(result,{replaced:true,drawn:true},label);
  observations.push({label,...result});
 };
 try {
  await page.goto(pathToFileURL(path.join(root,"index.html")).href);
  const expected=Number(process.env.REPUBLIC_PORTRAIT_COUNT||12);
  assert.ok(Number.isInteger(expected)&&expected>0);
  assert.equal(await page.evaluate(()=>PFL.length),expected);
  await page.click("text=New career");
  await page.fill("#ng-nm","Preview Tester");
  await page.click("#wnext");
  await page.locator("#pfg .pfo").first().waitFor();
  await checkImages("01-creator-painted");
  await checkMissing("#pfg img.pf","creator missing-file recovery");
  const before=await page.locator("#pfg .pfo").evaluateAll(es=>es.map(e=>e.dataset.v));
  const opposite=await page.evaluate(()=>NG.app.sk>=4?0:7);
  await page.click('[data-g="sk"][data-v="'+opposite+'"]');
  const after=await page.locator("#pfg .pfo").evaluateAll(es=>es.map(e=>e.dataset.v));
  assert.notDeepEqual(before,after,"filter should refresh visible choices");
  await page.locator("#pfg .pfo").first().click();
  const picked=await page.evaluate(()=>NG.app.pid);
  await page.click('[data-g="sk"][data-v="'+(opposite===0?7:0)+'"]');
  assert.equal(await page.evaluate(()=>NG.app.pid),picked,"filter changed locked face");
  await checkImages("02-creator-locked");
  await page.click("#wnext");await page.click('[data-g="pa"][data-v="D"]');await page.click("#wnext");
  await page.click('[data-g="bg"][data-v="teacher"]').catch(()=>{});await page.click("#wnext");
  await page.click('.usmap path[data-id="PA"]');await page.click("#wnext");await page.click("#wnext");
  await page.locator("button.nv").first().waitFor();
  assert.equal(await page.evaluate(()=>G.me.app.pid),picked,"career lost chosen identity");
  await checkImages("03-office-painted");
  await checkMissing("img.pf","office missing-file recovery");
  assert.equal(await page.evaluate(()=>G.me.app.pid),picked,"missing file changed identity");
  const ageFiles=await page.evaluate(()=>[28,42,57,72,85].map(agx=>pfFile({...G.me,agx})));
  assert.deepEqual(ageFiles,"abcde".split("").map(x=>picked+x),"five stages must use one identity");
  const saved=await page.evaluate(()=>{const s=saveText();loadText(s);render();return G.me.app.pid});
  assert.equal(saved,picked,"save/load lost chosen identity");
  for(const label of ["People","Chamber","Courts"]){
   await page.locator('button.nv[aria-label="'+label+'"]').click();
   await checkImages("04-"+label.toLowerCase(),false);
  }
  await page.locator('button.nv[aria-label="Office"]').click();
  // Controlled A/B visual comparison, same career and game state; only render setting changes.
  await page.evaluate(()=>{ST.pf=0;render()});
  await checkImages("05-office-drawn",false);
  await page.evaluate(()=>{ST.pf=1;render()});
  await page.setViewportSize({width:420,height:860});
  await checkImages("06-office-painted-narrow");
  for(const label of ["Executive","Elections"]){
   await page.locator('button.nv[aria-label="'+label+'"]').click();
   await checkImages("07-"+label.toLowerCase()+"-narrow",false);
   assert.equal(observations.at(-1).overflow,false,label+" overflows at 420px");
   if(label==="Elections")assert.equal(await page.evaluate(()=>[...document.querySelectorAll(".phase")].some(e=>e.scrollWidth>e.clientWidth+3)),false,"campaign timeline clips text");
  }
  assert.equal(errors.length,0,errors.join("; "));
  console.log(JSON.stringify({passed:true,picked,ageFiles,observations,errors},null,2));
 } finally {
  fs.writeFileSync(path.join(out,"results.json"),JSON.stringify({observations,errors},null,2));
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
