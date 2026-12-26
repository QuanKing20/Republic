'use strict';
const assert=require('node:assert/strict'),board=require('../tools/republic-inbox.cjs'),{inspect}=require('../tools/republic-review.cjs');
const sha='a'.repeat(40),base='https://github.com/QuanKing20/Republic/issues/63#issuecomment-';
const owner={login:'QuanKing20'},link='https://api.github.com/repos/QuanKing20/Republic/issues/63';
const row=(id,body)=>({user:owner,created_at:'x',updated_at:'x',id,body,issue_url:link});
const records={
 'pulls/42':{number:42,user:owner,state:'open',head:{sha,repo:{full_name:'QuanKing20/Republic'}}},
 'issues/comments/1':row(1,'[Republic local test] PR #42 '+sha),
 'issues/comments/8':row(8,'Review #42 '+sha+' with an open defect')
};
const rows=[row(2,'R1 localdev buff1 t REQUEST Source PR and SHA 42-'+sha+'. See '+base+'1'),
 row(3,'R1 buff1 localdev t ACK checking'),row(9,'R1 buff1 localdev t DONE '+base+'8')];
const check=(data,extra={})=>inspect(board.fold(data),k=>({...records,...extra})[k]);
assert.equal(check(rows).items[0].result,'inspect-findings');
assert.equal(check(rows.slice(0,2)).items[0].result,'awaiting-review');
assert.equal(check([...rows.slice(0,2),row(7,'R1 buff1 localdev t BLOCKED conflict')]).items[0].result,'blocked');
assert.equal(check(rows,{'pulls/42':{...records['pulls/42'],state:'closed'}}).items[0].result,'superseded');
for(const patch of [{user:{login:'visitor'}},{updated_at:'z'},{issue_url:link+'0'},{body:'#420 '+sha},{body:'#42 '+'b'.repeat(40)}]){
 const r=check(rows,{'issues/comments/8':{...records['issues/comments/8'],...patch}});
 assert.equal(r.items[0].result,'review-evidence-missing');assert.equal(r.reports.length,0);
}
assert.equal(inspect(board.fold(rows),()=>{throw Error()}).items[0].result,'lookup-failed');
const other=rows.map(r=>({...r,body:r.body.replace(' t ',' u ')}));
assert.equal(check([...rows,...other]).reports[0].keys.length,2);
assert.equal(board.fold([row(10,'R1 chatgpt opencode hello REQUEST Review only')]).size,1);
console.log('PASS routing, review evidence, deduplication, stale revisions, edit and identity checks, outage');
async function v5(){
 const route=require('../tools/local-workers/critique.cjs').route;
 const comments=[],key='42-'+sha;
 const io={read:()=>board.fold(comments),send:args=>{
  const [from,op,to,id,note]=args;
  comments.push(row(comments.length+2,['R1',from,to,id,op,note].join(' ')));
 }};
 const info={hard:0,count:0,counts:{},routes:[],status:{state:'offline',reviewed:0},advisories:0};
 for(let i=0;i<2;i++)await route(io,key,info,base+'1',()=>true);
 assert.equal(comments.length,2);
 const record={'issues/comments/1':row(1,'[Republic local localqa-test] PR #42 '+sha)};
 const pending=check(comments,record);
 assert.deepEqual(pending.items.map(i=>i.result),['awaiting-review','awaiting-review']);
 assert.equal(pending.lanes.length,4);
 assert.equal(pending.queue.length,2);
 for(const c of comments){
  for(const [a,b] of [['Preview 42','Preview 43'],['VIS5-buff','VIS5-wrong']])
   assert.equal(check([{...c,body:c.body.replace(a,b)}],record).items[0].result,'unrecognized-request');
 }
 assert.equal(check(comments).items[0].result,'worker-receipt-missing');
 const k='VIS5-buff1-'+key;
 comments.push(row(4,'R1 buff1 localqa '+k+' ACK checking'),row(9,'R1 buff1 localqa '+k+' DONE '+base+'8'));
 const done=check(comments,record);
 assert.equal(done.reports.length,1);
 assert.equal(done.queue.length,1);
 assert.equal(done.lanes[3].result,'awaiting-review');
 assert.equal(done.lanes[2].result,'inspect-findings');
 assert.equal(check(comments,{...record,'issues/comments/8':row(8,'[Republic local localqa-alt] PR #42 '+sha)}).reports.length,0);
 comments.length=0;
 await route(io,key,info,base+'1',()=>true,'localdev');
 await route(io,key,info,base+'1',()=>true,'localqa');
 assert.equal(comments.length,2);
 const dev={'issues/comments/1':row(1,'[Republic local localdev-test] PR #42 '+sha)};
 assert.equal(check(comments,dev).lanes[1].result,'awaiting-review');
 assert.equal(check(comments,record).lanes[1].result,'worker-receipt-missing');
 assert.equal(check(comments,record).lanes[2].result,'awaiting-review');
 console.log('PASS actual VIS5 dispatch, duplicate suppression, lane isolation, evidence ordering and pending queue');
}
v5().catch(e=>{console.error(e);process.exitCode=1});
