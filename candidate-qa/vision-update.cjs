'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {install,files,blob}=require('../scripts/windows/vision-update.cjs');
const source=path.resolve(__dirname,'..');
async function test(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'Republic worker upgrade '));
 const fetcher=(id,file)=>fs.readFileSync(path.join(source,file));
 try{
  for(const [name,,id] of files)assert.equal(blob(fetcher(id,name)),id,name);
  if(process.argv[2]){
   for(const name of ['tools','candidate-qa'])fs.cpSync(path.resolve(process.argv[2],name),path.join(root,name),{recursive:true});
   const state=path.join(root,'worker-data');
   fs.mkdirSync(state,{recursive:true});
   fs.writeFileSync(path.join(state,'saved'),'retain');
   await assert.rejects(install(root,()=>Buffer.from('bad')),/Unexpected/);
   const n=await install(root,fetcher);
   assert.ok(n>0);
   assert.equal(await install(root,fetcher),0);
   assert.equal(fs.readFileSync(path.join(state,'saved'),'utf8'),'retain');
   assert.ok(!fs.existsSync(path.join(state,'running.lock')));
   for(const [name,,id] of files)assert.equal(blob(fs.readFileSync(path.join(root,name))),id);
   console.log('PASS upgrade, tamper rejection, preserved state and idempotency',n);
  }
  console.log('PASS pinned worker source verification',files.length);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1});
