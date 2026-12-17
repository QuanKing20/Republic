"use strict";
// Run from a clean, trusted #304 worktree. Store the experiment outside that tree.
const fs=require("node:fs"), path=require("node:path"), cp=require("node:child_process");
const assert=require("node:assert/strict"), crypto=require("node:crypto");
const [phase,dir]=process.argv.slice(2), root=process.cwd();
const {clean,git,hash}=require(path.join(root,"tools/foundry/core"));
const revision=clean();
assert.equal(revision,"cbd62dcad577d9a47996fa868a2e64d05be1f07d");
const file=k=>path.resolve(dir,k+".json");
const read=k=>JSON.parse(fs.readFileSync(file(k)));
const write=(k,v)=>fs.writeFileSync(file(k),JSON.stringify(v),{flag:"wx"});
const digest=k=>hash(fs.readFileSync(file(k)));
const keyHash="b82e7113b6a9b49db02b1abfc1ae1c8b7d6ff07006d3e5c3f246b22c87200ab6";
if(phase==="audit"){
 // Reconstruct the frozen inputs from the published rows and regrade blind.
 const result=JSON.parse(fs.readFileSync(process.argv[4]||path.join(__dirname,"results.json")));
 assert.equal(result.revision,revision);
 const rows=result.rows;
 const masked=f=>rows.map(r=>{
  const byLabel=Object.fromEntries(["stock","foundry"].map(a=>[r[a].label,f(r[a],a)]));
  return {A:byLabel.A,B:byLabel.B};
 });
 write("key",rows.map(({subject,expected,sha})=>({subject,expected,sha})));
 write("predictions",masked(r=>r.files));
 const ordered=f=>rows.map(r=>Object.fromEntries(["stock","foundry"].sort((a,b)=>r[a].order-r[b].order).map(a=>[r[a].label,f(r[a],a)])));
 write("mask",ordered((_,arm)=>arm));
 write("times",ordered(({ms,order,status})=>({ms,order,status})));
 assert.equal(digest("key"),keyHash);
 assert.equal(digest("predictions"),"9376740a28b426bc30a77362be822c7301ed8af879a5ed7481786842ebbc5c1f");
 assert.equal(digest("mask"),"73cffa522e8fcb4e954eae00b7e59708c7a09311ee6480c531c17aa27ef4db45");
 assert.equal(digest("times"),"b68fba37e9c93527a9b895b28c41ac275b6b3a975c9abce77ffefffb669eae17");
 for(const mode of ["score","reveal"])cp.execFileSync(process.execPath,[__filename,mode,dir]);
 assert.equal(digest("grades"),"2493b944cf2cb7da5050e40ea3ecccf51be99ccf8e829b8fc2869bfb1b7221f0");
 assert.deepEqual(read("results").rows,rows);
 assert.deepEqual(read("results").summary,result.summary);
 console.log("Frozen inputs, masked grades and summary match.");
}else if(phase==="prepare"){
 // Reuse exactly the existing selector, stopping before it calls the competing arms.
 const driver=fs.readFileSync("tools/foundry/eval/holdout.js","utf8").split("// ---- arms");
 assert.equal(driver.length,2);
 const selector=path.resolve(dir,"select.cjs");
 fs.writeFileSync(selector,driver[0]+`
const old=require(path.join(wt,"docs/ch17/retrieval.json")).rows;
const chosen=cases.filter(t=>!old.some(x=>x.sha===t.sha||x.subject===t.subject));
fs.writeFileSync(out,JSON.stringify(chosen.map(({subject,expected,sha})=>({subject,expected,sha}))),{flag:"wx"});`,{flag:"wx"});
 cp.execFileSync(process.execPath,[selector,root,file("key"),"20"],{env:{...process.env,OFFSET:"144",CORPUS:""}});
}else if(phase==="predict"){
 assert.equal(digest("key"),keyHash);
 const prompts=read("key").map(x=>x.subject), first=crypto.randomInt(2);
 const masks=[],times=[],predictions=[];
 for(const [i,q] of prompts.entries()){
  const order=(first+i)%2?["stock","foundry"]:["foundry","stock"];
  const swap=crypto.randomInt(2), mask={},clock={},pair={};
  for(const [j,arm] of order.entries()){
   const label=["A","B"][j^swap];
   const code=arm==="stock"?'require("./tools/dev/brief").briefing(process.cwd(),q,{files:4,maxChars:1700})':'require("./tools/foundry/knowledge").brief(q)';
   const start=performance.now();
   const result=cp.spawnSync(process.execPath,["-e",'const q=require("fs").readFileSync(0,"utf8");const r='+code+';console.log(JSON.stringify(r.files.slice(0,4)))'],{input:q,encoding:"utf8",timeout:30000});
   clock[label]={ms:+(performance.now()-start).toFixed(2),order:j,status:result.status};
   mask[label]=arm;
   pair[label]=result.status===0?JSON.parse(result.stdout):[];
  }
  predictions.push({A:pair.A,B:pair.B});masks.push(mask);times.push(clock);
 }
 write("predictions",predictions);write("mask",masks);write("times",times);
 console.log(digest("predictions"),digest("mask"),digest("times"));
}else if(phase==="score"){
 assert.equal(digest("key"),keyHash);
 const keys=read("key"), guesses=read("predictions");
 assert.equal(keys.length,guesses.length);
 const rows=keys.map(({sha,expected},i)=>{
  const actual=git("diff-tree","--no-commit-id","--name-only","-r",sha).split("\n").filter(p=>/^src\/[^/]+\.js$/.test(p));
  assert.deepEqual(actual,expected);
  function grade(files){
   assert(files.length<=4&&files.length===new Set(files).size);
   let opened=0,irrelevant=0;
   for(const f of files){
    assert(/^src\/[\w.-]+\.js$/.test(f)&&fs.lstatSync(f).isFile());
    assert(fs.readFileSync(f).length>0);opened++;
    if(expected.includes(f))break;
    irrelevant++;
   }
   const hits=files.filter(f=>expected.includes(f)).length;
   return {recall:hits/expected.length,precision:hits/(files.length||1),any:+!!hits,full:+(hits===expected.length),opened,irrelevant};
  }
  return {A:grade(guesses[i].A),B:grade(guesses[i].B)};
 });
 write("grades",{key:digest("key"),predictions:digest("predictions"),rows});
 console.log(digest("grades"));
}else if(phase==="reveal"){
 const keys=read("key"),mask=read("mask"),scores=read("grades"),times=read("times"),pred=read("predictions");
 assert.equal(scores.predictions,digest("predictions"));assert.equal(scores.key,digest("key"));
 const rows=keys.map((k,i)=>{
  const item={...k};
  for(const l of ["A","B"])item[mask[i][l]]={label:l,files:pred[i][l],...scores.rows[i][l],...times[i][l]};
  return item;
 });
 const total=a=>a.reduce((s,x)=>s+x,0);
 const summary={};
 for(const arm of ["stock","foundry"]){
  const vals=k=>rows.map(r=>r[arm][k]), ms=vals("ms").sort((a,b)=>a-b);
  summary[arm]={failures:vals("status").filter(x=>x!==0).length,first:vals("order").filter(x=>!x).length,
   recall:total(vals("recall"))/rows.length,precision:total(vals("precision"))/rows.length,
   any:total(vals("any")),full:total(vals("full")),opened:total(vals("opened")),irrelevant:total(vals("irrelevant")),
   medianMs:(ms[Math.floor((ms.length-1)/2)]+ms[Math.floor(ms.length/2)])/2,totalMs:total(ms)};
 }
 const d=rows.map(r=>r.foundry.recall-r.stock.recall);
 summary.paired={wins:d.filter(x=>x>0).length,ties:d.filter(x=>!x).length,losses:d.filter(x=>x<0).length};
 write("results",{revision,node:process.version,summary,rows});console.log(summary);
}else throw Error("prepare | predict | score | reveal | audit");
assert.equal(clean(),revision);
