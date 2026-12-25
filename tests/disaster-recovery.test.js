// A disaster response comes back three quarters later as a recovery report with a second decision.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = seed => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`); g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`); g.run("tick(1);xNomAll('S')"); return g; };
const disaster = (g, resp) => { g.run("G.S.OH.sh=4;exDisaster('OH','Flood',4)"); const it = g.run("openI().find(i=>i.sub=='dis')"); g.run(`inboxAct(${it.id},'${resp}')`); };
const toReport = g => { for (let i = 0; i < 4 && !g.run("openI().find(i=>i.sub=='rec')"); i++) g.run("tick(1)"); return g.run("openI().find(i=>i.sub=='rec')"); };
test("a governor's disaster response schedules a recovery report that arrives later, not at once", () => {
  const g = mk(24); disaster(g, "decl");
  assert.equal(g.run("openI().find(i=>i.sub=='rec')"), undefined, "nothing yet on the day of the response");
  assert.equal(g.run("G.ex.cr.filter(c=>c.k=='rec').length"), 1);
  const it = toReport(g); assert.ok(it, "the report arrives within four quarters");
  assert.deepEqual(it.opts.map(o => o.id), ["fund", "grant", "local"]);
  assert.ok(g.run("G.news.some(n=>/ebuilding is /.test(JSON.stringify(n)))"), "the press reports it");
});
test("funding rebuilding costs reserve and reduces damage; leaving it to local budgets does neither and costs approval", () => {
  const a = mk(24); disaster(a, "norm"); const ia = toReport(a); const res0 = a.run("G.S.OH.res"), sh0 = a.run("G.S.OH.sh");
  a.run(`inboxAct(${ia.id},'fund')`); assert.ok(a.run("G.S.OH.res") < res0, "paid from the reserve"); assert.ok(a.run("G.S.OH.sh") < sh0, "damage shrinks");
  const b = mk(24); disaster(b, "norm"); const ib = toReport(b); const sh1 = b.run("G.S.OH.sh"), n1 = b.run("G.pub.length");
  b.run(`inboxAct(${ib.id},'local')`); assert.ok(b.run("G.S.OH.sh") > sh1, "damage lingers"); assert.ok(b.run("G.pub.length") > n1, "it is noticed in approval");
});
test("an emergency declaration leaves the state better placed than leaving it to normal agencies, all else equal", () => {
  const out = r => { const g = mk(24); disaster(g, r); const it = toReport(g); return g.run(`G.ex.dis.find(d=>d.id==${it.did}).rec`); };
  const rank = { behind: 0, on: 1, ahead: 2 };
  assert.ok(rank[out("decl")] >= rank[out("norm")], "declaring is never worse");
});
test("the report is dropped quietly if the player has left the governor's office", () => {
  const g = mk(24); disaster(g, "decl"); g.run("G.off=0"); for (let i = 0; i < 4; i++) g.run("tick(1)");
  assert.equal(g.run("openI().find(i=>i.sub=='rec')"), undefined);
});
test("the follow-up names the player's own choice and sorts ahead of other desk items due the same quarter", () => {
  const g = mk(24); disaster(g, "decl"); const it = toReport(g);
  assert.match(it.t, /^Follow-up to your emergency declaration: flood recovery is /);
  assert.equal(it.fu, 1); assert.equal(it.pri, 9);
  assert.equal(g.run("inboxOrder"+"&&openI().sort(inboxOrder)[0].sub"), "rec", "it leads the queue");
});
test("the governing desk puts follow-ups to the player's own choices first", () => {
  const g = mk(24); disaster(g, "decl"); toReport(g);
  const q = JSON.parse(g.run("JSON.stringify(xgQueue({items:openI().filter(i=>i.k==='exec'),desk:[],noms:[],em:null}).map(r=>r.it&&r.it.sub))"));
  assert.equal(q[0], "rec", "first on the desk: " + JSON.stringify(q));
});
