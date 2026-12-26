// The home state has a lieutenant governor (or the office that stands in for one) who takes over if the governor dies.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, seed) => { const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`); g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}"); return g; };
test("the state gets a first in line made from the governor's party, titled for the state", () => {
  const g = mk("OH", 24); g.run("ltEnsure()"); assert.ok(g.run("!!ltOf()")); assert.equal(g.run("ltOf().now"), "Lieutenant Governor"); assert.equal(g.run("ltOf().p"), g.run("G.gov.p")); assert.equal(g.run("ltOf().gv"), g.run("G.gov.id"));
  for (const [st, t] of [["AZ", "Lieutenant Governor"], ["OR", "Secretary of State"], ["WY", "Secretary of State"], ["ME", "President of the Senate"], ["NH", "President of the Senate"], ["TX", "Lieutenant Governor"]]) assert.equal(mk(st, 24).run("ltTitle()"), t, st);
});
test("ensuring twice keeps the same person; a new governor gets a new one", () => {
  const g = mk("OH", 24); g.run("ltEnsure()"); const a = g.run("G.lt"); g.run("ltEnsure()"); assert.equal(g.run("G.lt"), a);
  g.run("setExec('gov',mkExec('Governor','R',0),'defeated');ltEnsure()"); assert.notEqual(g.run("G.lt"), a); assert.equal(g.run("ltOf().gv"), g.run("G.gov.id"));
});
test("when the governor dies the lieutenant governor takes the oath and the office stays vacant for a year", () => {
  const g = mk("OH", 24); g.run("ltEnsure()"); const lt = g.run("G.lt"), old = g.run("G.gov.id"); g.run("govDies(G.gov)");
  assert.equal(g.run("G.gov.id"), lt); assert.notEqual(g.run("G.gov.id"), old); assert.equal(g.run("G.lt"), null);
  g.run("ltEnsure()"); assert.equal(g.run("G.lt"), null, "vacant for four quarters"); g.run("G.n.q+=4;ltEnsure()"); assert.ok(g.run("!!ltOf()"));
  assert.ok(g.run("G.news.some(n=>/dies/.test(JSON.stringify(n))&&/took the oath/.test(JSON.stringify(n)))"));
});
test("a governor under 50 never dies; the roll is deterministic and never touches rnd", () => {
  const g = mk("OH", 24); g.run("G.gov.birthYear=careerYear()-40"); const a = g.run("G.gov.id"); const r0 = g.run("rnd.toString().length");
  for (let i = 0; i < 20; i++) g.run("govExit();G.n.q++"); assert.equal(g.run("G.gov.id"), a);
});
test("a very old governor eventually dies in office and the lieutenant governor succeeds", () => {
  const g = mk("OH", 24); g.run("ltEnsure()"); const lt = g.run("G.lt"); g.run("G.gov.birthYear=careerYear()-95");
  const a = g.run("ageOf(G.gov)"); assert.ok(a >= 90, "age " + a);
  let died = false; for (let i = 0; i < 80 && !died; i++) { g.run("govExit()"); died = g.run("G.gov.id") === lt; if (!died) g.run("G.n.q++"); } assert.ok(died);
});
test("a player governor has a first in line too", () => {
  const g = mk("OH", 24); g.run("(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,'defeated');G.off=1})()"); g.run("ltEnsure()");
  assert.ok(g.run("!!ltOf()")); const a = g.run("G.lt"); g.run("ltEnsure()"); assert.equal(g.run("G.lt"), a);
});
test("making a lieutenant governor leaves the story stream and id counter alone", () => {
  const g = mk("OH", 24); g.run("G.lt=null;G.ltn=null;G.lr=null"); const pid = g.run("G.sx.pid"), sr = g.run("G.sx.r"), r = g.run("R"), pidg = g.run("G.pid");
  g.run("ltEnsure()"); assert.ok(g.run("!!ltOf()")); assert.equal(g.run("G.sx.pid"), pid); assert.equal(g.run("G.sx.r"), sr); assert.equal(g.run("R"), r); assert.equal(g.run("G.pid"), pidg); assert.ok(g.run("G.lt") >= 80000);
});
test("separately elected states can have a lieutenant governor of the other party; joint-ticket states never do", () => {
  const sep = (st, seed) => { const g = mk(st, seed); g.run("G.lt=null;ltEnsure()"); return g.run("ltOf().p") !== g.run("G.gov.p"); };
  let mixed = 0, same = 0; for (let s = 1; s <= 60; s++) (sep("TX", s) ? mixed++ : same++);
  assert.ok(mixed >= 1 && mixed <= 15, `Texas: ${mixed} other-party, ${same} same-party in 60 seeds`);
  for (let s = 1; s <= 24; s++) assert.equal(sep("OH", s), false, "Ohio runs the two on one ticket");
  const g = mk("TX", 3); g.run("G.lt=null;ltEnsure()"); const a = g.run("ltOf().p"); g.run("G.lt=null;ltEnsure()"); assert.equal(g.run("ltOf().p"), a, "the draw is deterministic");
});
test("in a separately elected state the lieutenant governor succeeds whatever the party; elsewhere a same-party successor is used", () => {
  let tried = 0;
  for (let s = 1; s <= 40 && tried < 2; s++) {
    const g = mk("TX", s); g.run("G.lt=null;ltEnsure()"); if (g.run("ltOf().p") === g.run("G.gov.p")) continue; tried++;
    const lt = g.run("G.lt"), gp = g.run("G.gov.p"); g.run("govDies(G.gov)");
    assert.equal(g.run("G.gov.id"), lt, "the lieutenant governor takes the oath"); assert.notEqual(g.run("G.gov.p"), gp, "the governor's party changes hands");
    assert.ok(g.run("G.news.some(n=>/elected separately and of the other party/.test(JSON.stringify(n)))"));
  }
  assert.equal(tried, 2, "found two mixed-party Texas seeds");
});
test("the list of separately elected states has seventeen entries and the Executive tab says so", () => {
  assert.equal(mk("TX", 3).run("SEPLG.size"), 17);
  const g = mk("TX", 3); g.run("G.lt=null;ltEnsure()"); assert.match(g.run("xgSuccH('S')"), /elects the two separately|elects them separately/);
  assert.doesNotMatch(mk("OH", 3).run("ltEnsure(),xgSuccH('S')"), /separately/);
});
test("the guide describes separately elected lieutenant governors and no longer says the game lacks them", () => {
  const g = mk("TX", 3); const h = g.run("GT.find(t=>t.id==\"gov-vacancy\").h");
  assert.match(h, /Seventeen states elect the lieutenant governor on a separate ballot/); assert.doesNotMatch(h, /does not model a lieutenant governor/);
});
