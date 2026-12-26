'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../desktop-preview');
const app=require(root+'/tools/runtime-profile/launch.cjs').start(root,{desktop:true,testPort:49367});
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
   await p.locator('nav .nv[aria-label="Elections"]').click();
   const table=p.getByRole('region',{name:'Ten-year election calendar'});
   await table.focus();
   const row=table.locator('tbody tr').filter({hasText:'State Senate'});
   await row.waitFor({state:'visible'});
   const dates=await row.locator('i').evaluateAll(icons=>icons.map(e=>Number(e.title.match(/, (\d{4}):/)[1])));
   assert.deepEqual(dates,await p.evaluate(()=>Array.from({length:10},(_,i)=>NEXTY()+i).filter(y=>avail('ss',y).ok)));
   assert.ok(await table.evaluate(el=>el===document.activeElement&&el.getBoundingClientRect().right<=innerWidth+1));
   assert.ok(await row.locator('small').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   if(process.env.CALENDAR_SHOTS)await p.screenshot({path:path.join(process.env.CALENDAR_SHOTS,width+'.png')});
   await p.evaluate(()=>{
    G.n.q=8;G.off=1;G.me.tm=G.me.gn=2;G.cash=1e6;G.camp=null;render();
   });
   const governor=table.locator('tbody tr').filter({hasText:"Governor"});
   await governor.waitFor({state:"visible"});
   assert.doesNotMatch(await p.locator("#cp-road-t").innerText(),/next chance: Governor/);
   assert.match(await governor.locator("i").first().getAttribute("title"),/2030: Cannot run yet/);
   assert.equal(await governor.locator(".cp-barred").count(),1);
   assert.ok(await governor.locator(".cp-wait").count()>0);
   assert.ok(await governor.locator("small").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height);await p.close();
  }
 }finally{await browser?.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
