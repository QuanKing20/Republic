"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process");
const {inspect}=require("../tools/asset-clearance.cjs");
const sha256=require("node:crypto").createHash("sha256").update("fixture").digest("hex");
const sample={sha256,source:"studio",evidence:"R1",rightsReviewer:"A",qualityReviewer:"B",qa:"Q1",status:"approved",uses:["game"],territory:"worldwide",expires:"perpetual",credit:null};
function review(record={},file="photo.png"){
  return inspect(new Map([[file,Buffer.from("fixture")]]),{[file]:{...sample,...record}},"game","2026-12-31");
}
test("exact versions and scope, attribution, term and two reviewers are mandatory",()=>{
  assert.deepEqual(review(),[]);
  for(const field of [{sha256:"old"},{status:"hold"},{evidence:"pending"},{credit:"Required"},{expires:"2026-02-30"},{expires:"2026-12-30"},{qualityReviewer:"A"},{uses:["album"]},{territory:"US"}])assert.ok(review(field).length);
  assert.throws(()=>inspect(new Map(),{},"game"));
});
test("audio requires its own composition, master and listening decisions",()=>{
  const row={score:91,listeners:3,technical:true,evidence:"Q2"};
  const song={composition:"C1",master:"M1",reviews:{track:row}};
  assert.deepEqual(review(song,"cue.wav"),[]);
  assert.ok(review({...song,master:""},"cue.wav").length);
  assert.ok(review(song,"src/score.js").includes("src/score.js — review count"));
  row.score=89;
  assert.ok(review(song,"cue.wav").length);
});
test("release mode refuses unregistered bytes before writing the ZIP",t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-rights-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const sub of ["src","tools","docs"])fs.mkdirSync(path.join(dir,sub));
  for(const f of ["package.js","asset-clearance.cjs"])fs.copyFileSync(path.resolve(__dirname,"../tools",f),path.join(dir,"tools",f));
  fs.writeFileSync(path.join(dir,"index.html"),"fixture");
  fs.writeFileSync(path.join(dir,"docs/asset-clearance.json"),"{}");
  const result=cp.spawnSync(process.execPath,["tools/package.js","--release"],{cwd:dir,encoding:"utf8"});
  assert.match(result.stderr,/Release blocked/);
  assert.ok(!fs.existsSync(path.join(dir,"dist/Federalis.zip")));
});
