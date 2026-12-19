"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {validate,assemble}=require("../tools/ci/integration-shards");
const groups=()=>Object.fromEntries([1,2,3,4].map(i=>["integration-careers-2-"+i,[{name:String(i).padStart(16,"0")+".json",regular:true}]]));
test("accepts exactly four current-attempt unique shards",()=>assert.equal(validate(groups(),2),4));
test("rejects missing, stale, empty, duplicate and nonregular entries",()=>{
  const g=groups();delete g["integration-careers-2-4"];assert.throws(()=>validate(g,2),/four/);
  assert.throws(()=>validate(groups(),1),/four/);
  const e=groups();e["integration-careers-2-1"]=[];assert.throws(()=>validate(e,2),/Empty/);
  const d=groups();d["integration-careers-2-2"]=d["integration-careers-2-1"];assert.throws(()=>validate(d,2),/Duplicate/);
  const x=groups();x["integration-careers-2-1"][0].regular=false;assert.throws(()=>validate(x,2),/Unexpected/);
  const y=groups();y["integration-careers-2-1"][0].name="../bad.json";assert.throws(()=>validate(y,2),/Unexpected/);
});
test("copies validated files once without overwriting existing evidence",()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"integration-shards-"));
  try {
    const src=path.join(root,"source"), dest=path.join(root,"dest");fs.mkdirSync(src);
    for(const [dir,entries] of Object.entries(groups())){fs.mkdirSync(path.join(src,dir));for(const e of entries)fs.writeFileSync(path.join(src,dir,e.name),dir);}
    assert.equal(assemble(src,dest,2),4);assert.equal(fs.readdirSync(dest).length,4);
    assert.equal(fs.readFileSync(path.join(dest,"0000000000000001.json"),"utf8"),"integration-careers-2-1");
    assert.throws(()=>assemble(src,dest,2),/already exists/);
  } finally {fs.rmSync(root,{recursive:true,force:true});}
});
