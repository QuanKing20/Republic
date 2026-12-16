"use strict";
// Consume two outputs from the existing #282 holdout driver. Inputs stay data.
const fs=require("node:fs"),assert=require("node:assert/strict"),cp=require("node:child_process");
const [old,next]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p)));
assert.equal(old.revision,"26a7ae6a3edd20a307e16b17b6e05e200f7c895a");
assert.equal(next.revision,"e628573b5269884e47fdf07fd36d9d0de3f6a2bb");
assert.equal(next.node,old.node);
const git=(...args)=>cp.execFileSync("git",args,{encoding:"utf8"}).trim();
assert.equal(git("diff","--name-only",old.revision,next.revision,"--","src","tools/dev"),"");
const prior=new Set([...require("../foundry-review/holdout-retrieval.json").rows,...require("../../tools/dev/eval/tasks.json").cases].map(t=>t.sha));
assert.equal(old.rows.length,24);assert.equal(next.rows.length,24);
const rows=next.rows.map(({subject,expected,sha,literal,stock,foundry},i)=>{
 const a=old.rows[i];assert.equal(sha,a.sha);assert.equal(subject,a.subject);
 assert.match(sha,/^[a-f0-9]{40}$/);assert(!prior.has(sha));prior.add(sha);
 assert.deepEqual(git("diff-tree","--no-commit-id","--name-only","-r",sha).split("\n").filter(s=>/^src\/[^/]+\.js$/.test(s)),expected);
 assert.deepEqual(a.stock.files,stock.files);assert.deepEqual(a.literal.files,literal.files);
 const cases={literal,stock,foundation:a.foundry,hardened:foundry};
 for(const r of Object.values(cases)){
  assert(r.files.length<=4&&new Set(r.files).size===r.files.length);
  const hits=r.files.filter(p=>expected.includes(p)).length;
  assert.equal(r.recall,hits/expected.length);
  assert.equal(r.first,1+r.files.findIndex(p=>expected.includes(p)));
  assert.equal(r.full,+(hits===expected.length));
  r.misses=r.first?r.first-1:r.files.length;
 }
 return {sha,subject,expected,...cases};
});
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const summary={};
for(const name of ["literal","stock","foundation","hardened"]){
 const a=rows.map(r=>r[name]),times=a.map(r=>r.ms).sort((a,b)=>a-b);
 summary[name]={recall:mean(a.map(r=>r.recall)),complete:a.filter(r=>r.full).length,any:a.filter(r=>r.first).length,
  top:a.filter(r=>r.first===1).length,misses:a.reduce((s,r)=>s+r.misses,0),chars:mean(a.map(r=>r.chars)),medianMs:mean(times.slice(11,13))};
}
const delta=rows.map(r=>r.hardened.recall-r.foundation.recall);
let seed=12345;
const draws=Array.from({length:4000},()=>mean(delta.map(()=>delta[Math.floor(((seed=(seed*1664525+1013904223)>>>0)/4294967296)*24)]))).sort((a,b)=>a-b);
console.log(JSON.stringify({node:old.node,old:old.revision,next:next.revision,summary,vsFoundation:{wins:delta.filter(x=>x>0).length,losses:delta.filter(x=>x<0).length,delta:mean(delta),ci:[draws[100],draws[3900]]},rows},null,1));
