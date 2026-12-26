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
  const visual=t.key.startsWith('VIS5-');
  const m=visual?/\bPreview ([1-9]\d{0,7})-([0-9a-f]{40})\./.exec(t.request):/Source PR and SHA ([1-9]\d{0,7})-([0-9a-f]{40})\./.exec(t.request);
  if(!m||visual&&((t.from==='localdev'&&t.to!=='buff2')||t.key!=='VIS5-'+t.to+'-'+m[1]+'-'+m[2])){record.result='unrecognized-request';continue}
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
   if(!original||visual&&(!original.body.startsWith('[Republic local '+t.from+'-')||original.id>=t.id)||!original.body.startsWith('[Republic local ')||!original.body.includes('PR #'+n+' '+sha)){
    record.result='worker-receipt-missing';continue;
   }
   record.workerReceipt=original.id;
   if(t.status!=='DONE'){record.result=t.status==='BLOCKED'?'blocked':'awaiting-review';continue}
   const report=evidence(t.reply);
   if(!report||report.id===original.id||report.id<=t.id||report.id>=t.last||report.body.startsWith('[Republic local ')){
    record.result='review-evidence-missing';continue;
   }
   record.result='inspect-findings';
   record.report=report.id;
   if(!reports.has(report.id))reports.set(report.id,{id:report.id,keys:[],url:'https://github.com/QuanKing20/Republic/issues/63#issuecomment-'+report.id});
   reports.get(report.id).keys.push(t.key);
  }catch{record.result='lookup-failed'}
 }
 const lanes=[];
 for(const from of ['localdev','localqa'])for(const to of ['buff1','buff2']){
  const all=items.filter(x=>x.from===from&&x.to===to).sort((a,b)=>b.request-a.request);
  const latest=all[0];
  lanes.push({from,to,latest:latest?.key||null,result:latest?.result||'no-direct-request',
   open:all.filter(x=>!['DONE','CANCEL'].includes(x.status)&&x.result!=='superseded').map(x=>x.key)});
 }
 const queue=[];
 for(const t of tasks.values()){
  if(['DONE','CANCEL'].includes(t.status))continue;
  if(!['buff1','buff2','localdev','localqa','opencode'].includes(t.to))continue;
  queue.push({from:t.from,to:t.to,key:t.key,status:t.status,request:t.id,last:t.last});
 }
 return {items,reports:[...reports.values()],lanes,queue};
}
module.exports={inspect};
if(require.main===module){
 try{
  const result=inspect(board.read());
  console.log(JSON.stringify(result,null,2));
  if(result.items.some(x=>['lookup-failed','unrecognized-request','worker-receipt-missing','review-evidence-missing'].includes(x.result)))process.exitCode=1;
 }catch{console.error('Review queue unavailable. Retry with GitHub read access.');process.exitCode=1}
}
