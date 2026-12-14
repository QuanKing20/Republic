// Run with cwd at the reviewed candidate. Read the actual full plan from the trusted QA source.
const fs=require('fs'),vm=require('vm'),root=process.cwd(),crypto=require('crypto');
const {STRATEGIES}=require(root+'/tools/qa/play/strategies'),{balance}=require(root+'/tools/qa/lab/distributed-careers');
const src=fs.readFileSync('tools/qa/qa.js','utf8');
const code=src.slice(src.indexOf("const MATRIX"),src.indexOf("\n}",src.indexOf("function plan(mode)"))+2);
const plan=m=>vm.runInNewContext(code+'\nplan("'+m+'")',{STRATEGIES,opt:{}});
const jobs=plan("full"),key=j=>crypto.createHash('sha1').update(JSON.stringify(j)).digest('hex').slice(0,16);
const p=require(root+'/tools/ci/simulation-times-242.json'),q=require('./proof.json');
const rows=[];
for(const profile of [p,q]){
 const actual=profile.durations;
 if(!jobs.every(j=>actual[key(j)])||jobs.length!==109||q.caseDigest!==p.caseDigest)throw Error('plan');
 for(const n of [4,5,6])for(const weight of [false,true]){
  const shards=balance(jobs,n,weight?p.durations:{});
  const ratios=[];
  const times=shards.map(s=>{let a=[0,0,0],r=[];for(const j of s.cases){
   a[a.indexOf(Math.min(...a))]+=actual[key(j)];r.push(actual[key(j)]/p.durations[key(j)])
  }ratios.push(+r.sort((a,b)=>a-b)[Math.floor(r.length/2)].toFixed(3));return Math.round(Math.max(...a)/1000)});
  rows.push({run:profile.run,workerMinutes:+(Object.values(actual).reduce((a,b)=>a+b)/60000).toFixed(2),n,weight,times,critical:Math.max(...times),medianRelativeTo242:ratios})
 }
}
console.log(JSON.stringify({quickOverlap:plan('quick').filter(j=>jobs.map(key).includes(key(j))),rows},null,2))
