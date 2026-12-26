'use strict';
const fs=require('node:fs'),path=require('node:path'),core=require('./core.cjs');
const inspector=require('./inspector.cjs');
const routes=['Office','Stories','People','Elections','Legislature','Draft','Laws','Executive','Courts','Justice','State','Economy','Energy','News','History'];
const labels={Legislature:'Chamber',Draft:'Drafting',State:'Nation',News:'Press'};
function measure(){
 const main=document.querySelector('main.view');
 const clipped=[];
 const controls=[...main.querySelectorAll('button')].filter(b=>b.clientWidth&&b.clientHeight&&b.textContent.trim());
 for(const b of controls){
  const style=getComputedStyle(b);
  if(style.display==='inline')continue;
  const x=b.scrollWidth-b.clientWidth,y=b.scrollHeight-b.clientHeight;
  if(x<=2&&y<=2)continue;
  const id=b.id&&/^[a-zA-Z][\w-]{0,60}$/.test(b.id)?'#'+b.id:'';
  const classes=Array.from(b.classList).filter(c=>/^[a-zA-Z][\w-]{0,40}$/.test(c)&&!['active','on','off','selected','disabled'].includes(c)).slice(0,2);
  const chain=[];
  for(let el=b;el&&el!==main&&chain.length<10;el=el.parentElement){
   const same=[...el.parentElement.children].filter(node=>node.localName===el.localName);
   chain.unshift(el.localName+':nth-of-type('+(same.indexOf(el)+1)+')');
  }
  const exact=chain.join('>');
  const selector=id||(classes.length?'button.'+classes.join('.'):(main.querySelector(':scope>'+exact)===b?exact:''));
  clipped.push({selector,x,y});
 }
 return {route:main.dataset.screen,active:document.querySelectorAll('nav .nv.on,nav .nv[aria-current=page]').length,
   overflow:Math.max(document.documentElement.scrollWidth-innerWidth,main.scrollWidth-main.clientWidth,0),
   controls:controls.length,clipped:clipped.slice(0,100),count:clipped.length};
}
async function sweep(page,folder,width,rows,preferences){
 const prior=[];
 page.setDefaultTimeout(10000);
 await page.waitForFunction(()=>typeof newGame==='function'&&SB.ready);
 await page.evaluate(()=>{
  newGame({st:'OH',pt:'D',sd:45123,ix:-40,se:'comp',nm:'Desktop QA',start:'office',pri:['edu','hlt']});
  MN.on=0;G.intro=0;tab='Office';PRO=null;render();
 });
 for(const route of routes){
  const nav=page.locator('nav .nv[aria-label="'+(labels[route]||route)+'"]');
  await nav.click();
  await page.locator('main.view[data-screen="'+route+'"]').waitFor();
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))});
  const m=await page.evaluate(measure);
  if(m.route!==route||m.active!==1)throw Error('Wrong visible route: '+route);
  const row={...m,width};
  await inspector.capture(page,folder,row,prior);rows.push(row);
 }
 await inspector.finish(page,folder,rows.slice(-routes.length),preferences);
}
function propose(rows){
 const rules=new Set();
 for(const r of rows){
  if(!routes.includes(r.route))continue;
  for(const b of r.clipped){
   const positional=/^(?:[a-z][a-z0-9-]{0,24}:nth-of-type\([1-9]\d{0,3}\)>){0,9}button:nth-of-type\([1-9]\d{0,3}\)$/.test(b.selector);
   if(!positional&&!/^(?:#[A-Za-z][\w-]{0,60}|button(?:\.[A-Za-z][\w-]{0,40}){1,2})$/.test(b.selector))continue;
   rules.add('main.view[data-screen="'+r.route+'"] '+b.selector+'{white-space:normal;overflow-wrap:anywhere;height:auto;min-width:0}');
  }
 }
 return [...rules].sort().slice(0,10).join('\n');
}
function improved(before,after){
 if(before.length!==30||after.length!==30)return false;
 let gain=0;
 for(let i=0;i<30;i++){
  const a=before[i],b=after[i];
  if(a.route!==routes[i%15]||a.width!==(i<15?1440:1280)||b.route!==a.route||b.width!==a.width||
     b.count>a.count||b.overflow>1||b.controls!==a.controls||b.active!==1||a.active!==1)return false;
  const prior=a.clipped.slice();
  for(const item of b.clipped){
   const match=prior.findIndex(x=>x.selector===item.selector&&item.x<=x.x&&item.y<=x.y);
   if(match<0)return false;
   prior.splice(match,1);
  }
  gain+=a.count-b.count;
 }
 const remaining=inspector.signature(before);
 for(const finding of inspector.signature(after)){
  const i=remaining.indexOf(finding);
  if(i<0)return false;
  remaining.splice(i,1);
 }
 return gain>0;
}
async function run(root,out,browser,preferences={}){
 const before=[],after=[];
 fs.mkdirSync(out,{recursive:true});
 const report=await core.verify(root,out,browser,{},(p,d,w)=>sweep(p,d,w,before,preferences));
 if(report.browser!=='passed'||before.length!==30)throw Error('Desktop baseline failed. Inspect browser.log and route screenshots.');
 const css=propose(before),result={before,after,verified:false};
 if(css&&before.every(x=>x.count<=100)){
  const k='src/preview.css',base=core.audit(root);
  if(!base.result.ok||!base.hashes[k])throw Error('Unverified baseline');
  const overlay={[k]:core.read(root,k).toString()+'\n'+css+'\n'};
  const inventory=JSON.parse(core.read(root,core.inventory));inventory[k]=core.sha(overlay[k]);
  overlay[core.inventory]=JSON.stringify(inventory,null,2)+'\n';
  overlay[core.launcher]=base.source.replace(base.pin,core.sha(overlay[core.inventory]));
  const trial=path.join(out,'trial-'+core.sha(css).slice(0,16));fs.mkdirSync(trial,{recursive:true});
  const test=await core.verify(root,trial,browser,overlay,(p,d,w)=>sweep(p,d,w,after,preferences));
  if(test.browser==='passed'&&after.length===30)await require('./critique.cjs').report({before:after},trial,false,before);
  if(test.browser==='passed'&&improved(before,after)){
   result.verified=true;result.rules=css;result.digest=core.sha(overlay[core.inventory]);
   for(const [name,content] of Object.entries(overlay)){
    const dest=path.join(trial,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content);
   }
  }
 }
 fs.writeFileSync(path.join(out,'sweep.json'),JSON.stringify(result,null,2));
 return result;
}
module.exports={run,propose,improved,routes};
