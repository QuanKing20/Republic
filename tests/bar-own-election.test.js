// The bottom bar names the next general election; when it is not the player's own, it also says when theirs is, and never promises one that cannot happen.
const test = require("node:test"), assert = require("node:assert");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const start = () => { const run = runtime(ROOT); run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40});MN.on=0;G.intro=0;G.off=1;syncSeat();setExec("gov",G.me)'); return run; };
test("a governor sees their own election year beside the next general election", () => {
  const run = start();
  assert.equal(run('calendar()[0].k'), "elect");
  assert.equal(run("ownElecLab(calendar()[0])"), "Q4 2030", "Ohio elects its governor in 2030, the general election shown is 2028");
});
test("nothing extra when the next election is the player's own, when it is not an election, or when the law bars another term", () => {
  const run = start();
  assert.equal(run('ownElecLab({k:"hear"})'), "", "only beside an election entry");
  run('(()=>{const f=legal;window.__legal=f;legal=k=>({ok:0,perm:1})})()');
  assert.equal(run("ownElecLab(calendar()[0])"), "", "a governor the law bars from another term is not told they are up");
  run("legal=window.__legal;G.off=0;syncSeat()");
  assert.equal(run("ownElecLab(calendar()[0])"), "", "a state legislator is up at the election already shown");
});
