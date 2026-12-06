"use strict";
// Turn the existing exhaustive ledgers into bounded, disjoint review packets.
// No AI calls, source execution, external packages, or automatic approval.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const roles=["claude-simulation","claude-qa","freebuff","chatgpt"];
const political=new Set("politics congress office world campaign contest career candidacy hq grassroots polling pollwatch beliefs mind alliance crew".split(" "));
const institutions=new Set("economy econ macro fiscal calendar policy parser sim data mapdata justice energy foreign exec courts story stories projects".split(" "));
const id=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const isCurrent=r=>(r.refs||[]).includes("refs/remotes/origin/chatgpt/integrated-alpha");
function owner(p){
 if(!p.startsWith("src/"))return /^(assets\/|tools\/(?:gpu\/|portraits|qa\/(?:artwork|local-reference|local-vision-report|deep-graphics)))/.test(p)?"chatgpt":"claude-qa";
 const module=path.posix.basename(p).replace(/\.js$/,"");
 return political.has(module)?"freebuff":institutions.has(module)?"claude-simulation":"chatgpt";
}
function make(js,py,art,branches){
 const queue=[],groups=new Map();
 for(const [lang,ledger] of [["js",js],["python",py]])for(const b of ledger.blobs){
  for(const p of b.paths)for(const f of b.functions){
   // A body hash alone is insufficient: different module/global contexts can change behavior.
   // Dedupe exact body within a path; retain every version's whole-file blob and location.
   const key=id([lang,p,f.sha256]),group=groups.get(key)||{key,kind:"function",language:lang,path:p,body:f.sha256,name:f.name,owner:owner(p),occurrences:[],current:false,complexity:0};
   const current=isCurrent(b);group.current||=current;group.complexity=Math.max(group.complexity,f.complexityEstimate||0);
   group.occurrences.push({blob:b.oid,line:f.line,endLine:f.endLine,start:f.start??null,end:f.end??null,refs:b.refs,current});
   groups.set(key,group);
  }
 }
 for(const g of groups.values()){g.occurrences.sort((a,b)=>Number(b.current)-Number(a.current)||a.blob.localeCompare(b.blob)||a.line-b.line);queue.push(g)}
 for(const x of art.images){
  const current=(x.tipRefs||[]).includes("refs/remotes/origin/chatgpt/integrated-alpha")&&x.paths.some(p=>p.startsWith("assets/"));
  const qa=x.paths.every(p=>p.startsWith("qa/")||/screenshot|baseline/i.test(p));
  queue.push({key:id(["asset",x.oid]),kind:"asset",owner:qa?"claude-qa":"chatgpt",current,blob:x.oid,sha256:x.sha256,paths:x.paths,width:x.width??null,height:x.height??null,integrity:x.integrity,sheet:x.reviewSheet??null,cell:x.reviewCell??null,complexity:0});
 }
 for(const b of branches.branches){
  if(b.ref==="audit-candidate"||b.ancestorOfIntegrated||b.classification==="report-or-job-data")continue;
  queue.push({key:id(["branch",b.ref,b.sha,branches.base]),kind:"branch",owner:"claude-qa",current:false,ref:b.ref,sha:b.sha,base:branches.base,mergeBase:b.mergeBase,unreconciledEdits:b.unreconciledEdits,branchEdits:b.branchEdits,complexity:0});
 }
 assert.equal(new Set(queue.map(x=>x.key)).size,queue.length,"duplicate review tasks");
 // Current game first. Keep entire source context accessible; batches only limit review scope.
 queue.sort((a,b)=>Number(b.current)-Number(a.current)||a.kind.localeCompare(b.kind)||(a.path||a.sheet||a.ref||"").localeCompare(b.path||b.sheet||b.ref||"")||((a.cell||a.occurrences?.[0]?.line||0)-(b.cell||b.occurrences?.[0]?.line||0))||a.key.localeCompare(b.key));
 return queue;
}
function packets(queue){
 const result=[];
 for(const role of roles){
  const tasks=queue.filter(t=>t.owner===role);
  let part=[],group="";
  const flush=()=>{if(part.length){const n=result.filter(x=>x.owner===role).length+1;result.push({id:role+"-"+String(n).padStart(4,"0"),owner:role,tasks:part});part=[]}};
  for(const t of tasks){
   const k=[t.kind,t.current,t.path||t.sheet||t.ref].join("|"),cap=t.kind==="function"?35:t.kind==="asset"?48:1;
   if(part.length&&(k!==group||part.length>=cap))flush();
   group=k;part.push(t);
  }flush();
 }
 assert.equal(result.reduce((n,p)=>n+p.tasks.length,0),queue.length);return result;
}
function verify(plan,reports){
 const byKey=new Map(plan.flatMap(p=>p.tasks.map(t=>[t.key,{task:t,packet:p.id}]))),seen=new Set(),findings=[],dispositions=Object.fromEntries(["reviewed-no-finding","defect","improvement","historical-hold","needs-evidence"].map(k=>[k,0]));
 let unreviewedContexts=0;
 for(const report of reports){
  assert.ok(typeof report.reviewer==="string"&&report.reviewer.trim().length>0,"reviewer required");
  assert.ok(Array.isArray(report.decisions));
  for(const d of report.decisions){
   const target=byKey.get(d.key);assert.ok(target,"unknown task "+d.key);assert.equal(report.packet,target.packet,"wrong packet");assert.ok(!seen.has(d.key),"duplicate decision "+d.key);seen.add(d.key);
   assert.ok(["reviewed-no-finding","defect","improvement","historical-hold","needs-evidence"].includes(d.disposition),"invalid disposition");
   assert.ok(!(target.task.current&&d.disposition==="historical-hold"),"current task cannot be historically held");
   dispositions[d.disposition]++;
   assert.ok(typeof d.evidence==="string"&&d.evidence.trim().length>=25,"specific review evidence required");
   if(target.task.kind==="function"){
    assert.equal(d.body,target.task.body,"body hash mismatch");
    const ctx=new Set(target.task.occurrences.map(x=>x.blob));assert.ok(Array.isArray(d.contextBlobs)&&d.contextBlobs.length>0&&d.contextBlobs.every(x=>ctx.has(x)),"invalid source context");
    // Full review requires all distinct contexts, not merely the representative body.
    const missing=ctx.size-new Set(d.contextBlobs).size;unreviewedContexts+=missing;
    if(["reviewed-no-finding","historical-hold"].includes(d.disposition))assert.equal(missing,0,"unreviewed historical contexts");
   }else if(target.task.kind==="asset"){assert.equal(d.blob,target.task.blob);assert.ok(["thumbnail","full-resolution","rendered","provenance"].includes(d.scope),"asset scope required");
    if(target.task.current&&d.disposition==="reviewed-no-finding")assert.ok(["full-resolution","rendered"].includes(d.scope),"current artwork requires full-resolution or rendered inspection");}
   else{assert.equal(d.sha,target.task.sha);assert.equal(d.base,target.task.base)}
   if(["defect","improvement","needs-evidence"].includes(d.disposition)){
    assert.ok(typeof d.nextAction==="string"&&d.nextAction.trim().length>=15,"action required");
    findings.push({packet:report.packet,owner:target.task.owner,...d});
   }
  }
 }
 return {totalTasks:byKey.size,decisionsRecorded:seen.size,unrecorded:byKey.size-seen.size,dispositions,unreviewedContextsInRecordedFunctions:unreviewedContexts,openRecordedTasks:findings.length,outstandingTasks:byKey.size-seen.size+findings.length,findings,limitations:"Validated identity and evidence fields only, not truth or artistic approval. Findings remain open until verified fixes; thumbnails do not clear licenses or full-resolution quality."};
}
function selfTest(){
 const b={oid:"one",paths:["src/macro.js"],refs:["refs/remotes/origin/chatgpt/integrated-alpha"],functions:[{name:"test",line:1,endLine:2,sha256:"abc",complexityEstimate:3}]};
 const q=make({blobs:[b,{...b,oid:"two",refs:["old"]}]},{blobs:[]},{images:[]},{branches:[],base:"base"});
 assert.equal(q.length,1);assert.equal(q[0].occurrences.length,2);assert.equal(q[0].owner,"claude-simulation");
 const p=packets(q),d={packet:p[0].id,reviewer:"independent",decisions:[{key:q[0].key,body:"abc",contextBlobs:["one"],disposition:"reviewed-no-finding",evidence:"Representative body reviewed, old context not reviewed."}]};assert.throws(()=>verify(p,[d]),/unreviewed historical contexts/);d.decisions[0].contextBlobs.push("two");assert.equal(verify(p,[d]).unrecorded,0);assert.throws(()=>verify(p,[d,d]),/duplicate decision/);
 const held={...d,decisions:[{...d.decisions[0],disposition:"historical-hold"}]};assert.throws(()=>verify(p,[held]),/current task cannot/);
 const pending={...d,decisions:[{...d.decisions[0],contextBlobs:["one"],disposition:"defect",nextAction:"Reproduce and repair the confirmed current defect."}]};const status=verify(p,[pending]);assert.equal(status.outstandingTasks,1);assert.equal(status.unrecorded,0);assert.equal(status.unreviewedContextsInRecordedFunctions,1);
 const asset={key:"art",kind:"asset",owner:"chatgpt",current:true,blob:"asset-oid"},ap=packets([asset]);const ad={packet:ap[0].id,reviewer:"independent",decisions:[{key:"art",blob:"asset-oid",scope:"thumbnail",disposition:"reviewed-no-finding",evidence:"Thumbnail inspected but not actual image quality."}]};assert.throws(()=>verify(ap,[ad]),/current artwork requires/);ad.decisions[0].scope="full-resolution";assert.equal(verify(ap,[ad]).outstandingTasks,0);
 console.log("Review queue self-test passed");
}
function main(){
 if(process.argv.includes("--self-test"))return selfTest();
 const arg=n=>process.argv.find(x=>x.startsWith("--"+n+"="))?.slice(n.length+3);
 const input=path.resolve(arg("input")||"qa-report/exhaustive-audit"),out=path.resolve(arg("out")||"qa-report/parallel-review");
 const read=(d,n)=>JSON.parse(fs.readFileSync(path.join(d,n),"utf8")),write=(d,n,x)=>fs.writeFileSync(path.join(d,n),JSON.stringify(x,null,2)+"\n");
 if(arg("reports")){
  const rd=path.resolve(arg("reports")),plan=read(out,"plan.json"),reports=fs.readdirSync(rd).filter(n=>n.endsWith(".json")).map(n=>read(rd,n)),summary=verify(plan.packets,reports);write(out,"review-progress.json",summary);console.log(JSON.stringify({...summary,findings:summary.findings.length}));return;
 }
 const js=read(input,"javascript-functions.json"),py=read(input,"python-functions.json"),art=read(input,"asset-ledger.json"),b=read(input,"branches.json");
 if(js.failures.length||py.failures.length)throw Error("Incomplete parser ledger; retain failure evidence before creating queue");
 assert.equal(js.revision,b.revision,"ledger revision mismatch");
 const queue=make(js,py,art,b),p=packets(queue);
 fs.mkdirSync(out,{recursive:true});
 for(const role of roles)fs.mkdirSync(path.join(out,role),{recursive:true});
 for(const packet of p)write(path.join(out,packet.owner),packet.id+".json",packet);
 write(out,"plan.json",{schema:1,ledgerRevision:b.revision,base:b.base,packets:p});
 const summary={ledgerRevision:b.revision,base:b.base,tasks:queue.length,packets:p.length,byOwner:Object.fromEntries(roles.map(role=>[role,{tasks:queue.filter(x=>x.owner===role).length,packets:p.filter(x=>x.owner===role).length,current:queue.filter(x=>x.owner===role&&x.current).length}])),byKind:Object.fromEntries(["function","asset","branch"].map(k=>[k,queue.filter(x=>x.kind===k).length])),decisionsRecorded:0,limitations:"Inventory snapshot only. New code changes require fresh inventory or explicit delta; historical contexts, full-resolution quality and licenses need independent review."};
 write(out,"summary.json",summary);console.log(JSON.stringify(summary));
}
main();
