'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {execFileSync}=require('node:child_process');
const C=require('../tools/qa/agent-continuity.cjs');
const branch='freebuff/art-critic-pilot', assignment='ART-CRITIC-DEC9';
function fixture(t){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'republic-continuity-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const root=path.join(tmp,'worktree with spaces'), store=path.join(tmp,'outside');
  fs.mkdirSync(root);
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe']}).trim();
  git('init','-b',branch);git('config','user.name','Continuity test');git('config','user.email','test@example.invalid');
  git('remote','add','origin','https://github.com/QuanKing20/Republic.git');
  fs.writeFileSync(path.join(root,'tracked.txt'),'base\n');git('add','tracked.txt');git('commit','-m','base');
  const args={lane:'2',assignment,root,branch,done:'Measured actual captures',next:'Review hierarchy and preserve all choices',tests:'9 tests passed; reported only'};
  return {root,store,git,args};
}
test('checkpoint survives a new session and preserves dirty local work',t=>{
  const f=fixture(t), local=path.join(f.root,'unfinished.txt');
  fs.writeFileSync(local,'unpublished work');
  const before=f.git('status','--porcelain');
  const saved=C.save(f.args,f.store), r=C.resume({lane:'2',assignment},f.store);
  assert.equal(r.root,fs.realpathSync(f.root));assert.equal(r.branch,branch);
  assert.equal(r.checkpointHead,f.git('rev-parse','HEAD'));assert.equal(r.dirtyAtCheckpoint,true);assert.equal(r.dirtyNow,true);
  assert.equal(fs.readFileSync(local,'utf8'),'unpublished work');assert.equal(f.git('status','--porcelain'),before);
  assert.match(C.brief(r),/Verified local worktree/);assert.match(C.brief(r),/unverified data/);
  assert.ok(fs.existsSync(saved.file));assert.ok(!saved.file.startsWith(f.root+path.sep));
});
test('subsequent commits can resume, and earlier checkpoints remain intact',async t=>{
  const f=fixture(t), first=C.save(f.args,f.store);
  fs.appendFileSync(path.join(f.root,'tracked.txt'),'next\n');f.git('add','tracked.txt');f.git('commit','-m','next');
  const r=C.resume({lane:'2',assignment},f.store);assert.notEqual(r.currentHead,r.checkpointHead);
  await new Promise(resolve=>setTimeout(resolve,10));
  const second=C.save({...f.args,root:undefined,branch:undefined,done:'Second checkpoint'},f.store);
  assert.notEqual(first.file,second.file);assert.ok(fs.existsSync(first.file));
  assert.equal(C.resume({lane:'2',assignment},f.store).observations.done,'Second checkpoint');
});
test('wrong origin, branch, or root cannot create a checkpoint',t=>{
  const f=fixture(t);assert.throws(()=>C.save({...f.args,branch:'main'},f.store),/Wrong branch/);
  const sub=path.join(f.root,'sub');fs.mkdirSync(sub);
  assert.throws(()=>C.save({...f.args,root:sub},f.store),/exact repository root/);
  f.git('remote','set-url','origin','https://github.com/other/other.git');
  assert.throws(()=>C.save(f.args,f.store),/Unexpected repository origin/);
  assert.ok(!fs.existsSync(f.store));
});
test('missing, corrupt and cross-assignment checkpoints fail closed',t=>{
  const f=fixture(t);assert.throws(()=>C.resume({lane:'2',assignment},f.store),/No checkpoint/);
  const s=C.save(f.args,f.store);
  assert.throws(()=>C.resume({lane:'1',assignment},f.store),/No checkpoint/);
  assert.throws(()=>C.resume({lane:'2',assignment:'OTHER-ASSIGNMENT'},f.store),/No checkpoint/);
  const r=JSON.parse(fs.readFileSync(s.file,'utf8'));r.next='changed';
  fs.writeFileSync(s.file,JSON.stringify(r));
  assert.throws(()=>C.resume({lane:'2',assignment},f.store),/checksum invalid/);
  assert.throws(()=>C.save(f.args,f.store),/checksum invalid/);
});
test('rewound or divergent branch cannot be presented as continuation',t=>{
  const f=fixture(t), original=f.git('rev-parse','HEAD');
  fs.appendFileSync(path.join(f.root,'tracked.txt'),'next\n');f.git('add','tracked.txt');f.git('commit','-m','next');
  C.save(f.args,f.store);
  // Deliberately rewind a disposable fixture, never a real worktree.
  f.git('reset','--hard',original);
  assert.throws(()=>C.resume({lane:'2',assignment},f.store),/merge-base failed/);
});
test('invalid assignment IDs and argument injection are refused',t=>{
  const f=fixture(t);assert.throws(()=>C.save({...f.args,assignment:'../../other'},f.store),/assignment ID/);
  assert.throws(()=>C.parse(['resume','--lane','2','--lane','1']),/duplicate/);
  assert.throws(()=>C.save({...f.args,next:'one\nother'},f.store),/single line/);
});
