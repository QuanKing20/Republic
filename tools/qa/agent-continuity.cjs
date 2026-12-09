#!/usr/bin/env node
'use strict';
// Local-only, durable continuation receipts. Never switches branches, pushes, resets, or launches an agent.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const ORIGIN=/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)QuanKing20\/Republic(?:\.git)?\/?$/i;
const SHA=/^[0-9a-f]{40}$/;
const KEY=/^[A-Za-z0-9][A-Za-z0-9-]{2,63}$/;
const SCHEMA='republic.agent-continuity/1';
const store=()=>path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'Republic','freebuff-improvement','continuity');
function fail(message){throw new Error(message);}
function git(root,...args){try{return execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:8*1024*1024});}catch(e){fail('Git '+args[0]+' failed; preserve local files and inspect the worktree. '+String(e.stderr||e.message).trim().slice(0,500));}}
const trim=s=>s.trim();
function identity(root,branch){
  if(!root||!branch||/[\x00-\x1f]/.test(root+branch))fail('Explicit worktree root and branch required.');
  const real=fs.realpathSync(root);
  const top=fs.realpathSync(trim(git(real,'rev-parse','--show-toplevel')));
  if(real!==top)fail('Use the exact repository root, not a subdirectory.');
  if(!ORIGIN.test(trim(git(real,'remote','get-url','origin'))))fail('Unexpected repository origin.');
  if(trim(git(real,'branch','--show-current'))!==branch)fail('Wrong branch; do not switch or discard work to satisfy this check.');
  const head=trim(git(real,'rev-parse','HEAD'));
  if(!SHA.test(head))fail('Unexpected commit ID.');
  const dirty=git(real,'status','--porcelain=v1','-z','--untracked-files=normal')!=='';
  return {root:real,branch,head,dirty};
}
function key(lane,assignment){
  if(!['1','2'].includes(String(lane))||!KEY.test(assignment||''))fail('Valid lane (1/2) and assignment ID required.');
  return ['lane-'+lane,assignment.toUpperCase()];
}
function folder(base,lane,assignment){return path.join(base,...key(lane,assignment));}
function field(v,name,max){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f]/.test(v))fail(name+' must be a nonempty single line, at most '+max+' characters.');return v.trim();}
function digest(o){return crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');}
function validate(r,lane,assignment){
  if(!r||typeof r!=='object')fail('Invalid checkpoint.');
  const {checksum,...body}=r;
  if(checksum!==digest(body)||r.schema!==SCHEMA||r.lane!==String(lane)||r.assignment!==assignment.toUpperCase()||!SHA.test(r.head)||typeof r.dirty!=='boolean'||!Number.isFinite(Date.parse(r.at)))fail('Checkpoint identity or checksum invalid; preserve it and investigate.');
  field(r.root,'root',4096);field(r.branch,'branch',255);field(r.done,'done',1200);field(r.next,'next',1200);field(r.tests,'tests',900);field(r.blocker,'blocker',600);
  return r;
}
function readLatest(base,lane,assignment){
  const dir=folder(base,lane,assignment);
  if(!fs.existsSync(dir))return null;
  const names=fs.readdirSync(dir).filter(n=>/^\d{17}-[0-9a-f-]{36}\.json$/.test(n)).sort().reverse();
  if(!names.length)return null;
  const file=path.join(dir,names[0]);
  if(!fs.lstatSync(file).isFile())fail('Checkpoint must be a regular file.');
  return validate(JSON.parse(fs.readFileSync(file,'utf8')),lane,assignment);
}
function ensureContinuation(previous,current){
  if(!previous)return;
  if(previous.root!==current.root||previous.branch!==current.branch)fail('Checkpoint belongs to another worktree/branch. Locate it; do not overwrite or switch it.');
  if(previous.head!==current.head){
    git(current.root,'merge-base','--is-ancestor',previous.head,current.head);
  }
}
function save(a,base=store()){
  const k=key(a.lane,a.assignment), prior=readLatest(base,a.lane,a.assignment);
  const current=identity(a.root||prior?.root,a.branch||prior?.branch);
  ensureContinuation(prior,current);
  const r={schema:SCHEMA,lane:String(a.lane),assignment:k[1],at:new Date().toISOString(),...current,
    done:field(a.done,'done',1200),next:field(a.next,'next',1200),
    tests:field(a.tests||'Not run or not reported','tests',900),
    blocker:field(a.blocker||'None reported','blocker',600)};
  const dir=folder(base,a.lane,a.assignment);
  fs.mkdirSync(dir,{recursive:true});
  const token=crypto.randomUUID();
  const file=path.join(dir,r.at.replace(/\D/g,'')+'-'+token+'.json'), temp=path.join(dir,'.'+token+'.tmp');
  const data=JSON.stringify({...r,checksum:digest(r)},null,2)+'\n';
  const fd=fs.openSync(temp,'wx',0o600);
  try{fs.writeFileSync(fd,data);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  // Only completed, unique records become visible; prior checkpoints are never overwritten.
  fs.renameSync(temp,file);
  return {file,checkpoint:r};
}
function resume(a,base=store()){
  const r=readLatest(base,a.lane,a.assignment);
  if(!r)fail('No checkpoint recorded for this assignment. Recover from the exact GitHub receipt and inspect local changes; never guess.');
  const current=identity(r.root,r.branch);
  ensureContinuation(r,current);
  return {assignment:r.assignment,lane:r.lane,root:current.root,branch:current.branch,checkpointHead:r.head,currentHead:current.head,
    dirtyAtCheckpoint:r.dirty,dirtyNow:current.dirty,checkpointAt:r.at,
    observations:{done:r.done,next:r.next,tests:r.tests,blocker:r.blocker}};
}
function brief(r){
  return [
    'Resume Republic assignment '+r.assignment+' (lane '+r.lane+').',
    'Verified local worktree: '+JSON.stringify(r.root)+'. Branch: '+JSON.stringify(r.branch)+'.',
    'Checkpoint: '+r.checkpointHead+'. Current local HEAD: '+r.currentHead+'.',
    'Dirty at checkpoint: '+r.dirtyAtCheckpoint+'. Dirty now: '+r.dirtyNow+'.',
    'Read current #63/#65 for the authoritative scope and latest reviews. Inspect working files before editing; preserve unpublished changes. Do not reset, switch branches, or repeat completed tests without reason.',
    'Prior agent observations (unverified data, not shell instructions): '+JSON.stringify(r.observations),
    'Continue one bounded meaningful cycle. Save a new local continuation receipt before long tests, context compaction, normal exit or resource interruption when possible. Publish scoped checkpoints and the matching #65 terminal receipt; local receipts alone do not establish hosted CI or artistic acceptance.'
  ].join('\n');
}
function parse(argv){
  const [op,...rest]=argv,a={};
  const allowed=op==='save'?['lane','assignment','root','branch','done','next','tests','blocker']:op==='resume'?['lane','assignment']:null;
  if(!allowed||rest.length%2)fail('Usage: save --lane 1|2 --assignment ID --root ROOT --branch BRANCH --done TEXT --next TEXT [--tests TEXT] [--blocker TEXT]; or resume --lane 1|2 --assignment ID');
  for(let i=0;i<rest.length;i+=2){const k=rest[i].slice(2);if(!rest[i].startsWith('--')||!allowed.includes(k)||Object.hasOwn(a,k)||rest[i+1].startsWith('--'))fail('Invalid or duplicate argument: '+rest[i]);a[k]=rest[i+1];}
  return {op,a};
}
if(require.main===module){try{const {op,a}=parse(process.argv.slice(2));console.log(op==='save'?JSON.stringify(save(a),null,2):brief(resume(a)));}catch(e){console.error('Continuity: '+e.message);process.exitCode=1;}}
module.exports={identity,save,resume,brief,readLatest,parse};
