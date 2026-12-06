"use strict";
// Fixed project-only report locations; no terminal transcripts, paths, prompts,
// vectors, images, raw logs, environment variables or arbitrary keys are sent.
const fs=require("node:fs"),path=require("node:path");
const labels=["integrated-qa","primary-project","comfy"];
const models=["embeddinggemma:latest","embeddinggemma-2:440m-q8_0-text-vision","qwen3-embedding:4b"];
const states=["complete","blocked","incomplete","unsupported","cuda-unavailable","gpu-low-memory","correctness-failed","runtime-error","probe-error","worker-failed","worker-failed-or-timeout","unsupported-or-runtime-error","interpreter-not-found","interpreter-not-found-or-ambiguous","missing-comfy-dependency","checkpoint-ambiguous","not-sdxl-base","precision-not-confirmed","nonfinite-output","invalid-image-size","timeout","attention-priority-unsupported","attention-dispatch-unverified"];
const isObj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const num=(v,max=1e9)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=max?v:null;
const integer=(v,max=1e9)=>Number.isInteger(v)&&v>=0&&v<=max?v:null;
const hex=(v,n=64)=>typeof v==="string"&&v.length===n&&/^[a-f0-9]+$/.test(v)?v:null;
const choose=(v,options)=>options.includes(v)?v:null;
const version=v=>typeof v==="string"&&/^[0-9]+(?:\.[0-9]+){1,3}(?:\+cu[0-9]+)?$/.test(v)?v:null;
const stamp=v=>typeof v==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(v)&&Number.isFinite(Date.parse(v))?v:null;
function reportAt(home,relative){
  try{
    const root=fs.realpathSync(home), candidate=path.resolve(root,relative), real=fs.realpathSync(candidate);
    if(real.toLowerCase()!==candidate.toLowerCase()||!real.startsWith(root+path.sep))return {state:"unsafe-path"};
    const st=fs.lstatSync(real);if(!st.isFile()||st.isSymbolicLink()||st.size>1024*1024)return {state:"invalid-file"};
    const j=JSON.parse(fs.readFileSync(real,"utf8").replace(/^\uFEFF/,""));
    if(!isObj(j)||j.schema!==1)return {state:"invalid-report"};
    return {state:"available",data:j};
  }catch(e){return {state:e.code==="ENOENT"?"not-reported":"unreadable"}}
}
function timing(p){
  if(!isObj(p))return null;
  return {medianMs:num(p.medianMs),minMs:num(p.minMs),maxMs:num(p.maxMs),samples:integer(p.samples,1000),
    peakAllocatedMiB:num(p.peakAllocatedMiB),correctness:typeof p.correctness==="boolean"?p.correctness:null};
}
function gpu(j,attention=false){
  if(!Array.isArray(j.environments))return {state:"invalid-report"};
  return {state:"available",observedAt:stamp(j.observedAt),toolSha256:hex(j.toolSha256),
    environments:j.environments.slice(0,3).filter(x=>isObj(x)&&labels.includes(x.label)).map(x=>{
      const row={label:x.label,state:choose(x.state,states)||"unknown",torch:version(x.torch),cuda:version(x.cuda)};
      if(attention){
        row.attention=(Array.isArray(x.attention)?x.attention:[]).slice(0,40).filter(isObj).map(a=>({
          dtype:choose(a.dtype,["float16","bfloat16"]),query:integer(a.query,8192),key:integer(a.key,8192),
          headDim:integer(a.headDim,512),backend:choose(a.backend,["AUTO","MATH","FLASH_ATTENTION","EFFICIENT_ATTENTION","CUDNN_ATTENTION"]),
          state:choose(a.state,states)||"unknown",...timing(a),deviceMedianMs:num(a.deviceMedianMs),
          dispatchOps:(Array.isArray(a.dispatchOps)?a.dispatchOps:[]).slice(0,12).filter(v=>typeof v==="string"&&/^aten::_?scaled_dot_product[a-z_]{0,80}$/.test(v))
        }));
      }else{
        row.probes=Object.fromEntries(["fp32","fp16","bf16"].map(k=>[k,{matmul:timing(x.probes?.[k]?.matmul),attention:timing(x.probes?.[k]?.attention)}]));
      }
      return row;
    })};
}
function retrieval(j){
  if(j.kind!=="retrieval-benchmark"||!Array.isArray(j.methods)||!["baseline","holdout"].includes(j.suite)||!["raw","instructed","code-instructed"].includes(j.promptPolicy))return {state:"invalid-report"};
  return {state:"available",observedAt:stamp(j.observedAt),toolSha256:hex(j.toolSha256),corpusSha256:hex(j.corpusSha256),
    indexRevisions:(Array.isArray(j.indexRevisions)?j.indexRevisions:[]).slice(0,16).map(v=>hex(v,40)).filter(Boolean),
    model:choose(j.model,models),modelDigest:hex(j.modelDigest),runtimeVersion:version(j.runtimeVersion),
    suite:j.suite,promptPolicy:j.promptPolicy,eligible:integer(j.eligible,1000),totalCases:integer(j.totalCases,1000),passages:integer(j.passages,100000),
    embeddingSeconds:num(j.embeddingSeconds),warmCache:isObj(j.warmCache)?{seconds:num(j.warmCache.seconds),verified:j.warmCache.verified===true,identicalVectors:j.warmCache.identicalVectors===true,cache:isObj(j.warmCache.cache)?Object.fromEntries(["requests","unique","cacheHits","cacheMisses"].map(k=>[k,integer(j.warmCache.cache[k],100000)])):null}:null,cache:isObj(j.cache)?Object.fromEntries(["requests","unique","cacheHits","cacheMisses"].map(k=>[k,integer(j.cache[k],100000)])):null,
    methods:j.methods.slice(0,6).filter(x=>isObj(x)&&["fts-or","fts-and-first","semantic","hybrid-rrf","keyword-plus-semantic"].includes(x.name)).map(x=>({
      name:x.name,hits:integer(x.hits,1000),limit:choose(x.limit,[6,12]),mrr:num(x.mrr,1),meanRankingMs:num(x.meanRankingMs),
      ranks:(Array.isArray(x.ranks)?x.ranks:[]).slice(0,100).map(v=>integer(v,12))
    }))};
}
function portrait(j){
  if(!Array.isArray(j.runs))return {state:"invalid-report"};
  return {state:"available",observedAt:stamp(j.observedAt),finishedAt:stamp(j.finishedAt),inputsUnchanged:typeof j.inputsUnchanged==="boolean"?j.inputsUnchanged:null,toolSha256:hex(j.toolSha256),checkpointSha256:hex(j.checkpointSha256),coreSha256:hex(j.coreSha256),promptSha256:hex(j.promptSha256),
    width:integer(j.width,4096),height:integer(j.height,4096),steps:integer(j.steps,500),cfg:num(j.cfg,100),
    sampler:choose(j.sampler,["euler"]),scheduler:choose(j.scheduler,["normal"]),
    runs:j.runs.slice(0,12).filter(x=>isObj(x)&&labels.includes(x.environment)&&["fp16","bf16"].includes(x.precision)).map(x=>({
      environment:x.environment,precision:x.precision,attention:choose(x.attention,["auto","cudnn-preferred"])||"auto",state:choose(x.state,states)||"unknown",torch:version(x.torch),cuda:version(x.cuda),
      weightDtype:choose(x.weightDtype,["torch.float16","torch.bfloat16","torch.float32"]),manualCastDtype:choose(x.manualCastDtype,["torch.float16","torch.bfloat16","torch.float32","None"]),
      loadSeconds:num(x.loadSeconds),medianSeconds:num(x.medianSeconds),dispatchOps:isObj(x.dispatchOps)?Object.fromEntries(Object.entries(x.dispatchOps).filter(([k,v])=>/^aten::_scaled_dot_product[a-z_]{0,80}$/.test(k)&&integer(v)!==null).slice(0,12)):null,
      images:(Array.isArray(x.images)?x.images:[]).slice(0,3).filter(isObj).map(i=>({seed:integer(i.seed),seconds:num(i.seconds),peakAllocatedMiB:num(i.peakAllocatedMiB),peakReservedMiB:num(i.peakReservedMiB),imageSha256:hex(i.imageSha256)}))
    }))};
}
function quality(j){
  if(j.kind!=="blind-portrait-review"||!Array.isArray(j.groups))return {state:"invalid-report"};
  return {state:"available",observedAt:stamp(j.observedAt),benchmarkSha256:hex(j.benchmarkSha256),reviewSha256:hex(j.reviewSha256),
    groups:j.groups.slice(0,12).filter(x=>isObj(x)&&labels.includes(x.environment)&&["fp16","bf16"].includes(x.precision)).map(x=>({
      environment:x.environment,precision:x.precision,attention:choose(x.attention,["auto","cudnn-preferred"])||"auto",images:integer(x.images,1000),usable:integer(x.usable,1000),
      meanScores:Object.fromEntries(["anatomy","framing","paintedStyle","lighting","promptAdherence"].map(k=>[k,num(x.meanScores?.[k],5)])),
      usablePerMinute:num(x.usablePerMinute)
    }))};
}
function read(home,relative,project){
  const r=reportAt(home,relative);
  return r.state==="available"?project(r.data):{state:r.state};
}
function preflight(j){
  if(j.kind!=="portrait-preflight")return {state:"invalid-report"};
  return {state:"available",observedAt:stamp(j.observedAt),status:choose(j.state,["ready","comfy-root-not-found","checkpoint-not-found","checkpoint-not-sdxl","checkpoint-ambiguous"]),configState:choose(j.configState,["loaded","not-configured","interpreter-not-found","config-unreadable"]),checkpointCount:integer(j.checkpointCount),sdxlCandidates:integer(j.sdxlCandidates),toolSha256:hex(j.toolSha256)};
}
function collect(home){
  const r={gpu:read(home,"gpu-stack-comparison.json",gpu),attention:read(home,"gpu-attention-comparison.json",x=>gpu(x,true)),retrieval:[],portraits:[],portraitReviews:[],portraitPreflight:read(home,"portrait-preflight.json",preflight)};
  for(const suite of ["baseline","holdout"])for(const policy of ["raw","instructed","code-instructed"])for(const model of [null,...models])for(const suffix of ["","-warm"]){
    const file=suite+"-"+policy+"-"+(model||"lexical").replace(":","-")+suffix+".json";
    const v=read(home,path.join("knowledge","benchmarks",file),retrieval);
    if(v.state!=="not-reported")r.retrieval.push({expectedSuite:suite,expectedPolicy:policy,expectedModel:model,warm:suffix==="-warm",...v});
  }
  try{
    const dir=path.join(home,"portrait-benchmarks");
    const names=fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory()&&!x.isSymbolicLink()&&/^\d{8}-\d{6}$/.test(x.name)).map(x=>x.name).sort().reverse().slice(0,5);
    for(const name of names){
      r.portraits.push(read(home,path.join("portrait-benchmarks",name,"report.json"),portrait));
      const files=fs.readdirSync(path.join(dir,name),{withFileTypes:true}).filter(x=>x.isFile()&&!x.isSymbolicLink()&&/^quality-[a-f0-9]{16}\.json$/.test(x.name)).map(x=>x.name).sort().slice(0,4);
      for(const file of files)r.portraitReviews.push(read(home,path.join("portrait-benchmarks",name,file),quality));
    }
    if(!names.length)r.portraitState="not-reported";
  }catch(e){r.portraitState=e.code==="ENOENT"?"not-reported":"unreadable"}
  return r;
}
function selfTest(){
  const assert=require("node:assert/strict"),os=require("node:os");
  const home=fs.mkdtempSync(path.join(os.tmpdir(),"republic-bench-monitor-"));
  try{
    assert.equal(collect(home).gpu.state,"not-reported");
    const report={schema:1,observedAt:"2026-12-06T15:44:00Z",toolSha256:"a".repeat(64),environments:[{label:"comfy",state:"complete",torch:"2.14.1+cu130",cuda:"13.0",private:"C:/Users/Secret",probes:{fp16:{matmul:{medianMs:.408,samples:7,correctness:true,unknown:"secret"}}}}]};
    fs.writeFileSync(path.join(home,"gpu-stack-comparison.json"),JSON.stringify(report));
    let got=collect(home);assert.equal(got.gpu.environments[0].probes.fp16.matmul.medianMs,.408);
    assert.equal(got.gpu.environments[0].probes.fp16.matmul.correctness,true);assert.ok(!JSON.stringify(got).includes("Secret"));assert.ok(!JSON.stringify(got).includes("unknown\":\"secret"));
    const d=path.join(home,"knowledge","benchmarks");fs.mkdirSync(d,{recursive:true});
    fs.writeFileSync(path.join(d,"baseline-instructed-qwen3-embedding-4b.json"),JSON.stringify({schema:1,kind:"retrieval-benchmark",suite:"baseline",promptPolicy:"instructed",model:"qwen3-embedding:4b",methods:[{name:"semantic",hits:5,mrr:.308,limit:6,private:"secret"}]}));
    got=collect(home);assert.equal(got.retrieval[0].methods[0].hits,5);assert.ok(!JSON.stringify(got).includes("secret"));
    assert.equal(retrieval({kind:"retrieval-benchmark",suite:"bad",methods:[]}).state,"invalid-report");
    assert.equal(quality({kind:"blind-portrait-review",groups:[{environment:"comfy",precision:"fp16",usable:2,meanScores:{anatomy:4}}]}).groups[0].meanScores.anatomy,4);
    assert.equal(portrait({runs:[{environment:"comfy",precision:"fp16",state:"complete",images:[{seed:1,imageSha256:"f".repeat(64),path:"secret"}]}]}).runs[0].images[0].imageSha256,"f".repeat(64));
    fs.writeFileSync(path.join(home,"gpu-stack-comparison.json"),"not json");assert.equal(collect(home).gpu.state,"unreadable");
    console.log("Benchmark monitor self-tests passed: fixed scope, numeric and enum validation, missing reports, redaction.");
  }finally{fs.rmSync(home,{recursive:true,force:true})}
}
if(require.main===module){if(process.argv[2]==="--self-test")selfTest();else throw Error("Use --self-test; monitor imports collect()")}
module.exports={collect,selfTest};
