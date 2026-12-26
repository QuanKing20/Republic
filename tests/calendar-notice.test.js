"use strict";
// CH153: a bill nobody pressed sat on the floor calendar for months with nothing on the desk saying why. Now the desk names
// the leader and offers a meeting, which costs no money, and the meeting gets the bill scheduled.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
function setup(st, sd) {
  const g = load();
  g.run(`newGame({st:"${st}",pt:"D",sd:${sd},nm:"Calendar QA",start:"office",age:40});G.intro=0;MN.on=0`);
  g.run(`globalThis.B=mkB('Education Funding Act',[{t:'sp',k:'edu',d:44,o:1}],G.me,h0(),G.bid++);fileBill(B,'SH',false)`);
  return g;
}
const state = g => J(g, `(()=>{const b=G.bills.find(x=>x.id==B.id)||G.done.find(x=>x.id==B.id);const it=G.inbox.find(i=>i.k=="chair"&&i.st=="open"&&i.bill==B.id&&/floor vote/.test(i.t));return {q:G.n.q,st:b&&b.st,ch:b&&b.ch,cal:b&&b.cal,it:it&&{id:it.id,t:it.t,body:it.body,opts:it.opts.map(o=>o.l),mid:it.mid}}})()`);
test("an unpressed bill on the floor calendar gets a desk notice naming the leader, and meeting the leader schedules it", () => {
  for (const [st, sd] of [["CA", 92], ["NY", 93]]) {
    const g = setup(st, sd);
    let s = null;
    for (let i = 0; i < 12 && !(s && s.it); i++) { g.run("tick()"); s = state(g); }
    assert.ok(s && s.it, `${st}: the notice appeared`);
    assert.equal(s.st, "calendar", "the bill is still waiting on the calendar");
    assert.match(s.it.t, /^“Education Funding Act” is waiting for a floor vote$/);
    assert.match(s.it.body, /who sets the State House floor calendar, has not scheduled your Education Funding Act\. Nobody has pressed for it lately/);
    assert.match(s.it.opts[0], /^Meet /);
    const leader = J(g, "who(G.ld.SH.lead).nm");
    assert.equal(s.it.opts[0], "Meet " + leader);
    g.run(`inboxAct(${s.it.id},"talk")`); g.run("G.cv=null");
    g.run("tick()");
    const after = state(g);
    assert.equal(after.ch, "SS", `${st}: the House passed it the next quarter: ${JSON.stringify(after)}`);
  }
});
test("without the meeting the same bill is still waiting a quarter later", () => {
  const g = setup("CA", 92);
  let s = null;
  for (let i = 0; i < 12 && !(s && s.it); i++) { g.run("tick()"); s = state(g); }
  g.run("tick()");
  const after = state(g);
  assert.equal(after.st, "calendar", JSON.stringify(after));
  assert.equal(after.ch, "SH");
});

test("a floor vote the leader announced and then pulled says it was taken off the schedule, and the announcement warns of it", () => {
  const g = setup("CA", 92);
  let h = [];
  for (let i = 0; i < 12 && !h.some(x => /Taken off the floor schedule/.test(x)); i++) { g.run("tick()"); h = J(g, "(G.bills.find(x=>x.id==B.id)||G.done.find(x=>x.id==B.id)).hist.map(x=>x.t)"); }
  const iA = h.findIndex(x => /set a floor vote for next quarter/.test(x)), iB = h.findIndex(x => /Taken off the floor schedule/.test(x));
  assert.ok(iA >= 0 && iB > iA, "announced, then pulled: " + JSON.stringify(h.slice(-4)));
  assert.ok(!h.some(x => /^Not scheduled/.test(x) && h.indexOf(x) > iA && h.indexOf(x) < iB), "no contradictory wording in between");
  const warn = J(g, "G.inbox.concat(G.done||[]).some(i=>/pulls a vote from the schedule/.test(i.body||''))");
  assert.equal(warn, true, "the desk notice warns the leader may pull it");
});
