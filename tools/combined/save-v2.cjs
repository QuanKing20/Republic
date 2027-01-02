// Execute the original overnight browser scenarios against a temporary extracted
// package. CH110 starts careers asynchronously and changes the accessible menu
// label; keep the original assertions and update only the affected UI drivers.
"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),assert=require("node:assert/strict");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-ch110-save-")),root=path.resolve(__dirname,"../..");
try{
 const out=path.join(temp,"game");
 fs.cpSync(path.resolve(process.argv[2]),out,{recursive:true});
 const lab=path.join(out,"tools/qa/lab"),docs=path.join(out,"docs/tech-next");
 fs.mkdirSync(lab,{recursive:true});fs.mkdirSync(docs,{recursive:true});
 fs.copyFileSync(path.join(root,"docs/tech-next/natural-walk.json"),path.join(docs,"natural-walk.json"));
 const names=["overnight-continue-order","overnight-import-status","overnight-legacy-conflict","overnight-unsaved-quarter","overnight-worker-recovery"];
 for(const name of names){
  let s=fs.readFileSync(path.join(root,"tools/qa/lab",name+".cjs"),"utf8");
  if(name==="overnight-continue-order"||name==="overnight-unsaved-quarter") {
   assert.ok(s.includes('p.getByRole("button",{name:/^Save game/})'));
   s=s.replace('p.getByRole("button",{name:/^Save game/})', 'p.locator("button[onclick=\\"mnGo(\'load\')\\"]")');
  }
  if(name==="overnight-continue-order")s=s.replace("  const q0=await p.evaluate", "  await p.waitForFunction(()=>G&&!MN.on);await idle(p);\n  const q0=await p.evaluate");
  if(name==="overnight-worker-recovery")s=s.replace('  assert.equal(await p.evaluate(()=>sv("A",1)),true);','  await p.waitForFunction(()=>G&&!MN.on);await idle(p);\n  assert.equal(await p.evaluate(()=>sv("A",1)),true);');
  const f=path.join(lab,name+".cjs");fs.writeFileSync(f,s);
  cp.execFileSync(process.execPath,[f],{stdio:"inherit"});
 }
}finally{fs.rmSync(temp,{recursive:true,force:true})}
