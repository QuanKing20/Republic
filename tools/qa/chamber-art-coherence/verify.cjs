"use strict";
// FB2 CHAMBER 02 — verification, screenshots, pixel contrast, purity, maps/poll data and performance.
// Runs against the built comparison folder (dist/Comparison/Game). Read-only: no repo source or save data is written.
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),assert=require("assert/strict");
const {chromium}=require("playwright"),{PNG}=require("pngjs");
const ROOT=path.resolve(__dirname,"../../..");
const gameRoot=path.resolve(process.argv[2]||path.join(ROOT,"dist/Comparison/Game"));
const url=pathToFileURL(path.join(gameRoot,"index.html")).href;
const docs=path.join(ROOT,"docs/chamber-art-coherence");
const shots=path.join(docs,"screens"),packShots=path.join(ROOT,"dist/Comparison/Screens");
fs.mkdirSync(shots,{recursive:true});fs.mkdirSync(packShots,{recursive:true});
const SIZES=[[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1600,1.25]];
const OUT=process.env.LOG||path.join(docs,"evidence.json");
const report={schema:"republic-chamber-art-evidence-v1",generatedAt:new Date().toISOString(),base:"aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df",cReference:"9c2b61e0a7c558863b8dfaa62545a84e3a303156",sizes:[],errors:[]};
const errors=report.errors;
function elFixture(){
 newGame({st:"OH",pt:"D",sd:21,nm:"Dana Whitfield",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"});
 G.intro=0;MN.on=0;G.plat=["edu","hlt"];G.me.gr.sig=grSigNeed()+50;G.cash=60;setRun("seat");G.cap=4;tab="Elections";
}
function pressFixture(){
 newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Brooks",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
 G.intro=0;MN.on=0;G.inbox=[];for(let i=0;i<6;i++)tick(1);tab="News";PWV=0;NWS="led";render();
}
const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)};
const ratio=(a,b)=>{const l1=lum(a[0],a[1],a[2]),l2=lum(b[0],b[1],b[2]);return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)};
const parseColor=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return [a[0],a[1],a[2],a.length>3?a[3]:1]};
async function ready(p){
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.complete&&i.naturalWidth).map(i=>i.decode().catch(()=>{})));});
 await p.waitForTimeout(280);await p.mouse.move(1,1);
}
async function capture(p,width,name,packName){
 const file=path.join(shots,`${width}-${name}.jpg`);
 await p.evaluate(()=>{const m=document.querySelector(".main");if(m)m.scrollTop=0});
 await ready(p);
 await p.screenshot({path:file,type:"jpeg",quality:88,animations:"disabled"});
 if((width===1280||width===1440)&&packName)fs.copyFileSync(file,path.join(packShots,`${width}-${packName}.jpg`));
 return path.relative(ROOT,file).replace(/\\/g,"/");
}
async function layout(p){
 return p.evaluate(async()=>{
  const el=document.querySelector("#main-content")||document.documentElement;
  const nav=document.querySelector(".rail nav");
  const root=document.querySelector(".ca-el,.ca-press");
  return {document:document.documentElement.scrollWidth-innerWidth,main:el.scrollWidth-el.clientWidth,nav:nav?nav.scrollWidth-nav.clientWidth:0,chamber:root?root.scrollWidth-root.clientWidth:0};
 });
}
async function contrastAudit(p,label,size,dpr){
 await p.evaluate(()=>{const m=document.querySelector(".main");if(m)m.scrollTop=0});
 await p.waitForTimeout(180);
 const seen=new Map(),failures=[];let samples=0,achieved=99;
 const step=Math.max(300,Math.floor(720*0.62));
 let y=0,lastMax=0;
 for(let pass=0;pass<30;pass++){
  const info=await p.evaluate(y=>{const m=document.querySelector(".main");if(!m)return null;m.scrollTop=y;return {max:Math.max(0,m.scrollHeight-m.clientHeight),top:m.scrollTop}},y);
  if(!info)break;
  await p.waitForTimeout(120);
  const items=await p.evaluate(()=>{
   const main=document.querySelector("main.view");if(!main)return [];
   const bar=document.getElementById("bar")?.getBoundingClientRect();
   const mr=main.getBoundingClientRect(),visTop=Math.max(0,mr.top),visBottom=Math.min(innerHeight,bar?bar.top:innerHeight);
   const out=[];const walk=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);let n,idx=0;
   while(n=walk.nextNode()){
    idx++;if(!n.nodeValue.trim())continue;const e=n.parentElement;
    if(!e||e.closest('.sr,[aria-hidden="true"]')||e.closest('svg'))continue;
    const cs=getComputedStyle(e);if(cs.visibility==="hidden"||cs.display==="none")continue;
    const range=document.createRange();range.selectNodeContents(n);
    const rects=[...range.getClientRects()].map(r=>({x0:Math.max(0,Math.floor(r.left)),y0:Math.max(0,Math.floor(r.top)),x1:Math.min(innerWidth,Math.ceil(r.right)),y1:Math.min(innerHeight,Math.ceil(r.bottom))})).filter(r=>r.x1>r.x0&&r.y1>r.y0&&r.y1>visTop&&r.y0<visBottom).map(r=>({x0:r.x0,x1:r.x1,y0:Math.max(r.y0,Math.floor(visTop)),y1:Math.min(r.y1,Math.ceil(visBottom))})).filter(r=>r.y1>r.y0);
    if(!rects.length)continue;
    const r0=rects[0],hit=document.elementFromPoint((r0.x0+r0.x1)/2,(r0.y0+r0.y1)/2);
    if(hit&&!e.contains(hit)&&!hit.contains(e))continue;
    let op=1;for(let q=e;q&&q!==document.documentElement;q=q.parentElement){const co=parseFloat(getComputedStyle(q).opacity);if(Number.isFinite(co))op*=co}
    out.push({idx,tag:e.tagName,cls:String(e.className).slice(0,50),txt:n.nodeValue.trim().slice(0,54),rects,color:cs.color,fs:parseFloat(cs.fontSize),fw:+cs.fontWeight,op});
   }
   return out;
  });
  if(items.length){
   const normal=PNG.sync.read(await p.screenshot({animations:"disabled"}));
   const style=await p.addStyleTag({content:"*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}"});
   const back=PNG.sync.read(await p.screenshot({animations:"disabled"}));
   await style.evaluate(e=>e.remove());
   const scale=normal.width/(await p.evaluate(()=>innerWidth));
   for(const it of items){
    const c=parseColor(it.color);if(!c)continue;let worst=99,minpx=null,g=0;
    for(const rc of it.rects){
     const x0=Math.max(0,Math.floor(rc.x0*scale)),x1=Math.min(normal.width,Math.ceil(rc.x1*scale)),y0=Math.max(0,Math.floor(rc.y0*scale)),y1=Math.min(normal.height,Math.ceil(rc.y1*scale));
     for(let py=y0;py<y1;py++)for(let px=x0;px<x1;px++){
      const i=(py*normal.width+px)*4;
      const d=Math.max(Math.abs(normal.data[i]-back.data[i]),Math.abs(normal.data[i+1]-back.data[i+1]),Math.abs(normal.data[i+2]-back.data[i+2]));
      if(d<35)continue;g++;
      const bg=[back.data[i],back.data[i+1],back.data[i+2]],a=c[3]*it.op,fg=[c[0]*a+bg[0]*(1-a),c[1]*a+bg[1]*(1-a),c[2]*a+bg[2]*(1-a)];
      const r=ratio(fg,bg);if(r<worst){worst=r;minpx={x:px,y:py,bg,fg:fg.map(Math.round),diff:d}}
     }
    }
    if(!g)continue;samples+=g;const need=it.fs>=24||(it.fs>=18.66&&it.fw>=700)?3:4.5;
    const prev=seen.get(it.idx);
    if(!prev||worst<prev.worst)seen.set(it.idx,{tag:it.tag,cls:it.cls,txt:it.txt,fs:+it.fs.toFixed(1),fw:it.fw,worst:+worst.toFixed(2),need,minpx,scrollTop:info.top});
    if(worst+1e-9<need)failures.push({tag:it.tag,cls:it.cls,txt:it.txt,fs:+it.fs.toFixed(1),fw:it.fw,worst:+worst.toFixed(2),need,minpx,scrollTop:info.top});
   }
  }
  lastMax=info.max;if(y>=lastMax)break;y=Math.min(lastMax,y+step);
 }
 const list=[...seen.values()].sort((a,b)=>a.worst-b.worst);if(list.length)achieved=list[0].worst;
 return {screen:label,size,checkedTextNodes:list.length,glyphSamples:samples,minRatio:achieved,failures:failures.length?failures:[]};
}
async function performance(p,label){
 const render=await p.evaluate(()=>{
  const a=[];for(let i=0;i<24;i++){const t=performance.now();render();void document.body.offsetHeight;if(i>=4)a.push(performance.now()-t)}
  a.sort((x,y)=>x-y);return {median:+a[10].toFixed(2),p90:+a[17].toFixed(2),max:+a[19].toFixed(2),nodes:document.querySelectorAll("main.view *").length};
 });
 const scroll=await p.evaluate(async()=>{
  const m=document.querySelector(".main");if(!m)return null;m.scrollTop=0;
  const max=Math.max(0,m.scrollHeight-m.clientHeight),times=[];let last=performance.now(),phaseStart=0;
  await new Promise(res=>{
   let done=false;const finish=()=>{if(done)return;done=true;res()};
   const timer=setTimeout(finish,2200);
   function step(now){
    if(done)return;const dt=now-last;last=now;
    if(!phaseStart){phaseStart=now;requestAnimationFrame(step);return}
    times.push(dt);
    const t=Math.min(1,(now-phaseStart)/900);m.scrollTop=Math.round(max*t);
    if(t<1)requestAnimationFrame(step);else{clearTimeout(timer);finish()}
   }
   requestAnimationFrame(step);
  });
  if(!times.length)return {frames:0,median:null,p95:null,max:null,longFrames:0,maxScroll:max};
  times.sort((a,b)=>a-b);
  const q=Math.min(times.length-1,Math.floor(times.length*0.95));
  return {frames:times.length,median:+times[Math.floor(times.length/2)].toFixed(2),p95:+times[q].toFixed(2),max:+times[times.length-1].toFixed(2),longFrames:times.filter(x=>x>33.4).length,maxScroll:max};
 });
 return {screen:label,render,scroll};
}
async function setupElections(p,mode){
 await p.evaluate(m=>{Preview.elections=m;tab="Elections";render()},mode);
}
async function setupPress(p,mode,poll){
 await p.evaluate(({mode,poll})=>{
  Preview.press=mode;tab="News";NWS="led";PWV=poll?1:0;render();
  if(poll){document.querySelector('[data-ca="section"][data-v="overview"]')?.click();document.querySelector('[data-ca="filter"][data-v="edition"]')?.click()}
 },{mode,poll});
}
function artInfo(pageKey){
 return pageKey==="elections"?"campaign-hq.webp":pageKey==="press"||pageKey==="poll"?"news-room.webp":null;
}
(async()=>{
 const browser=await chromium.launch({args:["--disable-gpu","--enable-precise-memory-info","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows"]});
 try{
  for(const [width,height,dpr] of SIZES){
   const row={width,height,dpr,screens:[],contrast:[],performance:[],layout:{},shots:[],extraShots:[],art:{}};report.sizes.push(row);
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,offline:true});
   const cd=await p.context().newCDPSession(p);
   p.setDefaultTimeout(25000);
   p.on("pageerror",e=>errors.push(`[${width}] ${e.message}`));
   p.on("console",e=>{if(e.type()==="error")errors.push(`[${width}] console ${e.text().slice(0,200)}`)});
   p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(`[${width}] external ${r.url()}`)});
   await p.goto(url+"?look=original");
   await p.evaluate(elFixture);await p.evaluate(()=>render());
   for(const mode of ["D","E"]){
    const label=`elections-${mode}`;
    await setupElections(p,mode);
    assert.equal(await p.evaluate(m=>document.querySelector(".ca-el")?.classList.contains("el-v-"+m.toLowerCase()),mode),true,label+" shape");
    assert.equal(await p.evaluate(()=>document.querySelectorAll("#campaign button").length),15,label+" 15 actions");
    assert.equal(await p.evaluate(()=>document.querySelectorAll(".ca-el .elw").length),0,"no double elw");
    const lay=await layout(p);row.layout[label]=lay;
    assert(lay.document<=2&&lay.main<=2&&lay.nav<=2&&lay.chamber<=2,`${label} overflow ${JSON.stringify(lay)}`);
    const shot=await capture(p,width,label,mode==="D"?"ca-elections-D":"ca-elections-E");row.shots.push(shot);
    const ci=await contrastAudit(p,label,[width,height],dpr);row.contrast.push(ci);
    const art=await p.evaluate(()=>{const img=document.querySelector(".ca-el .ca-plate-img");return img?{src:img.getAttribute("src"),naturalWidth:img.naturalWidth,complete:img.complete}:null});
    row.art[label]=art;
    if(mode==="D")assert(art&&art.src==="assets/scenes/campaign-hq.webp"&&art.naturalWidth>0,label+" plate");
    if(mode==="E")assert(await p.evaluate(()=>!document.querySelector(".ca-el-gallery")&&!document.querySelector(".ca-el img.ca-plate-img")),label+" no plate");
    await p.evaluate(()=>{const m=document.querySelector(".main");if(m)m.scrollTop=0});
    row.performance.push(await performance(p,label));
    await cd.send("HeapProfiler.collectGarbage");
    row.performance[row.performance.length-1].heapBytes=(await cd.send("Runtime.getHeapUsage")).usedSize;
   }
   await p.reload();await p.evaluate(pressFixture);await p.waitForTimeout(120);
   for(const mode of ["C","D"])for(const poll of [false,true]){
    const label=poll?`poll-${mode}`:`press-${mode}`;
    await setupPress(p,mode,poll);await p.waitForTimeout(120);
    assert.equal(await p.evaluate(m=>document.querySelector(".ca-press")?.classList.contains("ca-press-"+m),mode),true,label+" shape");
    if(poll)assert(await p.evaluate(()=>!!document.querySelector(".ca-ballot")),label+" ballot");
    else assert(await p.evaluate(()=>document.querySelectorAll(".ca-story").length>0),label+" stories");
    const lay=await layout(p);row.layout[label]=lay;
    assert(lay.document<=2&&lay.main<=2&&lay.chamber<=2,`${label} overflow ${JSON.stringify(lay)}`);
    const shot=await capture(p,width,label,poll?(mode==="C"?"ca-poll-C":"ca-poll-D"):(mode==="C"?"ca-press-C":"ca-press-D"));row.shots.push(shot);
    const ci=await contrastAudit(p,label,[width,height],dpr);row.contrast.push(ci);
    const art=await p.evaluate(()=>{const img=document.querySelector(".ca-press .ca-plate-img");return img?{src:img.getAttribute("src"),naturalWidth:img.naturalWidth,complete:img.complete}:null});
    row.art[label]=art;
    if(mode==="C")assert(art&&art.src==="assets/scenes/news-room.webp"&&art.naturalWidth>0,label+" plate");
    if(mode==="D")assert(art===null,label+" no plate");
    await p.evaluate(()=>{const m=document.querySelector(".main");if(m)m.scrollTop=0});
    row.performance.push(await performance(p,label));
   }
   if(width===1440){
    // Additional evidence shots: poll archive and the real detailed analysis inside the Chamber shell.
    for(const mode of ["C","D"]){
     await setupPress(p,mode,true);
     await p.evaluate(()=>document.querySelector('[data-ca="section"][data-v="records"]')?.click());await ready(p);
     row.extraShots.push(await capture(p,width,`poll-records-${mode}`,null));
     await p.evaluate(()=>document.querySelector('[data-ca="section"][data-v="detail"]')?.click());await ready(p);
     row.extraShots.push(await capture(p,width,`poll-detail-${mode}`,null));
    }
   }
   console.log("size",width,height,dpr,"contrast min",Math.min(...row.contrast.map(c=>c.minRatio)),"failures",row.contrast.reduce((n,c)=>n+c.failures.length,0),"errors",errors.length);
   await p.close();
  }

  // ---- 1280 action visibility, map load, real poll data, real action and presentation purity ----
  const p=await browser.newPage({viewport:{width:1280,height:720},offline:true});
  p.setDefaultTimeout(25000);
  p.on("pageerror",e=>errors.push("interaction "+e.message));
  p.on("console",e=>{if(e.type()==="error")errors.push("interaction console "+e.text().slice(0,200))});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push("interaction external "+r.url())});
  await p.goto(url+"?look=original");
  await p.evaluate(elFixture);await p.evaluate(()=>render());
  report.actionVisibility={};
  for(const mode of ["A","B","C","D","E"]){
   await setupElections(p,mode);
   const av=await p.evaluate(()=>{const bar=document.getElementById("bar").getBoundingClientRect(),c=document.getElementById("campaign");if(!c)return {buttons:0,visible:0,campaign:false};const btns=[...c.querySelectorAll("button")];const vis=btns.filter(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=bar.top+0.5&&r.left>=0&&r.right<=innerWidth+0.5});return {buttons:btns.length,visible:vis.length,campaign:true}});
   report.actionVisibility[mode]=av;
   assert.ok(av.campaign&&av.buttons>=15&&av.visible===av.buttons,mode+" campaign actions visible above command bar at 1280");
  }
  report.existingModes={elections:{},press:{}};
  await p.evaluate(elFixture);await p.evaluate(()=>render());
  for(const mode of ["original","A","B","C"]){
   await setupElections(p,mode);
   const shape=await p.evaluate(()=>({ca:!!document.querySelector(".ca-el"),elw:document.querySelector(".elw")?.className||null,abc:!!document.querySelector(".el-a,.el-b,.el-c"),buttons:document.querySelectorAll("#campaign button").length}));
   report.existingModes.elections[mode]=shape;
   assert.equal(shape.ca,false,"existing Elections "+mode+" not replaced");
   if(mode!=="original")assert(shape.elw&&shape.abc&&shape.buttons>=15,"existing Elections "+mode+" preserved");
  }
  await p.reload();await p.evaluate(pressFixture);await p.waitForTimeout(100);
  for(const mode of ["original","A","B"]){
   await p.evaluate(m=>{Preview.press=m;tab="News";PWV=0;NWS="led";render()},mode);
   const shape=await p.evaluate(()=>({ca:!!document.querySelector(".ca-press"),mp:!!document.querySelector(".mp"),tabs:document.querySelectorAll(".press-tabs button").length}));
   report.existingModes.press[mode]=shape;
   assert.equal(shape.ca,false,"existing Press "+mode+" not replaced");
   if(mode!=="original")assert(shape.mp,"existing Press "+mode+" mp preserved");
  }
  // Elections D/E: presentation purity, lazy map, polling data, real activity.
  report.elections={};
  for(const mode of ["D","E"]){
   await p.reload();await p.evaluate(elFixture);await p.evaluate(m=>{Preview.elections=m;tab="Elections";render()},mode);
   const before=await p.evaluate(()=>({save:saveText(),r:R}));
   await p.evaluate(()=>document.querySelector(".el-map-fold summary")?.click());
   await p.waitForFunction(()=>document.querySelector("[data-el-map] svg")&&document.querySelector("[data-el-map] svg").querySelectorAll("path").length>0);
   const map=await p.evaluate(()=>({paths:document.querySelectorAll("[data-el-map] svg path").length,svg:document.querySelectorAll("[data-el-map] svg").length}));
   await p.evaluate(()=>document.querySelector(".el-brief-fold summary")?.click());
   await p.evaluate(()=>{document.querySelector('.el-sections a[href="#polling"]')?.click();document.querySelector('.el-sections a[href="#campaign"]')?.click()});
   const after=await p.evaluate(()=>({save:saveText(),r:R}));
   assert.equal(after.save,before.save,mode+" presentation mutates save");
   assert.equal(after.r,before.r,mode+" presentation consumes rnd()");
   const poll=await p.evaluate(()=>{
    const d=elPollData(G.camp),txt=document.querySelector("#polling .el-poll-figure b")?.innerText||"";
    const expected=d&&!d.pres?f1(d.sh)+"%":null;
    return {expected,txt,dValue:d?d.sh:null,matched:expected?txt===expected:true,context:!!document.querySelector("#context")};
   });
   assert(poll.matched,mode+" polling data mismatch "+JSON.stringify(poll));
   assert(map.paths>0,mode+" map paths");
   const capBefore=await p.evaluate(()=>G.cap);
   await p.locator('button[onclick="fund()"]').first().click();
   const action=await p.evaluate(()=>({cap:G.cap,save:saveText(),cash:G.cash}));
   assert.equal(action.cap,capBefore-1,mode+" fund consumes a slot");
   assert.notEqual(action.save,before.save,mode+" real action saves");
   report.elections[mode]={presentation:{saveSame:after.save===before.save,rngSame:after.r===before.r},map,poll,action:{capBefore,capAfter:action.cap,slotUsed:capBefore-action.cap}};
  }
  // Press / Poll Watch presentation purity, real data, interactions.
  report.press={};
  for(const mode of ["C","D"]){
   await p.reload();await p.evaluate(pressFixture);await p.waitForTimeout(100);
   await setupPress(p,mode,false);
   const before=await p.evaluate(()=>({save:saveText(),r:R}));
   await p.evaluate(()=>document.querySelector('[data-ca="filter"][data-v="all"]')?.click());
   const allCount=await p.evaluate(()=>document.querySelectorAll(".ca-story").length);
   assert(allCount>0,mode+" filter all");
   const beforeStory=await p.evaluate(()=>document.querySelector(".ca-lead h3")?.innerText||"");
   const second=await p.evaluate(()=>{const buttons=[...document.querySelectorAll(".ca-story")];if(buttons.length>1){buttons[1].click();return true}return false});
   if(second){await p.waitForTimeout(120);const afterStory=await p.evaluate(()=>document.querySelector("#ca-headline")?.innerText||"");assert.notEqual(afterStory,beforeStory,mode+" story selection changes lead headline");}
   await p.evaluate(()=>document.querySelector('[data-ca="outlet"][data-v="her"]')?.click());
   const mast=await p.evaluate(()=>({title:document.querySelector(".ca-p-mast h2")?.innerText,expected:OUT.her.n}));
   assert.equal(mast.title,mast.expected,mode+" outlet changes paper");
   await p.evaluate(()=>document.querySelector('[data-ca="poll"]')?.click());
   const pollC=await p.evaluate(()=>{
    const here=pwHere(pwRace()),last=here.at(-1),b=pwBallot(),expected=last?last.und:b.und;
    const txt=document.querySelector(".ca-ballot")?.innerText||"";
    return {votes:document.querySelectorAll(".ca-vote").length,expectedUnd:expected,undShown:txt.includes(Math.round(expected)+"%"),here:here.length,polls:(G.pw||[]).length};
   });
   assert(pollC.votes>=2,mode+" ballot rows");
   assert(pollC.undShown,mode+" undecided follows real poll data");
   await p.evaluate(()=>document.querySelector('[data-ca="metric"][data-v="fav"]')?.click());
   assert.equal(await p.evaluate(()=>document.querySelector('[data-ca="metric"][data-v="fav"]')?.getAttribute("aria-pressed")),"true",mode+" metric pressed");
   assert(await p.evaluate(()=>/Favorable/.test(document.querySelector(".ca-chart")?.innerText||"")),mode+" metric chart");
   await p.evaluate(()=>document.querySelector('[data-ca="section"][data-v="records"]')?.click());
   const rows=await p.evaluate(()=>document.querySelectorAll(".ca-archive tbody tr").length);
   assert(rows>=pollC.here,mode+" archive rows");
   await p.evaluate(()=>document.querySelector('[data-ca="section"][data-v="detail"]')?.click());
   const detail=await p.evaluate(()=>({cards:document.querySelectorAll(".ca-poll-native .pwc").length,txt:document.querySelector(".ca-poll-native")?.innerText||""}));
   assert.equal(detail.cards,4,mode+" detailed analysis cards");
   assert(/Name identification/i.test(detail.txt),mode+" detailed analysis content");
   await p.evaluate(()=>document.querySelector('[data-ca="section"][data-v="overview"]')?.click());
   await p.evaluate(()=>document.querySelector('[data-ca="view"][data-v="'+(document.querySelector('.ca-press').dataset.caPress==="C"?"D":"C")+'"]')?.click());
   await p.waitForTimeout(100);
   const other=await p.evaluate(()=>document.querySelector(".ca-press")?.className);
   assert(/ca-press-/.test(other),mode+" view switch inside Chamber");
   const after=await p.evaluate(()=>({save:saveText(),r:R}));
   assert.equal(after.save,before.save,mode+" Press presentation mutates save");
   assert.equal(after.r,before.r,mode+" Press presentation consumes rnd()");
   report.press[mode]={story:{second},filterAllCount:allCount,outlet:mast.title,ballot:pollC,archiveRows:rows,detailCards:detail.cards,viewSwitch:other,presentation:{saveSame:after.save===before.save,rngSame:after.r===before.r}};
  }
  // Existing mode save purity across D/E and C/D toggles.
  await p.reload();await p.evaluate(pressFixture);await p.waitForTimeout(100);
  await p.evaluate(()=>{window.__s=saveText();window.__r=R});
  for(const mode of ["C","D"]){await setupPress(p,mode,true);await setupPress(p,mode,false)}
  assert(await p.evaluate(()=>saveText()===window.__s&&R===window.__r),"Press mode toggles preserve save/RNG");
  report.urlDeepLink=await (async()=>{
   const q=await browser.newPage({viewport:{width:1280,height:720},offline:true});
   q.on("pageerror",e=>errors.push("deeplink "+e.message));
   await q.goto(url+"?look=original&elections=D&press=C&poll=1");
   const state=await q.evaluate(()=>({elections:Preview.elections,press:Preview.press,poll:PWV}));
   await q.close();assert.deepEqual(state,{elections:"D",press:"C",poll:1});return state;
  })();
  // Axe (scoped WCAG A/AA) at 1280.
  await p.reload();await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
  report.axe=[];
  await p.evaluate(elFixture);await p.evaluate(()=>render());
  for(const mode of ["D","E"]){
   await setupElections(p,mode);await ready(p);
   const issues=await p.evaluate(async s=>(await axe.run(s,{preload:false,runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,210)]),".ca-el");
   report.axe.push(["elections-"+mode,issues]);
  }
  await p.reload();await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});await p.evaluate(pressFixture);await p.waitForTimeout(100);
  for(const mode of ["C","D"])for(const poll of [false,true]){
   await setupPress(p,mode,poll);await ready(p);
   const issues=await p.evaluate(async s=>(await axe.run(s,{preload:false,runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,210)]),".ca-press");
   report.axe.push([(poll?"poll-":"press-")+mode,issues]);
  }
  report.contrastFailures=report.sizes.reduce((n,s)=>n+s.contrast.reduce((m,c)=>m+c.failures.length,0),0);
  fs.writeFileSync(OUT,JSON.stringify(report,null,2)+"\n");
  console.log("RESULT",JSON.stringify({screens:report.sizes.map(s=>[s.width,s.height,s.dpr,s.shots.length,Math.min(...s.contrast.map(c=>c.minRatio)),s.contrast.reduce((n,c)=>n+c.failures.length,0)]),contrastFailures:report.contrastFailures,axe:report.axe.map(([n,i])=>[n,i.length]),errors:errors.length}));
  if(report.contrastFailures||errors.length||report.axe.some(([,i])=>i.length))process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);fs.writeFileSync(OUT,JSON.stringify(report,null,2)+"\n");process.exitCode=1});
