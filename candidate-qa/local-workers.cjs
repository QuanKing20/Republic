'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const core=require('../tools/local-workers/core.cjs'),w=require('../tools/local-workers/worker.cjs'),board=require('../tools/republic-inbox.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'Republic-test-'));
const write=(k,b)=>{const p=path.join(dir,'site',k);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b)};
async function test(){
  const root=path.join(dir,'site'),out=path.join(dir,'temp');
  const html='<button>New career</button><link rel="stylesheet" href="src/test.css"><script src="src/test.js"></script>';
  write('index.html',html);write('src/test.css','body{color:black}');write('src/test.js','"use strict";');
  const inv=JSON.stringify({'index.html':core.sha(html),'src/test.js':core.sha('old')});
  write(core.inventory,inv);write(core.launcher,'const INVENTORY_SHA="'+core.sha(inv)+'";');
  const checks=core.prepare(root,out);
  assert.deepEqual(checks.stale,['src/test.js']);assert.deepEqual(checks.omitted,['src/test.css']);
  const browser=process.argv.includes('--browser')?w.browser():null;
  if(process.argv.includes('--browser'))assert.ok(browser,'Chrome or Edge required');
  const report=await core.verify(root,out,browser);
  assert.equal(report.http,2);assert.ok(report.after.ok);
  if(browser)assert.equal(report.browser,'passed');
  fs.appendFileSync(path.join(out,'inventory.json'),' ');
  assert.equal((await core.verify(root,out)).after.pinOK,false);
  assert.equal(fs.readFileSync(path.join(root,core.inventory),'utf8'),inv);
  assert.throws(()=>core.safe('../escape'));
  assert.equal(w.command('CHECK #861 ; npm start'),null);
  assert.equal(w.command('CHECK #861 '+'a'.repeat(40)+' && calc'),null);
  const sha='b'.repeat(40), pr={state:'open',user:{login:'QuanKing20'},head:{repo:{full_name:'QuanKing20/Republic'},ref:'freebuff/example',sha},number:861};
  assert.equal(w.eligible({...pr,user:{login:'someone'}}),false);
  const tasks=new Map();let sent=0,receipts=0;
  const io={read:()=>tasks,recent:()=>[pr],files:()=>[{filename:'desktop-preview/src/test.js'}],pull:()=>pr,
    snapshot:()=>root,suggest:async()=> 'offline',browser:()=>null,
    receipt:()=>{receipts++;return 'https://github.com/QuanKing20/Republic/issues/63#issuecomment-123'},
    send:async ([who,op,...rest])=>{
      const dest=op==='REQUEST'?rest.shift():tasks.get(rest[0]).from;
      assert.ok(board.apply(tasks,['R1',who,dest,rest[0],op,...rest.slice(1)].join(' '),++sent));
    }};
  await w.cycle('localdev',io,dir);
  assert.equal(tasks.size,1);
  assert.equal(await w.cycle('localdev',io,dir),'idle');
  await assert.rejects(w.cycle('localqa',{...io,snapshot:()=>{throw Error('connection lost')}},dir));
  assert.equal([...tasks.values()][0].status,'ACK');
  await w.cycle('localqa',io,dir);
  assert.equal(receipts,1);
  assert.equal([...tasks.values()][0].status,'BLOCKED');
  assert.equal(board.inbox(tasks,'chatgpt').length,1);
  assert.equal(await w.cycle('localqa',io,dir),'idle');
  await io.send(['buff1','REQUEST','localqa','moved','CHECK #861 '+'c'.repeat(40)]);
  await w.cycle('localqa',io,dir);assert.equal(tasks.get('moved').status,'BLOCKED');
  await io.send(['buff2','REQUEST','localqa','verify','CHECK #861 '+sha]);
  if(browser){
    await w.cycle('localqa',{...io,browser:()=>browser},dir);
    assert.equal(tasks.get('verify').status,'DONE');
  }
  const model=await w.suggest(out,'diff',async url=>({json:async()=>url.endsWith('tags')?{models:[{name:'qwen3.5:9b'}]}:{response:'proposal only'}}));
  assert.match(model,/saved locally/);
  assert.equal(await w.suggest(out,'diff',async()=>{throw Error()}),'local inference unavailable');
  console.log('PASS simulated handoff, restart, duplicate suppression, invalidation, tamper, model transport and isolation. Browser:',report.browser);
  if(process.argv.includes('--preview')){
    const preview=path.resolve('desktop-preview'),dest=path.join(dir,'preview');
    core.prepare(preview,dest);
    const real=await core.verify(preview,dest,browser);
    console.log(JSON.stringify(real));
    assert.ok(real.after.ok&&real.http>150);
    if(browser)assert.equal(real.browser,'passed');
  }
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
