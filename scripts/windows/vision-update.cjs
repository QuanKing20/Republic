'use strict';
// One-time in-place update from the installed V5.1 files. No new task or elevated privileges.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const files=[
 [
  "candidate-qa/vision-resume.cjs",
  [
   null,
   "34ee67e0b12b897d76ff477c15a043dc06ae5f5d",
   "0ccce9df2d8cf625ad8e1b9ef2d0071d7d77d48e"
  ],
  "1a5169dbb2681fa0047dc46bc4a3a3e001ccc848"
 ],
 [
  "tools/local-workers/vision.cjs",
  [
   null
  ],
  "4d690f2de651bf7d50f5b977f1455fde963dfa19"
 ],
 [
  "tools/local-workers/quality.cjs",
  [
   null
  ],
  "49c4ee4cde55b6510047b5161691f34904b8dbdd"
 ],
 [
  "tools/local-workers/quality-model.json",
  [
   null
  ],
  "28de5b8b66469d2067f6562cfb9c489a39ebf709"
 ],
 [
  "candidate-qa/vision.cjs",
  [
   null
  ],
  "d7296b5f5ecb80607d4af8badc627c03abebb764"
 ],
 [
  "tools/local-workers/photo.cjs",
  [
   "c9883e80f732102f53419d98f982f4814dbce2be"
  ],
  "a53dc10c02e65b2a3bbe037d51767292853c832c"
 ],
 [
  "tools/local-workers/critique.cjs",
  [
   "66a1c6b6a47769c2a93e4ed7d5c9fcea08d547c7",
   "009d227f9ef9c49a134301a087823c99da6b0039",
   "e9c11b8ef452228432c317d84d92939a13a64db9"
  ],
  "966ea49d38198bc31bfee84f27eb84c1118f1a0b"
 ],
 [
  "tools/local-workers/inspector.cjs",
  [
   "693f4f466dc3e67e63eb2893fcfde4b08e0a20b6"
  ],
  "3c087aa402642827e680d65a4b5e2e1da24eddff"
 ],
 [
  "candidate-qa/inspector.cjs",
  [
   "9a58a8157521b0f5302204389f9b9385a9b7cd2a",
   "f3ca04df1c16a30d44c434de5a0ba2ec1dc33696"
  ],
  "f3ca04df1c16a30d44c434de5a0ba2ec1dc33696"
 ],
 [
  "tools/local-workers/run.cjs",
  [
   "f81cf9a4086ba89214f2bd7d9e737138be4d5acf",
   "fe1c8b511d509c1e411d0b57cebf222e2b1ebec8"
  ],
  "fe1c8b511d509c1e411d0b57cebf222e2b1ebec8"
 ],
 [
  "candidate-qa/sweep-cycle.cjs",
  [
   "fa62b8c1bf3ca5f0b87f56b4ebc43ebfcc830280"
  ],
  "c3078c3776b05d287215a6768b130a1783268835"
 ],
 [
  "tools/local-workers/worker.cjs",
  [
   "61463a5d4c4b5e16f620cecaf8f28832c075189c"
  ],
  "6f220cc100e0a0200cd56c91fc493a7a1360bd3f"
 ],
 [
  "tools/local-workers/manage.cjs",
  [
   "45afdc57eb8a7de8cc6dd81616df0d281cd4cc92"
  ],
  "0988deaf9a04d2c4a51c7d3eaab09a059a8e16e1"
 ]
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
  const file=path.join(dest,name),before=fs.existsSync(file)?fs.readFileSync(file):null;
  if(before&&blob(before)===id)continue;
  if(!old.includes(before?blob(before):null))throw Error('Unexpected installed version of '+name+'. Files preserved.');
  const bytes=fetcher(id,name);
  if(blob(bytes)!==id)throw Error('Unexpected GitHub file. Files preserved.');
  if(name.endsWith('.json'))JSON.parse(bytes.toString());
  else cp.execFileSync(process.execPath,['--check'],{input:bytes,timeout:10000});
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
   if(x.before?!fs.readFileSync(x.file).equals(x.before):fs.existsSync(x.file))throw Error('Concurrent update. Retry later.');
   fs.writeFileSync(x.file+'.vision-new',x.bytes,{flag:'wx'});
   fs.renameSync(x.file+'.vision-new',x.file);
   changed.push(x);
  }
  cp.execFileSync(process.execPath,['-e',"require('./tools/local-workers/critique.cjs');require('./tools/local-workers/worker.cjs')"],{cwd:dest,timeout:15000});
  for(const test of ['vision','vision-resume','republic-review'])cp.execFileSync(process.execPath,['candidate-qa/'+test+'.cjs'],{cwd:dest,timeout:60000});
  return changes.length;
 }catch(e){for(const x of changed.reverse())x.before?fs.writeFileSync(x.file,x.before):fs.unlinkSync(x.file);throw e}
 finally{fs.unlinkSync(lock)}
}
module.exports={install,files,blob};
if(require.main===module||module.id==='[stdin]')(async()=>{
 if(process.platform!=='win32'||!process.env.LOCALAPPDATA)throw Error('Use the Windows account running Republic Desktop Workers.');
 const dest=path.join(process.env.LOCALAPPDATA,'RepublicWorkers');
 const count=await install(dest);
 console.log('Vision recovery installed. Files updated:',count);
 if(!fs.existsSync(path.join(dest,'worker-data','paused'))){
  cp.spawnSync(process.execPath,[path.join(dest,'tools/local-workers/vision.cjs')],{cwd:dest,timeout:140000,stdio:'inherit'});
  const task=cp.spawnSync(path.join(process.env.SystemRoot,'System32','schtasks.exe'),['/Run','/TN','Republic Desktop Workers'],{stdio:'inherit'});
  if(task.status!==0)console.log('Next scheduled cycle will load the update.');
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
