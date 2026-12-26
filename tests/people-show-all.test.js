// The People directory shows the top 36 colleagues; a colleague outside them must still be reachable without typing a name.
const test = require("node:test"), assert = require("node:assert");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the People directory can show every colleague and go back", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40});MN.on=0;G.intro=0;PQ="";PPF="all";PRF="all";PALL=false');
  assert.equal(+run("peopleResults().M.length"), 36);
  const n = +run("peopleResults().matches.length"); assert.ok(n > 36, "the chamber is larger than the shortlist: " + n);
  assert.match(run("vPc()"), new RegExp(`Show all ${n}`));
  run("PALL=true");
  assert.equal(+run("peopleResults().M.length"), n);
  assert.match(run("peopleMoreH(peopleResults())"), /Show fewer/);
  assert.equal(run("PALL=false;peopleMoreH(peopleResults()).includes('Show all')"), true);
});
