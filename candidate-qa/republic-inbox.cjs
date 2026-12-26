'use strict';
const assert=require('node:assert/strict');
const {fold,inbox,apply}=require('../tools/republic-inbox.cjs');
const row=(id,body)=>({id,body,user:{login:'QuanKing20'},created_at:'t',updated_at:'t'});
const request=row(1,'R1 buff1 buff2 case1 REQUEST Check roster');
const ack=row(3,'R1 buff2 buff1 case1 ACK Checking');
const map=fold([ack,{...request,id:2,body:'R1 buff1 buff2 case1 REQUEST replaced'},request,
 {...request,id:4,user:{login:'other'},body:'R1 buff1 buff2 case1 CANCEL forged'},
 {...request,id:5,updated_at:'later',body:'R1 buff1 buff2 case1 CANCEL edited'}]);
assert.equal(inbox(map,'buff2')[0].request,'Check roster');
assert.equal(map.get('case1').status,'ACK');
assert.equal(inbox(map,'buff1').length,0);
for(const invalid of ['R1 claude buff1 case1 DONE https://github.com/QuanKing20/Republic/pull/855',
  'R1 buff2 buff1 case1 DONE no proof','R1 buff2 buff1 case1 CANCEL wrong sender',
  'R1 buff2 buff1 case1 EXEC whoami','R1 buff2 buff1 case1 REQUEST duplicate',
  'R1 buff2 chatgpt other REQUEST one\nR1 buff2 claude two REQUEST two'])
  assert.equal(apply(map,invalid,6),false);
assert.ok(apply(map,'R1 buff2 buff1 case1 BLOCKED pending update',7));
const done='R1 buff2 buff1 case1 DONE https://github.com/QuanKing20/Republic/pull/855 reviewed';
assert.equal(apply(map,done,8),false);
assert.ok(apply(map,ack.body,9));
assert.ok(apply(map,done,10));
assert.equal(inbox(map,'buff2').length,0);
assert.equal(apply(map,ack.body,11),false);
assert.ok(apply(map,'R1 chatgpt buff1 task2 REQUEST Follow up',12));
assert.ok(apply(map,'R1 chatgpt buff1 task2 CANCEL Superseded',13));
assert.equal(inbox(map,'buff1').length,0);
console.log('PASS routing, duplicate, invalid sender, edit, blocked/resume, evidence, closure, cancellation');

// Check both directions for every laptop worker and reviewer without network writes.
for (const worker of ['localdev','localqa']) for (const buff of ['buff1','buff2']) {
  const key='ST3-'+buff+'-'+'a'.repeat(32);
  const msg='R1 '+worker+' '+buff+' '+key+' REQUEST Independent desktop review';
  const jobs=fold([row(1,msg),row(2,msg)]);
  assert.deepEqual(inbox(jobs,buff).map(t=>t.key),[key]);
  const another=buff==='buff1'?'buff2':'buff1';
  assert.equal(apply(jobs,'R1 '+another+' '+worker+' '+key+' ACK wrong reviewer',3),false);
  assert.ok(apply(jobs,'R1 '+buff+' '+worker+' '+key+' ACK reviewing',4));
  assert.ok(apply(jobs,'R1 '+buff+' '+worker+' '+key+' DONE https://github.com/QuanKing20/Republic/pull/870',5));
  assert.equal(inbox(jobs,buff).length,0);
  assert.ok(apply(jobs,'R1 '+buff+' '+worker+' review-back REQUEST CHECK #870 '+'b'.repeat(40),6));
  assert.equal(inbox(jobs,worker)[0].from,buff);
}
console.log('PASS all four local worker and Freebuff pairings, reverse checks and wrong reviewer rejection');
