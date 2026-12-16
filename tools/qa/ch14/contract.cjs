"use strict";
const {hash,rules}=require("./rules.cjs");
const assert=require("node:assert/strict");
const base="289f388e8ce697a27a31bb7e36d9696362cd54df";
const implementation=hash(JSON.stringify(["rules.cjs","adapter.cjs","contract.cjs"].map(f=>
 require("node:fs").readFileSync(require("node:path").join(__dirname,f),"utf8").replaceAll("\r\n","\n"))));
// External metadata only. The caller records the digest separately at creation.
// Unmarked historical files have no inferred rule. Never modify the original.
function metadata(rule,seed,bytes){
 assert(rules.includes(rule)&&Number.isSafeInteger(seed)&&seed>0);
 const runtime=rule==="portable"||rule==="schedule"?null:
  [process.version,process.versions.v8,process.platform,process.arch,process.execArgv];
 return JSON.stringify({contract:1,base,implementation,id:rule+"/1",runtime,seed,sha256:hash(bytes)});
}
function resolve(bytes,sidecar,receipt){
 assert(typeof sidecar==="string"&&hash(sidecar)===receipt,"missing or changed receipt");
 const {id,seed}=JSON.parse(sidecar),rule=id.split("/")[0];
 assert.equal(metadata(rule,seed,bytes),sidecar,"wrong bytes, version, or runtime");
 return {rule,seed};
}
module.exports={metadata,resolve};
