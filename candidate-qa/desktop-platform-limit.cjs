'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../desktop-preview');
const app=require(root+'/tools/runtime-profile/launch.cjs').start(root,{desktop:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 try{
  await app.listen();
  for(const [width,height] of [[1280,720],[1440,900],[1920,1080]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(app.url);
   await page.getByRole('button',{name:/new career/i}).first().click();
   await page.locator('[data-g=pid]').first().click();
   await page.locator('#wnext').click();
   await page.locator('#ng-nm').fill('Limit test');
   await page.locator('#wnext').click();
   await page.locator('#wnext').click();
   const on=page.locator('.rp-promises [aria-pressed=true]'),off=page.locator('.rp-promises [aria-pressed=false]');
   for(let j=0;j<3&&await on.count()<3;j++)await off.first().click();
   const prior=await page.evaluate(()=>cfgOf().pri);
   assert.equal(prior.length,3);
   const fourth=await off.first().getAttribute('data-v');
   await off.first().scrollIntoViewIfNeeded();
   await off.first().press('Enter');
   assert.deepEqual(await page.evaluate(()=>cfgOf().pri),prior);
   const notice=page.locator('#platform-limit[role=status]');
   assert.ok(await notice.isVisible(),'No visible fourth-promise feedback');
   assert.match(await notice.innerText(),/remove/i);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.v),fourth);
   assert.ok(await notice.evaluate(el=>{
    const b=el.getBoundingClientRect(),pane=document.querySelector('#stp').getBoundingClientRect();
    return b.top>=pane.top-1&&b.bottom<=pane.bottom+1&&el.scrollWidth<=el.clientWidth+1;
   }));
   assert.notEqual(await on.first().evaluate(b=>getComputedStyle(b).color),await off.first().evaluate(b=>getComputedStyle(b).color));
   await on.first().click();
   assert.equal(await notice.textContent(),'');
   await page.locator('[data-g=pri][data-v="'+fourth+'"]').click();
   assert.equal(await on.count(),3);
   assert.ok((await page.evaluate(()=>cfgOf().pri)).includes(fourth));
   assert.deepEqual(errors,[]);
   console.log('PASS fourth promise, focus, selected ink, visible guidance and replacement',width,height);
   await page.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
