"use strict";
const {isDeepStrictEqual:same}=require("node:util");
const {fs,path,git,check,clean,hash,read,folder,id,exact}=require("./core");
const {diagnose,signatures}=require("./diagnose");
const {sizes,pixels,capture}=require("./browser");
const {byId}=require("../dev/replay/scenarios");
const {acquire,release}=require("../dev/guard");

function planFor(kind,task,base,head,variant){
 check(kind==="visual"?["A","B","C"].includes(variant):kind==="defect"&&Object.hasOwn(signatures,variant),"Unknown workflow or variant");
 check(base!==head,"Identical revisions");
 const plan={schema:1,kind,task:id(task),base:exact(base),head:exact(head),variant};
 for(const side of ["base","head"])plan[side+"Tree"]=git("rev-parse",plan[side]+"^{tree}");
 // Bind the tool inputs without invalidating evidence for unrelated documentation changes.
 plan.harness=hash(git("ls-tree","-r","HEAD","--","tools/foundry","tools/dev","tools/qa/visual","docs/foundry/knowledge.json","skills"));
 return plan;
}
function proof(rows,variant){
 check(same(rows.full,byId(variant).steps.map(s=>s.id))&&Array.isArray(rows.steps)&&rows.steps.length>0&&
  same(rows.steps,rows.full.filter(s=>rows.steps.includes(s))),"Missing or reordered steps");
 check(typeof rows.repeated==="string"&&rows.repeated.startsWith(signatures[variant])&&/^[^()\s]*\([^()\n]{1,40}\)$/.test(rows.repeated)&&
  same(rows.base,[rows.repeated,rows.repeated])&&same(rows.head,[null,null]),"Unstable defect or failed control");
 check(Array.isArray(rows.sources)&&rows.sources.length===2&&rows.sources.every(s=>/^[a-f0-9]{20}$/.test(s)),"Invalid source record");
 return {status:"specific replay fixed",signature:rows.repeated,reduced:rows.steps};
}
// A rule or node may be reported in any order. Preserve multiplicity and
// frame/shadow selector order WITHIN each target. Reject truncated captures.
function findings(list){
 check(Array.isArray(list),"Missing accessibility evidence");
 const selector=x=>typeof x==="string"?x.length>0:Array.isArray(x)&&x.length>0&&x.every(selector);
 return list.map(row=>{
  check(Array.isArray(row)&&row.length===3,"Invalid accessibility finding");
  const [rule,count,targets]=row;
  check(typeof rule==="string"&&rule.length&&Array.isArray(targets)&&count===targets.length&&count>0&&
   targets.every(t=>Array.isArray(t)&&selector(t)),"Invalid accessibility targets");
  return JSON.stringify([rule,count,targets.map(t=>JSON.stringify(t)).sort()]);
 }).sort();
}
function validateRow(r,variant,w,h){
 const {stats:s,measure:m,audit:a}=r;
 check(r.width===w&&r.height===h&&same(m.viewport,[w,h])&&m.dpr===1&&m.mode===variant&&typeof m.zoom==="string"&&Number.isFinite(Number(m.zoom))&&Number(m.zoom)>0,"Wrong capture");
 check(r.focus===true&&same(r.errors,[])&&r.before===r.after&&/^[a-f0-9]{64}$/.test(r.before),"Focus, offline, or save check failed");
 check(m.cap===4&&m.cash===0&&m.q===1&&m.phase==="prim"&&m.pollText>0&&m.overflow===0&&
  r.action.cap===m.cap-1&&Number.isFinite(r.action.cash)&&r.action.cash>m.cash,"Gameplay or layout mismatch");
 check([s.heap,s.median,s.p95,m.pollY,m.fundY,m.fundBottom,m.headlineY,m.fieldSize,m.fold].every(v=>Number.isFinite(v)&&v>0)&&
  s.p95>=s.median&&m.fold<=h&&m.fundBottom>=m.fundY,"Missing numeric measurement");
 check(typeof a.version==="string"&&a.version&&Number.isSafeInteger(a.passed)&&a.passed>0,"Missing accessibility evidence");
 findings(a.violations);findings(a.incomplete);
}
function compare(dir,rows,variant,write=false){
 check(typeof rows.browser==="string"&&rows.browser&&[rows.base,rows.head].every(v=>Array.isArray(v)&&v.length===sizes.length),"Incomplete matrix");
 const changes=sizes.map(([w,h],i)=>{
  const b=rows.base[i],c=rows.head[i];
  for(const r of [b,c])validateRow(r,variant,w,h);
  check(b.before===c.before&&same(b.action,c.action)&&b.audit.version===c.audit.version&&b.measure.zoom===c.measure.zoom,"Non-equivalent careers or environment");
  const take=k=>read(dir,k+w+".png",20<<20);
  const {changed,mask}=pixels(take("base"),take("head"),w,h);
  check(changed>0,"No visible difference");
  if(write)fs.writeFileSync(path.join(dir,"diff"+w+".png"),mask,{flag:"wx"});
  else check(take("diff").equals(mask),"Unreproducible heatmap");
  const regressions=["median","p95","heap"].filter(k=>c.stats[k]>1.1*b.stats[k]);
  return {w,h,changedPercent:+(100*changed/(w*h)).toFixed(2),pollTop:[b.measure.pollY,c.measure.pollY],
   fundingVisible:[b,c].map(r=>r.measure.fundBottom<=r.measure.fold),regressions,
   accessibility:[b,c].map(r=>({violations:r.audit.violations.length,manual:r.audit.incomplete.map(x=>x[0])}))};
 });
 return {status:"measurement only",ownerDecision:"pending",changes};
}
function gallery(summary){
 return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Republic • Visual review</title><style>body{background:#101c24;color:#f4eddf;font:16px/1.5 system-ui;margin:4%}h1{font:42px Georgia}section{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px}img{width:100%}a{color:#f0cb83}a:focus{outline:3px solid}</style><h1>Republic · Campaign review</h1><p>Owner decision pending. Amber pixels show a channel change above 12. Open any frame at native size.</p>'+
 summary.changes.map(r=>`<h2>${r.w} × ${r.h}</h2><p>Polling top ${r.pollTop.join(" → ")} px · Full funding action above fold ${r.fundingVisible.join(" → ")} · ${r.changedPercent}% changed · Investigate ${r.regressions.join(", ")||"no timing flags"}.</p><section>${["base","head","diff"].map(k=>`<a href="${k}${r.w}.png">${k}<img alt="${k} ${r.w}" src="${k}${r.w}.png"></a>`).join("")}</section>`).join("")+"</html>";
}
const names=kind=>["observations.json",...(kind==="visual"?["gallery.html",...sizes.flatMap(([w])=>["base","head","diff"].map(k=>k+w+".png"))]:[])];
const bytes=obj=>JSON.stringify(obj,null,2)+"\n";
function inventory(dir,kind){
 return Object.fromEntries(names(kind).map(n=>[n,hash(read(dir,n,20<<20))]));
}
function inspect(dir,expected,receipt){
 check(fs.lstatSync(dir).isDirectory(),"Unsafe directory");
 const manifest=read(dir,"manifest.json");
 check(hash(manifest)===receipt,"Untrusted receipt");
 const m=JSON.parse(manifest);
 check(same(Object.keys(m).sort(),["files","plan","runner","summary"])&&same(m.plan,expected),"Wrong or stale task");
 exact(m.runner);
 check(hash(git("ls-tree","-r",m.runner,"--","tools/foundry","tools/dev","tools/qa/visual","docs/foundry/knowledge.json","skills"))===expected.harness,"Runner mismatch");
 check(same(fs.readdirSync(dir).sort(),[...names(expected.kind),"manifest.json"].sort()),"Unexpected or missing evidence");
 check(same(m.files,inventory(dir,expected.kind)),"Artifact mismatch");
 const rows=JSON.parse(read(dir,"observations.json"));
 const result=expected.kind==="defect"?proof(rows,expected.variant):compare(dir,rows,expected.variant);
 check(same(result,m.summary),"Misleading summary");
 if(expected.kind==="visual")check(read(dir,"gallery.html").toString()===gallery(result),"Misleading gallery");
 return {...result,runner:m.runner};
}
// Independent reproduction. inspect() proves the folder is internally consistent; this proves the evidence is true by
// running the same workflow again from the plan alone and comparing. Layout numbers may move with the browser build,
// so visual rows are compared on identities (exact) and positions (tolerance), never on timings.
const TOL={px:16,pollText:0.1,changed:2.5};
function near(a,b,t){return Math.abs(a-b)<=t}
function sameVisualRow(a,b,variant,where){
 const m=a.measure,n=b.measure,bad=[];
 for(const k of ["zoom","mode","q","phase","fieldSize","cap","cash","overflow","dpr"])if(m[k]!==n[k])bad.push(k);
 if(!same(m.viewport,n.viewport))bad.push("viewport");
 for(const k of ["pollY","fundY","fundBottom","headlineY","fold"])if(!near(m[k],n[k],TOL.px))bad.push(k);
 if(!near(m.pollText,n.pollText,Math.max(8,TOL.pollText*m.pollText)))bad.push("pollText");
 if(a.before!==b.before||a.after!==b.after)bad.push("save hash");
 if(!same(a.action,b.action))bad.push("action");
 if(a.audit.version!==b.audit.version)bad.push("axe version");
 if(a.audit.passed!==b.audit.passed)bad.push("accessibility passes");
 for(const k of ["violations","incomplete"]){
  try{if(!same(findings(a.audit[k]),findings(b.audit[k])))bad.push("accessibility "+k)}
  catch{bad.push("invalid accessibility "+k)}
 }
 if((a.measure.fundBottom<=a.measure.fold)!==(b.measure.fundBottom<=b.measure.fold))bad.push("funding above fold");
 check(!bad.length,"Reproduction differs at "+where+": "+bad.join(", "));
}
async function reproduce(dir,plan){
 const rows=JSON.parse(read(dir,"observations.json"));
 if(plan.kind==="defect"){
  const fresh=JSON.parse(JSON.stringify(await diagnose(plan)));
  check(same(fresh,rows),"Replay does not reproduce the recorded observations");
  return {mode:"reproduced",kind:"defect",detail:"base full twice, minimization and reduced replay, head full once and reduced once"};
 }
 const os=require("node:os"),{capture}=require("./browser"),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"foundry-repro-"));
 try{
  const fresh=await capture(tmp,plan);
  check(rows.browser===fresh.browser,"Browser version mismatch: recapture with the same Chromium build");
  for(const side of ["base","head"])sizes.forEach(([w],i)=>sameVisualRow(rows[side][i],fresh[side][i],plan.variant,side+" "+w));
  const summary=compare(tmp,fresh,plan.variant,true);
  const rec=JSON.parse(read(dir,"manifest.json")).summary;
  summary.changes.forEach((c,i)=>{
   check(near(c.changedPercent,rec.changes[i].changedPercent,TOL.changed)&&same(c.fundingVisible,rec.changes[i].fundingVisible),"Reproduced pixel change or funding visibility differs at "+c.w);
  });
  return {mode:"reproduced",kind:"visual",browser:fresh.browser,recordedBrowser:rows.browser,detail:"Gameplay, zoom and axe checked. Geometry and changed pixel percentage within tolerances. No timing or exact screenshot reproduction claim."};
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
async function run(plan){
 const runner=clean(),label="foundry-capture";
 // Wait briefly: a lock left by a crashed run is reclaimed on the first pass and must not fail the retry.
 const got=acquire(label,{waitMs:3000,pollMs:250});
 check(got.ok,"Another capture is running"+(got.held?" (pid "+got.held.pid+" since "+got.held.started+")":" ("+got.reason+")")+". Wait for it; a dead owner is reclaimed automatically.");
 try{
  const dir=folder(plan.task,true);
  const rows=await (plan.kind==="visual"?capture(dir,plan):diagnose(plan));
  const summary=plan.kind==="defect"?proof(rows,plan.variant):compare(dir,rows,plan.variant,true);
  if(plan.kind==="visual")fs.writeFileSync(path.join(dir,"gallery.html"),gallery(summary),{flag:"wx"});
  fs.writeFileSync(path.join(dir,"observations.json"),bytes(rows),{flag:"wx"});
  check(clean()===runner,"Runner moved");
  const manifest=bytes({runner,plan,files:inventory(dir,plan.kind),summary});
  fs.writeFileSync(path.join(dir,"manifest.json"),manifest,{flag:"wx"});
  return {runner,receipt:hash(manifest),dir,summary};
 }finally{release(label)}
}
module.exports={run,reproduce,sameVisualRow,inspect,planFor,proof,validateRow,inventory};
