'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../desktop-preview');
const app=require(root+'/tools/runtime-profile/launch.cjs').start(root,{desktop:true,testPort:49368});
(async()=>{
 await app.listen();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
  for(const [width,height] of [[1440,900],[1280,720],[1024,576],[1920,1080]]){
   const p=await browser.newPage({viewport:{width,height}});
   p.setDefaultTimeout(8000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(app.url);
   await p.waitForFunction(()=>typeof newGame==='function'&&SB.ready);
   await p.evaluate(()=>{
    newGame({st:'OH',pt:'D',sd:45123,ix:-40,se:'comp',nm:'Desktop QA',start:'office',pri:['edu','hlt']});
    MN.on=0;G.intro=0;tab='Office';PRO=null;render();
   });
   await p.locator('nav .nv[aria-label="Chamber"]').click();
   const row=p.locator('.lgx-biz-row').first(),vote=row.locator('button.secondary'),other=row.locator('button.secondary + button');
   await other.click({trial:true});
   await vote.click({trial:true});
   const [a,b]=await Promise.all([vote.boundingBox(),other.boundingBox()]);
   assert.ok(a.y+a.height<=b.y||b.y+b.height<=a.y||a.x+a.width<=b.x||b.x+b.width<=a.x);
   await vote.click();
   assert.equal(await p.evaluate(()=>HM),'b1');
   assert.ok(await row.locator('.lgx-stage').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=11));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height);await p.close();
  }
 }finally{await browser?.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
