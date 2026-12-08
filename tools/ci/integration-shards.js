"use strict";
// The same-run artifact directories are kept separate until uniqueness is proven.
// qa.js --require-resume independently validates every planned case and its source/Node stamp.
const fs=require("node:fs"), path=require("node:path");
function validate(groups, attempt) {
  if (!/^[1-9]\d*$/.test(String(attempt))) throw Error("Invalid run attempt");
  const expected=[1,2,3,4].map(n=>"integration-careers-"+attempt+"-"+n);
  if (Object.keys(groups).sort().join("\n")!==expected.sort().join("\n")) throw Error("Exactly four current-attempt shards required");
  const seen=new Set();
  for (const name of expected) {
    const entries=groups[name];
    if (!Array.isArray(entries)||!entries.length) throw Error("Empty shard "+name);
    for (const entry of entries) {
      if (entry.regular!==true||!/^[a-f0-9]{16}\.json$/.test(entry.name)) throw Error("Unexpected shard entry "+entry.name);
      if (seen.has(entry.name)) throw Error("Duplicate case artifact "+entry.name);
      seen.add(entry.name);
    }
  }
  return seen.size;
}
function assemble(src,dest,attempt) {
  const groups=Object.fromEntries(fs.readdirSync(src,{withFileTypes:true}).map(d=>{
    if(!d.isDirectory()||d.isSymbolicLink()) throw Error("Unexpected artifact directory "+d.name);
    return [d.name,fs.readdirSync(path.join(src,d.name),{withFileTypes:true}).map(e=>({name:e.name,regular:e.isFile()&&!e.isSymbolicLink()}))];
  }));
  const count=validate(groups,attempt);
  if(fs.existsSync(dest)) throw Error("Assembly destination already exists");
  fs.mkdirSync(dest,{recursive:true});
  for(const [dir,entries] of Object.entries(groups)) for(const e of entries) fs.copyFileSync(path.join(src,dir,e.name),path.join(dest,e.name),fs.constants.COPYFILE_EXCL);
  return count;
}
if(require.main===module) console.log("Collected "+assemble(process.argv[2],process.argv[3],process.argv[4])+" unique case files; exact plan validation follows");
module.exports={validate,assemble};
