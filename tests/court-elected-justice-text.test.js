"use strict";
// State justices who win their seats at the ballot box (apt.by === "the voters") were still described as appointed:
// retirement news said "appointed by a D governor" when the justice shared the governor's party, and the bench
// card said "appointed 2030 by the voters". Both texts must say the voters elected the justice.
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
for (const [st, pt, sd] of [["OH", "D", 24], ["TX", "R", 31], ["GA", "D", 15]]) {
  test(`${st}: a justice elected by the voters is not called appointed in retirement news`, () => {
    const g = mk(st, pt, sd);
    g.run(`(()=>{const ch=chief('S'),m=who(G.ct.sc.S[0]);m.apt={by:"the voters",p:ch.p,q:G.n.q};m.birthYear=2027-75;G.ct.vac=[];G.ex.nom=[];})()`);
    const name = g.run("who(G.ct.sc.S[0]).nm");
    g.run("const _r=rnd;rnd=()=>0.5;try{ctBench()}finally{rnd=_r}");
    const news = JSON.parse(g.run(`JSON.stringify(G.news.filter(n=>/retires/.test(n.h)&&n.h.includes(${JSON.stringify(name)})))`));
    assert.equal(news.length, 1, st + ": the retirement is in the news");
    assert.match(news[0].b, /elected by the voters/, st + ": the news says the voters elected the justice: " + news[0].b);
    assert.ok(!/appointed by/.test(news[0].b), st + ": the news does not say appointed: " + news[0].b);
  });
}
test("the bench card says a voter-elected justice was elected, not appointed", () => {
  const g = mk("OH", "D", 24);
  g.run(`(()=>{const ch=chief('S'),m=who(G.ct.sc.S[0]);m.apt={by:"the voters",p:ch.p,q:G.n.q};})()`);
  const html = g.run("benchH('S')");
  assert.match(html, /elected \d{4}/, "the card says when the justice was elected");
  assert.ok(!/appointed \d{4} by the voters/.test(html), "the card does not say the voters appointed the justice");
});
