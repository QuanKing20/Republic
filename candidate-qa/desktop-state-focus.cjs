'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../desktop-preview');
const app=require(root+'/tools/runtime-profile/launch.cjs').start(root,{desktop:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 try{
  await app.listen();
  for(const [width,height] of [[1280,720],[1440,900],[1920,1080],[1024,576]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(app.url);
   await page.getByRole('button',{name:/new career/i}).first().click();
   await page.locator('[data-g=pid]').first().click();
   await page.locator('#wnext').click();
   await page.locator('#ng-nm').fill('State review');
   for(let i=0;i<3;i++)await page.locator('#wnext').click();
   const select=page.locator('#ng-st');
   await select.focus();
   const start=await select.inputValue();
   await page.keyboard.press(start==="WY"?"ArrowUp":"ArrowDown");
   assert.notEqual(await select.inputValue(),start);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"ng-st","arrow key lost select focus");
   const states=await select.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
   assert.equal(states.length,50);
   const observations=[];
   for(const id of (width===1280?states:['OH','MI','PA','WI'])){
    await select.selectOption(id);
    observations.push(await page.evaluate(()=>{
     const label=[...document.querySelectorAll('#stp .stat3 small')].find(n=>n.textContent==='Leans').nextElementSibling;
     return {id:cfgOf().st,focus:document.activeElement.id,label:label.textContent,ink:getComputedStyle(label).color};
    }));
    assert.equal(observations.at(-1).id,id);
   }
   const oh=observations.find(o=>o.id==='OH'),mi=observations.find(o=>o.id==='MI');
   console.log(width,oh,mi);
   assert.ok(observations.every(o=>o.focus==='ng-st'),'state change lost focus');
   assert.notEqual(oh.ink,mi.ink);
   assert.equal(mi.label,'D +0.1');
   assert.equal(oh.label,'R +9.7');
   for(const id of ['MI','PA','WI']){
    const choice=page.locator('[data-race='+id+']');
    await choice.press('Enter');
    assert.equal(await select.inputValue(),id);
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.race),id);
    assert.equal(await page.locator('[data-race][aria-pressed=true]').count(),1);
    assert.equal(await page.locator('#stp .stat3 [data-lean]').evaluate(el=>getComputedStyle(el).color),await choice.locator('span').evaluate(el=>getComputedStyle(el).color));
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
