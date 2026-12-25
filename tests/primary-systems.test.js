"use strict";
// Top-two (CA, WA), top-four (AK), ranked-choice November counts (AK, ME federal) are modelled; the rest are closed party primaries.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game() {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0');
  return run;
}
test("which states and offices use which primary system", () => {
  const run = game();
  const s = (st, k, ch) => run(`psys({st:"${st}",k:"${k}",ch:${ch ? '"' + ch + '"' : "null"}})`);
  assert.equal(s("CA", "gov"), "t2"); assert.equal(s("WA", "seat", "USH"), "t2"); assert.equal(s("CA", "pres"), null, "no top-two for president");
  assert.equal(s("AK", "uss"), "t4"); assert.equal(s("AK", "gov"), "t4"); assert.equal(s("AK", "pres"), null);
  assert.equal(s("TX", "gov"), null); assert.equal(s("NE", "seat", "SH"), "t2", "Nebraska's legislature is nonpartisan"); assert.equal(s("NE", "gov"), null);
  assert.equal(s("LA", "ush", "USH"), null, "Louisiana's Congress races use closed party primaries from 2026 (to verify)");
});
test("a blanket primary rewards the candidate close to the whole electorate; a closed one does not", () => {
  const run = game();
  const gap = st => Number(run(`(()=>{const C=buildContest("gov",2030);C.st="${st}";C.dl=0;const mod={id:91001,nm:"M",p:"D",ideo:0,amb:.5,yrs:5,cash:50},ext={id:91002,nm:"E",p:"D",ideo:-1,amb:.5,yrs:5,cash:50};return pScore(C,mod,"D")-pScore(C,ext,"D")})()`));
  assert.ok(gap("CA") - gap("TX") > .9, `the moderate's edge is larger in California (${gap("CA")}) than in Texas (${gap("TX")})`);
});
test("ranked-choice counting in November: the independent's voters go to the nearer candidate and can change the winner", () => {
  const run = game();
  const w = (V, wD, st) => run(`(()=>{const C={st:"${st}",k:"uss",ch:"USS",nom:{D:{ideo:-.5},R:{ideo:.5}},ind:{ideo:${wD > .5 ? -.2 : .2}}};return rcvOn(C)?rcvWin(${JSON.stringify(V)},{wD:${wD}},C):winP(${JSON.stringify(V)})})()`);
  const V = { D: .40, R: .38, I: .22 };
  assert.equal(w(V, .15, "ME"), "R", "Maine federal: the independent's voters lean to R and push R past D");
  assert.equal(w(V, .85, "ME"), "D");
  assert.equal(w(V, .15, "TX"), "D", "plurality elsewhere: the leader wins");
  assert.equal(w({ D: .55, R: .30, I: .15 }, .15, "ME"), "D", "a first-round majority wins");
});
test("election night says when ranked-choice transfers change the winner, and a tie between the major parties goes the same way in both counts", () => {
  const run = game();
  const C = `{st:"ME",k:"uss",ch:"USS",yr:2030,nom:{D:{id:1,nm:"Dee Dunn",p:"D",ideo:-.5},R:{id:2,nm:"Ray Ames",p:"R",ideo:.5}},ind:{id:3,nm:"Ivy Lowe",p:"I",ideo:.2}}`;
  const flip = run(`raceStory(${C},{V:{D:.40,R:.38,I:.22},w:"R"},false,false)`);
  assert.match(flip, /^Ray Ames \(R\) won the .* race on ranked-choice transfers\./, flip);
  assert.match(flip, /Dee Dunn \(D\) led the first count with 40\.0% but fell short of a majority/, flip);
  assert.match(flip, /First-round results: .*Dee Dunn \(D\) 40\.0%/, flip);
  const plain = run(`raceStory(${C},{V:{D:.40,R:.38,I:.22},w:"D"},false,false)`);
  assert.doesNotMatch(plain, /ranked-choice/, "when the leader also wins the count, nothing is said about transfers");
  const tie = JSON.parse(run(`JSON.stringify((()=>{const V={D:.4,R:.4,I:.2},C=${C};return [rcvWin(V,{wD:.5},C),winP(V)]})())`));
  assert.equal(tie[0], tie[1], "tied major parties: rcvWin agrees with winP");
});
