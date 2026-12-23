const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'desktop-preview'),server=require(path.join(root,'tools/runtime-profile/launch.cjs')).start(root,{desktop:true,testPort:47829});
(async()=>{await server.listen();let b;
try{b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});let p=await b.newPage({viewport:{width:1250,height:1000}});
await p.goto(server.url);await p.waitForFunction(()=>typeof pfThumb==='function');
const rows=await p.evaluate(async()=>{
 const el=document.createElement('div');el.id='cropQA';el.style='position:fixed;left:0;top:0;background:#162430;z-index:999999;padding:5px;display:grid;grid-template-columns:repeat(7,126px);gap:4px';
 document.body.appendChild(el);
 for(const id of ['cast075','cast103','cast112','cast115','cast158','cast253','cast255','cast185']){
 const e=PFL.find(x=>x.i===id);for(const age of [18,25,35,45,55,65,75])el.insertAdjacentHTML('beforeend',pfThumb(e,age,120))}
 for(const i of el.querySelectorAll('img')){i.loading='eager';i.style.width='120px';i.style.height='150px';await i.decode()}
 return [...el.querySelectorAll('img')].map(i=>[i.src.split('/').pop(),i.style.objectViewBox?getComputedStyle(i).objectViewBox:null])
});
assert.equal(rows.length,56);assert.equal(rows.filter(([,v])=>v&&v!=='none').length,21);
if(process.argv[3])await p.locator('#cropQA').screenshot({path:process.argv[3]});
console.log('PASS 56 decoded thumbnails and 21 source-specific framing checks')
}finally{if(b)await b.close();server.server.close()}})().catch(e=>{console.error(e);process.exitCode=1})
