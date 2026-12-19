'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto');
const [base,build,panelFile,out]=process.argv.slice(2),panel=JSON.parse(fs.readFileSync(panelFile)),errors=[],cases=[];
fs.mkdirSync(out,{recursive:true});const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
async function open(b,file,w,h,seed,start,on){let c=await b.newContext({viewport:{width:w,height:h},offline:true}),p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>errors.push(r.url()+':'+r.failure()?.errorText));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.goto(pathToFileURL(path.resolve(file)).href+(on?panel.query:panel.query.replace('&ch97=1','')));await p.evaluate(({seed,start})=>{newGame({st:'OH',pt:'D',sd:seed,ix:-40,se:'comp',nm:'Dana Whitfield',start,pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Draft';render()},{seed,start});await p.evaluate(()=>document.fonts.ready);return p}
const state=p=>p.evaluate(()=>JSON.stringify([G,R]));
const snap=p=>p.evaluate(()=>({html:document.querySelector('main.view').innerHTML,state:JSON.stringify([G,R]),controls:[...document.querySelectorAll('.draft-editor button,.draft-editor select')].map(e=>[e.tagName,e.textContent.trim(),e.getAttribute('onclick'),e.disabled]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))}));
async function layout(p){return p.evaluate(()=>{let top=document.querySelector('.main').getBoundingClientRect().top,bottom=document.querySelector('.cmd').getBoundingClientRect().top;let rect=e=>{let r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {y:r.y,h:r.height,w:r.width,visible:r.top>=top&&r.bottom<=bottom&&r.left>=0&&r.right<=innerWidth&&e.contains(hit)}};let b=document.querySelector('[onclick="an()"]'),t=document.querySelector('#tx'),s=document.querySelector('#dst');return {analyze:rect(b),status:rect(s),textarea:rect(t),bottom,overflow:document.querySelector('.main').scrollWidth-document.querySelector('.main').clientWidth,docOverflow:document.documentElement.scrollWidth-innerWidth,analyzeCount:document.querySelectorAll('[onclick="an()"]').length,statusCount:document.querySelectorAll('#dst').length}})}
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox']});
for(const [w,h,seed,start] of [...panel.viewports.map(([w,h])=>[w,h,7,'office']),[1440,900,19,'office'],[1280,720,43,'citizen']]){
 const a=await open(b,base,w,h,seed,start,false),c=await open(b,build,w,h,seed,start,true),off=await open(b,build,w,h,seed,start,false),pages=[a,c,off];
 const x=await snap(a),y=await snap(c),z=await snap(off),before=await layout(a),after=await layout(c);
 const result={w,h,seed,start,before,after,legacyExact:JSON.stringify(x)===JSON.stringify(z),initialStateExact:x.state===y.state,controlsExact:JSON.stringify(x.controls)===JSON.stringify(y.controls)};
 await a.screenshot({path:path.join(out,w+'-'+seed+'-before.png')});await c.screenshot({path:path.join(out,w+'-'+seed+'-after.png')});
 const title='Education QA Act',txt='Spend $50 million on education.';
 for(let p of pages){await p.locator('#ttl').fill(title);await p.locator('#tx').fill(txt);await p.getByRole('button',{name:'Save draft',exact:true}).click();await p.getByRole('button',{name:'New draft',exact:true}).click();await p.getByRole('button',{name:'Open',exact:true}).first().click()}
 result.savedDraft=await Promise.all(pages.map(async p=>(await p.locator('#ttl').inputValue())===title&&(await p.locator('#tx').inputValue())===txt));
 const beforeState=await Promise.all(pages.map(state));for(let p of pages)await p.getByRole('button',{name:'Analyze bill',exact:true}).click();
 const afterState=await Promise.all(pages.map(state));result.analysisPure=beforeState.every((v,i)=>v===afterState[i])&&new Set(afterState).size===1;
 result.analysisExact=new Set(await Promise.all(pages.map(p=>p.evaluate(()=>JSON.stringify(DR))))).size===1;
 if(start==='office'){
  result.reviewEnabled=await Promise.all(pages.map(p=>p.locator('#dbtn').isEnabled()));
  for(let p of pages)await p.locator('#tx').fill(txt+' Raise the income tax by 0.1 points.');
  result.staleBlocked=await Promise.all(pages.map(async p=>await p.locator('#dbtn').isDisabled()&&!(await p.evaluate(()=>dfFresh()))));
  for(let p of pages){await p.locator('#tx').fill(txt+' Invent a purple unicorn agency on Mars.');await p.getByRole('button',{name:'Analyze bill',exact:true}).click();}
  result.rejectedBlocked=await Promise.all(pages.map(async p=>await p.locator('#dbtn').isDisabled()&&await p.evaluate(()=>DR.bad.length>0)));
  for(let p of pages){await p.locator('#tx').fill(txt);await p.getByRole('button',{name:'Analyze bill',exact:true}).click();}
  const r0=await Promise.all(pages.map(state));
  for(let p of pages)await p.getByRole('button',{name:'Review for introduction',exact:true}).click();
  const r1=await Promise.all(pages.map(state));result.reviewPure=r0.every((v,i)=>v===r1[i])&&new Set(r1).size===1;
  const bills=await a.evaluate(()=>G.bills.length);
  for(let p of pages)await p.getByRole('button',{name:'File this bill',exact:true}).click();
  result.filed=await Promise.all(pages.map(p=>p.evaluate(({n,title})=>({newBill:G.bills.length===n+1,correct:G.bills.some(b=>b.t===title)}),{n:bills,title})));
  result.fileExact=new Set(await Promise.all(pages.map(state))).size===1;
 }else {result.practiceBlocked=await Promise.all(pages.map(async p=>!(await p.locator('#dbtn').count())&&!(await p.getByRole('button',{name:'File this bill'}).count())&&await p.evaluate(()=>!introOpts().length)));}
 result.pass=after.analyze.visible&&after.status.visible&&after.overflow===0&&after.docOverflow===0&&after.analyzeCount===1&&after.statusCount===1&&result.legacyExact&&result.initialStateExact&&result.controlsExact&&result.savedDraft.every(Boolean)&&result.analysisPure&&result.analysisExact&&(start==='office'?result.reviewEnabled.every(Boolean)&&result.staleBlocked.every(Boolean)&&result.rejectedBlocked.every(Boolean)&&result.reviewPure&&result.filed.every(v=>v.newBill&&v.correct)&&result.fileExact:result.practiceBlocked.every(Boolean));cases.push(result);console.log(w,seed,start,result.pass,before.analyze,after.analyze);await Promise.all(pages.map(p=>p.context().close()));
}
await b.close();let r={cases,errors,pass:cases.length===6&&cases.every(c=>c.pass)&&!errors.length};fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(r,null,2));console.log(JSON.stringify(r,null,2));if(!r.pass)process.exitCode=1;})().catch(e=>{console.error(e);process.exit(1)});
