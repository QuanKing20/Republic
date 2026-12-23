const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto'),panel=require('../ch103/panel.json');
const [base,next,out]=process.argv.slice(2),H=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[],errors=[];fs.mkdirSync(out,{recursive:true});
(async()=>{let b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
for(const [w,h] of [[1280,720],[1440,900],[1920,1080],[2560,1600]])for(const [kind,entry,flag] of [['old',base,''],['off',next,''],['on',next,'&ch104=1']]){
 let c=await b.newContext({viewport:{width:w,height:h},offline:true}),p=await c.newPage();p.on('pageerror',e=>errors.push([w,kind,String(e)]));p.on('requestfailed',r=>errors.push([w,kind,r.url()]));await p.goto(pathToFileURL(path.resolve(entry)).href+panel.query+flag);await p.evaluate(()=>{newGame({st:'OH',pt:'D',sd:7,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()});
 for(let q=0;q<4;q++){await p.getByRole('button',{name:/Advance a quarter/}).click();await p.waitForTimeout(60)}
 const state=async()=>H(await p.evaluate(()=>JSON.stringify([G,R]))),start=await state();
 await p.locator('nav button.nv').filter({hasText:'History'}).first().click();
 const shot=async name=>{await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector('main.view').scrollTop=0});await p.waitForTimeout(200);const f=path.join(out,w+'-'+kind+'-'+name+'.png');await p.screenshot({path:f,animations:'disabled',caret:'hide'});return H(fs.readFileSync(f))};
 const personal=await shot('personal');await p.getByRole('button',{name:'The world'}).click();await p.waitForTimeout(250);
 const snap=()=>p.evaluate(()=>{let a=alView(),m=document.querySelector('main.view');return{q:G.n.q,live:a.ev,arc:a.arc,rendered:[...document.querySelectorAll('.c104-event')].map(e=>Number(e.dataset.eventId)),legacy:[...document.querySelectorAll('#al-list .ale')].map(e=>e.innerText),total:document.getElementById('c104-results')?.innerText||null,stats:[...document.querySelectorAll('.c104-stats strong')].map(e=>Number(e.innerText)),options:[...document.querySelectorAll('#al-s option')].map(e=>e.value),active:document.activeElement?.id,world:HSUB,overflow:m.scrollWidth-m.clientWidth,archiveOverflow:document.getElementById('al-list').scrollWidth-document.getElementById('al-list').clientWidth,homeGov:G.gov?.nm,homeParty:G.gov?.p,homeActual:[...document.querySelectorAll("[data-c104-governor]")].map(e=>e.innerText),homeSeats:["SH","SS"].filter(ch=>members(ch).length).map(ch=>[ch,members(ch).filter(m=>m.p==="D").length,members(ch).filter(m=>m.p==="R").length]),renderedSeats:[...document.querySelectorAll("[data-c104-chamber]")].map(e=>[e.dataset.c104Chamber,e.querySelector("[data-c104-seats]").innerText]),sidebar:[...m.querySelectorAll('.cols>div:nth-child(2) h3')].map(e=>e.innerText),page:document.querySelector('.c104-pagination span')?.innerText||null,profile:!!document.querySelector('.drawer'),search:document.querySelector('#al-q')?.value,heading:document.querySelector('#c104-results')?.innerText||null}});
 let initial=await snap(),world=await shot('world'),steps={};
 if(kind==='on'){
  await p.getByRole('button',{name:'Clear filters'}).click();steps.all=await snap();
  await p.getByRole('button',{name:'Next',exact:true}).click();steps.next=await snap();await p.getByRole('button',{name:'Previous',exact:true}).click();steps.prev=await snap();
  await p.getByLabel('Order',{exact:true}).selectOption('old');steps.old=await snap();
  await p.getByLabel('Category',{exact:true}).selectOption('law');steps.law=await snap();await p.getByLabel('Category',{exact:true}).selectOption('state');steps.state=await snap();
  await p.getByLabel('Year',{exact:true}).selectOption('2027');steps.year=await snap();
  await p.getByRole('button',{name:'Clear filters'}).click();await p.getByLabel('State tag',{exact:true}).selectOption('OH');steps.home=await snap();
  await p.getByLabel('State tag',{exact:true}).selectOption('CA');steps.ca=await snap();
  await p.getByRole('button',{name:'Clear filters'}).click();await p.getByLabel('Involving me only').check();steps.player=await snap();
  await p.getByRole('button',{name:'Clear filters'}).click();await p.getByLabel('Search the archive').fill('California');steps.search=await snap();
  await p.getByLabel('Search the archive').fill('ZZZ_NO_REAL_EVENT_987');steps.empty=await snap();
  await p.getByRole('button',{name:'Clear filters'}).click();await p.locator('.c104-breakdown summary').click();steps.breakdown=await p.evaluate(()=>[...document.querySelectorAll('.c104-barline b')].map(e=>Number(e.innerText)));
  const person=p.locator('.c104-event .c104-people button').first();if(await person.count()){await person.click();steps.dossier=await snap();await p.getByRole('button',{name:'Close',exact:true}).click();steps.closed=await snap()}
  await p.getByRole('button',{name:'Your career'}).click();steps.personal=await shot('personal-return');await p.getByRole('button',{name:'The world'}).click();steps.return=await snap();
 }
 const end=await state();rows.push({w,h,kind,start,end,personal,world,initial,steps});console.log(w,kind,start===end,initial.live.length,initial.rendered.length,steps.all?.rendered.length,steps.next?.rendered.length,steps.home?.sidebar,steps.dossier?.profile);await c.close()
}await b.close();fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({rows,errors},null,2));console.log('errors',errors);if(errors.length)process.exitCode=1})().catch(e=>{console.error(e);process.exit(1)});
