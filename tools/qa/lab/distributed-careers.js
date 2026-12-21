"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const { JobStore } = require("./jobstore");
const { requireComplete } = require("./shards");
const { careerLabel } = require("../play/run");

const SEED = 20261204;
const sha = x => createHash("sha256").update(x).digest("hex");
const json = x => JSON.stringify(x);
const key = job => createHash("sha1").update(json(job)).digest("hex").slice(0,16);
const names = xs => [...xs].sort().join("\n");
const median = xs => xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const family = job => job.spec.strategy?.startsWith("planner") ? "planner" : job.type;

function careerLabels(jobs) {
  const labels = jobs.filter(job => job.type === "play").map(job => careerLabel(job.spec));
  if (new Set(labels).size !== labels.length) throw Error("Duplicate planned career outcome identity");
  return labels;
}

function careerRecords(jobs, runs) {
  const expected = careerLabels(jobs);
  const metrics = Object.fromEntries(runs.map(run => [run.label, run.metrics]));
  const actual = Object.keys(metrics);
  if (actual.length !== runs.length || !isDeepStrictEqual(actual.sort(), expected.sort())) {
    throw Error("Expected exactly one report record per planned career");
  }
  return metrics;
}

function balance(jobs, count, durations = {}) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 16 || jobs.length < count) throw Error("Invalid distributed shard count");
  const ids = jobs.map(key);
  if (new Set(ids).size !== jobs.length) throw Error("Duplicate case identifier");
  careerLabels(jobs);
  const byFamily = new Map();
  for (const job of jobs) {
    const value = durations[key(job)];
    if (value === undefined) continue;
    if (!Number.isSafeInteger(value) || value < 1) throw Error("Invalid measured case duration");
    const values = byFamily.get(family(job)) ?? [];
    values.push(value);
    byFamily.set(family(job),values);
  }
  // Cold start uses an explicit planner weighting from the hosted profile. Exact
  // case wall times supersede it after a complete calibration run.
  const weighted = jobs.map(job => ({job,id:key(job),ms:durations[key(job)] ??
    (byFamily.has(family(job)) ? median(byFamily.get(family(job))) : family(job) === "planner" ? 300000 : 100000)}));
  weighted.sort((a,b) => b.ms-a.ms || (a.id < b.id ? -1 : 1));
  const shards = Array.from({length:count},(_,i)=>({index:i+1,ms:0,cases:[]}));
  for (const {job,ms} of weighted) {
    const next = shards.reduce((a,b) => a.ms <= b.ms ? a : b);
    next.cases.push(job);
    next.ms += ms;
  }
  return shards;
}
/** a timing profile is usable only when it describes this exact case inventory */
function profileCovers(file,caseDigest,ids) {
  return !!file && file.caseDigest === caseDigest && file.seed === SEED && Array.isArray(ids) && ids.length > 0 &&
    names(Object.keys(file.durations ?? {})) === names(ids);
}
function caseKeys(jobs) { return jobs.map(key); }
function contract(root,jobs,count,timesFile,run,attempt) {
  const git = (...args) => execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
  if (git("status","--porcelain","--untracked-files=all")) throw Error("Distributed simulation requires a clean checkout");
  if (!/^[1-9]\d*$/.test(run ?? "") || !/^[1-9]\d*$/.test(attempt ?? "")) throw Error("Numeric run and attempt are required");
  const commit = git("rev-parse","HEAD"), tree = git("rev-parse","HEAD^{tree}");
  if (process.env.GITHUB_ACTIONS === "true" && commit !== process.env.GITHUB_SHA) throw Error("Checkout differs from workflow revision");
  const ids = caseKeys(jobs), caseDigest = sha(names(ids));
  let durations = {}, timing = "cold", timingCases = 0;
  // The timing profile only chooses which runner gets which case. A profile for another plan is not enforced, so a
  // changed case list cannot block the gate or silently change what counts as a pass: acceptance never reads it.
  // Measured cases that are still in the inventory keep their weight; the rest use the cold-start estimate.
  if (timesFile) {
    const file = JSON.parse(fs.readFileSync(timesFile,"utf8"));
    if (profileCovers(file, caseDigest, ids)) { durations = file.durations; timing = "exact"; }
    else {
      const known = ids.filter(id => Number.isSafeInteger(file?.durations?.[id]) && file.durations[id] > 0);
      durations = Object.fromEntries(known.map(id => [id, file.durations[id]]));
      timing = known.length ? "partial" : "cold";
      console.log(`[timings] ${path.basename(timesFile)} covers ${known.length}/${ids.length} cases; the rest use cold-start weights until a full profile is rebuilt`);
    }
    timingCases = Object.keys(durations).length;
  }
  const shards = balance(jobs,count,durations);
  const proof = {schema:1,commit,tree,node:process.version,run,attempt,seed:SEED,caseDigest,count,timing,timingCases,
    planDigest:sha(json(shards.map(s=>s.cases.map(key)))),timingDigest:sha(json(Object.entries(durations).sort()))};
  return {proof,shards,stamp:sha(json(proof))};
}
function fresh(dir) {
  fs.mkdirSync(path.dirname(dir),{recursive:true});
  fs.mkdirSync(dir);
}
function writeProof(dir,ctx,shard) {
  const files = shard.cases.map(job => {
    const name = key(job)+".json";
    return [name,sha(fs.readFileSync(path.join(dir,"jobs",name)))];
  });
  fs.writeFileSync(path.join(dir,"proof.json"),json({...ctx.proof,index:shard.index,files}),{flag:"wx"});
}
function entries(dir, predicate) {
  const xs = fs.readdirSync(dir,{withFileTypes:true});
  if (xs.some(e => e.isSymbolicLink() || !predicate(e))) throw Error("Unexpected entry in distributed evidence directory");
  return xs.map(e=>e.name);
}
function assemble(ctx,src,dest) {
  if (names(entries(src,e=>e.isDirectory())) !== names(ctx.shards.map(s=>"shard-"+s.index))) throw Error("Missing or unexpected shard directory");
  const results = [];
  for (const shard of ctx.shards) {
    const dir = path.join(src,"shard-"+shard.index);
    if (names(entries(dir,e=>(e.name==="jobs" && e.isDirectory()) || (e.name==="proof.json" && e.isFile()))) !== "jobs\nproof.json") throw Error("Incomplete shard layout");
    const {index,files,...proof} = JSON.parse(fs.readFileSync(path.join(dir,"proof.json"),"utf8"));
    if (index !== shard.index || Object.keys(proof).length !== Object.keys(ctx.proof).length ||
        Object.entries(ctx.proof).some(([k,v])=>proof[k]!==v)) throw Error("Wrong shard provenance for shard "+shard.index);
    const jobsDir = path.join(dir,"jobs");
    const expected = names(shard.cases.map(j=>key(j)+".json"));
    if (!Array.isArray(files) || files.some(f=>!Array.isArray(f) || f.length!==2 || !/^[a-f0-9]{64}$/.test(f[1])) ||
        names(files.map(f=>f[0])) !== expected || names(entries(jobsDir,e=>e.isFile())) !== expected) throw Error("Missing, duplicate or foreign case in shard "+shard.index);
    const store = new JobStore(jobsDir,ctx.stamp);
    requireComplete(shard.cases,store);
    const digests = new Map(files);
    for (const job of shard.cases) {
      const name = key(job)+".json", bytes = fs.readFileSync(path.join(jobsDir,name));
      if (sha(bytes) !== digests.get(name)) throw Error("Case digest mismatch in shard "+shard.index);
      const r = JSON.parse(bytes);
      if (r.stamp !== ctx.stamp || r.ok !== true || json(r.job)!==json(job) || !Array.isArray(r.res?.findings) ||
          !Number.isSafeInteger(r.wall) || r.wall < 1) throw Error("Malformed or incomplete case result in shard "+shard.index);
      if (job.type === "play" && (!isDeepStrictEqual(r.res.spec, job.spec) || r.res.label !== careerLabel(job.spec) ||
          r.res.metrics?.quarters !== job.spec.quarters)) throw Error("Career outcome does not match the planned case in shard "+shard.index);
      results.push({name,bytes,wall:r.wall});
    }
  }
  fresh(dest);
  const jobsDir = path.join(dest,"jobs");
  fs.mkdirSync(jobsDir);
  for (const r of results) fs.writeFileSync(path.join(jobsDir,r.name),r.bytes,{flag:"wx"});
  const evidence = {...ctx.proof,cases:results.length,durations:Object.fromEntries(results.map(r=>[r.name.slice(0,-5),r.wall]))};
  fs.writeFileSync(path.join(dest,"distributed-proof.json"),json(evidence)+"\n",{flag:"wx"});
  return evidence;
}

module.exports = {SEED,balance,contract,profileCovers,fresh,writeProof,assemble,careerRecords,caseKeys};
