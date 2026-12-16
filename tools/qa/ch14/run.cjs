"use strict";
// Reproduce sequentially. Use fresh storage outside the game. No network, no installs.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const base="289f388e8ce697a27a31bb7e36d9696362cd54df";
const [where,n22,n26]=process.argv.slice(2),root=path.resolve(__dirname,"../../..");
assert(where&&n22&&n26,"run.cjs NEW_DIR NODE22 NODE26");
const dir=path.resolve(where),file=name=>path.join(dir,name+".json");
const bins={22:n22,26:n26};
cp.execFileSync("git",["diff","--exit-code",base,"--","src","tests","tools/career-bench.js","tools/qa/play"],{cwd:root});
fs.mkdirSync(dir);
function execute(v,script,...args){
 return cp.execFileSync(bins[v],[path.join(__dirname,script+".cjs"),...args],{cwd:root,encoding:"utf8",timeout:300000,
  env:{...process.env,NODE_OPTIONS:""},stdio:["ignore","pipe","inherit"]});
}
for(const v of [22,26]){
 assert.equal(cp.execFileSync(bins[v],["--version"],{encoding:"utf8"}).trim(),v===22?"v22.24.0":"v26.14.0");
 for(const rule of ["native","schedule","weighted","portable"])execute(v,"career",rule,file(rule+v));
 fs.writeFileSync(file("math"+v),execute(v,"accuracy"));
 fs.writeFileSync(file("make"+v),execute(v,"fixtures","make",path.join(dir,"saves"+v)));
}
for(const rule of ["portable","weighted"])execute(26,"career",rule,file("repeat"+rule));
for(const v of [22,26])for(const u of [22,26])
 fs.writeFileSync(file("r"+u+"-"+v),execute(v,"fixtures","resume",path.join(dir,"saves"+u),file("make"+u)));
fs.writeFileSync(file("sample"),execute(26,"sample"));
const result=Object.fromEntries(fs.readdirSync(dir).filter(x=>x.endsWith(".json")).sort()
 .map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,x)))]));
console.log(JSON.stringify(result,null,1));
