'use strict';
// One-time in-place update from the installed V5.1 files. No new task or elevated privileges.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const files=[
 ['tools/local-workers/critique.cjs','66a1c6b6a47769c2a93e4ed7d5c9fcea08d547c7','009d227f9ef9c49a134301a087823c99da6b0039'],
 ['candidate-qa/inspector.cjs','9a58a8157521b0f5302204389f9b9385a9b7cd2a','f3ca04df1c16a30d44c434de5a0ba2ec1dc33696'],
 ['tools/local-workers/run.cjs','f81cf9a4086ba89214f2bd7d9e737138be4d5acf','fe1c8b511d509c1e411d0b57cebf222e2b1ebec8']
];
function blob(bytes){
 const b=Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n'));
 return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
}
function fetchBlob(id){
 const raw=cp.execFileSync('gh.exe',['api','repos/QuanKing20/Republic/git/blobs/'+id],{encoding:'utf8',timeout:45000});
 return Buffer.from(JSON.parse(raw).content,'base64');
}
async function install(dest,fetcher=fetchBlob){
 const lock=path.join(dest,'worker-data','running.lock');
 const changes=[];
 for(const [name,old,id] of files){
  const file=path.join(dest,name),before=fs.readFileSync(file);
  if(blob(before)===id)continue;
  if(blob(before)!==old)throw Error('Unexpected installed version of '+name+'. Files preserved.');
  const bytes=fetcher(id,name);
  if(blob(bytes)!==id)throw Error('Unexpected GitHub file. Files preserved.');
  cp.execFileSync(process.execPath,['--check'],{input:bytes,timeout:10000});
  changes.push({file,before,bytes});
 }
 if(!changes.length)return 0;
 for(let tick=0;;tick++){
  try{fs.writeFileSync(lock,String(process.pid),{flag:'wx'});break}
  catch(e){
   if(e.code!=='EEXIST'||tick>=360)throw e;
   if(!tick)console.log('Waiting for the current worker cycle to finish...');
   await new Promise(r=>setTimeout(r,5000));
  }
 }
 const changed=[];
 try{
  for(const x of changes){
   if(!fs.readFileSync(x.file).equals(x.before))throw Error('Concurrent update. Retry later.');
   fs.writeFileSync(x.file+'.vision-new',x.bytes,{flag:'wx'});
   fs.renameSync(x.file+'.vision-new',x.file);
   changed.push(x);
  }
  cp.execFileSync(process.execPath,['-e',"require('./tools/local-workers/critique.cjs');require('./tools/local-workers/worker.cjs')"],{cwd:dest,timeout:15000});
  return changes.length;
 }catch(e){for(const x of changed.reverse())fs.writeFileSync(x.file,x.before);throw e}
 finally{fs.unlinkSync(lock)}
}
module.exports={install,files,blob};
if(require.main===module||module.id==='[stdin]')(async()=>{
 if(process.platform!=='win32'||!process.env.LOCALAPPDATA)throw Error('Use the Windows account running Republic Desktop Workers.');
 const dest=path.join(process.env.LOCALAPPDATA,'RepublicWorkers');
 const count=await install(dest);
 console.log('Vision recovery installed. Files updated:',count);
 if(!fs.existsSync(path.join(dest,'worker-data','paused'))){
  const task=cp.spawnSync(path.join(process.env.SystemRoot,'System32','schtasks.exe'),['/Run','/TN','Republic Desktop Workers'],{stdio:'inherit'});
  if(task.status!==0)console.log('Next scheduled cycle will load the update.');
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
