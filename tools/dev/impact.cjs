"use strict";
// Extend selective testing with actual per-test dependency observations; never a merge gate.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const hash=b=>crypto.createHash("sha256").update(b).digest("hex"),safe=p=>typeof p==="string"&&!path.isAbsolute(p)&&!p.includes("\\")&&!p.split("/").includes("..")&&p.length>0;
const git=(root,a)=>{const r=cp.spawnSync("git",a,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024});if(r.status!==0)throw Error("Git inventory unavailable");return r.stdout};
const testList=root=>fs.readdirSync(path.join(root,"tests")).filter(f=>f.endsWith(".test.js")).sort().map(f=>"tests/"+f);
function changes(root){return [...new Set([...git(root,["diff","--name-only","--no-renames","-z","HEAD","--"]).split("\0"),...git(root,["ls-files","-z","--others","--exclude-standard"]).split("\0")].filter(Boolean))].sort()}
function fileHash(root,k){assert.ok(safe(k));const f=path.resolve(root,k),real=fs.realpathSync(f);assert.ok(real.startsWith(path.resolve(root)+path.sep)&&fs.statSync(real).isFile());return hash(fs.readFileSync(real))}
function childEnv(extra={}){const env={...process.env,...extra};delete env.NODE_TEST_CONTEXT;return env}
function collect(root,selected){root=path.resolve(root);const head=git(root,["rev-parse","HEAD"]).trim();assert.deepEqual(changes(root),[],"collect only on a clean baseline");const all=testList(root),entries=[];
 for(const test of selected||all){assert.ok(all.includes(test),test);const temp=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-impact-"));try{const r=cp.spawnSync(process.execPath,["--require",path.join(__dirname,"impact-trace.cjs"),"--test",test],{cwd:root,env:childEnv({FEDERALIS_IMPACT_ROOT:root,FEDERALIS_IMPACT_TRACE:temp}),encoding:"utf8",maxBuffer:16*1024*1024});assert.equal(r.status,0,"baseline test must pass: "+test+"\n"+r.stderr+"\n"+r.stdout);const reports=fs.readdirSync(temp).filter(f=>f.endsWith(".json"));assert.ok(reports.length>0,"trace absent");const deps=[...new Set([test,...reports.flatMap(f=>JSON.parse(fs.readFileSync(path.join(temp,f))))])].filter(k=>safe(k)&&fs.existsSync(path.join(root,k))&&fs.statSync(path.join(root,k)).isFile()).sort();entries.push({test,files:Object.fromEntries(deps.map(k=>[k,fileHash(root,k)]))});}finally{fs.rmSync(temp,{recursive:true,force:true})}}
 assert.deepEqual(changes(root),[],"baseline mutated during trace");assert.equal(git(root,["rev-parse","HEAD"]).trim(),head);return {schema:1,head,node:process.version,entries};
}
function plan(root,graph){const all=testList(root),fallback=why=>({first:all,rest:[],fallback:true,why,scope:"full suite"});try{const head=git(root,["rev-parse","HEAD"]).trim(),changed=changes(root);if(graph.schema!==1||graph.head!==head||graph.node!==process.version||!Array.isArray(graph.entries))return fallback("stale or incompatible graph");const changedSet=new Set(changed),seen=new Set(),picked=new Set();for(const e of graph.entries){if(!all.includes(e.test)||seen.has(e.test)||!e.files||!Object.hasOwn(e.files,e.test))return fallback("invalid trace inventory");seen.add(e.test);for(const [k,h] of Object.entries(e.files)){if(!safe(k)||!/^[a-f0-9]{64}$/.test(h))return fallback("invalid trace path or hash");if(changedSet.has(k)){picked.add(e.test);continue}if(fileHash(root,k)!==h)return fallback("unreported dependency hash change")}}for(const t of changed)if(all.includes(t))picked.add(t);if(!picked.size)return fallback("no proven dependency match");const first=all.filter(t=>picked.has(t)),rest=all.filter(t=>!picked.has(t));return {first,rest,fallback:false,changed,scope:"observed dependency priority; all remaining tests still required"}}catch(e){return fallback("inventory/trace unavailable: "+e.message)}}
function run(root,graph,{firstOnly=false,workers=1}={}){assert.ok(Number.isSafeInteger(workers)&&workers>=1&&workers<=32);const p=plan(root,graph),stages=[p.first,...(!firstOnly&&p.rest.length?[p.rest]:[])];for(const stage of stages){if(!stage.length)continue;console.log("Running "+stage.length+" test files: "+stage.join(", "));const r=cp.spawnSync(process.execPath,["--test","--test-concurrency="+workers,...stage],{cwd:root,stdio:"inherit",env:childEnv()});if(r.status!==0)return r.status??2}if(firstOnly)console.log("Targeted first wave only; NOT full acceptance.");return 0}
// Share the established run.js lock for every CLI that executes a test suite.
function main(){
 const [cmd,graphPath,...opts]=process.argv.slice(2);
 assert.ok(["collect","plan","run"].includes(cmd)&&graphPath,"usage: node tools/dev/impact.cjs collect|plan|run /path/graph.json [test paths|--first|--workers=N|--wait=N]");
 const waits=opts.filter(x=>x.startsWith("--wait="));
 assert.ok(waits.length<=1&&(!waits.length||/^--wait=\d+$/.test(waits[0])),"invalid --wait seconds");
 const waitSec=waits.length?Number(waits[0].slice(7)):0;
 assert.ok(Number.isSafeInteger(waitSec)&&waitSec>=0&&waitSec<=3600,"--wait must be 0–3600 seconds");
 const args=opts.filter(x=>!x.startsWith("--wait=")),root=process.cwd();
 let graph;try{graph=JSON.parse(fs.readFileSync(graphPath))}catch(_){graph={}}
 if(cmd==="plan"){console.log(JSON.stringify(plan(root,graph),null,2));return}
 const guard=require("./guard"),got=guard.acquire("tests",{cmd:"impact:"+cmd,waitMs:waitSec*1000});
 if(!got.ok){console.error("Shared test lock unavailable ("+got.reason+"); no tests launched. Use --wait=120 to queue.");process.exitCode=3;return}
 try{
  if(cmd==="collect"){
   const dst=path.resolve(graphPath);assert.ok(!dst.startsWith(root+path.sep),"write graph outside checkout");
   fs.writeFileSync(dst,JSON.stringify(collect(root,args.length?args:undefined),null,2)+"\n");return
  }
  process.exitCode=run(root,graph,{firstOnly:args.includes("--first"),workers:Number(args.find(x=>x.startsWith("--workers="))?.split("=")[1]||1)})
 }finally{guard.release("tests")}
}
if(require.main===module)main();module.exports={collect,plan,run,changes};
