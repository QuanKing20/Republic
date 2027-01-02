"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const cp=require("node:child_process"),assert=require("node:assert/strict");
const {build}=require("./build.cjs"),changes=require("./changes.json");
const root=path.resolve(__dirname,"../.."), tmp=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-combined-"));
const out=path.join(tmp,"game");
try {
 const hash=build(out);
 const launcher=require(path.join(out,"tools/runtime-profile/launch.cjs"));
 const snap=launcher.snapshot(out,path.join(out,"tools/runtime-profile"));
 assert.equal(snap.receipt.hash,hash);
 for(const change of changes) assert.ok(snap.files.has("/"+change.path));
 const ui=snap.files.get("/src/ui.js").bytes.toString();
 assert.match(ui,/if\(tab!==LT\)main\.scrollTop=0;/);
 const testDir=path.join(out,"tests");
 fs.cpSync(path.join(__dirname,"tests"),testDir,{recursive:true});
 const cases=fs.readdirSync(testDir).map(f=>path.join(testDir,f));
 assert.equal(cases.length,14);
 cp.execFileSync(process.execPath,["--test",...cases],{cwd:out,stdio:"inherit"});
 // Explicitly verify the changed assumptions in two older fixtures, without
 // editing or substituting the original gates.
 fs.copyFileSync(path.join(root,"tests/harness.js"),path.join(testDir,"harness.js"));
 const {newGame,load}=require(path.join(testDir,"harness.js"));
 for(const [seed,eligible] of [[24,false],[23,true]]){
  const g=newGame("PA","D",seed);
  g.run("lbills=function(){};scandal=function(){};G.bills=[]");
  for(let i=0;i<10;i++)g.run("tick(1)");
  assert.equal(g.run("introOpts().includes('SH')"),eligible);
  g.run('G.cap=9;DR=null;TXT="Title: Schools Act\\nSpend $100 million on education.";ICH="SH";an();intro()');
  assert.equal(g.run("G.bills.some(x=>x.sp.id===0)"),eligible);
 }
 const g=load();
 g.run("newGame({st:'OH',pt:'D',sd:21,nm:'T',ix:-40,start:'organizer',pri:['edu'],se:'comp'});render=function(){};G.cap=4;oo().org=14;G.cash=9;sxDo(sxOpen().find(x=>x.k==='out').id,'proj')");
 const id=g.run("sxOpen().find(s=>s.k==='prj').id");
 for(let i=0;i<4;i++){
  const options=g.run("sxAskOf(G.sx.st.find(x=>x.id==="+id+")).opts.filter(o=>!o.lock).map(o=>o.id)");
  const pick=["hear","law","fund","kit","rally","share"].find(x=>options.includes(x))||options[0];
  g.run("G.cap=4;G.cash=9;sxDo("+id+","+JSON.stringify(pick)+");tick(1);G.cap=4;tick(1)");
 }
 assert.match(g.run("G.sx.hist.find(x=>x.k==='prj'&&x.id==="+id+").out"),/stalled/);
 fs.appendFileSync(path.join(out,"src/foreign.js")," ");
 assert.throws(()=>launcher.snapshot(out,path.join(out,"tools/runtime-profile")),/changed package file/);
 console.log("Verified packaged sources, eligibility, project history and rejection of modified files",hash);
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
