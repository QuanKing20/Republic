const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto'),panel=require('../ch107/panel.json'),assert=require('assert/strict');
const [base,next,out]=process.argv.slice(2),H=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[],errors=[];
fs.mkdirSync(out,{recursive:true});
const cfgs=[{st:'OH',pt:'D',sd:7,start:'office',w:1280,h:720},{st:'TX',pt:'R',sd:19,start:'office',w:1440,h:900},{st:'NE',pt:'R',sd:43,start:'citizen',w:1920,h:1080},{st:'CA',pt:'D',sd:17,start:'organizer',aff:'I',w:2560,h:1600}];
(async()=>{const old=require(path.resolve(base,'START-TECH.cjs')).start(path.resolve(base)),lab=require(path.resolve(next,'START-REPUBLIC.cjs')).start(path.resolve(next));await old.listen();await lab.listen();try{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
for(const cfg of cfgs)for(const [kind,entry,flag] of [['base',old.url,''],['off',lab.url.replace('&ch109=1',''),''],['on',lab.url,'']]){
 const ctx=await b.newContext({viewport:{width:cfg.w,height:cfg.h},offline:false}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>errors.push(r.url()));
 await ctx.route('**/*',r=>r.request().url().startsWith(new URL(entry).origin+'/')?r.continue():r.abort());await p.goto(entry);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);await p.evaluate(c=>{newGame({...c,ix:-40,se:'comp',nm:'Dana Whitfield',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()},cfg);
 const hash=async()=>H(await p.evaluate(()=>JSON.stringify([G,R])));
 const q=[];
 for(let i=0;i<6;i++){await p.getByRole('button',{name:/Advance a quarter/}).click();const d=p.locator('.night[role=dialog]');if(await d.count()){const skip=d.getByRole('button',{name:'Skip to results'});if(await skip.count())await skip.click();await d.getByRole('button',{name:'Continue',exact:true}).click()}await p.waitForFunction(()=>!SB.pending&&!SB.busy&&!SB.errors.A);q.push(await hash())}
 let before=await hash(),shots={};
 const shot=async n=>{await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector('main.view').scrollTop=0});await p.waitForTimeout(70);let f=path.join(out,cfg.st+'-'+kind+'-'+n+'.png');await p.screenshot({path:f,animations:'disabled',caret:'hide'});shots[n]=H(fs.readFileSync(f))};
 await p.locator('nav button.nv').filter({hasText:'Justice'}).first().click();await shot('home');
 const activity=await p.evaluate(()=>({text:document.querySelector('.j109-activity')?.innerText||null,vals:[...document.querySelectorAll('.j109-activity dd')].map(x=>x.innerText),raw:(()=>{const s=G.S[G.home],J=s.jx;return [jsum(J.O)*s.pop*10,jsum(J.A),J.prA,J.cvA,J.adm,J.rel]})()}));
 await p.getByRole('button',{name:'Compare states',exact:true}).click();await shot('compare');
 const results=[];
 const read=async()=>p.evaluate(()=>{const m=document.querySelector('main.view'),t=document.querySelector('.j109-table'),pair=document.querySelector('.j109-pair');const raw=Object.values(G.S).filter(s=>s.jx).map(s=>{const J=s.jx;return{id:s.id,v:J.O.v,dv:(J.O.v/J.V0-1)*100,im:Object.values(J.inm).reduce((a,b)=>a+b,0)/(s.pop*10),oc:Object.values(J.inm).reduce((a,b)=>a+b,0)/J.cap*100,rr:J.rr*100,po:J.po}});return{sel:document.querySelector('#j109-state')?.value,sort:document.querySelector('#j109-sort')?.value,active:document.activeElement?.id,options:document.querySelector('#j109-state')?.options.length,home:G.home,raw,rows:[...t?.querySelectorAll('tbody tr')||[]].map(e=>[e.dataset.j109Key,...[...e.querySelectorAll('td')].map(x=>x.textContent)]),rank:[...document.querySelectorAll('.j109-list li')].map(x=>[x.dataset.j109Id,x.querySelector('b').textContent]),selected:document.querySelector('.j109-list button[aria-pressed=true]')?.id,overflow:m.scrollWidth-m.clientWidth,tableOverflow:t?Math.max(0,t.getBoundingClientRect().right-pair.getBoundingClientRect().right):0}});
 if(kind==='on'){
 for(const k of ['dv','im','oc','rr','po','v']){await p.locator('#j109-sort').selectOption(k);results.push(await read())}
 for(const id of ['RI','AK','HI','CA',cfg.st]){await p.locator('#j109-state').selectOption(id);results.push(await read())}
 await p.locator('#j109-NY').focus();await p.locator('#j109-NY').press('Enter');results.push(await read());await shot('selected');
 }
 let after=await hash();await p.reload();await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);await p.getByRole('button',{name:/^Continue/}).first().click();await p.waitForFunction(()=>!SB.pending&&!SB.busy);const restored=await hash();assert.equal(restored,before,'actual Continue');rows.push({cfg,kind,q,before,after,restored,activity,results,shots});assert.equal(before,after,'browsing mutated state');console.log(cfg.st,kind,results.length,activity.vals.length);await ctx.close();
}
await b.close();fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({rows,errors},null,2));assert.equal(errors.length,0);}finally{await new Promise(r=>old.server.close(r));await new Promise(r=>lab.server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)})
