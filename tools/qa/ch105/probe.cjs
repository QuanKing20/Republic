const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto'),panel=require('../ch103/panel.json');
const [base,next,out]=process.argv.slice(2),H=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[],errors=[];fs.mkdirSync(out,{recursive:true});
(async()=>{let b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
for(const [w,h] of [[1280,720],[1440,900],[1920,1080],[2560,1600]])for(const [kind,entry,flag] of [['old',base,''],['off',next,''],['on',next,'&ch105=1']]){
 const c=await b.newContext({viewport:{width:w,height:h},offline:true}),p=await c.newPage();p.on('pageerror',e=>errors.push([w,kind,String(e)]));p.on('requestfailed',r=>errors.push([w,kind,r.url()]));await p.goto(pathToFileURL(path.resolve(entry)).href+panel.query+'&ch104=1'+flag);await p.evaluate(()=>{newGame({st:'OH',pt:'D',sd:7,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()});
 for(let q=0;q<4;q++){await p.getByRole('button',{name:/Advance a quarter/}).click();await p.waitForTimeout(60)}
 const state=async()=>H(await p.evaluate(()=>JSON.stringify([G,R]))),start=await state();
 await p.locator('nav button.nv').filter({hasText:'Press'}).first().click();
 const shot=async name=>{await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector('main.view').scrollTop=0});await p.waitForTimeout(150);const f=path.join(out,w+'-'+kind+'-'+name+'.png');await p.screenshot({path:f,animations:'disabled',caret:'hide'});return H(fs.readFileSync(f))};
 const snap=()=>p.evaluate(()=>{const m=document.querySelector('main.view');return {news:G.news,rows:[...document.querySelectorAll('.mp-index [data-mp=story]')].map(e=>({t:e.querySelector('strong').textContent,cat:e.querySelector('.mp-tag').textContent,q:e.querySelector('time').textContent})),headline:document.querySelector('#mp-headline')?.textContent,original:document.querySelector('.c105-compare>section strong')?.textContent,body:document.querySelector('.c105-compare>section p')?.textContent,comparison:[...document.querySelectorAll('.c105-outlets h3')].map(e=>e.textContent),count:document.querySelector('.c105-count')?.textContent,overflow:m.scrollWidth-m.clientWidth,formOverflow:document.querySelector('.c105-search')?.scrollWidth-document.querySelector('.c105-search')?.clientWidth,numberCount:document.querySelectorAll('.mp-no').length,focus:document.activeElement?.outerHTML.slice(0,180),poll:!!document.querySelector('.mp-overview'),live:G.news.map(x=>({...x,k:nkind(x)}))}});
 const initial=await snap(),front=await shot('front'),steps={};
 if(kind==='on'){
  const form=p.getByRole('form',{name:'Search press reports'}),submit=form.getByRole('button',{name:'Search archive'});
  await submit.click();steps.all=await snap();await p.getByRole('button',{name:'Show more'}).click();steps.more=await snap();
  await form.getByLabel('Order').selectOption('old');await submit.click();steps.old=await snap();
  await form.getByLabel('Category').selectOption('law');await submit.click();steps.law=await snap();
  await form.getByRole('button',{name:'Clear'}).click();
  const date=await form.getByLabel('Quarter').locator('option').nth(1).getAttribute('value');
  await form.getByLabel('Quarter').selectOption(date);await submit.click();steps.date=await snap();steps.dateValue=date;
  await form.getByRole('button',{name:'Clear'}).click();
  await form.getByLabel('Search reports').fill('law');await submit.click();steps.query=await snap();
  await form.getByLabel('Search reports').fill('NO_REAL_REPORT_105');await submit.click();steps.empty=await snap();
  await form.getByRole('button',{name:'Clear'}).click();steps.clear=await snap();
  await p.locator('[data-mp=story]').nth(2).click();steps.selected=await snap();
  await p.locator('.c105-compare summary').click();steps.comparison=await shot('compare');await p.locator('.c105-compare').screenshot({path:path.join(out,w+'-on-comparison-detail.png')});
  for(const outlet of ['her','dis','led']){await p.locator('[data-mp=outlet][data-value='+outlet+']').click();steps[outlet]=await snap();}
  await p.getByRole('button',{name:'Broadcast',exact:true}).click();steps.broadcast=await snap();steps.broadcastShot=await shot('broadcast');
  await p.getByRole('button',{name:'Poll Watch',exact:true}).click();steps.poll=await snap();steps.pollShot=await shot('poll');
  await p.getByRole('button',{name:'Print',exact:true}).click();await p.locator('[data-mp=outlet][data-value=led]').click();
 }
 const end=await state();rows.push({w,h,kind,start,end,initial,front,steps});console.log(w,kind,start===end,initial.numberCount,steps.all?.count,steps.empty?.count,steps.selected?.original,steps.dis?.original,steps.broadcast?.overflow);await c.close()
}await b.close();fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({rows,errors},null,2));console.log('errors',errors);if(errors.length)process.exitCode=1})().catch(e=>{console.error(e);process.exit(1)});
