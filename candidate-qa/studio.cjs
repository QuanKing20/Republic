'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const studio=require('../tools/local-workers/studio.cjs'),core=require('../tools/local-workers/core.cjs'),worker=require('../tools/local-workers/worker.cjs'),board=require('../tools/republic-inbox.cjs');
async function test(root,browser){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-'));
 try{
 const sha='c'.repeat(40),n=866,id=n+'-'+sha;
 const pr={number:n,user:{login:'QuanKing20'},head:{sha,repo:{full_name:'QuanKing20/Republic'},ref:'chatgpt/test'},state:'open'};
 const tasks=new Map(),messages=[];
 const io={read:()=>tasks,recent:()=>[pr],files:()=>[{filename:'desktop-preview/src/menu.js'}],pull:()=>pr,
 snapshot:()=>root,browser:()=>browser,suggest:async()=> 'offline',
 receipt:()=> 'https://github.com/QuanKing20/Republic/issues/63#issuecomment-123',
 send:async ([role,op,...args])=>{
   const to=op==='REQUEST'?args.shift():tasks.get(args[0]).from;
   const line=['R1',role,to,args[0],op,...args.slice(1)].join(' ');
   messages.push(line);assert.ok(board.apply(tasks,line,messages.length),line);
 }};
 const baseline=core.sha(core.read(root,core.inventory));
 assert.throws(()=>studio.edit('localdev','unknown',''));
 assert.throws(()=>studio.edit('other','',''));
 const one=studio.build(root,path.join(dir,'solo'),['localqa']);
 const integrated=core.read(root,'src/menu.js').includes('rp-promises')&&core.read(root,'src/menu.js').includes('function republicBattlegrounds(');
 if(integrated)assert.equal(one,null);
 else{
  assert.deepEqual(one.applied,['localqa']);
  assert.equal(studio.edit('localqa',one.overlay['src/menu.js'],one.overlay['src/preview.css']),null);
 }
 await worker.cycle('localdev',io,dir);
 const report=path.join(dir,'reports',id);
 assert.equal(!!JSON.parse(fs.readFileSync(path.join(report,'development.json'))).developer,!integrated);
 await worker.cycle('localqa',io,dir);
 const qa=JSON.parse(fs.readFileSync(path.join(report,'qa.json')));
 if(integrated)assert.deepEqual(qa.studio.applied,['existing']);
 assert.equal(qa.browser,'passed',JSON.stringify(qa.studio?.check));
 assert.equal(tasks.get('V5QA-'+id).status,'DONE');
 const omitted=qa.before.omitted.length>0;
 if(omitted)assert.equal(board.inbox(tasks,'chatgpt').length,1);
 assert.equal(tasks.size,omitted?4:3);
 const digest=core.sha(qa.studio.files['src/menu.js']+qa.studio.files['src/preview.css']);
 await studio.route(io,id,io.receipt(),digest);
 assert.equal(messages.length,omitted?6:5);
 for(const [role,buff] of [['localdev','buff1'],['localqa','buff2']]){
   const [task]=board.inbox(tasks,buff);
   assert.equal(task.from,role);
   await io.send([buff,'ACK',task.key,'review']);
   await io.send([buff,'DONE',task.key,io.receipt()]);
   assert.equal(studio.replies(tasks,role)[0].status,'DONE');
   assert.equal(await worker.cycle(role,io,dir),'idle');
   assert.equal(JSON.parse(fs.readFileSync(path.join(dir,role+'-reviews.json')))[0].status,'DONE');
 }
 assert.equal(baseline,core.sha(core.read(root,core.inventory)));
 console.log('PASS real desktop cycle, verified menu, two desktop sizes, simulated Buff 1/2 round trips, replay suppression, source preserved',qa.studio.files,qa.studio.check.http);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports=test;
if(require.main===module)test(path.resolve('desktop-preview'),worker.browser()).catch(e=>{console.error(e);process.exitCode=1});
