"use strict";
// Fail-closed desktop package metadata check. Refresh existing allowlisted paths only.
const fs=require("node:fs"), path=require("node:path"), crypto=require("node:crypto"), assert=require("node:assert/strict");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const profile="tools/runtime-profile", inventory=profile+"/inventory.json", launcher=profile+"/launch.cjs";
const formatted=o=>Buffer.from(JSON.stringify(o,null,2)+"\n","utf8");
const sameList=(a,b)=>JSON.stringify(a.slice().sort())===JSON.stringify(b.slice().sort());
function file(root,name){
 assert.ok(/^[A-Za-z0-9_./ +()-]+$/.test(name)&&name.split("/").every(p=>p&&p!=="."&&p!==".."&&!/[. ]$/.test(p)),`unsafe inventory path: ${name}`);
 const target=path.resolve(root,name),rel=path.relative(root,target);
 assert.ok(rel&&!rel.startsWith(".."+path.sep)&&!path.isAbsolute(rel),`unsafe inventory path: ${name}`);
 const st=fs.lstatSync(target);assert.ok(st.isFile()&&!st.isSymbolicLink(),`not a regular inventory file: ${name}`);
 const real=fs.realpathSync.native(target),physical=path.relative(root,real);
 assert.ok(physical&&!physical.startsWith(".."+path.sep)&&!path.isAbsolute(physical),`inventory path escapes root: ${name}`);
 return target;
}
function inspect(root){
 root=fs.realpathSync.native(path.resolve(root));
 const invPath=file(root,inventory),launchPath=file(root,launcher),raw=fs.readFileSync(invPath),launch=fs.readFileSync(launchPath);
 const catalog=JSON.parse(raw.toString("utf8"));assert.ok(catalog&&typeof catalog==="object"&&!Array.isArray(catalog),"invalid inventory object");
 // Canonical bytes catch BOM, CRLF, duplicate keys, odd formatting and incidental changes.
 assert.ok(raw.equals(formatted(catalog)),"inventory must be canonical UTF-8 JSON with LF; no automatic normalization");
 const names=Object.keys(catalog);assert.ok(names.length>0,"empty inventory");assert.equal(new Set(names.map(x=>x.toLowerCase())).size,names.length,"case collision in inventory");
 const matches=[...launch.toString("utf8").matchAll(/const INVENTORY_SHA="([a-f0-9]{64})";/g)];assert.equal(matches.length,1,"expected exactly one launcher pin");
 const pin=matches[0][1],inventoryHash=sha(raw),stale=[];
 for(const name of names){
  assert.ok(/^[a-f0-9]{64}$/.test(catalog[name]),`invalid inventory hash: ${name}`);
  assert.ok(name!==inventory&&name!==launcher,"inventory must not self-pin metadata");
  const actual=sha(fs.readFileSync(file(root,name)));if(actual!==catalog[name])stale.push({name,expected:catalog[name],actual});
 }
 return {root,invPath,launchPath,raw,launch,catalog,pin,inventoryHash,pinMatch:pin===inventoryHash,stale,files:names.length};
}
function assertClean(s){assert.ok(s.pinMatch,"launcher pin differs from exact inventory bytes");assert.equal(s.stale.length,0,"stale inventory paths: "+s.stale.map(x=>x.name).join(", "));return s;}
function repin(root,declared){
 assert.ok(Array.isArray(declared)&&declared.length&&new Set(declared).size===declared.length,"declare each changed existing inventory path exactly once");
 const before=inspect(root);assert.ok(before.pinMatch,"launcher pin already differs; inspect the combined inventory manually");
 for(const name of declared)assert.ok(Object.hasOwn(before.catalog,name),`not an existing inventory path: ${name}`);
 assert.ok(sameList(declared,before.stale.map(x=>x.name)),"declared paths must exactly match stale inventory paths: "+before.stale.map(x=>x.name).join(", "));
 // No automatic new files, removals, formatting changes or unrelated hash acceptance.
 for(const x of before.stale)before.catalog[x.name]=x.actual;
 const raw=formatted(before.catalog),pin=sha(raw),launch=Buffer.from(before.launch.toString("utf8").replace(`const INVENTORY_SHA="${before.pin}";`,`const INVENTORY_SHA="${pin}";`),"utf8");
 assert.ok(fs.readFileSync(before.invPath).equals(before.raw)&&fs.readFileSync(before.launchPath).equals(before.launch),"metadata changed during inspection; retry on isolated tree");
 for(const x of before.stale)assert.equal(sha(fs.readFileSync(file(before.root,x.name))),x.actual,`source changed during inspection: ${x.name}`);
 fs.writeFileSync(before.invPath,raw);try{fs.writeFileSync(before.launchPath,launch);}catch(e){fs.writeFileSync(before.invPath,before.raw);throw e;}
 return assertClean(inspect(root));
}
function cli(args=process.argv.slice(2)){
 const root=path.resolve(__dirname,"../../desktop-preview"),mode=args[0]||"--check";
 try{
  let s;if(mode==="--check"&&args.length<=1){s=assertClean(inspect(root));}else if(mode==="--write"){s=repin(root,args.slice(1));}else{throw Error("Usage: node tools/cert/repin.cjs [--check | --write src/changed.js ...]");}
  console.log(JSON.stringify({ok:true,mode,files:s.files,inventoryHash:s.inventoryHash,stale:0}));
 }catch(e){console.error("PACKAGE PREFLIGHT FAILED: "+e.message);process.exitCode=1;}
}
if(require.main===module)cli();
module.exports={inspect,assertClean,repin};
