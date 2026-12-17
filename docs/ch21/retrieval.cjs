"use strict";
// Run with two clean, trusted worktrees. Preserve the 24 historical CH17 subjects and file order.
const path=require("node:path"), assert=require("node:assert/strict");
const [base,next]=process.argv.slice(2).map(p=>path.resolve(p));
const rows=require(path.join(base,"docs/ch17/retrieval.json")).rows;
assert.equal(rows.length,24);
function trial(root){
 const core=require(path.join(root,"tools/foundry/core"));
 const sha=core.clean();
 const {brief}=require(path.join(root,"tools/foundry/knowledge"));
 let times=[],hits=0,recall=0;
 for(const r of rows){
  const t=performance.now(),{files}=brief(r.subject);
  times.push(performance.now()-t);
  assert.deepEqual(files,r.hardened.files,r.sha);
  const n=r.expected.filter(p=>files.includes(p)).length;
  hits+=+(n>0);recall+=n/r.expected.length;
 }
 times.sort((a,b)=>a-b);
 assert.equal(core.clean(),sha);
 return {sha,hits,recall:recall/rows.length,medianMs:(times[11]+times[12])/2};
}
console.log(JSON.stringify([base,next,next,base].map(trial),null,2));
