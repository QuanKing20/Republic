"use strict";
// Check the immutable Git bytes, original historical artifact and checkout independently.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {execFileSync}=require("node:child_process"),{hash,root}=require("../ch20-lib.cjs");
const base="5b7e875f791320e5613962651e657c2639ab53d7";
const gate="tests/career-holdout.test.js";
const pin="742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550";
const windows="923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33";
const blob=f=>execFileSync("git",["show",base+":"+f],{cwd:root,maxBuffer:8<<20});
function verify(bytes,meta){
 assert.equal(meta.path,gate,"wrong gate path");
 assert.equal(meta.lf,pin,"wrong canonical digest");
 assert.equal(meta.raw,windows,"wrong Windows receipt");
 const actual=hash(bytes);
 assert(actual===pin||actual===windows,"unrecognized checkout bytes");
 return actual===pin?"LF":"CRLF";
}
function audit(){
 const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"ch32-gate-"));
 const meta=require("../../../docs/ch23/results.json").meta.gate;
 assert.equal(hash(blob(gate)),pin,"Git gate changed");
 const crlf=Buffer.from(blob(gate).toString().replaceAll("\n","\r\n"));
 assert.equal(verify(crlf,meta),"CRLF");
 const checkout=verify(fs.readFileSync(path.join(root,gate)),meta);
 try{
  // Materialize only the historical verifier's inputs. Never write into tests/.
  for(const f of [gate,"tools/qa/ch20-lib.cjs","tools/qa/ch23-check.cjs","tools/qa/ch14/rules.cjs",
   ...["rules","adapter","vectors","probe","validate"].map(n=>"tools/qa/ch23/"+n+".cjs"),
   ...["results.json","baseline/gate22.log","baseline/gate26.log"].map(n=>"docs/ch23/"+n)]){
   const dest=path.join(tmp,f);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.writeFileSync(dest,f===gate?crlf:blob(f));
  }
  // Observe the original tests without changing assertions. A rejected mutant
  // counts only at the pinned CH23 assertion for that specific mutation.
  const log=execFileSync(process.execPath,[__filename,"observe"],{cwd:tmp,encoding:"utf8",env:Object.fromEntries(Object.entries(process.env).filter(([key])=>key!=="NODE_TEST_CONTEXT"))});
  const line=log.split("\n").find(s=>s.startsWith("CH32:"));
  const observed=JSON.parse(line.slice(5));
  const expected=[0,5,6,8,14,16,21,24,32,37,45,57,60,52,49,69,90,91,74,74,75,94,96,97,98,101,104,106,116,131,125,129,147,136,133,164,162,171,188,184,185,203,202,205,206,207];
  assert.deepEqual(observed,expected,"unexpected CH23 validation site");
  return {base,checkout,pin,windows,positive:observed[0]===0,mutationSites:observed.slice(1)};
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
if(require.main===module){
 if(process.argv[2]==="observe"){
  const source=path.join(process.cwd(),"tools/qa");
  const v=require(path.join(source,"ch23/validate.cjs")),original=v.validate,seen=[];
  v.validate=r=>{
   try{original(r);seen.push(0)}
   catch(e){
    const line=e.stack.match(/validate\.cjs:(\d+):/);
    seen.push(e.code==="ERR_ASSERTION"&&line?Number(line[1]):-1);
    throw e;
   }
  };
  process.on("exit",()=>console.log("CH32:"+JSON.stringify(seen)));
  require(path.join(source,"ch23-check.cjs"));
 }else console.log(JSON.stringify(audit(),null,2));
}
module.exports={verify,audit};
