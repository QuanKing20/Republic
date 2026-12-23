// Run only on a local workstation with the #548 factory and an existing ComfyUI instance.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{audit}=require('./queue.cjs');
const read=f=>JSON.parse(fs.readFileSync(f));
function jobs(queue,out,decisions){
 const ids=queue.new.map(x=>x.entry.i);
 assert(ids.every(id=>/^studio\d{4}$/.test(id))&&new Set(ids).size===ids.length);
 const todo=audit(path.join(out,'studio'),decisions,ids);
 return queue.new.flatMap(({entry:{i},stages})=>{
  const wanted=stages.filter(j=>todo.need.includes(j.file));
  for(const j of wanted){
   assert('abcdefg'.includes(j.stage)&&j.stage.length===1&&j.file===i+j.stage+'.webp'&&j.id===i);
   assert(j.width>=640&&j.height>=800);
   for(const k of [j.init,j.anchor])if(k)assert.equal(path.basename(k),k);
  }
  assert.equal(wanted.length,todo.need.filter(n=>n.startsWith(i)).length);
  return wanted.length?[{i,stages:wanted.map(j=>j.stage)}]:[];
 });
}
async function run(list,slots,render){
 assert([1,2].includes(slots));
 let paused=false;
 const failures=[];
 await Promise.all(Array.from({length:slots},async()=>{
  while(list.length&&!paused){
   const job=list.shift();
   try{await render(job)}catch(e){paused=true;failures.push(e)}
  }
 }));
 if(failures.length)throw failures[0];
}
module.exports={jobs,run};
if(require.main===module){
 const [script,queue,dir,decision,slots='1',port='8189']=process.argv.slice(2);
 assert(dir&&Number.isInteger(+port)&&+port>0&&+port<65536);
 const out=path.resolve(dir,'out'),list=jobs(read(queue),out,decision==='-'?{}:read(decision));
 fs.mkdirSync(dir,{recursive:true});
 const started=Date.now();
 run(list,+slots,({i,stages})=>new Promise((resolve,reject)=>{
  const start=Date.now(),work=path.resolve(dir,'work',i);
  const child=spawn(process.env.PYTHON||'python',[script,queue,work,out,'--kind','new','--only',i,'--port',port,'--stages',...stages],{stdio:'inherit'});
  child.on('error',reject);
  child.on('close',code=>{
   const elapsed=Date.now()-start;
   fs.appendFileSync(path.join(dir,'runs.jsonl'),JSON.stringify({started,start,i,stages,elapsed,slots:+slots,code})+'\n');
   if(code!==0)return reject(Error('Paused after '+i+' failed'));
   resolve();
  });
 })).then(()=>console.log('Elapsed ms',Date.now()-started)).catch(e=>{console.error(e);process.exitCode=1});
}
