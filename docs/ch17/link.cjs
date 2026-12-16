"use strict";
// Run from the evidence checkout after a successful defect demo. Use its independently retained receipt.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
const ev=require("../../tools/foundry/evidence"),{demos}=require("../../tools/foundry");
const [id,receipt]=process.argv.slice(2);
const plan=ev.planFor("defect",id,...demos.defect);
const src=require("../../tools/foundry/core").folder(id);
ev.inspect(src,plan,receipt);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ch17-link-"));
try{
 for(const f of ["observations.json","manifest.json"])fs.copyFileSync(path.join(src,f),path.join(dir,f));
 ev.inspect(dir,plan,receipt);
 fs.unlinkSync(path.join(dir,"observations.json"));
 fs.symlinkSync(path.join(src,"observations.json"),path.join(dir,"observations.json"));
 assert.throws(()=>ev.inspect(dir,plan,receipt),/linked or oversized/);
 console.log("Same task, bytes and trusted receipt. Only the linked input was refused.");
}finally{fs.rmSync(dir,{recursive:true,force:true})}
