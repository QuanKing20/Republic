"use strict";
// State legislative term limits (Wikipedia, "Term limits in the United States", citing NCSL): the 16 states with limits in force bar members from another term.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const world = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Limit QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}'); for (let i = 0; i < 2; i++) g.run("tick()"); return g; };
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
test("the table lists exactly the sixteen states with limits in force, with the limits found in the source", () => {
  const g = world();
  const t = J(g, "TLIM");
  assert.deepEqual(Object.keys(t).sort(), "AR AZ CA CO FL LA ME MI MO MT ND NE NV OH OK SD".split(" ").sort());
  assert.deepEqual(t.CA, [12, 12]); assert.deepEqual(t.AZ, [8, 8]); assert.deepEqual(t.NV, [12, 12]);
  for (const st of ["ID", "UT", "MA", "WA", "WY", "OR", "IL", "NY", "TX", "PA"]) assert.equal(t[st], undefined, st + " has no legislative term limit in force");
});
test("a member who has served the limit in a limited state is term-limited; the same years in an unlimited state are not", () => {
  const g = world();
  const r = J(g, `(()=>{const m=members("SH").find(x=>!x.P);m.mv=Y0()-8;const o={};for(const st of ["AZ","CA","OH","TX","NY"]){G.home=st;o[st]=tlOut(m,"SH")}m.mv=Y0()-6;G.home="AZ";o.six=tlOut(m,"SH");G.home="CA";o.caSix=tlOut(m,"SH");return o})()`);
  assert.deepEqual(r, { AZ: true, CA: false, OH: true, TX: false, NY: false, six: false, caSix: false });
});
test("election night retires a term-limited incumbent in a limited state only", () => {
  const out = {};
  for (const st of ["AZ", "TX"]) {
    const g = world();
    out[st] = J(g, `(()=>{G.home="${st}";const m=members("SH").find(x=>!x.P&&x.id);m.mv=Y0()-9;m.yrs=9;const id=m.id;
      chamberRace("SH",()=>0,0,x=>x===m);const n=who(id);return {how:n&&n.out&&n.out.how,seated:members("SH").some(x=>x.id==id)}})()`);
  }
  assert.deepEqual(out.AZ, { how: "retired", seated: false }, "the Arizona incumbent was term-limited out");
  assert.equal(out.TX.seated, true, "the same years in Texas, which has no limit, do not end the member's career here");
});
test("the player is barred from another term once they will have served the limit by the election", () => {
  const g = world();
  const r = J(g, `(()=>{G.home="AZ";G.off=0;G.me.hy={0:2};const early=eligP("seat");G.me.hy={0:8};const late=eligP("seat");G.home="TX";const free=eligP("seat");return {early,late,free}})()`);
  assert.equal(r.early, "");
  assert.match(r.late, /limits state representatives to 8 years/);
  assert.equal(r.free, "");
});
