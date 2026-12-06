"use strict";
// Strategic entry (Campaigns and elections, M16/M17): a party-favored seat should draw a more experienced unknown
// candidate than a hopeless one, and an opposing campaign should change method as the poll moves. These tests use
// many draws because entry is a distribution, not a single candidate.
const test = require("node:test"), assert = require("node:assert");
const { load } = require("./harness.js");

function game() {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:5,start:"office",se:"comp"})`);
  return g;
}

const sample = (g, dl, p, n = 240) => g.run(`(()=>{let yrs=0,hi=0;for(let i=0;i<${n};i++){const m=freshFor("USH",${dl},"${p}");yrs+=m.yrs;hi+=m.hi||0}return{yrs:yrs/${n},hi:hi/${n}}})()`);

test("a party-favored seat draws a stronger unknown candidate than a hostile one", () => {
  const g = game();
  const favored = sample(g, 35, "D"), hostile = sample(g, -35, "D");
  assert.ok(favored.yrs > hostile.yrs + 2, `favored ${favored.yrs} years vs hostile ${hostile.yrs}`);
  assert.ok(favored.hi > hostile.hi, `favored higher office ${favored.hi} vs hostile ${hostile.hi}`);
  assert.ok(hostile.yrs >= 0 && favored.yrs <= 7, "years stay in range");
});

test("the same seat is favorable to one party and hostile to the other", () => {
  const g = game();
  const d = sample(g, 30, "D", 120), r = sample(g, 30, "R", 120);
  assert.ok(d.yrs > r.yrs + 1, `D ${d.yrs} vs R ${r.yrs} in a D+30 seat`);
});

test("an opposing campaign changes method with the poll", () => {
  const g = game();
  assert.equal(g.run(`aiStyle(60,10,40,"air")`), "frontrunner", "a lead is protected");
  assert.equal(g.run(`aiStyle(40,20,40,"frontrunner")`), "attack", "a candidate well behind attacks");
  assert.equal(g.run(`aiStyle(40,2,40,"air")`), "ground", "without money the campaign goes to the doors");
  assert.equal(g.run(`aiStyle(50,20,10,"air")`), "ground", "a thin ground game is rebuilt");
  assert.equal(g.run(`aiStyle(50,20,50,"air")`), "air", "a close, funded race keeps its method");
});
