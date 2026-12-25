// The minimum age for governor follows the state's constitution, not a flat 30.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st) => { const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:24,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`); return g; };
test("minimum ages for governor differ by state", () => {
  for (const [st, n] of [["OH", 18], ["WI", 18], ["SD", 21], ["AZ", 25], ["IL", 25], ["OK", 31], ["TX", 30], ["NY", 30], ["VT", 18]]) assert.equal(mk(st).run("MINAGE.gov"), n, st);
});
test("a 26-year-old can be told they are old enough for governor in Illinois but not in Texas", () => {
  const il = mk("IL"), tx = mk("TX"); il.run("G.me.age0=26;G.me.birthYear=careerYear()-26"); tx.run("G.me.age0=26;G.me.birthYear=careerYear()-26");
  assert.doesNotMatch(String(il.run("eligP('gov')")), /must be \d+ to run for/); assert.match(String(tx.run("eligP('gov')")), /must be 30 to run for/);
});
test("the president's minimum stays 35", () => assert.equal(mk("OH").run("MINAGE.pres"), 35));
