"use strict";
// Run only from a trusted checkout of the integration tooling. Never run this program from a PR under review.
const fs=require("node:fs"), os=require("node:os"), path=require("node:path"), cp=require("node:child_process");
const REPO="QuanKing20/Republic", BASE="chatgpt/integrated-alpha";
const PRIORITY=[113,102,103,104,110,105,106,112,107,109];
const SHA=/^[a-f0-9]{40}$/;
const GATE_FILES=/^(\.github\/workflows\/(integration-gate|test|qa|windows-compatibility|career-interface|secret-scan|codeql)\.yml|tools\/ci\/)/;
const gh=(args)=>cp.execFileSync(process.platform==="win32"?"gh.exe":"gh",args,{encoding:"utf8",timeout:120000,maxBuffer:32*1024*1024,windowsHide:true});
const api=(suffix)=>JSON.parse(gh(["api","repos/"+REPO+"/"+suffix]));
const pages=(suffix)=>JSON.parse(gh(["api","--paginate","--slurp","repos/"+REPO+"/"+suffix])).flat();
// All GitHub reads go through `io` so the verdict logic can be tested against recorded or synthetic GitHub states (tests/integration-controller-evidence.test.js).
const io={gh,api,pages};
function currentBase(){return io.api("git/ref/heads/"+BASE).object.sha;}
function strictProtection(p){
 const c=p?.required_status_checks,reviews=p?.required_pull_request_reviews,allow=reviews?.bypass_pull_request_allowances;
 // The three real checks are provided by GitHub Actions (observed App ID 15368).
 // Context-only or any-app (-1) bindings are insufficient for unattended integration.
 const sourceBound=["integration-required","test","quick"].every(name=>Array.isArray(c?.checks)&&c.checks.some(x=>x.context===name&&x.app_id===15368));
 const noBypass=allow==null||typeof allow==="object"&&["users","teams","apps"].every(k=>allow[k]===undefined||Array.isArray(allow[k])&&allow[k].length===0);
 return !!(c?.strict===true&&sourceBound&&p?.enforce_admins?.enabled===true&&reviews&&noBypass&&
 p?.allow_force_pushes?.enabled===false&&p?.allow_deletions?.enabled===false);
}
function matchesPRRun(pr,run,workflow){
 return !!(pr&&run&&run.event==="pull_request"&&run.head_sha===pr.head?.sha&&run.path===".github/workflows/"+workflow&&
 run.repository?.full_name===REPO&&run.head_repository?.full_name===REPO&&
 Array.isArray(run.pull_requests)&&run.pull_requests.some(x=>x.number===pr.number&&x.base?.sha===pr.base?.sha&&x.head?.sha===pr.head?.sha));
}
function exactPushProof(run,proof,base){
 return !!(run&&proof&&SHA.test(base)&&run.event==="push"&&run.status==="completed"&&run.conclusion==="success"&&
 run.head_sha===base&&run.path===".github/workflows/integration-gate.yml"&&
 proof.schema===1&&proof.event==="push"&&proof.pr===0&&SHA.test(proof.base||"")&&proof.base!==base&&
 proof.head===base&&proof.combined===base&&proof.run===run.id&&proof.attempt===run.run_attempt);
}
function exactProof(pr,run,proof,base){
 return !!(pr&&run&&proof&&SHA.test(base)&&SHA.test(pr.head?.sha||"")&&SHA.test(pr.merge_commit_sha||"")&&
 pr.state==="open"&&!pr.draft&&pr.mergeable===true&&pr.base?.ref===BASE&&pr.base.sha===base&&
 pr.head.repo?.full_name===REPO&&run.event==="pull_request"&&run.status==="completed"&&run.conclusion==="success"&&
 matchesPRRun(pr,run,"integration-gate.yml")&&
 proof.schema===1&&proof.event==="pull_request"&&proof.pr===pr.number&&proof.base===base&&proof.head===pr.head.sha&&
 proof.combined===pr.merge_commit_sha&&proof.run===run.id&&proof.attempt===run.run_attempt);
}
function latestWorkflow(pr,name){
 const r=io.api("actions/workflows/"+name+"/runs?event=pull_request&head_sha="+pr.head.sha+"&per_page=20");
 return r.workflow_runs?.filter(x=>matchesPRRun(pr,x,name)).sort((a,b)=>b.id-a.id)[0];
}
function jobsOf(run){return io.pages("actions/runs/"+run.id+"/attempts/"+run.run_attempt+"/jobs?per_page=100").flatMap(x=>x.jobs||[]);}
function successfulJobs(run,names){
 if(!run||run.status!=="completed"||run.conclusion!=="success")return false;
 return auditJobs(run,jobsOf(run),names).ok;
}
/** The proof artifact must be the single, unexpired artifact of exactly this run attempt, produced for exactly this head. */
function proofArtifactOk(run){
 const list=io.api("actions/runs/"+run.id+"/artifacts?per_page=100").artifacts||[];
 const found=list.filter(a=>a.name==="integration-proof-"+run.run_attempt);
 const a=found.length===1?found[0]:null;
 return !!(a&&a.expired===false&&a.size_in_bytes>0&&a.size_in_bytes<=8192&&a.workflow_run?.id===run.id&&a.workflow_run?.head_sha===run.head_sha&&
 a.workflow_run?.repository_id!==undefined&&a.workflow_run?.head_repository_id===a.workflow_run?.repository_id);
}
function getProof(run){
 if(!proofArtifactOk(run))throw Error("Proof artifact is missing, ambiguous, expired or belongs to another run");
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"republic-integration-"));
 try{
  io.gh(["run","download",String(run.id),"--repo",REPO,"--name","integration-proof-"+run.run_attempt,"--dir",tmp]);
  const file=path.join(tmp,"integration-proof.json");
  if(fs.lstatSync(file).isSymbolicLink()||fs.statSync(file).size>8192)throw Error("Invalid proof file");
  return JSON.parse(fs.readFileSync(file,"utf8"));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
function postMergeReady(base){
 const r=io.api("actions/workflows/integration-gate.yml/runs?event=push&head_sha="+base+"&per_page=20");
 const run=r.workflow_runs?.filter(x=>x.head_sha===base&&x.event==="push").sort((a,b)=>b.id-a.id)[0];
 if(!successfulJobs(run,["plan","post-merge-baseline","integration-required"]))return false;
 try{return exactPushProof(run,getProof(run),base)}catch{return false}
}
function inspect(n,base,protection){
 const pr=io.api("pulls/"+n);
 const row={pr:n,head:pr.head.sha,base:pr.base.sha,combined:pr.merge_commit_sha,status:"blocked",reasons:[]};
 const block=(why)=>{row.reasons.push(why);return row;};
 if(pr.state!=="open"||pr.draft||pr.base.ref!==BASE||pr.head.repo?.full_name!==REPO||pr.mergeable!==true)return block("Not an open, ready, mergeable same-repo alpha PR");
 if(pr.base.sha!==base)return block("Base changed");
 if(!strictProtection(protection))return block("Strict source-bound checks, no bypass and administrator enforcement not verified");
 const comp=io.api("compare/"+base+"..."+pr.head.sha);
 if(comp.status!=="ahead")return block("Candidate must incorporate the current alpha before promotion");
 const run=latestWorkflow(pr,"integration-gate.yml");
 if(!run||!successfulJobs(run,["plan","integration-required"]))return block("Latest integration gate not successful");
 try{if(!exactProof(pr,run,getProof(run),base))return block("Missing or stale exact merge proof");}
 catch(e){return block("Exact proof unavailable");}
 if(!successfulJobs(latestWorkflow(pr,"test.yml"),["test"]))return block("Regression check missing or failed");
 if(!successfulJobs(latestWorkflow(pr,"qa.yml"),["quick"]))return block("Quick QA check missing or failed");
 const files=io.pages("pulls/"+n+"/files?per_page=100");
 if(files.length!==pr.changed_files)return block("Incomplete changed-file inventory");
 const paths=files.flatMap(f=>[f.filename,...(f.previous_filename?[f.previous_filename]:[])]);
 if(paths.some(p=>/^(QA\/|scripts\/windows\/|tools\/(?:dev|orchestrator|qa)\/|package(?:-lock)?\.json$)/.test(p)) &&
 !successfulJobs(latestWorkflow(pr,"windows-compatibility.yml"),["windows"]))return block("Windows QA missing or failed");
 if(paths.some(p=>p.startsWith("src/")) &&
 !successfulJobs(latestWorkflow(pr,"career-interface.yml"),["real-interface","visual-atlas"]))return block("Career interface QA missing or failed");
 if(!postMergeReady(base))return block("Current alpha post-merge validation has not succeeded");
 // Evidence produced by workflow code that the candidate itself changed is self-attested: a person must re-run the BASE gate against the combined tree.
 row.gateChanged=paths.some(p=>GATE_FILES.test(p));
 // The PR and the base may have moved while the evidence was read; nothing read earlier can describe a different revision.
 const again=io.api("pulls/"+n);
 if(again.head?.sha!==pr.head.sha||again.base?.sha!==pr.base.sha||again.merge_commit_sha!==pr.merge_commit_sha||again.state!=="open"||again.draft||again.mergeable!==true||currentBase()!==base)return block("Head, base or combined revision changed while evidence was read");
 row.status="review-required";row.reasons=["Independent exact-revision review required; inspect domain-specific checks and unresolved findings"];
 if(row.gateChanged)row.reasons.push("The candidate changes the acceptance gate that produced its evidence (workflow or tools/ci): evidence is self-attested; re-run the base gate against the combined tree before relying on it");
 row.run=run.id;
 return row;
}

/** Read-only evidence inventory. A successful job is not an authorization. Never borrow evidence from another PR/base, a stale run, or a dispatch. */
function jobState(j){
 if(!j)return"missing";
 if(j.status!=="completed")return"pending";
 return {success:"pass",failure:"failed",timed_out:"failed",cancelled:"cancelled",skipped:"skipped",neutral:"neutral",action_required:"failed",startup_failure:"failed",stale:"stale"}[j.conclusion]||"failed";
}
// Only state "pass" is ever ok. Every other state is named so a person can see WHY there is no verdict (failed, cancelled, skipped, pending, missing, ambiguous, neutral, stale).
function auditJobs(run,jobs,names){
 const out={run:run?.id||null,attempt:run?.run_attempt||null,status:run?.status||"missing",conclusion:run?.conclusion||null,required:[],ok:false,state:"missing"};
 for(const name of names){
  const found=(jobs||[]).filter(j=>j.name===name);
  const j=found.length===1?found[0]:null;
  const bound=!!j&&(j.head_sha===undefined||!run||j.head_sha===run.head_sha)&&(j.run_attempt===undefined||!run||j.run_attempt===run.run_attempt);
  const state=found.length>1?"ambiguous":!j?"missing":!bound?"stale":jobState(j);
  out.required.push({name,status:found.length>1?"ambiguous":j?.status||"missing",conclusion:j?.conclusion||null,state,ok:state==="pass"});
 }
 const worst=["failed","cancelled","stale","ambiguous","skipped","neutral","pending","missing"].find(x=>out.required.some(r=>r.state===x));
 out.state=!run?"missing":run.status!=="completed"?"pending":run.conclusion!=="success"?jobState({status:"completed",conclusion:run.conclusion}):worst||"pass";
 out.ok=!!(run&&run.status==="completed"&&run.conclusion==="success"&&out.required.length>0&&out.required.every(x=>x.ok));
 return out;
}
function auditLatest(pr,runs,workflow){
 return (runs||[]).filter(r=>matchesPRRun(pr,r,workflow)).sort((a,b)=>b.id-a.id||b.run_attempt-a.run_attempt)[0]||null;
}
// Explicitly scoped to the currently identified stack. These are baseline diagnostics, not a complete promotion contract.
const STACK=[145,141,113,67];
const AUDIT_BASELINE={
 "test.yml":["test"],
 "qa.yml":["quick","integrated-browser","integrated-simulation"],
 "windows-compatibility.yml":["windows"],
 "career-interface.yml":["real-interface","visual-atlas"],
 "secret-scan.yml":["scan"]
};
function auditStack(numbers=STACK){
 const rows=[];
 for(const n of numbers){
  try{
   const pr=io.api("pulls/"+n),head=pr.head?.sha,base=pr.base?.sha;
   if(!SHA.test(head||"")||!SHA.test(base||"")||pr.head.repo?.full_name!==REPO||pr.base.repo?.full_name!==REPO)throw Error("Untrusted or missing revision");
   const row={pr:n,state:pr.state,draft:pr.draft,head,base,target:pr.base.ref,combined:pr.merge_commit_sha||null,checks:{},dispatches:[],supersession:null};
   if(pr.state==="open"){
    const runs=io.pages("actions/runs?head_sha="+head+"&per_page=100").flatMap(x=>x.workflow_runs||[]);
    const specs={...AUDIT_BASELINE,...(pr.base.ref===BASE?{"integration-gate.yml":["plan","integration-required"]}:{})};
    for(const [workflow,names] of Object.entries(specs)){
     const run=auditLatest(pr,runs,workflow);
     const jobs=run?io.pages("actions/runs/"+run.id+"/attempts/"+run.run_attempt+"/jobs?per_page=100"):[]; 
     // GitHub returns wrapped job lists on each page.
     row.checks[workflow]=auditJobs(run,jobs.flatMap(x=>x.jobs||[]),names);
     // A run of this workflow for this head that belongs to another PR or base is STALE evidence, not absent evidence: say so.
     if(!run){const old=runs.find(r=>r.event==="pull_request"&&r.path===".github/workflows/"+workflow&&r.head_sha===head);if(old)row.checks[workflow]={...row.checks[workflow],state:"stale",staleRun:old.id};}
    }
    row.dispatches=runs.filter(r=>r.event==="workflow_dispatch"&&r.head_sha===head).map(r=>({id:r.id,path:r.path,status:r.status,conclusion:r.conclusion,note:"separate evidence; validate checkout tree and artifacts before reuse"}));
    const comp=io.api("compare/"+head+"..."+base);
    row.supersession={headInTarget:comp.status==="ahead"||comp.status==="identical",status:comp.status,behind:comp.behind_by,note:"ancestry only; verify retained functionality before closure"};
   }
   const reread=io.api("pulls/"+n);
   row.changedDuringAudit=reread.head?.sha!==head||reread.base?.sha!==base||reread.merge_commit_sha!==row.combined||reread.state!==pr.state||reread.draft!==pr.draft;
   rows.push(row);
  }catch(e){rows.push({pr:n,error:"Evidence read failed; no acceptance inferred"});}
 }
 return ({schema:1,mode:"read-only-stack-audit",authorizes:false,notes:["Baseline checks may be inapplicable to non-alpha PRs; missing or skipped is never a pass here.","Independent technical review, artifacts, exact integration tree, security/CodeQL, and post-merge checks remain separate mandatory gates.","This command never merges, closes, dispatches or changes refs."],rows});
}

function readProtection(){try{return io.api("branches/"+encodeURIComponent(BASE)+"/protection");}catch{return null;}}
function report(){
 const base=currentBase(), protection=readProtection(), prs=io.pages("pulls?state=open&base="+encodeURIComponent(BASE)+"&per_page=100");
 const rank=n=>{const i=PRIORITY.indexOf(n);return i<0?999:i};
 const rows=prs.sort((a,b)=>rank(a.number)-rank(b.number)||a.number-b.number).map(p=>{
 // Eligibility-only fast path: global protection already blocks all candidates.
 // Engineering QA remains a separate detailed audit; never label it complete here.
 if(!strictProtection(protection))return {pr:p.number,head:p.head?.sha,base:p.base?.sha,status:"blocked",reasons:["Global administrative gate blocked; individual evidence not evaluated by this eligibility report"]};
 try{return inspect(p.number,base,protection);}catch(e){return {pr:p.number,status:"blocked",reasons:["Evidence query failed"]};}
 });
 console.log(JSON.stringify({base,strictProtection:strictProtection(protection),candidates:rows},null,2));
}
function merge(n,reviewedBase,reviewedHead,reviewedCombined){
 if(!Number.isSafeInteger(n)||n<1||![reviewedBase,reviewedHead,reviewedCombined].every(s=>SHA.test(s||"")))throw Error("Supply PR and three independently reviewed exact SHAs");
 // Local mutex only; server-side strict branch protection is essential for cross-machine exclusion of stale candidates.
 const lock=path.join(os.tmpdir(),"republic-alpha-merge.lock");
 fs.mkdirSync(lock);
 try{
  const row=inspect(n,currentBase(),readProtection());
  if(row.status!=="review-required"||row.gateChanged||row.base!==reviewedBase||row.head!==reviewedHead||row.combined!==reviewedCombined||currentBase()!==reviewedBase)throw Error("Merge preflight blocked: "+JSON.stringify(row));
  // No --admin, --auto, force or direct push. GitHub must enforce strict required checks and exact head.
  console.log(io.gh(["pr","merge",String(n),"--repo",REPO,"--merge","--match-head-commit",reviewedHead]));
  const merged=io.api("pulls/"+n);
  if(!merged.merged||!SHA.test(merged.merge_commit_sha||""))throw Error("Merge not confirmed by GitHub");
  const actual=io.api("git/commits/"+merged.merge_commit_sha),expected=io.api("git/commits/"+reviewedCombined);
  if(actual.tree?.sha!==expected.tree?.sha||actual.parents?.length!==2||actual.parents[0]?.sha!==reviewedBase||actual.parents[1]?.sha!==reviewedHead||currentBase()!==merged.merge_commit_sha)throw Error("Merged revision or current base differs from reviewed evidence; STOP integration and investigate; do not auto-revert");
  console.log(JSON.stringify({merged:n,commit:merged.merge_commit_sha,tree:actual.tree.sha,postMerge:"pending; do not process another candidate until exact post-merge proof is confirmed"}));
 }finally{fs.rmdirSync(lock);}
}
if(require.main===module){
 const a=process.argv.slice(2);
 try{if(a.length===0||a.length===1&&a[0]==="--report")report();
 else if(a[0]==="--audit-stack"&&a.slice(1).every(x=>/^[1-9][0-9]*$/.test(x)&&Number.isSafeInteger(Number(x)))&&a.length<=21)console.log(JSON.stringify(auditStack(a.length===1?undefined:[...new Set(a.slice(1).map(Number))]),null,2));
 else if(a.length===5&&a[0]==="--merge-reviewed")merge(Number(a[1]),a[2],a[3],a[4]);
 else throw Error("Usage: node tools/ci/integration-controller.js [--report | --audit-stack [PR ...] | --merge-reviewed PR BASE HEAD COMBINED]");
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={io,inspect,auditStack,currentBase,strictProtection,exactProof,matchesPRRun,exactPushProof,auditJobs,auditLatest};
