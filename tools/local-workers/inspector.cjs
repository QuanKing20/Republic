'use strict';
const fs=require('node:fs'),path=require('node:path'),{sha}=require('./core.cjs');
const scenes={Office:'legislative-office',Stories:'situation-room',People:'people-hall',Elections:'campaign-hq',Legislature:'legislative-chamber',Draft:'drafting-room',Laws:'law-library',Executive:'governor-office',Courts:'judicial-chamber',Justice:'justice-institution',State:'national-atlas',Economy:'economic-office',Energy:'power-grid',News:'press-desk',History:'archives'};
const rules={
 broken:['assets','Restore the image source and verify decoding.'],
 scene:['immersion','Check scene assignment and remove any unrelated backdrop.'],
 duplicate:['assets','Compare the named characters and reassign a distinct portrait if needed.'],
 similar:['assets','Inspect the portraits side by side for near duplicates.'],
 wrapped:['type','Keep the short number on one line and widen its column.'],
 covered:['layout','Inspect stacking and move the obstruction away from the control.'],
 clip:['layout','Wrap or resize this text container and check both widths.'],
 overflow:['layout','Constrain the overflowing column and retest horizontal scrolling.'],
 tiny:['type','Increase small text and check it at normal desktop zoom.'],
 contrast:['type','Increase foreground contrast against the solid background.'],
 bright:['palette','Check bright panels against the darker Chamber styling.'],
 empty:['layout','Check whether this large flat area should hold displaced content.'],
 drift:['palette','Compare the luminance change with the Chamber reference.'],
 blank:['assets','Check for a missing render or loading overlay.']
};
// Runs in the game page. No player saves or external URLs are read.
function inspectDOM(expected){
 const main=document.querySelector('main.view'),issues=[],portraits=[];
 const box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
 const visible=e=>{
  const [x,y,w,h]=box(e);
  return w>1&&h>1&&x<innerWidth&&y<innerHeight&&x+w>0&&y+h>0&&e.checkVisibility({opacityProperty:true,visibilityProperty:true});
 };
 const label=e=>(e.getAttribute('aria-label')||e.alt||e.innerText||e.className||e.tagName).toString().trim().replace(/\s+/g,' ').slice(0,64);
 const add=(kind,e,detail='',hard=false)=>issues.push({kind,box:box(e),target:label(e),detail,hard});
 const seen=new Map();
 for(const img of main.querySelectorAll('img')){
  if(!visible(img))continue;
  if(img.complete&&!img.naturalWidth){add('broken',img,'decode failed',true);continue}
  if(img.dataset.scene&&expected&&(img.dataset.scene!==expected||!img.src.includes('/'+expected+'.webp')))
   add('scene',img,img.dataset.scene+' vs '+expected);
  if(!img.matches('.pt,[src*="/portraits/"]')||!img.alt||!img.naturalWidth)continue;
  const name=img.alt.replace(/^Portrait of /i,'').trim();
  if(!name||seen.has(name)||portraits.length>=80)continue;
  seen.set(name,true);
  const c=document.createElement('canvas');c.width=9;c.height=8;
  const g=c.getContext('2d');g.drawImage(img,0,0,9,8);
  const a=g.getImageData(0,0,9,8).data;
  const gray=Array.from({length:72},(_,i)=>Math.round((a[4*i]+a[4*i+1]*2+a[4*i+2])/4));
  const bits=gray.flatMap((v,i)=>i%9===8?[]:[+(v>gray[i+1])]);
  portraits.push({name:name.slice(0,64),file:img.currentSrc.split('/').pop().slice(0,90),box:box(img),bits,gray});
 }
 const rgb=str=>/^rgb\((\d+), (\d+), (\d+)\)$/.exec(str)?.slice(1).map(Number);
 const lum=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const e of main.querySelectorAll('button,a[href],input,select,h1,h2,h3,h4,p,span,small,strong,td,th,label')){
  if(!visible(e))continue;
  const [x,y,w,h]=box(e),s=getComputedStyle(e);
  if(e.matches('button:not(:disabled),a[href],input,select')&&s.pointerEvents!=='none'&&x>=0&&y>=0&&x+w<=innerWidth&&y+h<=innerHeight){
   const hits=[.2,.5,.8].map(t=>document.elementFromPoint(x+w*t,y+h/2));
   let scrolledOut=false;
   for(let a=e.parentElement;a&&a!==main;a=a.parentElement){
    const rect=a.getBoundingClientRect();
    if(/scroll|auto/.test(getComputedStyle(a).overflowY)&&(y+h/2<rect.top||y+h/2>rect.bottom))scrolledOut=true;
   }
   if(!scrolledOut&&hits.every(n=>n&&!e.contains(n)&&!n.contains(e)&&!n.closest('header,footer,nav'))&&hits.some(n=>main.contains(n)))add('covered',e,'3 hit tests blocked',hits.every(n=>n.closest('button')&&n.closest('button')!==e));
  }
  if(/^\d{2,4}$/.test(e.innerText?.trim())&&!e.children.length){
   const range=document.createRange();range.selectNodeContents(e);
   if(new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size>1)add('wrapped',e,'multi-line number',true);
  }
  if(!e.innerText?.trim()||e.children.length||s.display==='inline')continue;
  const size=parseFloat(s.fontSize);
  if(size<10&&size>0)add('tiny',e,size+'px');
  if(s.textOverflow!=='ellipsis'&&((/hidden|clip/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+2)||(/hidden|clip/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+2)))add('clip',e,'hidden text',true);
  const fg=rgb(s.color),bg=rgb(s.backgroundColor);
  if(fg&&bg&&s.backgroundImage==='none'){
   const a=lum(fg),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   if(ratio<(size>=24||size>=18.67&&Number(s.fontWeight)>=700?3:4.5))add('contrast',e,ratio.toFixed(2)+':1');
  }
 }
 return {issues,portraits};
}
function matchPortraits(list,prior){
 const found=[];
 for(const p of list){
  for(const q of prior){
   if(q.name===p.name)continue;
   const exact=q.file===p.file;
   if(!exact&&(!p.bits||!q.bits||p.bits.reduce((s,b,i)=>s+(b!==q.bits[i]),0)>3||p.gray.reduce((s,b,i)=>s+Math.abs(b-q.gray[i]),0)>360))continue;
   found.push({kind:exact?'duplicate':'similar',target:p.name,detail:q.name+' / '+q.route,box:p.box});break;
  }
  if(!prior.some(q=>q.name===p.name&&q.file===p.file))prior.push(p);
 }
 return found;
}
// Decode host-captured PNGs on a separate blank page. Never accept a path from the game.
async function pixels({png,marks}){
 const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
 const c=document.createElement('canvas'),w=c.width=img.width,h=c.height=img.height,g=c.getContext('2d');
 g.drawImage(img,0,0);
 if(marks){
  const crop=document.createElement('canvas');crop.width=480;crop.height=300;
  const a=marks[0]?.box||[w/2,h/2,0,0];
  crop.getContext('2d').drawImage(img,Math.max(0,Math.min(w-480,a[0]+a[2]/2-240)),Math.max(0,Math.min(h-300,a[1]+a[3]/2-150)),480,300,0,0,480,300);
  marks.forEach(({box:[x,y,b,d]},i)=>{
   const left=Math.min(w-27,Math.max(0,x)),top=Math.min(h-19,Math.max(0,y-19));
   g.strokeStyle=g.fillStyle='#ff4848';g.lineWidth=3;g.strokeRect(x,y,b,d);g.fillRect(left,top,27,19);
   g.fillStyle='black';g.font='bold 14px sans-serif';g.fillText(String(i+1),left+3,top+15);
  });
  return [c.toDataURL().split(',')[1],crop.toDataURL().split(',')[1]];
 }
 const data=g.getImageData(0,0,w,h).data;
 let sum=0,sum2=0,bright=0,n=0,flat=null;
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const x=Math.floor(i*w/3),y=Math.floor(j*h/3),bw=Math.floor(w/3),bh=Math.floor(h/3);
  let lo=255,hi=0;
  for(let v=y;v<y+bh;v+=4)for(let u=x;u<x+bw;u+=4){
   const t=(v*w+u)*4,l=(data[t]*.213+data[t+1]*.715+data[t+2]*.072);
   lo=Math.min(lo,l);hi=Math.max(hi,l);sum+=l;sum2+=l*l;n++;bright+=l>235;
  }
  if(hi-lo<5)flat=[x,y,bw,bh];
 }
 return {mean:Math.round(sum/n),sd:Math.sqrt(Math.max(0,sum2/n-(sum/n)**2)),bright:bright/n,flat};
}
function rate(row,ref,preferences={}){
 const {issues,stats}=row.visual,box=[4,4,row.width-8,row.width===1440?892:712];
 const add=(kind,detail,hard=false,area=box)=>issues.push({kind,detail,box:area,hard});
 if(stats.sd<2)add('blank','Almost uniform frame',true);
 else if(stats.flat)add('empty','Uniform ninth of frame',false,stats.flat);
 if(stats.bright>.12)add('bright',Math.round(100*stats.bright)+'% near white');
 if(Math.abs(stats.mean-ref.mean)>35)add('drift','Mean '+stats.mean+' vs '+ref.mean);
 if(row.overflow>1)add('overflow',row.overflow+'px',true);
 const scores={assets:100,layout:100,type:100,palette:100,immersion:100};
 for(const issue of issues){
  const [axis,fix]=rules[issue.kind];
  issue.fix=fix;
  const weight=[1,2,3].includes(preferences[axis])?preferences[axis]:1;
  scores[axis]=Math.max(0,scores[axis]-(issue.hard?30:10)*weight);
 }
 if(row.count)scores.layout=Math.max(0,scores.layout-15*row.count);
 row.visual.scores=scores;
 row.visual.score=Math.round(Object.values(scores).reduce((a,b)=>a+b)/5);
}
module.exports={scenes,inspectDOM,pixels,matchPortraits,rate};
async function capture(page,folder,row,prior){
 const file=row.route+'-'+row.width;
 await page.evaluate(async()=>Promise.race([Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode().catch(()=>{}))),new Promise(done=>setTimeout(done,1500))]).then(()=>true));
 const {issues,portraits}=await page.evaluate(inspectDOM,scenes[row.route]);
 issues.push(...matchPortraits(portraits.map(p=>({...p,route:row.route})),prior));
 const png=await page.screenshot({path:path.join(folder,file+'.png'),animations:'disabled'});
 row.visual={file,issues,portraits:portraits.length,hash:sha(png)};
}
async function finish(page,folder,rows,preferences){
 const lab=await page.context().newPage();
 try{
  const read=r=>fs.readFileSync(path.join(folder,r.visual.file+'.png')).toString('base64');
  const quality=require('./quality.cjs');
  for(const r of rows){
   const png=read(r);
   r.visual.stats=await lab.evaluate(pixels,{png});
   r.visual.quality=quality.classify(await lab.evaluate(quality.features,{png}));
  }
  const ref=rows.find(r=>r.route==='Legislature').visual;
  for(const row of rows){
   const v=row.visual;
   rate(row,ref.stats,preferences);
   v.reference=ref.hash;
   const [marked,crop]=await lab.evaluate(pixels,{png:read(row),marks:v.issues.slice(0,20)});
   v.cropHash=sha(Buffer.from(crop,'base64'));
   for(const [suffix,bytes] of [['-marked',marked],['-crop',crop]])fs.writeFileSync(path.join(folder,v.file+suffix+'.png'),Buffer.from(bytes,'base64'));
  }
 }finally{await lab.close()}
}
function signature(rows){
 return rows.flatMap(r=>r.visual?.issues.map(i=>[r.route,r.width,i.kind,i.target||'',i.detail].join('|'))||[]).sort();
}
function summary(rows){
 const keys=signature(rows);
 const counts={};
 for(const r of rows)for(const {kind} of r.visual.issues)counts[kind]=(counts[kind]||0)+1;
 return {count:keys.length,hard:rows.reduce((a,r)=>a+r.visual.issues.filter(i=>i.hard).length,0),digest:sha(JSON.stringify(keys)),counts,
  routes:rows.filter(r=>r.visual.issues.length).map(r=>r.visual.file)};
}
Object.assign(module.exports,{capture,finish,summary,signature});
