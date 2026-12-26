'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const v=require('../tools/local-workers/vision.cjs');
const q=require('../tools/local-workers/quality.cjs');
async function run(){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'republic-vision-'));
 try{
  const reply=data=>({ok:true,json:async()=>data});
  const name='qwen3-vl:8b-instruct';
  for(const m of [{name,remote_host:'other'},{name,remote_model:'cloud'},{name:'unknown:latest'},{name:'qwen3-vl:cloud'}]){
   await assert.rejects(v.discover(async()=>reply({models:[m]})),/no-local-vision-model/);
  }
  const alt=async url=>url.endsWith('tags')?reply({models:[{name:'qwen3.5:9b'}]}):reply({capabilities:['vision']});
  assert.equal(await v.discover(alt),'qwen3.5:9b');
  assert.equal(await v.discover(async()=>reply({models:[{name:'qwen3-vl:8b'}]})),'qwen3-vl:8b');
  assert.equal(q.classify(null),'insufficient');
  assert.equal(q.classify([2000,1000,0,0,0]),'uncertain');
  console.log('PASS model discovery, local restriction, classifier abstention');
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1});
