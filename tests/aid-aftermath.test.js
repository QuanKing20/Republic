// A President's answer to a governor's disaster request is judged three quarters later.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = seed => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('pres',w,"defeated");G.off=2})()`); g.run("tick(1);xNomAll('F')"); return g; };
const request = (g, oid) => { g.run("G.S.MA.sh=4;exDisaster('MA','Flood',4)"); const it = g.run("openI().find(i=>i.sub=='fda')"); assert.ok(it, "a request is waiting"); g.run(`inboxAct(${it.id},'${oid}')`); return it.did; };
const next = g => { for (let i = 0; i < 4 && !g.run("openI().find(i=>i.sub=='fra')"); i++) g.run("tick(1)"); return g.run("openI().find(i=>i.sub=='fra')"); };
test("a refused request comes back with a choice: send late aid or stand firm", () => {
  const g = mk(24); request(g, "deny"); assert.equal(g.run("openI().find(i=>i.sub=='fra')"), undefined, "not on the day");
  const it = next(g); assert.ok(it, "it returns within four quarters"); assert.deepEqual(it.opts.map(o => o.id), ["late", "firm"]); assert.match(it.t, /^Follow-up to your refusal/); assert.equal(it.fu, 1);
  const sh = g.run("G.S.MA.sh"), y = g.run("G.ex.aid.y"); g.run(`inboxAct(${it.id},'late')`);
  assert.ok(g.run("G.S.MA.sh") < sh, "late aid reduces the damage"); assert.equal(g.run("G.ex.aid.y"), y + 1, "and uses the emergency fund");
});
test("standing firm costs approval", () => {
  const g = mk(24); request(g, "deny"); const it = next(g), n = g.run("G.pub.length"); g.run(`inboxAct(${it.id},'firm')`);
  assert.ok(g.run("G.pub.length") > n); assert.ok(g.run("G.pub[0].w") < 0);
});
// The audit draw depends on the disaster id and the quarter, not on the seed, so the probe starts in different quarters.
test("approved aid is audited later: either praised quietly or it raises a decision", () => {
  const seen = { waste: 0, ok: 0 };
  for (let seed = 24; seed < 64 && (!seen.waste || !seen.ok); seed++) { const g = mk(seed); for (let k = 0; k < seed - 24; k++) g.run("tick(1)"); request(g, "full"); for (let i = 0; i < 4; i++) g.run("tick(1)"); const it = g.run("openI().find(i=>i.sub=='fra')");
    if (it) { seen.waste++; assert.deepEqual(it.opts.map(o => o.id), ["review", "defend"]); } else seen.ok++; }
  assert.ok(seen.waste && seen.ok, "both outcomes occur across seeds: " + JSON.stringify(seen));
});
test("nothing is posted once the player has left the presidency", () => {
  const g = mk(24); request(g, "deny"); g.run("G.off=1"); for (let i = 0; i < 4; i++) g.run("tick(1)"); assert.equal(g.run("openI().find(i=>i.sub=='fra')"), undefined);
});
