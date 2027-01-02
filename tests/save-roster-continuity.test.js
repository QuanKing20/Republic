"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./desktop-hourly-harness.js");

test("a damaged roster cannot replace the running career", () => {
  const {run} = newGame("OH", "D", 21);
  run("globalThis.originalRosterSave=saveText();globalThis.liveCareer=G");
  for (const edit of [
    "delete g.S.CA", "g.S.XY=g.S.CA;delete g.S.CA", "g.S.CA=g.S.TX", "g.S.CA={}", "g.S.XY={id:'XY'}",
    "g.leg.shift()", "g.leg[0].id=888888", "g.leg[0].P=0", "g.leg[2].P=1",
    "g.leg[0].id=999999;g.leg[2].id=0", "g.me.id=12", "g.me.P=0",
    "g.USH.pop()", "g.USS.pop()", "g.sen.pop()", "g.leg.pop()",
    "g.leg[2].id=g.leg[1].id", "g.USS[3].id=g.USH[0].id",
    "delete g.sen[1].id", "g.leg[2].id=1.5", "g.leg[2].id=-1", "g.leg[2].id=Number.MAX_SAFE_INTEGER+1",
    "g.USH.push({...g.USH[2],id:999999})", "g.USS.length=12",
    "g.USH.splice(0,100)", "g.leg.length=1", "g.sen.length=1"
  ]) {
    assert.equal(run(`(()=>{const x=JSON.parse(originalRosterSave),g=x.G;${edit};return loadText(JSON.stringify(x))})()`),false,edit);
    assert.equal(run("G===liveCareer && saveText()===originalRosterSave"),true,edit);
  }
  run("tick(1)");
  assert.equal(run("G.n.q"),1);
  const control = newGame("OH", "D", 21);
  control.run("tick(1)");
  assert.ok(run("saveText()") === control.run("saveText()"), "refused imports must preserve seeded continuation");
});
for (const st of ["NE","OH"]) test(st+" keeps chamber identities through a packed round trip",()=>{
  const {run}=newGame(st,"R",42);
  run("globalThis.rosterIds=()=>JSON.stringify([G.leg,G.sen,G.USH,G.USS].map(a=>a.map(m=>m.id)));globalThis.beforeSeats=rosterIds()");
  assert.equal(run("loadText(unpackText(packText(saveText())))"),true);
  assert.equal(run("rosterIds()===beforeSeats"),true);
});
const fs = require("node:fs");
const path = require("node:path");
const { gunzipSync } = require("node:zlib");

for (const [state, quarter] of [["OH", 40], ["TX", 80]]) {
  test(`legacy ${state} career at quarter ${quarter} survives import, packed reopen and replay`, () => {
    const file = path.join(__dirname, "fixtures", "casting", state.toLowerCase() + "-" + quarter + "q.save.gz");
    const text = gunzipSync(fs.readFileSync(file)).toString("utf8");
    const legacy = JSON.parse(text);
    assert.equal(legacy.app, "republic");
    const { run } = newGame("NE", "R", 42);
    assert.equal(run(`loadText(${JSON.stringify(text)})`), true);
    assert.equal(run("G.home"), state);
    assert.equal(run("G.n.q"), quarter);
    for (const key of ["leg", "sen", "USH", "USS"]) {
      assert.deepEqual(JSON.parse(run(`JSON.stringify(G.${key}.map(m=>m.id))`)), legacy.G[key].map(m=>m.id));
    }
    run("globalThis.packedCareer=packText(saveText())");
    const advance = () => {
      run("tick(1);tick(1)");
      assert.equal(run("G.n.q"), quarter + 2);
      return run("saveText()");
    };
    const expected = advance();
    assert.equal(run("loadText(unpackText(packedCareer))"), true);
    assert.equal(run("G.n.q"), quarter);
    assert.ok(advance() === expected, "replaying two quarters after reopen must produce the same save");
  });
}

test("Nebraska cannot acquire a second chamber from a damaged save", () => {
  const {run} = newGame("NE", "R", 42);
  const before = run("saveText()");
  assert.equal(run("(()=>{const x=JSON.parse(saveText());x.G.sen.push({...x.G.leg[3],id:999999});return loadText(JSON.stringify(x))})()"), false);
  assert.ok(run("saveText()") === before);
});

test("Wyoming's former 30-seat Senate still loads", () => {
  const {run} = newGame("WY", "D", 42);
  assert.equal(run("G.sen.length"), 31);
  assert.equal(run("(()=>{const x=JSON.parse(saveText());x.G.sen.pop();return loadText(JSON.stringify(x))})()"), true);
  assert.equal(run("G.sen.length"), 30);
});

test("the player's seat matches the current office, including no legislative seat", () => {
  const {run}=newGame("OH","D",21);
  for (const [office,key] of [[3,"sen"],[4,"USH"],[5,"USS"],[1,null],[2,null],[-1,null],[0,"leg"]]) {
    run(`G.off=${office};syncSeat()`);
    assert.equal(run("loadText(saveText())"),true,"valid office "+office);
    const before=run("saveText()");
    if (key) assert.equal(run(`G.${key}.filter(m=>m.id===0&&m.P).length`),1);
    assert.equal(run(`(()=>{const x=JSON.parse(saveText());x.G.off=${key?-1:0};return loadText(JSON.stringify(x))})()`),false,"mismatched office "+office);
    assert.ok(run("saveText()")===before);
  }
});
