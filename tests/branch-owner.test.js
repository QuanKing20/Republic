"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const git=(cwd,...args)=>cp.execFileSync("git",args,{cwd,encoding:"utf8",stdio:"pipe"}).trim();
function setup(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"claim test "));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const a=path.join(root,"a"),b=path.join(root,"b"),origin=path.join(root,"origin.git");
 const id=c=>{git(c,"config","user.email","fixture@example.invalid");git(c,"config","user.name","Fixture");git(c,"config","commit.gpgsign","false")};
 git(root,"init","--bare","--initial-branch=work/test",origin);
 git(root,"init","--initial-branch=work/test",a);id(a);
 fs.mkdirSync(path.join(a,"tools"));
 for(const f of ["checkpoint.js","branch-owner.js"])fs.copyFileSync(path.resolve(__dirname,"../tools",f),path.join(a,"tools",f));
 fs.writeFileSync(path.join(a,"work.txt"),"base");
 git(a,"add",".");git(a,"commit","-m","fixture");git(a,"remote","add","origin",origin);git(a,"push","origin","HEAD");
 git(root,"clone",origin,b);id(b);
 return {a,b,origin};
}
function run(c,...args){return cp.spawnSync(process.execPath,["tools/checkpoint.js",...args],{cwd:c,encoding:"utf8"})}
function pass(c,...a){const r=run(c,...a);assert.equal(r.status,0,r.stderr);return r.stdout}
function fail(c,...a){const r=run(c,...a);assert.equal(r.status,2,r.stderr);return r.stderr}
test("two clones race, a stale writer stops, a fresh clone cannot impersonate an owner and explicit handoff works",t=>{
 const {a,b}=setup(t);
 pass(a,"--claim=art-1");
 assert.match(fail(b,"--claim=art-2"),/Remote moved/);
 git(b,"pull","--ff-only");
 assert.match(fail(b,"--owner=art-1","--note=conflict"),/Reserved/);
 assert.match(fail(b,"--claim=art-2"),/Already claimed/);
 assert.equal(git(b,"status","--porcelain"),"");
 fs.writeFileSync(path.join(a,"work.txt"),"revision");
 const head=git(a,"rev-parse","HEAD");
 pass(a,"--owner=art-1","--all","--note=verified","--push");
 const row=JSON.parse(git(a,"show","HEAD:docs/CHECKPOINT.json")).checkpoints.at(-1);
 assert.deepEqual([row.owner,row.head,row.remote],["art-1",head,head]);
 assert.equal(git(a,"show","HEAD:work.txt"),"revision");
 pass(a,"--owner=art-1","--release");
 git(b,"pull","--ff-only");pass(b,"--claim=art-2");
 pass(b,"--verify","--owner=art-2");fail(a,"--owner=art-1","--note=stale");
});
test("an out-of-band push prevents writes, including local checkpoint record changes",t=>{
 const {a,b}=setup(t);pass(a,"--claim=lane-1");git(b,"pull","--ff-only");
 git(b,"commit","--allow-empty","-m","external");git(b,"push","origin","HEAD");
 const head=git(a,"rev-parse","HEAD");
 assert.match(fail(a,"--owner=lane-1","--note=stale","--push"),/Remote moved/);
 assert.equal(git(a,"rev-parse","HEAD"),head);assert.equal(git(a,"status","--porcelain"),"");
});
test("unclaimed, staged, malformed, detached and locally locked work fail closed",t=>{
 const {a}=setup(t);const opts=["--owner=qa-1","--note=guard"];
 fail(a,...opts);pass(a,"--claim=qa-1");
 fs.writeFileSync(path.join(a,"private.txt"),"fixture");git(a,"add","private.txt");
 assert.match(fail(a,...opts),/staged/);git(a,"restore","--staged","private.txt");
 const lock=path.join(a,".git","federalis-checkpoint.lock");fs.mkdirSync(lock);
 assert.match(fail(a,...opts),/EEXIST/);fs.rmdirSync(lock);
 pass(a,...opts);assert.equal(git(a,"ls-files","private.txt"),"");
 const f=path.join(a,"docs/CHECKPOINT.json");fs.writeFileSync(f,"{");
 git(a,"commit","-am","bad history");fail(a,...opts);assert.equal(fs.readFileSync(f,"utf8"),"{");
 git(a,"switch","--detach");fail(a,...opts);
});
test("a new lane requires explicit creation and cannot reuse an existing name",t=>{
 const {a}=setup(t);git(a,"switch","-c","work/new");
 fail(a,"--claim=qa-1");pass(a,"--claim=qa-1","--new");pass(a,"--verify","--owner=qa-1");
 pass(a,"--owner=qa-1","--release");fail(a,"--claim=qa-2","--new");
});
test("checkpoint Markdown cannot grow new links, inline HTML or extra columns from notes",t=>{
 const {a}=setup(t);pass(a,"--claim=lane-3");
 const note="[example](test) | `name` <em> & \\ |";
 pass(a,"--owner=lane-3","--note="+note);
 const row=git(a,"show","HEAD:docs/CHECKPOINT.md").split("\n").at(-1);
 assert.equal(row.split("|").length,8);assert.match(row,/&#124;/);
 assert.doesNotMatch(row,/[<>\[\]\\`]/);
 assert.equal(JSON.parse(git(a,"show","HEAD:docs/CHECKPOINT.json")).checkpoints.at(-1).note,note);
});
test("simultaneous remote claims have exactly one winner",async t=>{
 const {a,b,origin}=setup(t);
 const claim=(cwd,owner)=>new Promise((resolve,reject)=>{
  const p=cp.spawn(process.execPath,["tools/checkpoint.js","--claim="+owner],{cwd,stdio:"ignore"});
  p.on("error",reject);p.on("close",code=>resolve({cwd,owner,code}));
 });
 const rows=await Promise.all([claim(a,"one"),claim(b,"two")]);
 assert.deepEqual(rows.map(r=>r.code).sort(),[0,2]);
 const winner=rows.find(r=>r.code===0),loser=rows.find(r=>r.code===2);
 pass(winner.cwd,"--verify","--owner="+winner.owner);
 assert.equal(git(winner.cwd,"rev-parse","HEAD"),git(origin,"rev-parse","HEAD"));
 assert.notEqual(git(loser.cwd,"rev-parse","HEAD"),git(origin,"rev-parse","HEAD"));
});
