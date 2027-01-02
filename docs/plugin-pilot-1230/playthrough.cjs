"use strict";
// Record only a synthetic career in a new local browser context.
// node docs/plugin-pilot-1230/playthrough.cjs [evidence directory] [desktop-preview directory]
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium} = require("playwright");
const root = path.resolve(process.argv[3] || path.join(__dirname,"../../desktop-preview"));
const game = require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:30662,desktop:true});
const output = path.resolve(process.argv[2] || path.join(__dirname,"../../../Three-Tracks-QA"));
fs.mkdirSync(output,{recursive:true});
const dir = fs.mkdtempSync(path.join(output,game.receipt.hash.slice(0,8)+"-"));
const report = {root,receipt:game.receipt,viewport:{width:1440,height:900},seed:5,party:"D",state:"OH",
  screens:[],metrics:[],errors:[],passed:false};
const write = () => fs.writeFileSync(path.join(dir,"report.json"), JSON.stringify(report,null,2)+"\n");
async function run(page) {
  page.setDefaultTimeout(10000);
  page.on("pageerror",e=>report.errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text())});
  page.on("response",r=>{if(r.status()>=400)report.errors.push(r.status()+" "+r.url())});
  await page.goto(game.origin);
  await page.waitForFunction(()=>typeof newGame==="function"&&typeof MN!=="undefined");
  await page.evaluate(seed=>{
    MN.on=0;startFresh();
    newGame({st:"OH",pt:"D",sd:seed,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;tab="Office";render();
  },report.seed);
  const button=name=>page.getByRole("button",{name,exact:true});
  const toggle=page.getByRole("switch",{name:"Chamber ambience"});
  async function inspect(label,control,screen) {
    const target = screen ? page.locator('#main-content[data-screen="'+screen+'"]') : page.locator(".set-mn");
    await target.waitFor({state:"visible"});
    await page.waitForTimeout(650);
    await control.scrollIntoViewIfNeeded();
    await control.focus();
    await page.waitForTimeout(300);
    const result=await control.evaluate(el=>{
      const box=el.getBoundingClientRect(), main=document.querySelector("#main-content")||document.querySelector(".set-mn");
      return {focused:document.activeElement===el,visible:el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),
        documentOverflow:document.documentElement.scrollWidth-innerWidth,mainOverflow:main.scrollWidth-main.clientWidth,
        name:el.getAttribute("aria-label")||el.textContent.trim()};
    });
    report.screens.push({label,...result});
    await page.screenshot({path:path.join(dir,label+".png")});
    assert.ok(result.focused && result.visible,label+" control must be visible and focused");
    assert.ok(result.documentOverflow<=1 && result.mainOverflow<=1,label+" horizontal overflow");
    await page.waitForTimeout(500);
  }
  await inspect("01-office",button("Chamber"),"Office");
  await page.keyboard.press("Enter");
  await inspect("02-chamber",button("Settings"),"Legislature");
  await page.keyboard.press("Enter");
  await inspect("03-settings",toggle);
  assert.equal(await toggle.getAttribute("aria-checked"),"false");
  await page.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-checked"),"true");
  assert.ok(await toggle.evaluate(el=>document.activeElement===el));
  await page.waitForTimeout(600);
  await page.locator(".set-mn .back").click();
  await inspect("04-return",button("Stories"),"Legislature");
  await page.keyboard.press("Enter");
  await inspect("05-stories",button("Stories"),"Stories");
  // Simulation samples use the same engine as quarter advances, independent of the UI route above.
  report.metrics=await page.evaluate(()=>{
    const rows=[];
    const sample=()=>rows.push({quarter:G.n.q,date:dt(),inflationPct:G.n.inf,unemploymentPct:G.n.u,
      annualGrowthPct:G.n.gg,policyRatePct:G.n.r,liveBills:G.bills.length});
    sample();
    for(let i=0;i<4;i++){tick(1);sample()}
    render();
    return rows;
  });
  await page.waitForTimeout(800);
  for(const [i,row] of report.metrics.entries()){
    assert.equal(row.quarter,report.metrics[0].quarter+i);
    for(const field of ["inflationPct","unemploymentPct","annualGrowthPct","policyRatePct","liveBills"])
      assert.ok(Number.isFinite(row[field]),field+" at "+row.date);
  }
  assert.deepEqual(report.errors,[]);
}
(async()=>{
  console.log("Evidence",dir);
  await game.listen();
  try{
    const browser=await chromium.launch();
    try{
      report.chromium=browser.version();
      const context=await browser.newContext({viewport:report.viewport,recordVideo:{dir,size:report.viewport}});
      const p=await context.newPage(),video=p.video();
      try{await run(p)}
      finally{
        await context.close();
        report.video=path.basename(await video.path());
        report.bytes=fs.statSync(path.join(dir,report.video)).size;
      }
      assert.ok(report.bytes>0);
      report.passed=true;
    }finally{await browser.close()}
  }finally{game.server.close()}
})().catch(e=>{report.failure=e.message;console.error(e);process.exitCode=1})
  .finally(()=>{write();console.log(JSON.stringify(report))});
