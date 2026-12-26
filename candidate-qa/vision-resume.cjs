'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const ai=require('../tools/local-workers/critique.cjs'),{sha}=require('../tools/local-workers/core.cjs');
const routes=['Office','Stories','People','Elections','Legislature','Draft','Laws','Executive','Courts','Justice','State','Economy','Energy','News','History'];
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'republic-vision-'));
 try{
 const rev='a'.repeat(40),folder=path.join(dir,'reports','891-'+rev,'layout'),file=path.join(folder,'inspection.json');
 fs.mkdirSync(folder,{recursive:true});
 const rows=routes.flatMap(route=>[1440,1280].map(width=>{
  const file=route+'-'+width,bytes=process.argv[2]?fs.readFileSync(path.join(process.argv[2],file+'.png')):Buffer.from(file);
  fs.writeFileSync(path.join(folder,file+'.png'),bytes);
  return {route,width,count:0,visual:{file,hash:sha(bytes),issues:[],score:100,scores:{}}};
 }));
 const load=()=>JSON.parse(fs.readFileSync(file));
 const info={status:{state:'partial',reviewed:0},hard:2,count:2,counts:{covered:2},routes:[],change:null};
 fs.writeFileSync(file,JSON.stringify({rows,info}));
 const sent=[],io={pull:()=>({state:'open',head:{sha:rev,repo:{full_name:'QuanKing20/Republic'}}}),receipt:(k,v)=>sent.push([k,v])};
 let calls=0;
 const request=async(url,options)=>{
  assert.ok(url.startsWith('http://127.0.0.1:11434/api/'));
  assert.equal(options.redirect,'error');
  if(url.endsWith('tags'))return {json:async()=>({models:[{name:'qwen3-vl:8b-instruct'}]})};
  const b=JSON.parse(options.body);assert.equal(b.images.length,1);assert.equal(b.format.type,'object');
  assert.ok(rows.some(row=>row.visual.hash===sha(Buffer.from(b.images[0],'base64'))));
  calls++;
  if(calls===33){assert.match(b.prompt,/one short clause/);assert.ok(b.options.num_predict>240)}
  if(calls===1)throw Object.assign(Error(),{name:'TimeoutError'});
  if(calls===2)return {ok:false,status:500};
  if(calls===3)return {json:async()=>({response:'{}'})};
  if(calls===4)return {json:async()=>({response:'invalid'})};
  if(calls===5)return {json:async()=>({done_reason:'length'})};
  return {json:async()=>({response:JSON.stringify({location:'<title>',observation:'<img>',problem:'',fix:''})})};
 };
 assert.equal(await ai.resume(dir,{...io,pull:()=>({state:'closed'})},request),'idle');
 await ai.resume(dir,io,request);
 assert.equal(calls,30);
 assert.equal(load().info.status.reviewed,25);
 assert.deepEqual(load().info.status.errors,{timeout:1,'http-500':1,'invalid-answer':1,'bad-json':1,truncated:1});
 await ai.resume(dir,io,request);
 assert.equal(calls,35);assert.equal(load().info.status.reviewed,30);
 assert.equal(load().info.hard,2);assert.equal(load().info.status.state,'complete');
 assert.equal(await ai.resume(dir,io,request),'idle');assert.equal(sent.length,2);
 assert.ok(!JSON.stringify(sent).includes('img'));
 assert.ok(fs.readFileSync(path.join(folder,'index.html'),'utf8').includes('&lt;img&gt;'));
 const dev=path.join(path.dirname(folder),'dev-layout');
 fs.cpSync(folder,dev,{recursive:true});
 fs.rmSync(path.join(dev,'vision-progress.json'));
 fs.rmSync(path.join(dev,'complete.sent'));
 fs.writeFileSync(path.join(dev,'inspection.json'),JSON.stringify({rows,info}));
 await ai.resume(dir,io,request);
 assert.equal(calls,65);
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'localdev-vision.json'))).reviewed,30);
 assert.equal(sent.length,3);assert.match(sent[2][0],/^dev-vision-/);
 assert.equal(await ai.resume(dir,io,request),'idle');
 fs.writeFileSync(path.join(folder,'Office-1440.png'),'changed');
 await ai.resume(dir,io,request);
 assert.equal(load().info.status.reviewed,29);
 assert.equal(load().info.status.errors['image-changed'],1);
 const duplicate=fs.readFileSync(path.join(folder,'Office-1280.png'));
 fs.writeFileSync(path.join(folder,'Office-1440.png'),duplicate);
 rows[0].visual.hash=sha(duplicate);
 const status=await ai.critique(rows,folder,request);
 assert.equal(status.reviewed,29);
 assert.equal(status.errors['duplicate-image'],1);
 console.log('PASS 30 inputs, five failure modes, retry only five, cached 30/30, stale head, tamper, escaping, no duplicate receipt');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
