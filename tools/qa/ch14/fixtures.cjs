"use strict";
const {load}=require("../../../tests/harness"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {create}=require("./adapter.cjs"),{metadata,resolve}=require("./contract.cjs");
const {hash,rules}=require("./rules.cjs");
const [mode,dir,receipt]=process.argv.slice(2),seed=41317;
function game(rule){
 const g=create(rule,seed,load);
 g.run('newGame(__qaData)',{st:"OH",pt:"D",sd:seed,start:"office",nm:"Lab"});
 g.run("render=()=>{}");return g;
}
function action(rule){
 const g=game(rule);
 // Controlled office fixture, separate from the unmodified career player.
 g.run("G.off=1;syncSeat();setExec('gov',G.me);briefItem('S','stf',agOf('S','edu'))");
 const before=g.run("R");
 const agents=()=>JSON.parse(g.run("JSON.stringify(ags('S').map(a=>[a.id,a.hx,a.mor]))"));
 const old=agents();
 g.run('var testItem=G.inbox.find(i=>i.sub==="stf"&&i.st==="open");inboxAct(testItem.id,"shift")');
 assert.equal(g.run("testItem.st"),"done");
 const delta=agents().map(([id,h,m],i)=>[id,h-old[i][1],m-old[i][2]]);
 const donors=delta.filter(([,h,m])=>h===-8&&m===-3).map(x=>x[0]);
 assert.equal(donors.length,2);
 assert.deepEqual(delta.find(x=>x[0]==="edu"),["edu",12,0]);
 assert(delta.every(([id,h,m])=>id==="edu"||donors.includes(id)||(!h&&!m)));
 const after=g.run("R");
 g.run('inboxAct(testItem.id,"shift")');assert.equal(g.run("R"),after);
 assert.deepEqual(agents(),old.map(([id,h,m],i)=>[id,h+delta[i][1],m+delta[i][2]]));
 return {rule,donors,before,after};
}
function next(g){
 const trace=[];
 for(let i=0;i<3;i++){
  g.run("tick(1)");
  trace.push({q:g.run("G.n.q"),hash:hash(g.run("saveText()")),main:g.run("R"),story:g.run("G.sx.r")});
 }
 return trace;
}
function make(){
 fs.mkdirSync(dir);
 const rows=[];
 for(const rule of ["native","portable","schedule"]){
  const g=game(rule);g.run("for(let n=0;n<14;n++)tick(1)");
  const bytes=g.run("saveText()"),meta=metadata(rule,seed,bytes);
  fs.writeFileSync(path.join(dir,rule+".json"),bytes,{flag:"wx"});
  fs.writeFileSync(path.join(dir,rule+".meta"),meta,{flag:"wx"});
  rows.push({rule,receipt:hash(meta),save:hash(bytes),direct:next(g)});
 }
 return {node:process.version,rows,exec:rules.map(action)};
}
function resume(){
 const source=JSON.parse(fs.readFileSync(receipt));
 return source.rows.map(({rule,receipt:trusted,save,direct})=>{
  assert(rules.includes(rule));
  const file=path.join(dir,rule+".json");
  const bytes=fs.readFileSync(file,"utf8"),meta=fs.readFileSync(path.join(dir,rule+".meta"),"utf8");
  assert.equal(hash(bytes),save);
  if(rule==="native"&&source.node!==process.version){
   assert.throws(()=>resolve(bytes,meta,trusted),/wrong bytes/);
   return {rule,refused:true};
  }
  const spec=resolve(bytes,meta,trusted);
  const g=create(spec.rule,spec.seed,load);
  g.run("render=()=>{}");
  assert(g.run("loadText(__qaData)",bytes));assert.equal(g.run("saveText()"),bytes);
  g.run("sv(1,1)");assert(g.run("slotRaw(1)!==saveText()"));
  assert(g.run("loadText(slotText(1))"));assert.equal(g.run("saveText()"),bytes);
  const continued=next(g);
  assert.equal(hash(fs.readFileSync(file)),save);
  return {rule,packed:true,continued,matches:JSON.stringify(continued)===JSON.stringify(direct)};
 });
}
assert(["make","resume"].includes(mode));
console.log(JSON.stringify(mode==="make"?make():{node:process.version,from:JSON.parse(fs.readFileSync(receipt)).node,rows:resume()},null,1));
