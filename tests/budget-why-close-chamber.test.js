// A chamber that votes the budget down must always be explained, even when its members' average view on every factor is
// positive because a few strong supporters pull the average up (Ohio's real starting House: 46 Democrats to 53 Republicans).
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("every failing chamber of a budget gets an explanation", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:80,nm:"QA",start:"office",age:40});G.intro=0;MN.on=0;G.off=1;syncSeat();setExec("gov",G.me)`);
  for (let i = 0; i < 12 && !g.run("!!(G.ex.bud&&G.ex.bud.st==='draft')"); i++) {
    g.run("G.mm=[];tick(1)");
    assert.equal(g.run("G.n.q"), i + 1, "simulation must advance one quarter");
  }
  assert.ok(g.run("!!(G.ex.bud&&G.ex.bud.st==='draft')"), "budget draft must be available");
  const r = JSON.parse(g.run("JSON.stringify(Object.entries(bTally().ch).map(([c,x])=>[c,x.ok,!!bWhy(c)]))"));
  assert.equal(r.length, 2);
  for (const [c, ok, why] of r) { assert.equal(ok, false, c + " must be a hostile chamber in this scenario"); assert.equal(why, true, c + " fails and must be explained"); }
  assert.equal(JSON.parse(g.run("JSON.stringify(bWhy('SH').drag.length)")), 2);
});
