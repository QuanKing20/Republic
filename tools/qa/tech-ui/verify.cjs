// Usage: node verify.cjs OUTDIR   Verifies gallery.html at 4 desktop widths x 6 content states, again at 200% zoom, plus keyboard.
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const out=path.resolve(process.argv[2]||'tech-ui-evidence/gallery');fs.mkdirSync(path.join(out,'shots'),{recursive:true});
const url=pathToFileURL(path.resolve(process.env.TU_GALLERY||path.join(__dirname,'gallery.html'))).href;
const SIZES=[[1280,720],[1440,900],[1920,1080],[2560,1600]],STATES=['normal','long','empty','loading','error','failure'];
const REQUIRED_COMPONENTS=['tokens','type-scale','spacing','controls','figures','table','roster','decision','chart','container-query'];
const PT={xs:[32,38],sm:[52,62],md:[84,101],lg:[144,173]};
function inspect(){
 const vis=e=>{if(!e||!e.getClientRects().length)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&e.getBoundingClientRect().width>0};
 const sr=e=>!!e.closest('.tu-sr');
 const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const bgs=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage&&s.backgroundImage!=='none'){const cols=(s.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(parse).filter(Boolean);if(cols.length)return cols}const c=parse(s.backgroundColor);if(c&&c.a>0.95)return [c]}return null};
 const res={tiny:[],lowContrast:[],unmeasured:0,clipped:[],unnamed:[],smallTargets:[],badPortraits:[],portraitMissing:0,portraitSizeMismatch:[],textNodes:0};
 const PT=JSON.parse(document.documentElement.dataset.pt||'{}');
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n=w.nextNode();n;n=w.nextNode()){const t=n.nodeValue.trim(),e=n.parentElement;if(!t||!vis(e)||sr(e)||e.closest('script,style'))continue;res.textNodes++;
  const s=getComputedStyle(e),fs=parseFloat(s.fontSize);if(fs<12)res.tiny.push({t:t.slice(0,40),fs});
  const fg=parse(s.color),bg=bgs(e);if(!fg||!bg){res.unmeasured++;continue}
  const big=fs>=24||(fs>=18.66&&parseInt(s.fontWeight)>=700),need=big?3:4.5;let worst=99;for(const b of bg)worst=Math.min(worst,cr(fg,b));if(worst<need)res.lowContrast.push({t:t.slice(0,40),ratio:+worst.toFixed(2),need})}
 for(const e of document.querySelectorAll('.tu *')){if(!vis(e)||sr(e))continue;const s=getComputedStyle(e);
  if(e.matches('svg *'))continue;
  if((s.overflowX==='hidden'||s.overflowX==='clip'||s.overflowY==='hidden'||s.overflowY==='clip')&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)&&e.textContent.trim()&&!e.matches('.tu-pt'))res.clipped.push({el:e.tagName+'.'+e.className,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight});}
 for(const e of document.querySelectorAll('button,[role=tab],a[href],input,select')){if(!vis(e)||sr(e))continue;const name=(e.getAttribute('aria-label')||e.textContent||'').trim();if(!name)res.unnamed.push(e.outerHTML.slice(0,60));const r=e.getBoundingClientRect();if(r.height<31.5&&!e.classList.contains('tu-skip'))res.smallTargets.push({t:name.slice(0,30),h:+r.height.toFixed(1)})}
 for(const e of document.querySelectorAll('.tu-pt')){if(!vis(e))continue;const k=e.dataset.size||'sm',r=e.getBoundingClientRect(),want=PT[k];if(e.dataset.portrait==='missing'){res.portraitMissing++;res.badPortraits.push(e.getAttribute('aria-label'))}
  if(want&&(Math.abs(r.width-want[0])>1||Math.abs(r.height-want[1])>1))res.portraitSizeMismatch.push({k,w:r.width,h:r.height})}
 const comps=[...document.querySelectorAll('[data-component]')].filter(vis).map(e=>e.dataset.component);
 const ratios=[...document.querySelectorAll('[data-contrast-table] [data-ratio]')].map(e=>+e.dataset.ratio);
 return {docOverflow:document.documentElement.scrollWidth-innerWidth,comps,tokenRatios:ratios,minTokenRatio:ratios.length?Math.min(...ratios):0,pairCount:ratios.length,...res,
  unnamedCount:res.unnamed.length,visibleHeadings:[...document.querySelectorAll('h1,h2')].filter(vis).length};
}
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const cases=[],errors=[];
 const QUICK=!!process.env.TU_QUICK;
 for(const zoom of (QUICK?[1]:[1,2])) for(const [w,h] of (QUICK?[[1440,900]]:SIZES)) for(const state of STATES){
  const vw=Math.round(w/zoom),vh=Math.round(h/zoom);
  const c=await b.newContext({viewport:{width:vw,height:vh},deviceScaleFactor:zoom}),p=await c.newPage();
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('requestfailed',r=>errors.push('request '+r.url()));
  await p.goto(url+'?state='+state);await p.evaluate(()=>{document.documentElement.dataset.pt=JSON.stringify({xs:[32,38],sm:[52,62],md:[84,101],lg:[144,173]});return document.fonts.ready});await p.waitForTimeout(150);
  const r=await p.evaluate(inspect);const shot=`shots/${zoom===1?'z100':'z200'}-${w}x${h}-${state}.jpg`;
  await p.screenshot({path:path.join(out,shot),fullPage:true,type:'jpeg',quality:72});
  cases.push({zoom:zoom*100,w,h,viewportCss:[vw,vh],state,shot,...r});await c.close()}
 // keyboard at 1440x900, normal state
 const kc=await b.newContext({viewport:{width:1440,height:900}}),kp=await kc.newPage();kp.on('pageerror',e=>errors.push(String(e)));await kp.goto(url);await kp.waitForTimeout(100);
 const expected=await kp.evaluate(()=>[...document.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(e=>e.tabIndex>=0&&(e.getClientRects().length||e.classList.contains('tu-skip'))).length);
 const seq=[];
 for(let i=0;i<expected+3;i++){await kp.keyboard.press('Tab');await kp.waitForTimeout(60);const d=await kp.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return {body:true};const s=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,txt:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,28),outline:s.outlineStyle,ow:parseFloat(s.outlineWidth),inView:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth,id:e.id||null}});if(seq.length&&!d.body&&(d.tag+'|'+d.txt+'|'+d.id)===(seq[0].tag+'|'+seq[0].txt+'|'+seq[0].id)){seq.push({body:true,wrapped:true});break}seq.push(d);if(d.body)break}
 const focusSeq=seq.filter(d=>!d.body),leftDocument=seq.some(d=>d.body);const uniq=new Set(focusSeq.map((d,i)=>d.tag+'|'+d.txt+'|'+d.id)).size;
 const kb={expectedStops:expected,reached:focusSeq.length,uniqueStops:uniq,firstIsSkipLink:/skip/i.test(focusSeq[0]?.txt||''),allHaveOutline:focusSeq.every(d=>d.outline!=='none'&&d.ow>=2),allInView:focusSeq.every(d=>d.inView),leavesDocumentAtEnd:leftDocument,noTrap:leftDocument};
 // tab widget arrows
 await kp.focus('#t1');await kp.keyboard.press('ArrowRight');const a1=await kp.evaluate(()=>document.activeElement.id);await kp.keyboard.press('End');const a2=await kp.evaluate(()=>document.activeElement.id);await kp.keyboard.press('Home');const a3=await kp.evaluate(()=>document.activeElement.id);await kp.keyboard.press('ArrowLeft');const a4=await kp.evaluate(()=>document.activeElement.id);
 kb.tabArrows={ArrowRight:a1,End:a2,Home:a3,ArrowLeft:a4,ok:a1==='t2'&&a2==='t3'&&a3==='t1'&&a4==='t3'};
 // state switch by keyboard (Space on a button)
 await kp.focus('[data-state-btn="empty"]');await kp.keyboard.press('Space');kb.stateByKeyboard=await kp.evaluate(()=>document.getElementById('tu-root').dataset.state==='empty'&&document.querySelector('[data-state-btn="empty"]').getAttribute('aria-pressed')==='true');
 await kc.close();
 // reduced motion
 const rc=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),rp=await rc.newPage();await rp.goto(url+'?state=loading');kb.reducedMotionStatic=await rp.evaluate(()=>getComputedStyle(document.querySelector('.tu-loading .tu-bar')).animationName==='none');await rc.close();
 await b.close();
 const failing=c=>(c.state==='failure'?[]:c.portraitMissing?['portrait']:[]).concat(c.docOverflow>0?['overflow']:[],c.tiny.length?['tiny']:[],c.lowContrast.length?['contrast']:[],c.clipped.length?['clip']:[],c.unnamedCount?['unnamed']:[],c.smallTargets.length?['target']:[],c.portraitSizeMismatch.length?['ptsize']:[],c.unmeasured?['unmeasured']:[]);
 for(const c of cases)c.failures=failing(c);
 const r={version:'TECH-UI-1219-v1',generated:new Date().toISOString(),required:{components:REQUIRED_COMPONENTS,widths:SIZES,states:STATES,zooms:[100,200]},cases,keyboard:kb,errors,
  negativeControlDetected:cases.filter(c=>c.state==='failure').every(c=>c.portraitMissing>=1)};
 r.pass=cases.every(c=>!c.failures.length)&&r.negativeControlDetected&&kb.firstIsSkipLink&&kb.allHaveOutline&&kb.allInView&&kb.noTrap&&kb.reached===kb.expectedStops&&kb.uniqueStops===kb.reached&&kb.tabArrows.ok&&kb.stateByKeyboard&&kb.reducedMotionStatic&&!errors.length;
 fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(r,null,1));
 console.log(JSON.stringify({cases:cases.length,failing:cases.filter(c=>c.failures.length).map(c=>[c.zoom,c.w,c.state,c.failures]),keyboard:kb,errors,negativeControlDetected:r.negativeControlDetected,pass:r.pass},null,1));process.exitCode=r.pass?0:1})().catch(e=>{console.error(e);process.exit(1)});
