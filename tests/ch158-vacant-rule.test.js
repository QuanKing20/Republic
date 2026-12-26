"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {load}=require("./harness"),{previewLoader}=require("../tools/qa/play/preview-load");
for(const [name,loader] of [["root",load],["desktop",previewLoader()]]){
 for(const vacant of [true,false]) for(const choice of ["soft","go","fin"]){
  test(name+": "+(vacant?"stale agency rule closes without effect":"current agency rule finalizes once")+" ("+choice+")",()=>{
   const g=loader();g.run('newGame({st:"GA",pt:"R",sd:41,nm:"Rule QA",start:"office",age:45});render=function(){};G.off=1;syncSeat();G.cap=9;G.inbox=[]');
   const r=JSON.parse(g.run(`JSON.stringify((()=>{const a=agOf("S","inf"),head=headOf(a); if(!head)throw Error("fixture needs department head");briefItem("S","rule",a);const it=G.inbox.find(i=>i.sub==="rule");it.rule=RULES.inf[1];if(${vacant})a.head=null;const before=G.ex.ord.length;inboxAct(it.id,"${choice}");const first=G.ex.ord.length;inboxAct(it.id,"${choice}");return {status:it.st,res:it.res,orders:first-before,duplicate:G.ex.ord.length-first}})())`));
   assert.equal(r.status,"done");assert.match(r.res,vacant?/official named in this matter has left office/:/Rule finalized/);assert.equal(r.orders,vacant?0:1);assert.equal(r.duplicate,0);
  });
 }
 test(name+": invalid stale rule does not issue an order",()=>{
  const g=loader();g.run('newGame({st:"GA",pt:"R",sd:41,nm:"Rule QA",start:"office",age:45});render=function(){};G.off=1;syncSeat();G.cap=9;G.inbox=[]');
  const r=JSON.parse(g.run('JSON.stringify((()=>{const it={id:999,k:"exec",sub:"rule",ag:"inf",st:"open",rule:["bad",.5,[]]};const n=G.ex.ord.length;exAct(it,"go",0);return {st:it.st,res:it.res,orders:G.ex.ord.length-n}})())'));assert.equal(r.st,"done");assert.match(r.res,/No rule was issued/);assert.equal(r.orders,0);
 });
}
test("election-night preview registration preserves the historical root entry pin",()=>{
 const root=path.resolve(__dirname,".."), integrity=require("../tools/qa/source-integrity"), {comparisonEntryModules}=require("../tools/qa/diag/static");
 integrity.verify(fs.readFileSync(path.join(root,"index.html")),integrity.manifest.files["index.html"],"historical root entry");
 assert.deepEqual([...comparisonEntryModules(root,["hq","nightview","story"])],["nightview"]);
 assert.deepEqual([...comparisonEntryModules(root,["hq","story"])],[]);
});
test("preview classification requires real registration and files, not just an exempt name",()=>{
 const os=require("node:os"),{comparisonEntryModules}=require("../tools/qa/diag/static"), root=fs.mkdtempSync(path.join(os.tmpdir(),"night-preview-"));
 try{
  const paths=["tools/qa/comparison-v8_4/build.py","desktop-preview/index.html","desktop-preview/src/nightview.js","desktop-preview/src/night.css"];
  for(const f of paths){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.resolve(__dirname,"..",f),dest)}
  const check=()=>[...comparisonEntryModules(root,["nightview","missing"])];
  assert.deepEqual(check(),["nightview"]);
  fs.unlinkSync(path.join(root,paths[2])); assert.deepEqual(check(),[]);
  fs.writeFileSync(path.join(root,paths[2]),""); fs.writeFileSync(path.join(root,paths[0]),"# no registration"); assert.deepEqual(check(),[]);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
