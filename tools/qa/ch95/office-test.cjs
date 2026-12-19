'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{pathToFileURL}=require('url');
const [base,candidate,panelFile,out]=process.argv.slice(2),panel=JSON.parse(fs.readFileSync(panelFile));
const hash=v=>crypto.createHash('sha256').update(v).digest('hex'),errors=[],rows=[],actions=[];
fs.mkdirSync(out,{recursive:true});
async function start(b,entry,w,h,seed,on){
 const ctx=await b.newContext({viewport:{width:w,height:h},offline:true}),p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>errors.push(r.url()+':'+r.failure()?.errorText));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(pathToFileURL(path.resolve(entry)).href+(on?panel.query:panel.query.replace('&ch95=1','')));
 await p.evaluate(seed=>{newGame({st:'OH',pt:'D',sd:seed,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()},seed);
 await p.evaluate(()=>document.fonts.ready);return p;
}
const state=async p=>hash(await p.evaluate(()=>JSON.stringify([G,R])));
const inspect=p=>p.evaluate(()=>{const m=document.querySelector('main.view'),bar=document.querySelector('.cmd').getBoundingClientRect().top;const visible=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<bar&&r.width>0};const a=[...m.querySelectorAll('.hp,.pb')].filter(visible).map(e=>({text:e.textContent,cls:e.className,px:parseFloat(getComputedStyle(e).fontSize),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}));return {q:G.n.q,overflow:m.scrollWidth-m.clientWidth,docOverflow:document.documentElement.scrollWidth-innerWidth,controls:[...m.querySelectorAll('button[onclick]')].map(e=>[e.textContent,e.getAttribute('onclick'),e.disabled]),labels:a,tiny:a.filter(x=>x.px<12).length}});
async function help(p){
 const el=p.locator('main.view .hp').first();if(!await el.count())throw Error('missing help control');await el.scrollIntoViewIfNeeded();const prior=await state(p);let text=await el.getAttribute('data-t'),label=await el.getAttribute('aria-label');await el.focus();let t=p.locator('#tip');await t.waitFor({state:'visible'});let actual=await t.textContent(),box=await t.boundingBox(),size=p.viewportSize();await p.keyboard.press('Escape');let hidden=await t.getAttribute('aria-hidden');return {text,label,actual,within:box.x>=0&&box.y>=0&&box.x+box.width<=size.width&&box.y+box.height<=size.height,hidden,officeStillOpen:await p.evaluate(()=>!MN.on&&document.querySelector('main.view')?.dataset.screen==='Office'),stateEqual:prior===await state(p)};
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox']});
for(const [w,h,seed] of [...panel.viewports.map(([w,h])=>[w,h,7]),[1440,900,19],[1440,900,43]]){
 const a=await start(b,base,w,h,seed,false),c=await start(b,candidate,w,h,seed,true),off=await start(b,candidate,w,h,seed,false);
 for(const q of [0,1]){
  if(q)for(const p of [a,c,off])await p.getByRole('button',{name:/Advance a quarter/}).click();
  const x=await inspect(a),y=await inspect(c),z=await inspect(off);const prior=await state(a),next=await state(c),old=await state(off);
  let pair={w,h,seed,q,before:x,after:y,offEqual:JSON.stringify(x)===JSON.stringify(z)&&prior===old,stateEqual:prior===next};
  if(seed===7){for(const [page,name] of [[a,'before'],[c,'after']])await page.screenshot({path:path.join(out,w+'-q'+q+'-'+name+'.png')});}
  let tip=await help(c);pair.help=tip;
  pair.pass=pair.offEqual&&pair.stateEqual&&x.q===q&&y.q===q&&JSON.stringify(x.controls)===JSON.stringify(y.controls)&&y.tiny===0&&y.overflow===0&&y.docOverflow===0&&tip.text&&tip.label==='Help: '+tip.text&&tip.actual===tip.text&&tip.within&&tip.hidden==='true'&&tip.officeStillOpen&&tip.stateEqual;
  rows.push(pair);
 }
 // Real inbox selection and consequence, same action across base, candidate and off mode.
 let count=await a.locator('.dk-q').count();if(count<1)throw Error('inbox unavailable');
 for(const p of [a,c,off])await p.locator('.dk-q').first().click();
 const button=a.locator('.dk-read button[onclick*="inboxAct"]:not([disabled])').first();let handler=await button.getAttribute('onclick');
 const before=await state(a);for(const p of [a,c,off])await p.locator('.dk-read button[onclick*="inboxAct"]:not([disabled])').first().click();
 const aa=await state(a),cc=await state(c),oo=await state(off);actions.push({w,h,seed,handler,changed:before!==aa,exact:aa===cc&&aa===oo,pass:before!==aa&&aa===cc&&aa===oo});
 await Promise.all([a,c,off].map(p=>p.context().close()));
}
await b.close();const result={rows,actions,errors,pass:rows.length===12&&actions.length===6&&rows.every(x=>x.pass)&&actions.every(x=>x.pass)&&!errors.length};fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({pass:result.pass,rows:rows.map(x=>({w:x.w,seed:x.seed,q:x.q,before:x.before.tiny,after:x.after.tiny,pass:x.pass,help:x.help,offEqual:x.offEqual,stateEqual:x.stateEqual})),actions,errors},null,2));if(!result.pass)process.exitCode=1;})().catch(e=>{console.error(e);process.exit(1)});
