'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{pathToFileURL}=require('url');
const [entry,archive,panelFile,out]=process.argv.slice(2),p=JSON.parse(fs.readFileSync(panelFile)),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
if(hash(fs.readFileSync(archive))!==p.base.archiveSha256)throw Error('archive mismatch');
fs.mkdirSync(out,{recursive:true});
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox']});let rows=[],errors=[];
for(const [width,height] of [[1440,900],[1920,1080]]){
 let c=await b.newContext({viewport:{width,height},offline:true}),g=await c.newPage();g.on('pageerror',e=>errors.push(String(e)));g.on('requestfailed',r=>errors.push(r.url()+':'+r.failure()?.errorText));g.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await g.goto(pathToFileURL(path.resolve(entry)).href+p.query);await g.evaluate(()=>{newGame({st:'OH',pt:'D',sd:7,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()});
 for(const q of p.quarters){if(q){await g.locator('nav button.nv').filter({hasText:'Office'}).first().click();await g.getByRole('button',{name:/Advance a quarter/}).click();}
 for(const [route,label] of p.routes){
 await g.locator('nav button.nv').filter({hasText:label}).first().click();await g.evaluate(()=>document.fonts.ready);
 const prior=hash(await g.evaluate(()=>JSON.stringify([G,R])));
 const detail=await g.evaluate(async()=>{let m=document.querySelector('main.view');let host=m.closest('.main');if(!host||getComputedStyle(host).overflowY!=='auto')throw Error('main scroll host missing');let r=host.getBoundingClientRect(),c=document.querySelector('.cmd').getBoundingClientRect().top;
 const max=host.scrollHeight-host.clientHeight,step=Math.max(100,Math.floor((Math.min(c,r.bottom)-Math.max(r.top,0))*.75)),positions=[0];for(let y=step;y<max;y+=step)positions.push(y);if(max>0)positions.push(max);if(positions.length>150)throw Error('unexpected scroll length');
 const seen=new Map(),tiny=new Map(),bad=new Map(),clips=new Map(),fallback=new Map(),controls=new Set();
 const walker=document.createTreeWalker(m,NodeFilter.SHOW_TEXT),nodes=[];for(let n=walker.nextNode();n;n=walker.nextNode())if(n.nodeValue.trim())nodes.push(n);
 const vis=(el,rect)=>{const s=getComputedStyle(el);return s.visibility==='visible'&&s.display!=='none'&&rect.width>0&&rect.height>0&&rect.bottom>Math.max(0,r.top)&&rect.top<Math.min(c,r.bottom)&&rect.right>Math.max(0,r.left)&&rect.left<Math.min(innerWidth,r.right)};
 for(const y of positions){host.scrollTop=y;await new Promise(resolve=>requestAnimationFrame(resolve));if(Math.abs(host.scrollTop-y)>2)throw Error('scroll position not reached');for(const [i,n] of nodes.entries()){
 let e=n.parentElement,range=document.createRange();range.selectNodeContents(n);let rs=[...range.getClientRects()];if(!rs.some(t=>vis(e,t)))continue;
 const t=n.nodeValue.trim(),cls=e.className?.toString()||'',px=parseFloat(getComputedStyle(e).fontSize);seen.set(i,true);if(px>0&&px<12)tiny.set(i,{text:t.slice(0,120),cls,px,scroll:y});if(/\b(?:NaN|undefined|Infinity)\b/.test(t))bad.set(i,{text:t.slice(0,100),scroll:y});
 if(cls==='sr')continue;
 for(let a=e;a&&a!==m;a=a.parentElement){let s=getComputedStyle(a),ar=a.getBoundingClientRect();if((['hidden','clip'].includes(s.overflowX)&&rs.some(x=>x.right>ar.right+2||x.left<ar.left-2))||(['hidden','clip'].includes(s.overflowY)&&rs.some(x=>x.bottom>ar.bottom+2||x.top<ar.top-2))){clips.set(i,{text:t.slice(0,100),cls,scroll:y});break}}
 }
 for(const e of m.querySelectorAll('button,a[href],[role="button"],input,select,textarea'))if(vis(e,e.getBoundingClientRect()))controls.add(e);
 for(const e of m.querySelectorAll('.pf-fallback,.pid-gap'))if(vis(e,e.getBoundingClientRect()))fallback.set(e,e.getAttribute('class'));
 }
 host.scrollTop=0;return {actualRoute:m.dataset.screen,actualQ:G.n.q,positions:positions.length,maxScroll:max,visibleTextNodes:seen.size,controls:controls.size,tiny:[...tiny.values()],invalid:[...bad.values()],clipped:[...clips.values()],fallback:fallback.size};
 });
 let after=hash(await g.evaluate(()=>JSON.stringify([G,R])));let row={width,height,q,route,...detail,stateEqual:prior===after};rows.push(row);console.log(width,q,route,detail.positions,detail.tiny.length,detail.clipped.length,detail.invalid.length,row.stateEqual);
 if(detail.tiny.length||detail.clipped.length||detail.invalid.length){await g.locator('main.view').evaluate((m,y)=>m.closest('.main').scrollTop=y,detail.tiny[0]?.scroll??detail.clipped[0]?.scroll??detail.invalid[0]?.scroll??0);await g.screenshot({path:path.join(out,width+'-q'+q+'-'+route+'.png')});}
 }
 }
 await c.close();
}
await b.close();let pass=rows.length===60&&rows.every(r=>r.actualRoute===r.route&&r.actualQ===r.q&&r.stateEqual)&&!errors.length;fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({panel:p.version,archiveSha256:p.base.archiveSha256,rows,errors,pass},null,2));if(!pass)process.exitCode=1;})().catch(e=>{console.error(e);process.exit(1)});
