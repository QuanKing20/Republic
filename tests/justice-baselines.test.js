const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

test("Justice: starting crime and incarceration follow real FBI and BJS state baselines", () => {
  const g = newGame("OH", "D", 4);
  const get = (st, e) => g.run(`(()=>{const s=G.S["${st}"];const J=s.jx||jxInit(s);return ${e}})()`);
  const inc = st => get(st, "jsum(J.inm)/jpp(s)"), vio = st => get(st, "J.O.v");
  assert.ok(vio("NM") > 1.7 * vio("VT"), `New Mexico violent rate ${vio("NM")} vs Vermont ${vio("VT")}`);
  assert.ok(vio("AK") > vio("ME") * 4, "Alaska far above Maine");
  assert.ok(inc("LA") > 2.2 * inc("MA"), `Louisiana ${inc("LA")} vs Massachusetts ${inc("MA")}`);
  assert.ok(inc("MS") > inc("NJ") * 2, "Mississippi incarcerates more than twice New Jersey's rate");
  // negative control: crime and incarceration are separate dials (Vermont and Maine both have low rates, Georgia-type high-incarceration states differ from crime ranking)
  const ratio = st => inc(st) / vio(st);
  assert.ok(ratio("LA") !== ratio("NM") && Math.abs(ratio("MS") - ratio("NM")) > 0.2 * ratio("NM"), "sentencing intensity is independent of crime rate");
  assert.equal(g.run(`Object.keys(JDAT).length`), 50);
});
