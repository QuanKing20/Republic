// A dismissed department head's reaction comes back two quarters later.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = seed => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`); g.run("tick(1);xNomAll('S')"); return g; };
const fire = g => { g.run("{const a=agOf('S','wel');vacate('S',a,'dismissed','performance')}"); };
test("dismissing a department head schedules their reaction, not an instant one", () => {
  let g, seed = 24; // a seed where the Senate actually confirmed the welfare head, so there is someone to dismiss
  for (; seed < 60; seed++) { g = mk(seed); if (g.run("!!headOf(agOf('S','wel'))")) break; }
  assert.ok(g.run("!!headOf(agOf('S','wel'))"), "a confirmed department head to dismiss"); fire(g); assert.equal(g.run("G.ex.cr.filter(c=>c.k=='fired').length"), 1);
  assert.equal(g.run("openI().find(i=>i.sub=='frd')"), undefined);
});
test("across officials some stay quiet and some go public; going public raises a decision", () => {
  let pubn = 0, quiet = 0;
  for (let seed = 24; seed < 44; seed++) { const g = mk(seed); fire(g); for (let i = 0; i < 3; i++) g.run("tick(1)"); const it = g.run("openI().find(i=>i.sub=='frd')");
    if (it) { pubn++; assert.deepEqual(it.opts.map(o => o.id), ["rebut", "ignore"]); assert.match(it.t, /^Follow-up to your dismissal of /); assert.equal(it.fu, 1); } else quiet++; }
  assert.ok(pubn > 0 && quiet > 0, JSON.stringify({ pubn, quiet }));
});
test("saying nothing costs approval; the player leaving office drops the matter", () => {
  let it, g; for (let seed = 24; seed < 60 && !it; seed++) { g = mk(seed); fire(g); for (let i = 0; i < 3; i++) g.run("tick(1)"); it = g.run("openI().find(i=>i.sub=='frd')"); }
  assert.ok(it); const n = g.run("G.pub.length"); g.run(`inboxAct(${it.id},'ignore')`); assert.ok(g.run("G.pub.length") > n); assert.ok(g.run("G.pub[0].w") < 0);
  const h = mk(24); fire(h); h.run("G.off=0"); for (let i = 0; i < 4; i++) h.run("tick(1)"); assert.equal(h.run("openI().find(i=>i.sub=='frd')"), undefined);
});
