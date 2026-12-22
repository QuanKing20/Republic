"use strict";
const assert=require("node:assert/strict");
const tabs=["Office","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History"],hex=/^[a-f0-9]{64}$/;
const changed=["src/menu.js","src/save-browser.js","src/sim.js","src/ui.js","src/util.js"];
// The run itself compares browser contents; this validates the entire receipt inventory,
// rather than trusting a summary or allowing a missing route to silently pass.
function accept(r){return verify(r,changed)}
function acceptDesktop(r){
 const summary=verify(r,[...changed,"src/save-store.js"].sort());
 assert.equal(r.snapshots.storeSha256,"55b601210abe302ccbfa430efe1f4be12b1a2a046d32dd30dfd92fa69a86757c","desktop save adapter pin");
 for(const c of r.cases){
  assert.ok(r.requests.some(x=>x.k==="profile"&&x.home===c.home&&x.path==="/src/save-store.js"&&x.status===200),"desktop save adapter not served");
 }
 return summary;
}
function verify(r,expected){
 assert.ok(r&&r.environment&&typeof r.environment.chromium==="string"&&r.environment.chromium&&/^[a-f0-9]{40}$/.test(r.environment.checkout),"missing executed browser/checkout");
 assert.ok(hex.test(r.snapshots?.baseline)&&hex.test(r.snapshots?.profile)&&r.snapshots.baseline!==r.snapshots.profile,"missing distinct runtime snapshots");assert.deepEqual([...r.snapshots.changed].sort(),expected);assert.ok(Number.isInteger(r.snapshots.files)&&r.snapshots.files>70,"snapshot file inventory");
 assert.deepEqual(r.errors,[],"page/console errors");assert.ok(Array.isArray(r.requests)&&r.requests.length>0&&r.requests.every(x=>Number.isInteger(x.status)&&x.status>=200&&x.status<400),"failed or missing requests");
 assert.deepEqual(r.cases.map(c=>c.home).sort(),["CA","OH"],"both required natural careers");
 for(const c of r.cases){
  assert.deepEqual(c.flags.baseline,{idb:false,worker:false,ui:false,power:"off"});assert.deepEqual(c.flags.profile,{idb:true,worker:true,ui:true,power:"off"});
  assert.deepEqual(c.navigation.map(n=>n.tab),tabs,"all required route pairs, in order");
  assert.deepEqual(c.steps.map(s=>s.label),["wizard",...tabs,"real-quarter"],"all ordered state checkpoints");
  assert.equal(c.steps.at(-1).q,1,"real quarter advanced");
  for(const s of c.steps)assert.ok(Number.isInteger(s.q)&&hex.test(s.hash)&&s.hash===s.baseHash&&s.hash===s.profileHash,"state pair mismatch");
  for(const n of c.navigation){assert.ok(n.pixelExact&&n.domExact&&!n.overflow&&Array.isArray(n.broken)&&n.broken.length===0,"rendered parity regression: "+c.home+" "+n.tab);assert.ok(hex.test(n.hashes?.baseline)&&n.hashes.baseline===n.hashes.profile,"pixel hash mismatch");assert.ok(hex.test(n.domHashes?.baseline)&&n.domHashes.baseline===n.domHashes.profile,"DOM hash mismatch")}
  assert.ok(c.continueExact&&c.rollbackExact&&hex.test(c.after),"persistence");assert.deepEqual(c.rollbackFlags,{ui:false,worker:false});
  assert.ok(r.requests.some(x=>x.k==="profile"&&x.home===c.home&&x.path==="/src/save-worker.js"&&x.status===200),"worker script not actually served");
 }
 return {careers:r.cases.length,routePairs:r.cases.reduce((n,c)=>n+c.navigation.length,0),statePairs:r.cases.reduce((n,c)=>n+c.steps.length,0),continue:r.cases.filter(c=>c.continueExact).length,rollback:r.cases.filter(c=>c.rollbackExact).length}
}
module.exports={accept,acceptDesktop};
