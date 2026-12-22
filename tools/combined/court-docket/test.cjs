const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{const root=path.resolve(process.argv[2]),modified=process.argv[3]==='patched',out=process.argv[4]||'work';const runtime=require(root+'/tools/runtime-profile/launch.cjs').start(root,{testPort:47726,desktop:true});await runtime.listen();const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(runtime.url);await page.waitForFunction(()=>typeof newGame==='function');
 await page.evaluate(()=>{newGame({st:'AL',pt:'D',nm:'Court QA',sd:45123,se:'safe'});G.intro=0;MN.on=0;tab='Courts';CTV='S';window.testCase=ctOpen({lv:'S',src:'law',t:'Public school funding review',sp:0,claim:'fed',P:[{t:'x',d:0}]});CTC=testCase.id;render()});
 await page.waitForTimeout(300);
 const info=await page.evaluate(()=>({tab:document.querySelector('.view')?.dataset.screen,office:exLv(),case:testCase.id,opts:G.inbox.filter(i=>i.sub==='ctarg').map(i=>({id:i.id,l:i.opts[0].l})),full:document.querySelector('.court-decisions')?.innerText}));
 console.log('start',JSON.stringify(info));assert.equal(info.office,null);
 const choice=page.locator('.court-decisions button').filter({hasText:'The plain text'}).first();console.log('choices',await choice.count());await choice.click();const result=await page.evaluate(()=>({arg:testCase.arg,it:G.inbox.find(i=>i.sub==='ctarg').res,cap:G.cap}));console.log('manual',result);
 if(modified)assert.equal(result.arg,'text');else assert.equal(result.arg,null);
 const record=await page.evaluate(()=>{const c=testCase; c.st='appeal';c.due=G.n.q+2;ctDefence(c,1);const prompt=G.inbox.filter(i=>i.sub==='ctarg'&&i.st==='open').at(-1);G.n.q=c.due;c.sal=1;ctAdv(c);const next=G.inbox.filter(i=>i.sub==='ctarg'&&i.st==='open');return{stage:c.st,old:prompt.st,oldRes:prompt.res,next:next.map(i=>({key:i.key,stage:i.stage,due:i.due})),q:G.n.q,due:c.due}});
 console.log('appeal',record);if(modified){assert.equal(record.old,'expired');assert.equal(record.stage,'sc');assert.equal(record.next.length,1);assert.equal(record.next[0].stage,'sc');assert.equal(record.next[0].due,record.due)}
 await page.evaluate(()=>{const c=testCase;c.st='closed';c.res='struck';c.end=G.n.q;c.inv=[0];c.hist=[{tier:0,k:'Preliminary injunction',inv:[0],vt:[{d:c.provs[0].desc,y:1,n:0}]},{tier:0,k:'Trial ruling',inv:[0],vt:[{d:c.provs[0].desc,y:1,n:0}]}];CTC=c.id;render()});
 const early=await page.locator('.judicial-case').first().innerText();console.log('early',early);if(modified){assert.equal((early.match(/Not reached/g)||[]).length,2);assert.match(early,/Suspended pending trial/)}
 await page.locator('.judicial-case').first().scrollIntoViewIfNeeded();await page.locator('.judicial-case').first().screenshot({path:out+'/'+process.argv[3]+'-early.png'});
 await page.evaluate(()=>{const c=testCase;c.hist.push({tier:1,k:'Appeals ruling',inv:[0],vt:[{d:c.provs[0].desc,y:2,n:1}]},{tier:2,k:'Supreme Court ruling',inv:[0],vt:[{d:c.provs[0].desc,y:4,n:4}]});render()});
 const tie=await page.locator('.judicial-case').first().innerText();console.log('tie',tie);if(modified){assert.match(tie,/Tie · prior ruling stands · Struck/);assert.match(tie,/4 to strike · 4 to uphold/)}
 await page.locator('.judicial-case').first().screenshot({path:out+'/'+process.argv[3]+'-tie.png'});
 if(modified){for(const width of [1280,1600,1920]){await page.setViewportSize({width,height:900});const fit=await page.locator('.judicial-case').first().evaluate(e=>({width:e.clientWidth,scroll:e.scrollWidth,steps:e.querySelectorAll('.court-step').length}));console.log('fit',width,fit);assert.ok(fit.scroll<=fit.width+1);assert.equal(fit.steps,4)}
 const rest=await page.evaluate(()=>{const c=testCase;c.res='moot';render();const text=document.querySelector('.judicial-case').innerText;const raw=saveText();const ok=loadText(raw);return{text,ok,case:G.ct.cs.find(x=>x.id===c.id)?.res}});assert.match(rest.text,/no final merits ruling/);assert.equal(rest.ok,true);assert.equal(rest.case,'moot');}
 assert.deepEqual(errors,[]);console.log('PASS',process.argv[3]);
}finally{await browser.close();runtime.server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
