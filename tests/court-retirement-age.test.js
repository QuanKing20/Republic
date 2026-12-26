"use strict";
// State supreme court retirement rules (Brennan Center, "Life Tenure Is a Rarity on State Supreme Courts"):
// Massachusetts and New Hampshire require justices to retire at 70; Rhode Island gives its justices life tenure.
// The court model gave every state the same age-72 retirement hazard, so MA/NH justices could serve past 70 and
// RI justices were forced out after 72.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, pt, sd) => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st, pt, sd, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;`);
  g.run(`lbills=function(){};scandal=function(){};G.bills=[];render=function(){};`);
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
  return g;
};
const seat0 = st => {
  const g = mk(st, "D", 24);
  // Make the first state justice exactly `age` years old; rnd() = 0.5 keeps the old age-72 hazard from firing on MA/NH at 70.
  return { g, setAge: age => g.run(`(()=>{const m=who(G.ct.sc.S[0]);m.birthYear=2027-${age};G.ct.vac=[];G.ex.nom=[];})()`) };
};
for (const st of ["MA", "NH"]) {
  test(`${st}: a state justice retires at the mandatory retirement age of 70`, () => {
    const { g, setAge } = seat0(st);
    const id = g.run("G.ct.sc.S[0]");
    setAge(70);
    assert.equal(g.run("jAge(who(G.ct.sc.S[0]))"), 70, st + ": test fixture age is 70");
    g.run("const _r=rnd;rnd=()=>0.5;try{ctBench()}finally{rnd=_r}");
    assert.equal(g.run("G.ct.sc.S[0]"), null, st + ": the seat is vacant at 70");
    assert.ok(g.run("G.news.some(n=>/retires/.test(n.h)&&/at 70/.test(n.b))"), st + ": the news says the justice retires at 70");
    assert.notEqual(id, null);
  });
}
test("RI: state justices have life tenure and are not forced out by age", () => {
  const { g, setAge } = seat0("RI");
  const id = g.run("G.ct.sc.S[0]");
  setAge(75);
  assert.equal(g.run("jAge(who(G.ct.sc.S[0]))"), 75, "RI: test fixture age is 75");
  g.run("const _r=rnd;rnd=()=>0.5;try{ctBench()}finally{rnd=_r}");
  assert.equal(g.run("G.ct.sc.S[0]"), id, "RI: a 75-year-old justice stays on a life-tenure court");
  assert.ok(!g.run("G.news.some(n=>/retires/.test(n.h))"), "RI: no forced retirement news");
});
test("selection text states the verified tenure rule for MA, NH and RI", () => {
  assert.match(mk("MA", "D", 24).run("ctSelText()"), /mandatory retirement age of 70/);
  assert.match(mk("NH", "D", 24).run("ctSelText()"), /mandatory retirement age of 70/);
  const ri = mk("RI", "D", 24).run("ctSelText()");
  assert.match(ri, /life/);
  assert.ok(!/mandatory retirement/.test(ri), "RI: the text does not claim a mandatory retirement age");
});
