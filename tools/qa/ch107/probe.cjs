const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto'),panel=require('../ch106/panel.json'),assert=require('assert/strict');
const [base,next,out]=process.argv.slice(2),H=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[],errors=[];
fs.mkdirSync(out,{recursive:true});
const cfgs=[{st:'OH',pt:'D',sd:7,start:'office',w:1280,h:720},{st:'TX',pt:'R',sd:19,start:'office',w:1440,h:900},{st:'NE',pt:'R',sd:43,start:'citizen',w:1920,h:1080},{st:'CA',pt:'D',sd:17,start:'organizer',aff:'I',w:2560,h:1600}];
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
for(const cfg of cfgs)for(const [kind,entry,flag] of [['base',base,''],['off',next,''],['on',next,'&ch107=1']]){
 const ctx=await b.newContext({viewport:{width:cfg.w,height:cfg.h},offline:true}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>errors.push(r.url()));
 await p.goto(pathToFileURL(path.resolve(entry)).href+panel.query+flag);await p.evaluate(c=>{newGame({...c,ix:-40,se:'comp',nm:'Dana Whitfield',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()},cfg);
 const hash=async()=>H(await p.evaluate(()=>JSON.stringify([G,R])));
 const q=[];
 for(let i=0;i<6;i++){await p.getByRole('button',{name:/Advance a quarter/}).click();const d=p.locator('.night[role=dialog]');if(await d.count()){const skip=d.getByRole('button',{name:'Skip to results'});if(await skip.count())await skip.click();await d.getByRole('button',{name:'Continue',exact:true}).click()}q.push(await hash())}
 let before=await hash(),shots={};
 const shot=async n=>{await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector('main.view').scrollTop=0});await p.waitForTimeout(70);let f=path.join(out,cfg.st+'-'+kind+'-'+n+'.png');await p.screenshot({path:f,animations:'disabled',caret:'hide'});shots[n]=H(fs.readFileSync(f))};
 await p.locator('nav button.nv').filter({hasText:'Energy'}).first().click();await shot('grid');
 const projects=await p.evaluate(()=>({data:G.S[G.home].en.pj,display:document.querySelector('.c107-pipe')?.innerText||null,old:[...document.querySelectorAll('.nv-pipe title')].map(e=>e.textContent)}));
 await p.getByRole('button',{name:'The nation',exact:true}).click();
 await shot('home');
 const results=[];
 const read=async()=>p.evaluate(()=>{const s=G.S[ENSEL||G.home],h=G.S[G.home],m=document.querySelector('main.view'),r=document.querySelector('.c107-record'),t=document.querySelector('.c107-table');
 const raw=x=>({price:x.en.p,rm:x.en.rm*100,clean:['win','sol','hyd','nuc'].reduce((a,k)=>a+x.en.g[k],0),coal:x.en.g.coal,total:Object.values(x.en.g).reduce((a,b)=>a+b,0),co2:x.en.co2/x.pop,outages:x.en.H});
 return{sel:s.id,home:h.id,metric:ENMET,active:document.activeElement?.id||document.activeElement?.dataset.id||document.activeElement?.dataset.en107Metric||document.activeElement?.tagName,options:document.querySelector('#en107-state')?.options.length||0,legend:document.querySelector('.c107-legend')?.innerText||[...m.querySelectorAll('p')].find(e=>e.textContent.includes('Lightest'))?.innerText,rows:[...t?.querySelectorAll('tbody tr')||[]].map(e=>[e.dataset.en107Key,...[...e.querySelectorAll('td')].map(x=>x.textContent)]),selected:document.querySelector('.usmap path[aria-pressed=true]')?.dataset.id,raw:[raw(s),raw(h)],overflow:m.scrollWidth-m.clientWidth,tableOverflow:t?Math.max(0,t.getBoundingClientRect().right-r.getBoundingClientRect().right):0}});
 let target=cfg.st==='TX'?'OH':'TX';let map=p.locator('.usmap path[data-id="'+target+'"]');await map.focus();await map.press('Enter');results.push(await read());await shot('target');
 if(kind==='on'){
  for(const metric of ['clean','coal','price','rm','co2']){await p.locator('[data-en107-metric="'+metric+'"]').click();results.push(await read())}
  for(const id of ['RI','AK','HI','CA',cfg.st]){await p.locator('#en107-state').selectOption(id);results.push(await read())}
  await p.locator('.usmap path[data-id="NY"]').click();results.push(await read());await shot('detail');
 }
 let after=await hash();rows.push({cfg,kind,q,before,after,projects,results,shots});assert.equal(before,after,'browsing mutated state');console.log(cfg.st,kind,results[0].active,results[0].options,projects.data.length);await ctx.close();
}
await b.close();fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({rows,errors},null,2));assert.equal(errors.length,0);
})().catch(e=>{console.error(e);process.exit(1)})
