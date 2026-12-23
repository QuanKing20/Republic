"use strict";
// Owner-approved portrait-first redesign: no required presentation category in the creator.
// Preserve strict matching for generated NPCs; test visible choices and actual stored identity.
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {load}=require("./harness");
function setup(){
  const g=load();
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../assets/portraits/index.js"),"utf8"),g.ctx);
  g.run("PFL=PLIB;ST.pf=1;NG=NGD();MN.step=0;pfgUp=function(){};pvUp=function(){};navUp=function(){};render=function(){}");
  return g;
}
test("neutral automatic matching is never a wildcard",()=>{
  const g=setup();
  for(const n of [0,1,2])assert.equal(g.run("pfCompatible({g:1,sk:3},{g:"+n+",sk:[3]})"),n===1);
});
test("painted creator starts with a gallery and every catalog identity is reachable",()=>{
  const g=setup();assert.ok(g.run("PFL.length")>0);
  assert.match(g.run("stepH()"),/Choose your portrait/);
  assert.doesNotMatch(g.run("stepH()"),/Gender presentation|ng-nm|Starting look/);
  assert.equal(g.run("wzAllowed(1)"),0);
  const ids=[];
  const n=g.run("Math.ceil(PFL.length/PF_PAGE)");
  for(let i=0;i<n;i++){g.run("NG.pgp="+i);ids.push(...Array.from(g.run("Array.from(pfGridH().matchAll(/data-v=\"([^\"]+)\"/g),m=>m[1])")))}
  assert.deepEqual(ids,Array.from(g.run("PFL.map(e=>e.i)")));
  assert.equal(new Set(ids).size,ids.length);
});
test("selecting a portrait permits any name and preserves identity, age and beliefs",()=>{
  const g=setup();
  for(const id of Array.from(g.run("PFL.map(e=>e.i)"))){
    g.run("NG=NGD();ngPid("+JSON.stringify(id)+")");
    assert.equal(g.run("NG.app.pid"),id);
    assert.equal(g.run("NG.app.g===pfIdx().get(NG.app.pid).g"),true);
    assert.equal(g.run("wzAllowed(1)"),1);
    assert.equal(g.run("wzAllowed(2)"),1);
    g.run('NG.nm="Jordan Example";NG.age=57;MN.step=1');
    assert.match(g.run("stepH()"),/Give your character a name/);
    assert.equal(g.run("wzAllowed(5)"),5);
    assert.equal(g.run("cfgOf().app.pid"),id);
    assert.equal(g.run("pfPick(ngMe(18)).i"),id);
    assert.equal(g.run("cfgOf().nm"),"Jordan Example");
    assert.equal(g.run("cfgOf().age"),57);
  }
});
test("switching gallery pages does not change selected portrait, name or policy",()=>{
  const g=setup();g.run('ngPid(PFL[0].i);NG.nm="Alex Example";NG.age=42');
  const before=g.run("JSON.stringify([NG.app.pid,NG.nm,NG.age,NG.pos,NG.pa])");
  g.run("ngGalleryPage(1);ngGalleryPage(-1);wzSet(1);wzSet(0)");
  assert.equal(g.run("JSON.stringify([NG.app.pid,NG.nm,NG.age,NG.pos,NG.pa])"),before);
});
