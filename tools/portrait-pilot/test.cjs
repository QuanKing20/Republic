const assert=require('node:assert/strict'),{plan,audit}=require('./queue.cjs'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const ids=['pilot3001'],dir=fs.mkdtempSync(path.join(os.tmpdir(),'pilot-'));
try{
 const check=v=>audit(dir,v,ids),v={};
 assert.equal(check(v).need.length,3);
 const write=s=>{const f=ids[0]+s+'.webp';fs.writeFileSync(path.join(dir,f),s);v[f]={status:'pass',sha256:require('crypto').createHash('sha256').update(s).digest('hex')}};
 for(const s of 'adg')write(s);
 assert.equal(check({}).review.length,3);
 assert.equal(check(v).need.length,4);
 for(const s of 'bcef')write(s);
 assert.deepEqual(check(v).ready,ids);
 v['pilot3001c.webp'].status='reject';
 assert.deepEqual(check(v).need,['pilot3001c.webp']);
 fs.writeFileSync(path.join(dir,'pilot3001c.webp'),'retry');
 assert.deepEqual(check(v).review,['pilot3001c.webp']);
 assert.deepEqual(check(v).ready,[]);
 assert.equal(plan(require('./cast.json').map(x=>x.i),()=> 'missing').need.length,60);
 console.log('PASS anchor barrier, resume, 1-frame repair, changed art invalidates review, 20-person cold start');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
const {jobs,run}=require('./local.cjs');
const entry={i:'studio0001'};
const stages=[...'abcdefg'].map(stage=>({stage,id:entry.i,file:entry.i+stage+'.webp',width:640,height:800}));
assert.deepEqual(jobs({new:[{entry,stages}]},dir,{}),[{i:entry.i,stages:['a','d','g']}]);
(async()=>{
 for(const slots of [1,2]){
  let active=0,peak=0;
  await run([1,2,3,4],slots,async()=>{peak=Math.max(peak,++active);await new Promise(r=>setTimeout(r,10));active--});
  assert.equal(peak,slots);
 }
 const pending=[1,2,3];
 await assert.rejects(run(pending,1,async()=>{throw Error('GPU failure')}));
 assert.deepEqual(pending,[2,3]);
 console.log('PASS simulated local queue concurrency and failure pause');
})();
