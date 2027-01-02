#!/usr/bin/env node
"use strict";
// Owner-invoked coordinator. No remote job execution, auto-updates, merges, or scheduled tasks.
// Reuse the QA lab's own governor and resumable jobs; never overlap a performance baseline with diffusion.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const WORK = path.join(ROOT, "qa-report", "orchestrator");
const PY = path.join(ROOT, ".venv", "Scripts", "python.exe");
const ART = "D:\\Documents\\Federalis\\Run-Portraits.py";
const PV = require("../qa/lab/provenance");
const RES = require("../qa/lab/resources");
function parse(argv) {
  const mode = argv[0] || "plan";
  if (!["plan","run","status"].includes(mode)) throw Error("Use plan, run, or status");
  const opt = { mode, qa: "full", first: null, last: null, maxTemp: 0 };
  const seen = new Set();
  for (const token of argv.slice(1)) {
    const m = /^--(qa|art-start|art-through|max-temp)=(.+)$/.exec(token);
    if (!m || seen.has(m[1])) throw Error("Unknown or repeated option: " + token);
    seen.add(m[1]);
    if (m[1] === "qa") opt.qa = m[2];
    else {
      if (!/^\d+$/.test(m[2])) throw Error("Expected an integer: " + token);
      opt[{"art-start":"first","art-through":"last","max-temp":"maxTemp"}[m[1]]] = Number(m[2]);
    }
  }
  if (!["quick","full","long","none"].includes(opt.qa)) throw Error("Invalid QA mode");
  if ((opt.first === null) !== (opt.last === null) ||
      opt.first !== null && (opt.first < 9 || opt.last > 25 || opt.first > opt.last))
    throw Error("Specify --art-start=N --art-through=N; V6 batches 9-25 only");
  if (opt.maxTemp !== 0 && (opt.maxTemp < 70 || opt.maxTemp > 86)) throw Error("Temperature limit must be 0 (disabled) or 70-86 C");
  if (opt.qa === "none" && opt.first === null && mode !== "status") throw Error("No work selected");
  return opt;
}
function plan(o) {
  const stages = [];
  if (o.qa !== "none") {
    stages.push({ id:"qa-"+o.qa, exe:process.execPath, args:["tools/qa/qa.js",o.qa,"--resume","--prop-seed=20261204"] });
    stages.push({ id:"publish-"+o.qa, exe:process.execPath, args:["tools/qa/publish.js","--dir=qa-report/"+o.qa,"--name="+o.qa] });
  }
  if (o.first !== null) stages.push({ id:"art", exe:PY, args:[ART,"--batch",String(o.first),"--through",String(o.last),"--max-temp",String(o.maxTemp)] });
  return stages;
}
function git(args) { return cp.execFileSync("git",args,{cwd:ROOT,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim(); }
function writeStatus(s) {
  const f=path.join(WORK,"latest.json"), t=f+"."+process.pid+".tmp";
  fs.writeFileSync(t,JSON.stringify(s,null,2)); fs.renameSync(t,f);
}
function reportFresh(mode, started, commit) {
  try {
    const rep=JSON.parse(fs.readFileSync(path.join(ROOT,"qa-report",mode,"report.json"),"utf8"));
    return rep.mode===mode && rep.provenance && rep.provenance.commit===commit &&
      !rep.provenance.dirty && Date.parse(rep.provenance.startedAt)>=started-1000 &&
      !PV.staleness(rep.provenance).stale;
  } catch (_) { return false; }
}
function invoke(s) {
  console.log("\n== " + s.id + " ==\n");
  const r=cp.spawnSync(s.exe,s.args,{cwd:ROOT,stdio:"inherit",shell:false,windowsHide:false});
  if (r.error) throw r.error;
  if (r.signal || r.status===null) throw Error(s.id+" interrupted: "+r.signal);
  return r.status;
}
function main(argv) {
  const o=parse(argv), stages=plan(o);
  if (o.mode==="status") {
    const p=path.join(WORK,"latest.json");
    console.log(fs.existsSync(p)?fs.readFileSync(p,"utf8"):"No orchestrator run yet.");
    return 0;
  }
  if (o.mode==="plan") {
    console.log(JSON.stringify({plan:stages,freeMB:Math.round(os.freemem()/1048576),logicalCPUs:os.cpus().length,note:"No jobs started. QA workers are adaptive. Performance and art run separately."},null,2));
    return 0;
  }
  if (git(["status","--porcelain","--untracked-files=no"])) throw Error("Tracked changes present; commit or use a clean worktree. No automatic reset.");
  if (o.first!==null && (process.platform!=="win32" || !fs.existsSync(PY) || !fs.existsSync(ART))) throw Error("Existing Windows portrait environment not found.");
  fs.mkdirSync(WORK,{recursive:true});
  const lock=path.join(WORK,"active.lock");
  try { fs.mkdirSync(lock); } catch (_) { throw Error("An orchestrator run may be active. Do not remove active.lock until all of its jobs have stopped."); }
  let status;
  try {
    fs.writeFileSync(path.join(lock,"owner.json"),JSON.stringify({pid:process.pid,at:new Date().toISOString()}));
    const commit=git(["rev-parse","HEAD"]);
    status={commit,startedAt:new Date().toISOString(),options:o,stages:[],state:"running"};
    writeStatus(status);
    let qaStarted=0, final=0;
    for (const s of stages) {
      if (git(["rev-parse","HEAD"])!==commit || git(["status","--porcelain","--untracked-files=no"])) throw Error("Code changed during the operation; stop and rerun on a clean revision.");
      if (fs.existsSync(path.join(WORK,"PAUSE"))) { status.state="paused"; writeStatus(status); return 3; }
      if (os.freemem()<2*1024**3) throw Error("Less than 2 GB free RAM; no new heavy stage started.");
      if (s.id === "art" || s.id === "qa-full" || s.id === "qa-long") {
        const p=RES.probe();
        if (p.portrait.running || (p.gpu && p.gpu.util >= 25)) throw Error("GPU or portrait work is active; no competing heavy stage started. Run after it finishes, or use quick QA separately.");
      }
      const row={id:s.id,state:"running",startedAt:new Date().toISOString()};
      status.stages.push(row); writeStatus(status);
      if (s.id.startsWith("qa-")) qaStarted=Date.now();
      if (s.id.startsWith("publish-") && !reportFresh(o.qa,qaStarted,commit)) throw Error("No fresh report from this run; refusing stale publication.");
      const code=invoke(s);
      row.code=code;row.finishedAt=new Date().toISOString();row.state=code===0?"complete":"nonzero";
      writeStatus(status);
      if (s.id.startsWith("qa-") && code===1 && reportFresh(o.qa,qaStarted,commit)) { final=1; continue; } // publish newly detected defects too
      if (code!==0) throw Error(s.id+" exited "+code);
    }
    status.state=final?"findings":"complete";status.finishedAt=new Date().toISOString();writeStatus(status);return final;
  } catch (e) {
    if(status){status.state="failed";status.error=e.message;status.finishedAt=new Date().toISOString();writeStatus(status);}
    throw e;
  } finally { fs.rmSync(lock,{recursive:true,force:true}); }
}
module.exports={parse,plan};
if(require.main===module){try{process.exitCode=main(process.argv.slice(2));}catch(e){console.error("Orchestrator:",e.message);process.exitCode=2;}}
