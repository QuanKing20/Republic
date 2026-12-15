"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),os=require("node:os");
const {fs,path,git,hash,exact,read,file,id}=require("../tools/foundry/core");
const {data,skill,brief}=require("../tools/foundry/knowledge");
const {validateRow,inventory,inspect,proof}=require("../tools/foundry/evidence");
const {safe}=require("../tools/foundry/package");
const {pixels}=require("../tools/foundry/browser");
const png=require("../tools/qa/visual/png");
const {schedule,score}=require("../tools/foundry/study");
const sha=git("rev-parse","HEAD");
test("bounded context, plain skill files and unapproved atlas",()=>{
 const b=brief("fundraising campaign after primary defeat");
 assert(b.text.length<=2600&&b.files.includes("src/career.js"));
 assert(data.atlas.length>=8&&data.atlas.every(a=>a.approval==="pending"&&a.rev.length===40));
 for(const s of data.skills){
  const t=skill(s.id);
  assert(t.includes("node tools/foundry")&&t.includes("Pitfall")&&t.includes("Limit")&&t.includes("Output"));
 }
 assert.throws(()=>skill("../secrets"));
});
test("wrong SHA, branch, option injection and path escape",()=>{
 for(const s of [sha.slice(0,8),"HEAD","--help","f".repeat(40)])assert.throws(()=>exact(s));
 for(const s of ["..","x/y","../name","C:\\\\file","a\\b","/etc","foo."])assert.throws(()=>file(s));
 assert.throws(()=>id("../x"));
});
test("unsafe and nested package members",()=>{
 safe("Republic/src/ui.js",Buffer.from("code"));
 for(const s of ["Republic/src/../game.js","Republic/assets/a.zip","Republic/tools/app.js","Republic/src//b.js","Republic/src/b.js:stream"])
  assert.throws(()=>safe(s,Buffer.from("data")));
 assert.throws(()=>safe("Republic/assets/scene.webp",Buffer.from("504b0304","hex")));
});
const variant="lg-federal-overcount",signature="SIG:lg-context-counts-federal(2 of 2)";
const rows={full:["new-game","advance-one-quarter","enact-state-law","enact-federal-laws"],steps:["new-game","enact-federal-laws"],
 base:[signature,signature],head:[null,null],repeated:signature,sources:["a".repeat(20),"b".repeat(20)]};
test("crashes, unstable defects and incomplete positive controls fail",()=>{
 for(const fake of [{steps:[]},{head:[null]},{head:[signature,null]},{base:[signature,null]},{repeated:"crash"},{full:rows.steps},{sources:[]}])
  assert.throws(()=>proof({...rows,...fake},variant));
});
test("stale task or head, missing, forged, extra and relabelled evidence rejected",t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"foundry-test-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const put=(f,x)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(x));
 const plan={variant,task:"audit",head:sha,kind:"defect",harness:hash(git("ls-tree","-r",sha,"--","tools/foundry","tools/dev","tools/qa/visual","docs/foundry/knowledge.json","skills"))};
 put("observations.json",rows);
 const manifest={runner:sha,plan,files:inventory(dir,"defect"),summary:proof(rows,variant)};
 const sign=m=>{put("manifest.json",m);return hash(read(dir,"manifest.json"))};
 const original=sign(manifest);
 inspect(dir,plan,original);
 for(const change of [{task:"new"},{head:"f".repeat(40)}])assert.throws(()=>inspect(dir,{...plan,...change},original));
 const fake=sign({...manifest,summary:{...manifest.summary,approved:true}});
 assert.throws(()=>inspect(dir,plan,original));
 assert.throws(()=>inspect(dir,plan,fake));
 sign(manifest);put("observations.json",{...rows,head:[signature,null]});
 assert.throws(()=>inspect(dir,plan,original));
 const rehashed=sign({...manifest,files:inventory(dir,"defect")});
 assert.throws(()=>inspect(dir,plan,rehashed));
 put("extra.json",{});assert.throws(()=>inspect(dir,plan,rehashed),/Unexpected/);
 fs.unlinkSync(path.join(dir,"observations.json"));assert.throws(()=>inspect(dir,plan,rehashed));
});
test("different pixels measured, dimensions and non-images checked",()=>{
 const a=png.encode(png.solid(4,4,[0,0,0])),b=png.encode(png.solid(4,4,[255,255,255]));
 assert.equal(pixels(a,a,4,4).changed,0);assert.equal(pixels(a,b,4,4).changed,16);
 assert.throws(()=>pixels(a,b,4,5));assert.throws(()=>pixels(a,Buffer.from("text"),4,4));
});
test("a screenshot cannot replace a gameplay action or clean inspection",()=>{
 const r={width:1280,height:720,stats:{heap:100,median:1,p95:2},measure:{viewport:[1280,720],dpr:1,zoom:"1",mode:"C",q:1,phase:"prim",
  pollY:20,fundY:40,fundBottom:68,fold:600,headlineY:12,fieldSize:1,pollText:30,overflow:0,cap:4,cash:0},
  audit:{version:"fixture",passed:1,incomplete:[],violations:[]},action:{cap:3,cash:12},before:hash("a"),after:hash("a"),focus:true,errors:[]};
 validateRow(r,"C",1280,720);
 for(const x of [{height:1080},{after:hash("b")},{action:{cap:4,cash:12}},{errors:["network"]},{focus:false},{stats:{}},{audit:{}}])
  assert.throws(()=>validateRow({...r,...x},"C",1280,720));
});
test("counterbalanced study retains failures and rejects selective reporting",()=>{
 const plan={schema:1,environment:hash("env"),grader:hash("judge"),salt:hash("salt"),model:"test",reviewer:"independent",repeats:2,seconds:60,tokens:500,attempts:2,
  tasks:["aa","bb","cc","dd"].map((x,i)=>({id:x,kind:i<2?"visual":"gameplay",base:sha,prompt:hash(x),key:hash("k"+x),checks:3,claims:2,proofs:1,regressionTests:5}))};
 const jobs=schedule(plan);assert.equal(jobs.length,16);assert.notEqual(jobs[0].arm,jobs[2].arm);
 const records=jobs.map(({trial,task})=>({trial,receipt:hash(trial),model:plan.model,environment:plan.environment,reviewer:plan.reviewer,grader:plan.grader,
  base:sha,status:"failed",seconds:58,attempts:2,tokens:450,checks:1,claims:1,proofs:0,regressions:0,regressionTests:0,
  rubric:task==="aa"||task==="bb"?[1,2,3,4,0]:null}));
 const review=trial=>{const {receipt,...grade}=records.find(r=>r.trial===trial);return grade};
 assert.throws(()=>score(plan,records,()=>({})),/reviewer record/);
 assert.equal(score(plan,records,review).aggregate.visual.pairs,4);
 assert.throws(()=>score(plan,records.slice(1),review));
 for(const x of [{model:"other"},{seconds:90},{claims:4},{rubric:null},{receipt:records[1].receipt},{trial:records[1].trial}]){
  assert.throws(()=>score(plan,[{...records[0],...x},...records.slice(1)],review));
 }
});
test("capture mutex cannot dirty the receipt checkout",()=>{
 assert.equal(git("check-ignore","--no-index","resources/locks/foundry-capture.lock"),"resources/locks/foundry-capture.lock");
});
