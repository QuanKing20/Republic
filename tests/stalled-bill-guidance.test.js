// A stalled bill must tell the player what pressing it means: meet someone about it or ask colleagues to co-sponsor.
const test = require("node:test"), assert = require("node:assert");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("first-day guidance and stalled-bill messages name co-sponsoring and meeting the chair or leader", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40});MN.on=0;G.intro=0');
  assert.match(run("fdSteps()"), /meet the chair and ask colleagues to co-sponsor/);
  run(`(()=>{const r=parse("Spend $10 million on education.",h0());const b=mkB("Test Act",r.P,G.me,h0(),G.bid++);fileBill(b,"SH",false);window.__b=b})()`);
  run("__b.st='calendar';__b.idle=1;__b.cal=0");
  assert.match(run("statusOf(__b)"), /Press the bill: meet a member about it, or ask colleagues to co-sponsor/);
  assert.match(run("leaderWhy(__b)"), /ask colleagues to co-sponsor/);
  run("__b.st='committee';__b.hn=0;__b.hd=0;__b.ix=1");
  assert.match(run("statusOf(__b)"), /Meet the chair or a committee member, or ask colleagues to co-sponsor/);
});
