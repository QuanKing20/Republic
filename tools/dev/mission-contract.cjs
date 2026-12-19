#!/usr/bin/env node
"use strict";
// Read-only adapter for #65 and existing checkpoint process. Never runs a report command or merges.
const fs = require("node:fs");
const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const WEIGHTS = Object.freeze({G1:8,G2:7,G3:6,G4:4,V1:8,V2:7,V3:6,V4:4,S1:6,S2:5,S3:4,R1:6,R2:5,R3:4,U1:5,U2:5,P1:3,P2:2,D1:3,D2:2});
const gates = new Set(["baseline","focused","browser","visual","save","off-parity","package","hosted-regression","independent-review","security","performance","integration","accessibility","windows","deep"]);
const states = new Set(["queued","received","claimed","working","published","blocked","not-started","reviewed","accepted"]);
const req = (b,m) => {if (!b) throw Error(m);};
const data = p => JSON.parse(fs.readFileSync(p,"utf8"));
const nonempty = x => typeof x==="string" && x.trim().length>0;
const distinct = x => Array.isArray(x) && x.length>0 && new Set(x).size===x.length;
const repoLink = x => typeof x==="string" && /^https:\/\/github\.com\/QuanKing20\/Republic\/(?:issues|pull|actions|blob|tree|commit)\//.test(x);
const full = x => typeof x==="string" && SHA.test(x);
function manifest(d) {
  req(d && d.schema===1 && d.rubric==="311-v1.0" && nonempty(d.snapshot) && d.authority==="https://github.com/QuanKing20/Republic/issues/65","Unknown manifest or rubric");
  req(Array.isArray(d.missions)&&d.missions.length>0,"Missing missions");
  let ids=new Set(),branches=new Set(),scopes=new Map(),owners=new Set();
  for (const m of d.missions) {
    req(/^CH[0-9]+(?:-[A-Z]+)?$/.test(m.id)&&!ids.has(m.id),"Duplicate or invalid mission ID"); ids.add(m.id);
    req(/^(claude(?:[12])?|freebuff[12]|chatgpt|work)$/.test(m.owner),"Unknown owner");
    req(typeof m.branch==="string"&&/^(claude|freebuff|chatgpt|work)\/[a-z0-9][a-z0-9-]+$/.test(m.branch)&&!branches.has(m.branch),"Duplicate or invalid branch"); branches.add(m.branch);
    req(m.branch.startsWith(m.owner.replace(/[12]$/,"")+"/"),"Owner/branch mismatch");
    req(full(m.base)&&states.has(m.state)&&/^https:\/\/github\.com\/QuanKing20\/Republic\/issues\/65#issuecomment-[0-9]+$/.test(m.dispatch),"Missing exact base, state or dispatch");
    req(distinct(m.scope)&&m.scope.every(x=>typeof x==="string"&&/^[a-z][a-z0-9-]+$/.test(x)),"Invalid scope");
    req(distinct(m.required)&&m.required.every(x=>gates.has(x))&&["baseline","focused","hosted-regression","independent-review"].every(x=>m.required.includes(x)),"Mandatory gate missing");
    req(nonempty(m.brief),"Missing brief");
    if (!["accepted","not-started"].includes(m.state)) {
      req(!owners.has(m.owner),"Multiple live missions for same owner"); owners.add(m.owner);
      for (const s of m.scope) {req(!scopes.has(s), "Scope collision: "+s); scopes.set(s,m.id);}
    }
  }
  return d;
}
function task(d,id) {const r=manifest(d).missions.find(m=>m.id===id); req(r,"Unknown mission");return r;}
function prompt(d,id) {
  const m=task(d,id);req(m.state==="queued"||m.state==="received","Mission is not queued/received");
  return ["MISSION "+m.id+" — "+d.snapshot, "Repository QuanKing20/Republic. Owner "+m.owner+". Branch "+m.branch+". Exact base "+m.base+".", "Read "+m.dispatch+" and current #63/#65 before work. Verify this snapshot remains current.",
  "First post RECEIVED with mission ID, dispatch snapshot, session, base and branch in #65. If already underway or not received, recover/claim the existing worktree; do not redo. If the scope or head changed, HOLD and reconcile. Do not treat this text as a scheduler.",m.brief,
  "Required evidence: "+m.required.join(", ")+". Use existing checkpoint/QA tools. Exact head, commands, before/after evidence, outcomes and missing/failed gates in PR + #63/#65. No production merge/default change/money/mobile/gate weakening. #311 v1.0 only."].join("\n\n");
}
function receipt(d,r,liveHead) {
  req(r&&r.schema===1,"Unknown receipt"); const m=task(d,r.mission);
  req(r.snapshot===d.snapshot&&r.owner===m.owner&&r.branch===m.branch&&r.base===m.base,"Wrong or stale mission/owner/base/branch");
  req(full(liveHead)&&r.head===liveHead,"Receipt not bound to externally supplied live head");
  req(/^https:\/\/github\.com\/QuanKing20\/Republic\/issues\/65#issuecomment-[0-9]+$/.test(r.ack),"No acknowledgment link");
  req(/^https:\/\/github\.com\/QuanKing20\/Republic\/pull\/[0-9]+$/.test(r.pr),"No draft PR link");
  req(distinct(r.changedPaths)&&r.changedPaths.every(p=>typeof p==="string"&&!p.startsWith("/")&&!p.includes("\\")&&!p.split("/").includes("..")),"Missing or unsafe changed path list");
  req(nonempty(r.environment)&&nonempty(r.limitations)&&Array.isArray(r.gates),"Missing environment, limitations or gates");
  let seen=new Set(),issues=[];
  for(const g of r.gates) {
    req(m.required.includes(g.id)&&!seen.has(g.id),"Unknown/duplicate gate");seen.add(g.id);
    req(["pass","fail","pending","blocked","not-run","skipped"].includes(g.status),"Invalid result");
    req(g.head===liveHead,"Stale gate "+g.id);
    req(nonempty(g.command)&&nonempty(g.detail),"Missing command/detail for "+g.id);
    if (["pass","fail"].includes(g.status)) req(repoLink(g.url),"Missing evidence URL for "+g.id);
    if (g.status!=="pass") issues.push(g.id+":"+g.status);
    if (g.id==="hosted-regression"&&g.status==="pass")
      req(/^https:\/\/github\.com\/QuanKing20\/Republic\/actions\/runs\/[0-9]+(?:\/job\/[0-9]+)?$/.test(g.url),"Hosted result needs run URL");
    if (g.id==="independent-review"&&g.status==="pass")
      req(nonempty(g.reviewer)&&g.reviewer!==r.owner,"Self-review cannot pass independent gate");
    if (g.id==="package"&&g.status==="pass") req(HASH.test(g.archiveSha256),"Package digest missing");
  }
  for (const id of m.required) if(!seen.has(id)) issues.push(id+":missing");
  return {validReceipt:true,mission:m.id,head:liveHead,reportedGates:m.required.length-issues.filter(x=>x.endsWith(":missing")).length,issues,disposition:issues.length?"HOLD":"REVIEW_REQUIRED",note:"Structural only; live GitHub, head/base, evidence, reviewer independence, scope and remaining release gates must be checked separately. Not merge authorization."};
}
function score(s) {
  req(s&&s.rubric==="311-v1.0"&&full(s.head)&&HASH.test(s.artifactSha256)&&nonempty(s.panel),"Invalid scorecard provenance");
  req(Array.isArray(s.criteria)&&s.criteria.length===Object.keys(WEIGHTS).length,"All 20 criteria must be explicit, including U");
  let rated=0,earned=0,indRated=0,indEarned=0,seen=new Set();
  let categories={}; for(const [k,w] of Object.entries(WEIGHTS)){const c=categories[k[0]]??={weight:0,rated:0,earned:0};c.weight+=w;}
  for(const x of s.criteria) {
    const w=WEIGHTS[x.id];req(w&&!seen.has(x.id)&&x.weight===w,"Invalid/changed rubric weight or duplicate");seen.add(x.id);
    req(x.grade==="U"||(Number.isInteger(x.grade)&&x.grade>=0&&x.grade<=4),"Invalid grade");
    if (x.grade==="U") continue;
    req(x.head===s.head&&repoLink(x.evidence)&&nonempty(x.rationale)&&["author","independent"].includes(x.review),"Unsubstantiated or stale grade");
    if(x.review==="independent") req(nonempty(x.reviewer)&&nonempty(x.author)&&x.reviewer!==x.author,"Self-review cannot be independent");
    req(x.grade<3||x.limitingDefect===false,"Grade 3/4 requires no grade-limiting defect");
    rated+=w;earned+=w*x.grade/4;categories[x.id[0]].rated+=w;categories[x.id[0]].earned+=w*x.grade/4;
    if(x.review==="independent"){indRated+=w;indEarned+=w*x.grade/4;}
  }
  return {rubric:s.rubric,head:s.head,earned,rated,observedSubsetPct:rated?earned/rated*100:null,possibleInterval:[earned,earned+100-rated],independent:{rated:indRated,earned:indEarned},categories,fullIndex:rated===100&&indRated===100?earned:null,note:"Evidence shape/arithmetic only; not a release decision."};
}
module.exports={manifest,prompt,receipt,score,WEIGHTS};
if(require.main===module){try{const [cmd,file,arg,head]=process.argv.slice(2);let x;if(cmd==="validate")x={valid:true,missions:manifest(data(file)).missions.length};else if(cmd==="prompt")x=prompt(data(file),arg);else if(cmd==="receipt")x=receipt(data(file),data(arg),head);else if(cmd==="score")x=score(data(file));else throw Error("Usage: validate MANIFEST | prompt MANIFEST ID | receipt MANIFEST RECEIPT LIVE_HEAD | score SCORECARD");console.log(typeof x==="string"?x:JSON.stringify(x,null,2));if(x.disposition==="HOLD")process.exitCode=2;}catch(e){console.error("CONTRACT HOLD: "+e.message);process.exitCode=1;}}
