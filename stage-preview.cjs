"use strict";
// Stage a verified package in a clean, dedicated preview worktree. No network writes.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const git=(...args)=>cp.execFileSync("git",args,{cwd:__dirname,encoding:"utf8"}).trim();
assert.equal(process.argv.length,3,"Supply the extracted game directory");
const src=fs.realpathSync(process.argv[2]),dst=path.join(__dirname,"desktop-preview");
assert.equal(git("status","--porcelain"),"","Use a clean worktree");
assert.equal(git("rev-parse","HEAD"),git("rev-parse","origin/playtest/current"),"Fetch the playtest branch and check out its tip first");
assert(!fs.lstatSync(dst).isSymbolicLink());
assert(!fs.realpathSync(src).startsWith(fs.realpathSync(__dirname)+path.sep),"Use a source outside this worktree");
const profile="tools/runtime-profile/";
const list=JSON.parse(fs.readFileSync(path.join(src,profile+"inventory.json")));
const expected=new Set([...Object.keys(list),"READ-ME.txt","START-FEDERALIS.cmd","ROLLBACK.cmd",...["launch.cjs","desktop.cjs","inventory.json"].map(v=>profile+v)]);
function walk(root,rel=""){
 const result=[];
 for(const f of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
  const name=rel+f.name;
  assert(!f.isSymbolicLink()&&f.name.toLowerCase()!==".git"&&!f.name.includes("\\"),name);
  if(f.isDirectory())result.push(...walk(root,name+"/"));
  else{assert(f.isFile(),name);result.push(name)}
 }
 return result
}
assert.deepEqual(new Set(walk(src)),expected,"Only package files are allowed");
assert.deepEqual(new Set(walk(dst)),new Set(git("ls-files","-z","desktop-preview").split("\0").filter(Boolean).map(x=>x.slice(16))),"Unexpected files in preview");
const hash=b=>require("node:crypto").createHash("sha256").update(b).digest("hex");
for(const [file,sha] of Object.entries(list))assert.equal(hash(fs.readFileSync(path.join(src,file))),sha,file);
const pin=hash(fs.readFileSync(path.join(src,profile+"inventory.json")));
assert(fs.readFileSync(path.join(src,profile+"launch.cjs"),"utf8").includes(pin),"Wrong launcher inventory pin");
const temp=fs.mkdtempSync(path.join(__dirname,".preview-"));
const next=path.join(temp,"next"),old=path.join(temp,"old");
fs.cpSync(src,next,{recursive:true});
fs.renameSync(dst,old);
try{fs.renameSync(next,dst)}catch(e){fs.renameSync(old,dst);throw e}
fs.rmSync(temp,{recursive:true});
git("add","-f","-A","--","desktop-preview");
console.log("Staged",expected.size,"files. Review changes and test before publishing.");
