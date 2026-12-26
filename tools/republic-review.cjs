'use strict';
// Read-only. R1 DONE closes the communication, never the engineering finding.
const board=require('./republic-inbox.cjs');
const api='repos/QuanKing20/Republic';
const link=/https:\/\/github\.com\/QuanKing20\/Republic\/issues\/63#issuecomment-([1-9]\d{0,15})(?=$|\s)/;
const mutable=c=>!c?.created_at||c.updated_at!==c.created_at||c.user?.login!=='QuanKing20';
function lookup(read){
 const cache=new Map();
 return p=>{if(!cache.has(p))cache.set(p,read(p));return cache.get(p)};
}
function inspect(tasks,read=p=>board.gh([api+'/'+p])){
 const get=lookup(read),items=[],reports=new Map();
 for(const t of tasks.values()){
  if(!['localdev','localqa'].includes(t.from)||!['buff1','buff2'].includes(t.to)||t.status==='CANCEL')continue;
  const record={key:t.key,from:t.from,to:t.to,status:t.status,request:t.id,last:t.last};
  items.push(record);
  const m=/Source PR and SHA ([1-9]\d{0,7})-([0-9a-f]{40})\./.exec(t.request);
  if(!m){record.result='unrecognized-request';continue}
  const n=Number(m[1]),sha=m[2];
  Object.assign(record,{pr:n,sha});
  function evidence(note){
   const id=link.exec(note)?.[1];
   if(!id)return;
   const c=get('issues/comments/'+id);
   if(!mutable(c)&&String(c.id)===id&&c.issue_url==='https://api.github.com/'+api+'/issues/63'&&
     typeof c.body==='string'&&c.body.includes(sha)&&new RegExp('#'+n+'(?![0-9])').test(c.body))return c;
  }
  try{
   const p=get('pulls/'+n);
   if(p.number!==n||p.state!=='open'||p.head?.repo?.full_name!=='QuanKing20/Republic'||p.user?.login!=='QuanKing20'||p.head.sha!==sha){
    record.result='superseded';continue;
   }
   const original=evidence(t.request);
   if(!original||!original.body.startsWith('[Republic local ')||!original.body.includes('PR #'+n+' '+sha)){
    record.result='worker-receipt-missing';continue;
   }
   record.workerReceipt=original.id;
   if(t.status!=='DONE'){record.result=t.status==='BLOCKED'?'blocked':'awaiting-review';continue}
   const report=evidence(t.reply);
   if(!report||report.id===original.id||report.id<=t.id){
    record.result='review-evidence-missing';continue;
   }
   record.result='inspect-findings';
   record.report=report.id;
   if(!reports.has(report.id))reports.set(report.id,{id:report.id,keys:[],url:'https://github.com/QuanKing20/Republic/issues/63#issuecomment-'+report.id});
   reports.get(report.id).keys.push(t.key);
  }catch{record.result='lookup-failed'}
 }
 return {items,reports:[...reports.values()]};
}
module.exports={inspect};
if(require.main===module){
 try{
  const result=inspect(board.read());
  console.log(JSON.stringify(result,null,2));
  if(result.items.some(x=>['lookup-failed','unrecognized-request','worker-receipt-missing','review-evidence-missing'].includes(x.result)))process.exitCode=1;
 }catch{console.error('Review queue unavailable. Retry with GitHub read access.');process.exitCode=1}
}
