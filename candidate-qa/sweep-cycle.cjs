'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const worker=require('../tools/local-workers/worker.cjs'),board=require('../tools/republic-inbox.cjs'),sweep=require('../tools/local-workers/sweep.cjs');
async function run(root,dir,browser,expected){
 const sha='a'.repeat(40),n=881,id=n+'-'+sha;
 const pr={number:n,user:{login:'QuanKing20'},head:{sha,repo:{full_name:'QuanKing20/Republic'},ref:'chatgpt/fixture'},state:'open'};
 const tasks=new Map();let serial=0;
 const io={read:()=>tasks,pull:()=>pr,recent:()=>[pr],files:()=>[{filename:'desktop-preview/src/menu.js'}],suggest:async()=> 'offline',snapshot:()=>root,browser:()=>browser,sweep:sweep.run,
 receipt:()=> 'https://github.com/QuanKing20/Republic/issues/63#issuecomment-123',
 send:async ([role,op,...args])=>{
  const to=op==='REQUEST'?args.shift():tasks.get(args[0]).from;
  assert.ok(board.apply(tasks,['R1',role,to,args[0],op,...args.slice(1)].join(' '),++serial));
 }};
 await io.send(['chatgpt','REQUEST','localdev','developer-check','CHECK #'+n+' '+sha]);
 await worker.cycle('localdev',io,dir);
 assert.equal(tasks.get('VIS5-buff2-'+id).from,'localdev');
 assert.equal(tasks.has('VIS5-buff1-'+id),false);
 await worker.cycle('localqa',io,dir);
 const qa=JSON.parse(fs.readFileSync(path.join(dir,'reports',id,'qa.json')));
 console.log(qa.layout,qa.browser);
 const dev=JSON.parse(fs.readFileSync(path.join(dir,'reports',id,'development.json')));
 for(const record of [dev,qa]){
  assert.equal(record.layout.visual.status.classified,30);
  assert.notEqual(record.layout.visual.status.state,'off');
 }
 assert.equal(qa.layout.agrees,true);
 assert.equal(qa.layout.screens,30);
 for(const to of ['buff1','buff2'])assert.equal(tasks.get('VIS5-'+to+'-'+id).status,'REQUEST');
 assert.equal(tasks.get('VIS5-buff1-'+id).from,'localqa');
 assert.equal([...tasks.keys()].filter(k=>k.startsWith('VIS5-')).length,2);
 assert.equal(qa.browser,'passed');
 assert.equal(qa.layout.original,expected);
 if(expected)assert.equal(qa.layout.trial,0);
 assert.equal(tasks.has('LAYOUT-'+id),!!expected||!!qa.layout.visual.hard);
 assert.equal(tasks.get('V5QA-'+id).status,expected||qa.layout.visual.hard?'BLOCKED':'DONE');
 assert.equal(await worker.cycle('localdev',io,dir),'idle');
 console.log('PASS independent V5 passes and routing',expected);
}
module.exports=run;
if(require.main===module)run(path.resolve(process.argv[2]),path.resolve(process.argv[3]),worker.browser(),+process.argv[4]).catch(e=>{console.error(e);process.exitCode=1});
