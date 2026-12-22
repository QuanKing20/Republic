"use strict";
// Targeted evidence correction: no game, art, source-path or CSS changes.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const {chromium}=require("playwright");
const {preparePlan,screenshot,paintedPortraitPixels,paintedStatsPass}=require("./browser.cjs");
const hash=bytes=>crypto.createHash("sha256").update(bytes).digest("hex"),fileHash=file=>hash(fs.readFileSync(file));
const candidate=path.resolve(process.argv[2]),baseline=path.resolve(process.argv[3]),out=path.resolve(process.argv[4]);
const repairsPath=path.resolve(process.argv[5]||path.join(__dirname,"../../docs/portrait-refinement/repairs.json"));
const plan=preparePlan(candidate,baseline,repairsPath);
assert(!fs.existsSync(out),"Use a new targeted evidence directory");fs.mkdirSync(out,{recursive:true});
const historicalDir=path.join(path.dirname(out),"game-shots-expanded"),historicalReceiptPath=path.join(historicalDir,"browser-receipt.json");
const historical=JSON.parse(fs.readFileSync(historicalReceiptPath));
const receipt={schema:"republic.portrait-creator-recapture/1",sourceCommit:plan.manifest.sourceCommit,originalInventorySha256:plan.repairs.originalInventorySha256,candidateInventorySha256:plan.repairs.candidateInventorySha256,repairsSha256:plan.repairsSha256,runnerSha256:fileHash(__filename),browserRunnerSha256:fileHash(path.join(__dirname,"browser.cjs")),scope:"All ten families × before/after creator states, correcting capture readiness only",historicalReceipt:{path:historicalReceiptPath,sha256:fileHash(historicalReceiptPath),runnerSha256:historical.runnerSha256,preserved:true},screenshots:[],errors:[],artisticStatus:"pending independent visual inspection"};
const servers=[baseline,candidate].map((root,i)=>require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47984+i}));let browser;
(async()=>{
 try{
  await Promise.all(servers.map(server=>server.listen()));
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});receipt.browser=browser.version();
  const contexts=[];
  for(let arm=0;arm<2;arm++){
   const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:"reduce"});const page=await context.newPage();contexts.push({context,page});
   page.on("pageerror",error=>receipt.errors.push({arm,message:String(error)}));page.on("response",response=>{if(response.status()>=400)receipt.errors.push({arm,status:response.status(),url:response.url()})});
   await page.goto(servers[arm].url);await page.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||SB.ready&&!SB.pending&&!SB.busy));
  }
  for(const scenario of plan.scenarios)for(let arm=0;arm<2;arm++){
   const page=contexts[arm].page,label=arm?"after":"before",inventory=arm?plan.candidateInventory:plan.baselineInventory;
   await page.evaluate(({id,name,age})=>{stSet("sc",100,true);stSet("ts",100,true);startFresh();ngPid(id);NG.nm=name;NG.age=age;wzSet(1)},{id:scenario.id,name:scenario.name,age:scenario.creatorAge});
   const images=page.locator("#ng-timeline img");
   assert.deepEqual(await images.evaluateAll(images=>images.map(image=>image.getAttribute("src"))),scenario.family.stages.map(stage=>stage.file));
   await screenshot(page,out,scenario.key+"-"+label+"-creator.png",{id:scenario.id,stage:scenario.stage,arm:label,route:"Character creator → Identity",creatorAge:scenario.creatorAge,scale:100,textScale:100},images,inventory,receipt);
   if(scenario.id==="cast267"&&arm===1){
    const bindings=receipt.screenshots.at(-1).sourceImages;
    const bad=historical.screenshots.find(row=>row.path==="cast267-after-creator.png"),good=historical.screenshots.find(row=>row.path==="cast267-before-creator.png");
    assert.equal(fileHash(path.join(historicalDir,bad.path)),bad.sha256);assert.equal(fileHash(path.join(historicalDir,good.path)),good.sha256);
    const badChecks=await paintedPortraitPixels(page,fs.readFileSync(path.join(historicalDir,bad.path)),bindings);
    const goodChecks=await paintedPortraitPixels(page,fs.readFileSync(path.join(historicalDir,good.path)),bindings);
    assert.equal(badChecks.filter(paintedStatsPass).length,6,"Known failed screenshot must fail exactly its empty tile");
    assert.equal(badChecks[6].path,"assets/portraits/cast267e.webp");assert(!paintedStatsPass(badChecks[6]));
    assert(goodChecks.every(paintedStatsPass),"Known complete historical screenshot should pass nonblank checks");
    receipt.historicalPixelControls={failedScreenshot:{path:path.join(historicalDir,bad.path),sha256:bad.sha256,checks:badChecks},completeScreenshot:{path:path.join(historicalDir,good.path),sha256:good.sha256,checks:goodChecks},result:"Known blank 75+ tile rejected; complete before timeline accepted",unchangedOldestImageSha256:bindings[6].sourceSha256};
   }
  }
  assert.equal(receipt.screenshots.length,plan.scenarios.length*2);assert.deepEqual(receipt.errors,[]);
  assert.equal(fileHash(historicalReceiptPath),receipt.historicalReceipt.sha256,"Historical receipt changed");assert.equal(fileHash(repairsPath),plan.repairsSha256,"Repairs changed during recapture");
  const verified=preparePlan(candidate,baseline,repairsPath);assert.equal(verified.repairsSha256,plan.repairsSha256);
  receipt.summary={families:plan.scenarios.length,creatorScreenshots:receipt.screenshots.length,paintedPortraitRectangles:receipt.screenshots.reduce((n,row)=>n+row.paintChecks.length,0),preservedUnpaintedAttempts:(receipt.unpaintedAttempts||[]).length,pageAndHttpErrors:receipt.errors.length,runtimeAndArtChanged:false,historicalNegativeControlPassed:true};
  for(const {context}of contexts)await context.close();
 }catch(error){receipt.failure=String(error.stack||error);throw error}
 finally{if(browser)await browser.close();await Promise.all(servers.map(server=>new Promise(resolve=>server.server.close(resolve))));fs.writeFileSync(path.join(out,"creator-recapture-receipt.json"),JSON.stringify(receipt,null,2)+"\n",{flag:"wx"})}
 console.log(JSON.stringify(receipt.summary));
})().catch(error=>{console.error(error.stack||error);process.exitCode=1});
