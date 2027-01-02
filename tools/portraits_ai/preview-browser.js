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
 // Every ordinary choice is clicked through the actual UI and checked against wizard state.
 const exercised={};
 const choice=async(g,v)=>{
  const selector="[data-g="+JSON.stringify(g)+"][data-v="+JSON.stringify(v)+"]:visible";
  const el=page.locator(selector);await el.click();
  const got=await page.evaluate(([g,v])=>{
    const e=[...document.querySelectorAll("[data-g]")].find(e=>e.dataset.g===g&&e.dataset.v===v);
    const value=g==="pid"?NG.app.pid:g.startsWith("pol")?NG.pos[Number(g.slice(3))]:NG[g];
    return {value:String(value),selected:!!e&&(e.classList.contains("on")||e.getAttribute("aria-checked")==="true"||e.getAttribute("aria-pressed")==="true")};
  },[g,v]);
  assert.deepEqual(got,{value:v,selected:true},"wizard choice "+g+"="+v);
  (exercised[g]??=new Set()).add(v);
 };
 const values=g=>page.locator("[data-g="+JSON.stringify(g)+"]:visible").evaluateAll(es=>es.map(e=>e.dataset.v));
 const allChoices=async g=>{const vals=await values(g);assert.ok(vals.length,g+" options missing");for(const v of vals)await choice(g,v);};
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
  const expected=Number(process.env.FEDERALIS_PORTRAIT_COUNT||0);
  const catalog=await page.evaluate(()=>PFL.map(e=>e.i));
  assert.ok(catalog.length>0,"painted catalog missing");if(expected)assert.equal(catalog.length,expected);
  // Validate every catalog-declared age file, not just the selected character.
  const allStages=await page.evaluate(()=>PFL.flatMap(e=>e.b.map(b=>e.i+"abcde"[b])));
  assert.equal(new Set(allStages).size,allStages.length,"duplicate catalog stage");
  const failures=await page.evaluate(async files=>{
   const bad=[];
   for(let i=0;i<files.length;i+=20){
    await Promise.all(files.slice(i,i+20).map(async f=>{
     const img=new Image();img.src="assets/portraits/"+f+".webp";let timer;
     try{await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),5000)})]);if(!img.naturalWidth)bad.push(f)}
     catch(_){bad.push(f)}finally{clearTimeout(timer)}
    }));
   }
   return bad;
  },allStages);
  assert.deepEqual(failures,[],"catalog age-stage files must all decode");
  observations.push({label:"catalog-all-stages",decoded:allStages.length});
  await page.click("text=New career");
  if(await page.getByText("Create a new character",{exact:true}).isVisible())await page.getByText("Create a new character",{exact:true}).click();
  assert.equal(await page.locator("#wnext").isDisabled(),true,"portrait must be explicitly chosen");
  const visited=[];
  while(true){
   const cards=page.locator("#pfg .pfo");await cards.first().waitFor();
   const ids=await cards.evaluateAll(es=>es.map(e=>e.dataset.v));visited.push(...ids);
   for(const id of ids)await choice("pid",id);
   await checkImages("01-gallery-page-"+String(visited.length).padStart(3,"0"));
   const next=page.locator('[data-k="pf-next"]');
   if(await next.isDisabled())break;
   await next.click();
  }
  assert.deepEqual(visited,catalog,"gallery must expose every catalog identity exactly once");
  while(!(await page.locator('[data-k="pf-prev"]').isDisabled()))await page.locator('[data-k="pf-prev"]').click();
  await checkMissing("#pfg img.pf","creator missing-file recovery");
  const first=page.locator("#pfg .pfo").first();const picked=await first.getAttribute("data-v");await first.click();
  assert.equal(await page.evaluate(()=>NG.app.pid),picked);
  assert.equal(await first.getAttribute("aria-pressed"),"true");
  await checkImages("02-gallery-selected");
  await page.click("#wnext");
  assert.equal(await page.locator("#wnext").isDisabled(),true,"name required after portrait");
  await page.fill("#ng-nm","Preview Tester");
  await page.locator("#ng-age").fill("57");
  await checkImages("02-identity-dossier");
  await page.click("button:text-is('← Back')");
  assert.equal(await page.evaluate(()=>NG.app.pid),picked);
  await page.click("#wnext");
  assert.equal(await page.locator("#ng-nm").inputValue(),"Preview Tester");
  assert.equal(await page.locator("#ng-age").inputValue(),"57");
  await page.click("#wnext");
  for(const p of await values("pa")){
   await choice("pa",p);
   await allChoices("idn");
   if(p==="I")for(const c of ["D","R"]){
    await page.locator('button[onclick="ngCp(\''+c+'\')"]').click();
    assert.equal(await page.evaluate(()=>NG.cp),c);
    assert.equal(await page.evaluate(()=>cfgOf().pt),c);
    (exercised.cp??=new Set()).add(c);
   }
  }
  await choice("pa","D");
  const policyGroups=await page.locator('[data-g^="pol"]:visible').evaluateAll(es=>[...new Set(es.map(e=>e.dataset.g))]);
  assert.ok(policyGroups.length>0,"policy choices missing");
  for(const g of policyGroups)await allChoices(g);
  await allChoices("sty");
  await page.click("#wnext");
  // Choose a non-default background so an inert click cannot pass the test.
  const initialBg=await page.evaluate(()=>NG.bg);
  const bg=page.locator('[data-g="bg"]:visible');
  const choices=await bg.evaluateAll(es=>es.map(e=>e.dataset.v));
  const selectedBg=choices.find(v=>v!==initialBg);
  assert.ok(selectedBg,"no alternative background available");
  await allChoices("bg");
  await choice("bg",selectedBg);
  const initialPriorities=await page.evaluate(()=>NG.pri.slice());
  const togglePriority=async(v,on)=>{
   const el=page.locator('[data-g="pri"][data-v="'+v+'"]');await el.click();
   const state=await page.evaluate(v=>NG.pri.includes(v),v);
   assert.equal(state,on,"platform "+v+" did not toggle");
   assert.equal(await el.evaluate(e=>e.classList.contains("on")),on);
   (exercised.pri??=new Set()).add(v);
  };
  for(const v of initialPriorities)await togglePriority(v,false);
  for(const v of await values("pri")){await togglePriority(v,true);await togglePriority(v,false)}
  for(const v of initialPriorities)await togglePriority(v,true);
  assert.equal(await page.evaluate(()=>NG.bg),selectedBg,"background click did not update wizard state");
  assert.equal(await page.evaluate(()=>cfgOf().bg),selectedBg,"background lost from career configuration");
  await page.click("#wnext");
  await allChoices("start");await choice("start","office");
  await allChoices("se");await choice("se","comp");
  const states=await page.locator("#ng-st option").evaluateAll(es=>es.map(e=>e.value));
  assert.equal(states.length,50,"state selector must offer 50 states");
  for(const state of states){await page.locator("#ng-st").selectOption(state);assert.equal(await page.evaluate(()=>NG.st),state);assert.equal(await page.evaluate(()=>cfgOf().st),state);(exercised.st??=new Set()).add(state)}
  await page.click('.usmap path[data-id="PA"]');
  assert.equal(await page.evaluate(()=>cfgOf().st),"PA");
  observations.push({label:"wizard-choice-coverage",groups:Object.fromEntries(Object.entries(exercised).map(([k,v])=>[k,v.size]))});
  await page.click("#wnext");await page.click("#wnext");
  await page.locator("button.nv").first().waitFor();
  assert.equal(await page.evaluate(()=>G.me.app.pid),picked,"career lost chosen identity");
  await checkImages("03-office-painted");
  await checkMissing("img.pf","office missing-file recovery");
  assert.equal(await page.evaluate(()=>G.me.app.pid),picked,"missing file changed identity");
  const ageFiles=await page.evaluate(()=>[28,42,57,72,85].map(agx=>pfFile({...G.me,agx})));
  const stageCount=await page.evaluate(id=>pfIdx().get(id).n||3,picked);
  const expectedAgeFiles=(stageCount===5?["a","b","c","d","e"]:["a","a","b","c","c"]).map(stage=>picked+stage);
  assert.deepEqual(ageFiles,expectedAgeFiles,"each age must map to the correct stage of the chosen identity");
  assert.equal(new Set(ageFiles).size,stageCount,"portrait ages must use distinct stage files");
  const missingAgeFiles=await page.evaluate(async files=>{
    const results=await Promise.all([...new Set(files)].map(async f=>{
      const img=new Image();img.src="assets/portraits/"+f+".webp";
      try{await img.decode();return img.naturalWidth?null:f}catch(_){return f}
    }));
    return results.filter(Boolean);
  },ageFiles);
  assert.deepEqual(missingAgeFiles,[],"all age-stage images must decode successfully");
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
