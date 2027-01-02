const assert=require('node:assert/strict');
const people=require('./cast.json').concat(require('../portrait-reconciliation/cast.json'));
module.exports=async function check(page){
 for(const {i:id} of people){
  await page.evaluate(id=>{startFresh();ngPid(id);NG.nm="Portrait Review";wzSet(1)},id);
  const strip=page.locator('#ng-timeline');
  const paths=await strip.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
   await img.decode();
   if(img.naturalWidth<640||img.naturalHeight<800||img.getBoundingClientRect().width===0)throw Error(img.src);
   return new URL(img.src).pathname.split('/').pop();
  })));
  assert.deepEqual(paths,[...'abcdefg'].map(s=>id+s+'.webp'));
  if(process.env.FEDERALIS_AGE_SHOTS)await strip.screenshot({path:process.env.FEDERALIS_AGE_SHOTS+'/'+id+'.png'});
 }
 console.log('PASS all 34 new creator timelines in chronological order');
};
