'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const worker=require('../tools/local-workers/worker.cjs'),board=require('../tools/republic-inbox.cjs');
const v=require('../tools/local-workers/inspector.cjs'),critic=require('../tools/local-workers/critique.cjs');
async function test(){
 const browser=await worker.browser().launch(),folder=fs.mkdtempSync(path.join(os.tmpdir(),'Inspector-'));
 try{
  const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage();
  const row=()=>({route:'Legislature',width:1280,count:0,overflow:0});
  const broken=row(),clean=row();
  await page.setContent(`<main class="view"><button style="position:absolute;top:30px;left:20px;width:125px;height:40px">Project vote</button>
   <button style="position:absolute;top:30px;left:20px;width:125px;height:40px">Co-sign</button>
   <p style="color:#eee;background:white;font-size:9px">Hard to read</p>
   <h2 style="width:35px;overflow:hidden;white-space:nowrap;margin-top:80px">A truncated heading</h2>
   <span style="display:block;width:10px;word-break:break-all;font-size:18px">02</span>
   <img data-scene="campaign-hq" width="100" height="100" src="data:image/png;base64,AA=="></main>`);
  await v.capture(page,folder,broken,[]);
  await v.finish(page,folder,[broken],{type:2});
  const flags=broken.visual.issues.map(i=>i.kind);
  for(const k of ['bright','covered','tiny','clip','contrast','wrapped','broken'])assert.ok(flags.includes(k),k);
  assert.ok(broken.visual.issues.find(i=>i.kind==='covered').hard);
  await page.setContent('<style>body{background:linear-gradient(45deg,#081226,#5c4631)}</style><main class="view"><button>Project vote</button> <button>Co-sign</button><h2>Heading</h2></main>');
  await page.evaluate(()=>{const c=document.createElement('canvas');for(const name of ['One','Two']){const img=new Image();img.src=c.toDataURL();img.className='pt';img.alt='Portrait of '+name;img.dataset.scene='wrong';document.querySelector('main').append(img)}});
  await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()))});
  const check=await page.evaluate(v.inspectDOM,'legislative-chamber');
  assert.ok(check.issues.some(i=>i.kind==='scene'));
  assert.equal(v.matchPortraits(check.portraits,[]).length,1);
  await page.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.remove()));
  await v.capture(page,folder,clean,[]);await v.finish(page,folder,[clean]);
  assert.deepEqual(clean.visual.issues,[]);
  assert.equal(critic.compare([broken],[clean]).absent.length,flags.length);
  await page.setContent('<main class="view"></main>');
  const blank=row();await v.capture(page,folder,blank,[]);await v.finish(page,folder,[blank]);
  assert.ok(blank.visual.issues.some(i=>i.kind==='blank'&&i.hard));
  const request=async(url,options)=>{
   assert.ok(url.startsWith('http://127.0.0.1:11434/'));
   if(url.endsWith('tags'))return {json:async()=>({models:[{name:'qwen3-vl:8b-instruct'}]})};
   assert.equal(JSON.parse(options.body).images.length,1);
   return {json:async()=>({response:JSON.stringify({observation:'blank',location:'<img>',problem:'white',fix:'check render'})})};
  };
  const status=await critic.critique([blank],folder,request);
  assert.equal(status.reviewed,1);
  assert.ok(critic.render([blank],status).includes('&lt;img&gt;'));
  assert.ok(v.summary([blank]).hard);
  assert.equal((await critic.critique([blank],folder,async()=>{throw Error()})).reviewed,1);
  fs.unlinkSync(path.join(folder,"vision-progress.json"));
  assert.equal((await critic.critique([blank],folder,async()=>{throw Error()})).reviewed,0);
  const tasks=new Map(),id='885-'+'1'.repeat(40),url='https://github.com/QuanKing20/Republic/issues/63#issuecomment-1';
  const io={read:()=>tasks,send:async([from,op,to,key,msg])=>assert.ok(board.apply(tasks,['R1',from,to,key,op,msg].join(' '),1))};
  for(const valid of [false,true,true]){
   await critic.route(io,id,{...v.summary([blank]),status,advisories:1},url,()=>valid);
   assert.equal(tasks.size,valid?2:0);
  }
  for(const {key,to} of tasks.values()){
   assert.ok(board.apply(tasks,'R1 '+to+' localqa '+key+' ACK testing',2));
   assert.ok(board.apply(tasks,'R1 '+to+' localqa '+key+' DONE '+url,3));
  }
  console.log('PASS defects, negative control, correction, AI isolation, 2 review lanes and receipts');
 }finally{await browser.close();fs.rmSync(folder,{recursive:true,force:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1});
// Optional archived CH55 rendered-card metadata, verified by digest.
if(process.argv[2]){
 const bytes=fs.readFileSync(process.argv[2]);
 assert.equal(require('../tools/local-workers/core.cjs').sha(bytes),'7a0a78090283ce94ab782b8f7fa7ab3848209e43b9e8eb7fbdcdcd6113d3f062');
 const pairs=v.matchPortraits(JSON.parse(bytes).map(c=>({name:c.name,file:c.img,route:'People'})),[]);
 assert.deepEqual(pairs.map(p=>[p.target,p.detail.split(' /')[0]].sort().join('|')).sort(),['Imani Barlow|Opal Quigley','Joan Cole|Pat Patel','Celeste Sandoval|Imani Castillo'].sort());
 console.log('PASS archived CH55 exact names, 3 pairs out of 36 cards');
}
