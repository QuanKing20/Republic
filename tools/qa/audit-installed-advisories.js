"use strict";
// Read a previously published sanitized Federalis inventory. Only package ecosystem,
// name and version are transmitted to the official public OSV advisory API.
// No package execution, installation, credential use, or automatic updates.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const file=process.argv[2];if(!file)throw Error("Pass the sanitized dependency inventory JSON");
const report=JSON.parse(fs.readFileSync(file,"utf8"));
assert.equal(report.schema,1);
const found=new Map();
for(const [ecosystem,envs] of [["PyPI",report.pythonEnvs],["npm",report.nodeEnvs]]){
 assert.ok(Array.isArray(envs));
 for(const env of envs)for(const p of env.packages||[]){
  assert.match(p.name,/^[a-zA-Z0-9@_./+-]{1,180}$/);assert.match(p.version,/^[a-zA-Z0-9_.+:-]{1,100}$/);
  const name=ecosystem==="PyPI"?p.name.toLowerCase().replace(/[-_.]+/g,"-"):p.name;
  const key=ecosystem+":"+name+"@"+p.version;
  const row=found.get(key)||{ecosystem,name,installedVersion:p.version,environments:[]};
  row.environments.push(env.label);found.set(key,row);
 }
}
const rows=[...found.values()].sort((a,b)=>(a.ecosystem+a.name+a.installedVersion).localeCompare(b.ecosystem+b.name+b.installedVersion));
async function main(){
 const queries=rows.flatMap((r,i)=>{
  const q=[{i,kind:"exact",package:{ecosystem:r.ecosystem,name:r.name},version:r.installedVersion}];
  // Local CUDA build suffixes may not appear in upstream advisory records.
  // Also query the public upstream version, with the limitation made explicit.
  if(r.ecosystem==="PyPI"&&/\+cu\d+$/.test(r.installedVersion))q.push({i,kind:"upstream-version",package:q[0].package,version:r.installedVersion.split("+")[0]});
  return q;
 });
 for(const row of rows)row.checks=[];
 for(let start=0;start<queries.length;start+=40){
  const batch=queries.slice(start,start+40);
  const response=await fetch("https://api.osv.dev/v1/querybatch",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({queries:batch.map(({package:p,version})=>({package:p,version}))}),signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error("OSV HTTP "+response.status);
  const data=await response.json();assert.equal(data.results.length,batch.length);
  for(let i=0;i<batch.length;i++){
   const q=batch[i],result=data.results[i];const ids=new Set((result.vulns||[]).map(v=>v.id));let next=result.next_page_token,pages=0;
   while(next){
    if(++pages>30)throw Error("OSV pagination exceeds review budget");
    const rr=await fetch("https://api.osv.dev/v1/query",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({package:q.package,version:q.version,page_token:next}),signal:AbortSignal.timeout(60000)});
    if(!rr.ok)throw Error("OSV page HTTP "+rr.status);const d=await rr.json();for(const v of d.vulns||[])ids.add(v.id);next=d.next_page_token;
   }
   rows[q.i].checks.push({kind:q.kind,queriedVersion:q.version,advisories:[...ids].sort()});
  }
 }
 const advisoryRows=rows.filter(r=>r.checks.some(x=>x.advisories.length)),summary={observedAt:report.observedAt,checkedAt:new Date().toISOString(),uniqueInstalledVersions:rows.length,queries:queries.length,packagesWithAdvisories:advisoryRows.length,advisoryIds:[...new Set(advisoryRows.flatMap(r=>r.checks.flatMap(c=>c.advisories)))].sort(),limitations:["No match means no advisory returned by OSV, not verified safe or registry availability.","CUDA variants also queried by upstream version; build-specific applicability requires review.","Does not audit Node runtime, model weights, drivers, ComfyUI custom nodes or unlisted environments."]};
 const out=path.resolve("qa-report/installed-stack");fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"osv.json"),JSON.stringify({summary,rows},null,2)+"\n");console.log(JSON.stringify(summary));console.log(JSON.stringify(advisoryRows));
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
