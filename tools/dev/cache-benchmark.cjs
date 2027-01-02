"use strict";
// Synthetic inventory-scale benchmark. Never accesses a real project, save,
// owner resources or real test suite. Supply a previous guard.js path.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const baselineArg=process.argv[2];
if(!baselineArg){console.error("usage: node tools/dev/cache-benchmark.cjs /path/to/previous/guard.js");process.exit(2)}
const baselinePath=path.resolve(baselineArg), candidatePath=path.join(__dirname,"guard.js");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-cache-bench-")),root=path.join(tmp,"repo");
const count=5000,size=160*1024,rounds=3;
try{
  fs.mkdirSync(root);process.env.FEDERALIS_RESOURCES=path.join(tmp,"resources");
  const before=require(baselinePath),after=require(candidatePath);
  const git=(...args)=>{const r=cp.spawnSync("git",args,{cwd:root,encoding:"utf8",windowsHide:true,timeout:180000});assert.equal(r.status,0,r.stderr)};
  git("init","-q");fs.mkdirSync(path.join(root,"fixture"));
  for(let i=0;i<count;i++){const f=path.join(root,"fixture",String(i).padStart(5,"0")+".bin"),fd=fs.openSync(f,"w");try{const tag=Buffer.alloc(4);tag.writeUInt32LE(i);fs.writeSync(fd,tag);fs.ftruncateSync(fd,size)}finally{fs.closeSync(fd)}}
  git("add",".");git("-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-qm","synthetic inventory");
  const args=["--test","fixture"];
  const baseKey=before.fingerprint(args,root), candidateKey=after.fingerprint(args,root);assert.ok(baseKey);assert.ok(candidateKey);
  const runs={baseline:[],candidate:[]};for(let i=0;i<rounds;i++){
    const order=i%2?[["candidate",after,candidateKey],["baseline",before,baseKey]]:[["baseline",before,baseKey],["candidate",after,candidateKey]];
    for(const [arm,mod,key] of order){const now=performance.now();assert.equal(mod.fingerprint(args,root),key);runs[arm].push(Math.round(performance.now()-now))}
  }
  const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
  console.log(JSON.stringify({schema:1,node:process.version,platform:process.platform,fixture:{files:count,logicalBytes:count*size,sparse:true,rounds},runs_ms:runs,median_ms:{baseline:median(runs.baseline),candidate:median(runs.candidate)},scope:"Synthetic warmed file fingerprint only; not full real-project or Windows wall time. Candidate hashes raw bytes, baseline does not. Valid cache still saves rerunning the suite."},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
