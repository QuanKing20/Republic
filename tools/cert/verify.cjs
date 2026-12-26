"use strict";
// Independent check against tracked desktop files, not the ZIP writer's inputs.
// A second extractor is used in CI. Reject missing, duplicate-case or extra files.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const [folder,revision,second]=process.argv.slice(2);
const m=JSON.parse(fs.readFileSync(path.join(folder,"manifest.json"),"utf8"));
const sha=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
assert.match(revision,/^[a-f0-9]{40}$/);
assert.equal(m.revision,revision);
assert.equal(m.archive,"Republic.zip");
assert.equal(sha(path.join(folder,m.archive)),m.sha256);
const pin="tools/runtime-profile/";
const src="desktop-preview";
const catalog=JSON.parse(fs.readFileSync(path.join(src,pin,"inventory.json"),"utf8"));
const expected=[...Object.keys(catalog),"START-REPUBLIC.cmd",pin+"inventory.json",pin+"desktop.cjs",pin+"launch.cjs"].sort();
assert.deepEqual(Object.keys(m.files).sort(),expected);
assert.equal(new Set(expected.map(f=>f.toLowerCase())).size,expected.length);
for(const root of [path.join(folder,"Republic QA – Québec"),second]){
 const files=[];
 for(const d of fs.readdirSync(root,{withFileTypes:true,recursive:true})){
  if(d.isDirectory())continue;
  assert.ok(d.isFile());
  const rel=path.relative(root,path.join(d.parentPath,d.name)).split(path.sep).join("/");
  assert.doesNotMatch(rel,/\.(zip|7z|rar|tar|gz)$/i);
  files.push(rel);
 }
 assert.deepEqual(files.sort(),expected);
 for(const name of files){
  assert.equal(sha(path.join(src,name)),m.files[name],name);
  assert.equal(sha(path.join(root,name)),m.files[name],name);
 }
}
console.log("Verified both extractions against source",revision,m.sha256,expected.length);
