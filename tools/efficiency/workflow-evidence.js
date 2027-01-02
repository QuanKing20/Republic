"use strict";

const fs = require("node:fs");
const REPO = "QuanKing20/Federalis";
const PATHS = new Set(["qa","test","windows-compatibility","integration-gate","career-interface","secret-scan","codeql","federalis-diagnostics","kaggle-report-bridge"].map(x=>".github/workflows/"+x+".yml"));
const STATES = new Set(["success","failure","cancelled","skipped","timed_out","action_required","neutral","stale","startup_failure"]);
const positive = n => Number.isSafeInteger(n) && n > 0;
const slug = name => typeof name === "string" && name.length > 0 && name.length <= 250 && !/[\x00-\x1f\x7f]/.test(name);
const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;
const h = s => String(s).replace(/[^\p{L}\p{N} ._/-]/gu,c=>"&#"+c.codePointAt(0)+";");
const url = (run,job) => "https://github.com/"+REPO+"/actions/runs/"+run.id+(job ? "/job/"+job : "/attempts/"+run.run_attempt);

function validateRun(run) {
  if (run?.repository?.full_name !== REPO || !positive(run.id) || !positive(run.workflow_id) ||
      !positive(run.run_attempt) || !positive(run.run_number) || !/^[a-f0-9]{40}$/.test(run.head_sha ?? "") ||
      !PATHS.has(run.path) || run.status !== "completed" || !STATES.has(run.conclusion) || !slug(run.head_branch) ||
      !slug(run.head_repository?.full_name) || !["pull_request","push","workflow_dispatch","schedule","merge_group"].includes(run.event)) {
    throw Error("Missing or invalid workflow run provenance");
  }
}
function snapshot(run,jobs) {
  validateRun(run);
  if (!Array.isArray(jobs) || (jobs.length===0 && run.conclusion==="success")) throw Error("Missing workflow jobs");
  const ids = new Set(), names = new Set();
  const rows = jobs.map(job => {
    if (!positive(job.id) || job.run_id!==run.id || job.run_attempt!==run.run_attempt || job.head_sha!==run.head_sha ||
        job.status!=="completed" || !STATES.has(job.conclusion) || !slug(job.name) || names.has(job.name) || ids.has(job.id) ||
        !Array.isArray(job.steps)) throw Error("Missing, ambiguous or mismatched workflow job");
    ids.add(job.id); names.add(job.name);
    const steps = job.steps.filter(s=>s.conclusion!=="success" && s.conclusion!=="skipped");
    if (job.steps.some(s=>!positive(s.number) || !slug(s.name) || (s.conclusion!==null && !STATES.has(s.conclusion)))) throw Error("Malformed job step evidence");
    return {id:job.id,name:job.name,state:job.conclusion,steps:steps.map(s=>[s.number,s.name,s.conclusion])};
  }).sort((a,b)=>compare(a.name,b.name));
  return {run,rows};
}
function sameStream(a,b) {
  if (a.workflow_id!==b.workflow_id || a.path!==b.path || a.event!==b.event ||
      a.head_branch!==b.head_branch || a.head_repository?.full_name!==b.head_repository?.full_name) return false;
  if (a.event!=="pull_request") return true;
  const key = r => (r.pull_requests ?? []).filter(pr=>positive(pr.id) && slug(pr.base?.ref) && positive(pr.base?.repo?.id))
    .map(pr=>[pr.id,pr.base.repo.id,pr.base.ref].join("/")).sort().join(",");
  const x = key(a), y = key(b);
  return x && y ? x===y : a.head_sha===b.head_sha;
}
function change(current,previous) {
  if (previous && !sameStream(current.run,previous.run)) throw Error("Previous evidence is from a different workflow stream");
  const old = new Map(previous?.rows.map(j=>[j.name,j]) ?? []);
  const state = row => JSON.stringify([row.state,row.steps]);
  const updated = current.rows.filter(row=>!old.has(row.name) || state(row)!==state(old.get(row.name)));
  const removed = (previous?.rows ?? []).filter(x=>!current.rows.some(j=>j.name===x.name));
  if (previous && previous.run.conclusion===current.run.conclusion && !updated.length && !removed.length) return "";
  const run = current.run;
  const top = [
    "### Workflow evidence — "+run.path.split("/").at(-1),
    "",
    "GitHub recorded **"+run.conclusion+"** on `"+run.head_sha+"` ([run "+run.id+", attempt "+run.run_attempt+"]("+url(run)+")).",
    previous ? "Compared with [run "+previous.run.id+", attempt "+previous.run.run_attempt+"]("+url(previous.run)+")." : "First observed result in this workflow stream.",
    "Job metadata is advisory. Existing required checks and exact combined-tree review still apply.",
    ""
  ];
  for (const r of updated) {
    top.push("- <code>"+h(r.name)+"</code> — ["+r.state+"]("+url(run,r.id)+")"+
      (r.steps.length ? ". Review "+r.steps.slice(0,4).map(([n,name])=>"#"+n+" <code>"+h(name)+"</code>").join(", ") : "")+
      (r.steps.length>4 ? " ("+(r.steps.length-4)+" additional steps in the raw job)" : ""));
  }
  for (const r of removed) top.push("- Missing from the current run — <code>"+h(r.name)+"</code>.");
  if (!current.rows.length) top.push("- GitHub returned zero jobs. Inspect the run for setup, cancellation, or configuration evidence.");
  return top.join("\n")+"\n";
}

async function main() {
  const token = process.env.GH_TOKEN;
  if (!token || (process.env.GITHUB_REPOSITORY && process.env.GITHUB_REPOSITORY!==REPO)) throw Error("Read-only GitHub token for Federalis required");
  const api = async route => {
    const res = await fetch("https://api.github.com/repos/"+REPO+route,{redirect:"error",headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json"}});
    if (!res.ok) throw Error("GitHub metadata request returned "+res.status);
    return res.json();
  };
  const pages = async (route,key,maxPages=10) => {
    const rows = [];
    for (let page=1;page<=maxPages;page++) {
      const data = await api(route+(route.includes("?") ? "&":"?")+"per_page=100&page="+page);
      if (!Array.isArray(data[key]) || !Number.isSafeInteger(data.total_count)) throw Error("Incomplete GitHub metadata page");
      rows.push(...data[key]);
      if (rows.length===data.total_count) return rows;
      if (!data[key].length) break;
    }
    throw Error("GitHub metadata exceeds the verified pagination scope");
  };
  const jobs = run => pages("/actions/runs/"+run.id+"/attempts/"+run.run_attempt+"/jobs","jobs");
  const event = process.env.GITHUB_EVENT_PATH ? JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,"utf8")) : null;
  if (event && (event.action!=="completed" || event.repository?.full_name!==REPO || !event.workflow_run)) throw Error("Unexpected workflow completion event");
  const source = event?.workflow_run, id = source?.id ?? Number(process.argv[2]);
  if (!positive(id)) throw Error("Supply a GitHub workflow run ID");
  const run = await api("/actions/runs/"+id);
  if (source && (run.run_attempt!==source.run_attempt || run.status!=="completed")) {
    console.log("Ignoring a completion superseded by a newer attempt");
    return;
  }
  validateRun(run);
  if (source && (run.head_sha!==source.head_sha || run.workflow_id!==source.workflow_id)) throw Error("Workflow event and API evidence disagree");
  const current = snapshot(run,await jobs(run));
  let prior = null;
  if (run.run_attempt>1) {
    const older = await api("/actions/runs/"+id+"/attempts/"+(run.run_attempt-1));
    prior = snapshot(older,await jobs(older));
  } else {
    const q = new URLSearchParams({branch:run.head_branch,event:run.event,status:"completed",created:"<="+run.created_at});
    const candidates = await api("/actions/workflows/"+run.workflow_id+"/runs?"+q+"&per_page=100");
    if (!Array.isArray(candidates.workflow_runs)) throw Error("Prior workflow history unavailable");
    const match = candidates.workflow_runs.filter(r=>r.run_number<run.run_number && sameStream(run,r)).sort((a,b)=>b.run_number-a.run_number)[0];
        if (match) {
      // Compare against the predecessor's first, immutable attempt. Later
      // reruns have their own stream comparison and cannot rewrite this result.
      const first = match.run_attempt===1 ? match : await api("/actions/runs/"+match.id+"/attempts/1");
      prior = snapshot(first,await jobs(first));
    }
    else if (candidates.total_count>candidates.workflow_runs.length) throw Error("Previous comparable workflow run is outside the first 100 results");
  }
  const latest = await api("/actions/runs/"+id);
  if (latest.status!=="completed" || latest.run_attempt!==run.run_attempt || latest.head_sha!==run.head_sha) {
    console.log("Ignoring a completion superseded while gathering evidence");
    return;
  }
  const summary = change(current,prior);
  if (summary && process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
  else console.log(summary || "No workflow-state change");
}
if (require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports = {snapshot,change};
