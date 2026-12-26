#!/usr/bin/env node
'use strict';
// No shell or eval. GitHub comments are data, never process arguments.
const {spawnSync} = require('node:child_process');
const {setTimeout: delay} = require('node:timers/promises');
const endpoint = 'repos/QuanKing20/Republic/issues/856/comments';
const roles = ['chatgpt','buff1','buff2','claude','localdev','localqa','opencode'];
const keyPattern = /^[A-Za-z0-9_-]{1,64}$/;
const proof = /https:\/\/github\.com\/QuanKing20\/Republic\/(?:issues\/(?:63|65)#issuecomment-\d+|pull\/\d+|commit\/[a-f0-9]{40}|actions\/runs\/\d+)(?=$|[\s/#?])/;
function apply(tasks, body, id) {
  if (typeof body !== 'string' || body.length > 1600 || /[\x00-\x1f\x7f]/.test(body)) return false;
  const [prefix,from,to,key,op,...words] = body.split(' ');
  const note = words.join(' ').trim();
  if (prefix !== 'R1' || !roles.includes(from) || !roles.includes(to) || from === to ||
      !keyPattern.test(key || '') || !note) return false;
  const old = tasks.get(key);
  if (!old) {
    if (op !== 'REQUEST') return false;
    tasks.set(key,{key,from,to,request:note,status:op,id,last:id});
    return true;
  }
  if (['DONE','CANCEL'].includes(old.status)) return false;
  if (op === 'CANCEL') {
    if (from !== old.from || to !== old.to) return false;
  } else {
    if (from !== old.to || to !== old.from || !['ACK','BLOCKED','DONE'].includes(op)) return false;
    if (op === old.status || (op === 'DONE' && (old.status !== 'ACK' || !proof.test(note)))) return false;
  }
  Object.assign(old,{status:op,last:id,reply:note});
  return true;
}
function fold(rows) {
  const tasks = new Map();
  for (const c of [...rows].sort((a,b)=>a.id-b.id)) {
    if (c.user?.login === 'QuanKing20' && c.created_at && c.updated_at === c.created_at)
      apply(tasks,c.body,c.id);
  }
  return tasks;
}
function gh(args,input) {
  const p = spawnSync('gh',['api',...args],{input,encoding:'utf8',maxBuffer:32*1024*1024,shell:false,timeout:45000});
  if (p.status !== 0) throw Error('GitHub unavailable. Check gh auth and read #856 before retrying a write.');
  return JSON.parse(p.stdout);
}
function read() {
  const rows = [];
  for (let page=1; ;page++) {
    const chunk = gh([endpoint+'?per_page=100&page='+page]);
    if (!Array.isArray(chunk)) throw Error('Unexpected GitHub response');
    rows.push(...chunk);
    if (chunk.length < 100) return fold(rows);
  }
}
function inbox(map,role) {
  return [...map.values()].filter(t => t.to === role && !['DONE','CANCEL'].includes(t.status));
}
// A restarted session must resume an accepted task before fetching new work.
// Keep the original keys and actor checks. Never execute a comment or infer DONE.
function pending(map,role) {
  const items=inbox(map,role).filter(t=>t.status==='REQUEST'||t.status==='ACK');
  if(role!=='buff1'&&role!=='buff2')return items.filter(t=>t.status==='REQUEST');
  const rank=t=>(t.status==='ACK'?0:4)+(t.from==='chatgpt'&&t.key.startsWith('FIX-')?0:t.from==='chatgpt'?1:2);
  return items.sort((a,b)=>rank(a)-rank(b)||a.id-b.id);
}
async function run([role,op='inbox',arg,...words]) {
  if (!roles.includes(role)) throw Error('Specify chatgpt, buff1, buff2, claude, localdev, localqa or opencode');
  if (op === 'wait') {
    // Return on a new incoming request OR a reply to any task I sent.
    const initial = read();
    const ready = pending(initial,role);
    if (ready.length) return ready;
    for(let i=0;i<10;i++){
      await delay(30000);
      const changed = [...read().values()].filter(t=>
        (t.to===role || t.from===role) && t.last!==initial.get(t.key)?.last);
      if(changed.length) return changed;
    }
    return [];
  }
  const map = read();
  if (op === 'next') return pending(map,role).slice(0,1);
  if (op === 'inbox') return inbox(map,role);
  if (op === 'status') return [...map.values()].filter(t=>t.to===role||t.from===role);
  const key = op==='REQUEST' ? words.shift() : arg;
  const item = map.get(key);
  const to = op==='REQUEST' ? arg : op==='CANCEL' ? item?.to : item?.from;
  const body = ['R1',role,to,key,op,...words].join(' ');
  if (!apply(map,body,0)) throw Error('Invalid transition, role, duplicate key or missing evidence. Read #856.');
  const result=gh([endpoint,'--method','POST','--input','-'],JSON.stringify({body}));
  const confirmed=read().get(key);
  if (!confirmed || confirmed.last!==result.id) throw Error('Check #856 for concurrent updates before retrying.');
  return confirmed;
}
module.exports={pending,fold,inbox,apply,gh,read,run};
if(require.main===module)run(process.argv.slice(2)).then(x=>console.log(JSON.stringify(x,null,2)))
  .catch(e=>{console.error(e.message);process.exitCode=1;});
