"use strict";
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const {measure}=require('../ch99/ax-names.cjs');
const [entry,archive,panelPath,out]=process.argv.slice(2);const panel=JSON.parse(fs.readFileSync(panelPath)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
if(sha(fs.readFileSync(archive))!==panel.base.archiveSha256)throw Error('wrong archive');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'shots'),{recursive:true});
const root=path.resolve(path.dirname(entry),'..'),lab=require(path.join(root,'START-REPUBLIC.cjs')).start(root,{testPort:47725}),url=lab.url, results=[], errors=[],cover=[],actions=[];
(async()=>{await lab.listen();if(new URL(url).search!==panel.query)throw Error('launcher query mismatch');const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
for(const [w,h] of panel.viewports){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:panel.dpr,offline:false}),p=await c.newPage(),cdp=await c.newCDPSession(p);
await c.route('**/*',r=>r.request().url().startsWith(new URL(url).origin+'/')?r.continue():r.abort());
p.on('pageerror',e=>errors.push({w,type:'pageerror',message:String(e)}));p.on('requestfailed',r=>errors.push({w,type:'requestfailed',message:r.url()+': '+r.failure()?.errorText}));p.on('console',m=>{if(m.type()==='error')errors.push({w,type:'console',message:m.text()})});
await p.coverage.startJSCoverage({resetOnNavigation:false,reportAnonymousScripts:false});
await p.goto(url);await p.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);await p.evaluate(()=>{newGame({st:'OH',pt:'D',sd:7,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()});await p.evaluate(()=>document.fonts.ready);
for(const q of panel.quarters){if(q===1){await p.locator('nav button.nv').filter({hasText:'Office'}).first().click();await p.getByRole('button',{name:/Advance a quarter/}).click();await p.waitForTimeout(400);actions.push({w,action:'advance quarter',actual:await p.evaluate(()=>G.n.q)});}
for(const [route,label] of panel.routes){
 const key=w+'-q'+q+'-'+route,rec={w,h,q,route,label};
 try{await p.locator('nav button.nv').filter({hasText:label}).first().click({timeout:7000});await p.waitForTimeout(220);await p.evaluate(()=>document.fonts.ready);
 const detail=await p.evaluate(()=>{const m=document.querySelector('main.view'),bar=document.querySelector('.cmd')?.getBoundingClientRect().top??innerHeight;const mRect=m.getBoundingClientRect();const visible=e=>{if(!e||!e.getClientRects().length)return false;const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility==='visible'&&r.bottom>0&&r.top<bar&&r.right>0&&r.left<innerWidth};const examples={tiny:[],clipped:[],unnamed:[],duplicateIds:[],invalidNumeric:[],broken:[],fallback:[]};let tiny=0,clipped=0,unnamed=0,invalidNumeric=0;const seen=new Map();
 const walker=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);for(let n=walker.nextNode();n;n=walker.nextNode()){const t=n.nodeValue.trim(),e=n.parentElement;if(!t||!visible(e))continue;const s=getComputedStyle(e),size=parseFloat(s.fontSize);if(size>0&&size<12){tiny++;if(examples.tiny.length<12)examples.tiny.push({text:t.slice(0,90),px:size,cls:e.className?.toString()})}
 if(/\b(?:NaN|undefined|Infinity)\b/.test(t)){invalidNumeric++;if(examples.invalidNumeric.length<8)examples.invalidNumeric.push(t.slice(0,120))}
 if(size<=0)continue;const r=document.createRange();r.selectNodeContents(n);const rects=[...r.getClientRects()];let clip=false;for(let a=e;a&&a!==m;a=a.parentElement){const as=getComputedStyle(a),ar=a.getBoundingClientRect();if(['hidden','clip'].includes(as.overflowX)&&rects.some(x=>x.right>ar.right+2||x.left<ar.left-2)){clip=true;break}if(['hidden','clip'].includes(as.overflowY)&&rects.some(x=>x.bottom>ar.bottom+2||x.top<ar.top-2)){clip=true;break}}if(clip){clipped++;if(examples.clipped.length<12)examples.clipped.push({text:t.slice(0,100),cls:e.className?.toString()})}
 }
 for(const e of m.querySelectorAll('button,a[href],[role="button"],input,select,textarea'))if(visible(e)){const name=e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.innerText||e.getAttribute('title')||e.getAttribute('placeholder')||e.labels?.[0]?.innerText;if(!name?.trim()){unnamed++;if(examples.unnamed.length<10)examples.unnamed.push({tag:e.tagName,cls:e.className?.toString(),html:e.outerHTML.slice(0,180)})}}
 for(const e of document.querySelectorAll('[id]'))if(visible(e))seen.set(e.id,(seen.get(e.id)||0)+1);examples.duplicateIds=[...seen].filter(x=>x[1]>1);
 for(const im of m.querySelectorAll('img'))if(visible(im)&&im.complete&&!im.naturalWidth)examples.broken.push(im.getAttribute('src'));
 examples.fallback=[...m.querySelectorAll('.pf-fallback,.pid-gap')].filter(visible).slice(0,15).map(e=>e.closest('.r80-row')?.innerText?.slice(0,100)||e.getAttribute('aria-label')||e.getAttribute('class'));
 const row=[...m.querySelectorAll('.r80-row')];const pop=[...document.querySelectorAll('.toast,.dk-switch')].filter(visible).map(e=>{const r=e.getBoundingClientRect();return {cls:e.className,rect:[r.x,r.y,r.width,r.height]}});const topActions=[...m.querySelectorAll('button')].filter(visible).length;
 return {actualRoute:m.dataset.screen,actualQ:G.n.q,mainOverflow:m.scrollWidth-m.clientWidth,docOverflow:document.documentElement.scrollWidth-innerWidth,tiny,clipped,unnamed,invalidNumeric,visibleButtons:topActions,roster:row.length,painted:row.filter(e=>e.querySelector('[data-r80-face="painted"] img')).length,examples,pop};
 });
 const ax=await measure(p,cdp);if(ax.geometricLegacyUnnamed!==detail.unnamed)throw Error('legacy detector inventory drift');
 detail.geometricLegacyUnnamed=detail.unnamed;detail.legacyUnnamed=ax.legacyUnnamed;detail.unnamed=ax.unnamed;detail.examples.unnamed=ax.findings.filter(f=>f.status==='unnamed').slice(0,10);
 detail.ax=ax;
 const shot=path.join(out,'shots',key+'.png');await p.screenshot({path:shot,animations:'disabled'});Object.assign(rec,detail,{shot:path.basename(shot),shotSha256:sha(fs.readFileSync(shot)),passRoute:detail.actualRoute===route&&detail.actualQ===q});
 }catch(e){rec.error=String(e);rec.passRoute=false;}results.push(rec);console.log(key,rec.passRoute,rec.tiny,rec.clipped,rec.unnamed);
}
}
const cv=await p.coverage.stopJSCoverage();cover.push(...cv.map(x=>({...x,source:undefined,w})));await c.close();
}
const receipt={panel,entrySha256:sha(fs.readFileSync(entry)),browser:b.version(),node:process.version,results,actions,errors};await b.close();await new Promise(r=>lab.server.close(r));fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2));fs.writeFileSync(path.join(out,'coverage.json'),JSON.stringify(cover));console.log('DONE',results.length,errors.length);})().catch(e=>{console.error(e);process.exit(1)});
