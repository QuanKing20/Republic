"use strict";
// Read-only except a private temporary two-file index. All task strings remain data.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {git,hash}=require("../../tools/foundry/core");
const {brief,data,skill}=require("../../tools/foundry/knowledge");
const {sameVisualRow}=require("../../tools/foundry/evidence");
const {rankFiles}=require("../../tools/foundry/rank");
const {schedule,score}=require("../../tools/foundry/study");
const {scope}=require("../../tools/foundry");
const foundation="26a7ae6a3edd20a307e16b17b6e05e200f7c895a",review="f226f26173410c3bd4a6500df1f9a3903f2a217a",base="e628573b5269884e47fdf07fd36d9d0de3f6a2bb";
const candidate=process.argv.find(s=>s.startsWith("--candidate="))?.slice(12);
if(candidate){
 assert.match(candidate,/^[a-f0-9]{40}$/);
 assert.equal(git("rev-parse","HEAD"),candidate);
 assert.equal(git("status","--porcelain"),"");
 scope(base,candidate);
}else assert.equal(git("diff","--name-only",base,"--","tools","src","skills","tests","docs/foundry"),"");
const info={base,candidate,node:process.version};
const diff=scope(foundation,base,review);
assert(diff.overlap.includes("docs/foundry-review/REPORT.md"));
assert.throws(()=>scope(base,foundation));
assert.throws(()=>scope("HEAD",base));
info.overlap=diff.overlap.length;
const questions={discover:"research sources and callers",coordinate:"branch claim ownership",design:"design composition identity",
 review:"visual screenshot critique",play:"gameplay interaction browser",diagnose:"diagnose defect replay",
 measure:"performance heap latency",package:"package ZIP extraction",integrate:"integration handoff stale evidence",evaluate:"agent controlled trials benchmark"};
assert.equal(data.skills.length,10);
info.routing=Object.entries(questions).map(([id,q])=>{
 const t=skill(id);for(const name of ["Inputs","Steps","Output","Limit"])assert(t.includes(name));
 return {id,q,recommended:brief(q).skills};
});
assert.throws(()=>skill("../diagnose"));
assert.throws(()=>brief("two\ncommands"));
assert.deepEqual(brief("zxq170004794").files,[]);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"ch17-"));
try{
 const src=path.join(tmp,"src");fs.mkdirSync(src);
 const write=(a,b)=>{fs.writeFileSync(path.join(src,"a.js"),a);fs.writeFileSync(path.join(src,"b.js"),b)};
 write("probeabc","other");
 const first=rankFiles(tmp,"probeabc")[0].file;
 write("other","probeabc");
 info.sameProcess={first,afterEdit:rankFiles(tmp,"probeabc")[0].file,expected:"src/b.js"};
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
const row=structuredClone(require("../foundry/results/election-proof/observations.json").head[0]);
row.audit.incomplete=[];row.audit.violations=[["contrast",1,[["heading"]]]];
const altered=structuredClone(row);
altered.audit.violations=[["label",1,[["heading"]]]];
function accepted(b){try{sameVisualRow(row,b,"C","example");return true}catch{return false}}
assert(accepted(row));
assert(!accepted({...row,measure:{...row.measure,fundBottom:row.measure.fold-1}}));
info.comparisonOnly={differentAxeFindingAccepted:accepted(altered),
 zoomChangeAccepted:accepted({...row,measure:{...row.measure,zoom:"2"}})};
function trial(firstVisual){
 const p={schema:1,model:"fixture",reviewer:"test",grader:hash("grader"),salt:hash("salt"),environment:hash("env"),
  repeats:2,seconds:60,tokens:500,attempts:2,tasks:["aa","bb","cc","dd"].map((id,i)=>({
   id,kind:i<2?"visual":"gameplay",base,prompt:hash(id),key:hash("k"+id),claims:1,proofs:1,checks:1,regressionTests:1}))};
 if(!firstVisual)p.tasks.reverse();
 const records=schedule(p).map(({trial,task,arm})=>({trial,receipt:hash(trial),base,model:p.model,reviewer:p.reviewer,environment:p.environment,
  grader:p.grader,status:"submitted",seconds:30,attempts:1,tokens:120,checks:1,claims:1,proofs:1,regressionTests:1,regressions:0,
  rubric:task<"cc"?Array(5).fill(arm==="control"?2:3):null}));
 const grade=id=>{const {receipt,...r}=records.find(x=>x.trial===id);return r};
 assert.throws(()=>score(p,records.slice(1),grade));
 assert.throws(()=>score(p,records,()=>({})));
 const s=score(p,records,grade);
 return {visualPairs:s.paired.filter(r=>Number.isFinite(r.delta.visual)).length,visual:s.aggregate.visual??null};
}
info.synthetic={visualFirst:trial(true),gameplayFirst:trial(false)};
assert.equal(info.synthetic.visualFirst.visual.meanDelta,.25);
info.gaps=[];
if(info.synthetic.gameplayFirst.visual?.meanDelta!==.25)info.gaps.push("visual aggregate depends on order");
if(info.sameProcess.afterEdit!==info.sameProcess.expected)info.gaps.push("stale index");
if(info.comparisonOnly.differentAxeFindingAccepted)info.gaps.push("violation identity");
if(info.comparisonOnly.zoomChangeAccepted)info.gaps.push("zoom");
const originalChrome=process.env.CHROME;
try{
 process.env.CHROME=path.join(tmp,"missing-browser");
 const status=require("../../tools/foundry/doctor").doctor();
 info.invalidChrome=status.checks.find(x=>x.name.startsWith("chromium"));
 if(info.invalidChrome.ok)info.gaps.push("missing browser reported available");
}finally{if(originalChrome===undefined)delete process.env.CHROME;else process.env.CHROME=originalChrome}
console.log(JSON.stringify(info,null,1));
if(process.argv.includes("--strict")&&info.gaps.length)process.exitCode=1;
