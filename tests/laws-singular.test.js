// One law, one provision: the lawbook must not say "1 Records" or "the 1 provisions".
const test = require("node:test"), assert = require("node:assert");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the lawbook uses singular words for a count of one", () => {
  // Find a seed whose first five quarters leave exactly one law with one provision (the fixture), so the test does not depend on one lucky seed.
  let run = null;
  for (let sd = 5; sd < 60 && !run; sd++) {
    const r = runtime(ROOT);
    r(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:${sd},nm:"T",start:"office",age:40});MN.on=0;G.intro=0;for(let i=0;i<5;i++)tick(1);G.en=null`);
    if (+r("(G.S[G.home].laws||[]).length") === 1 && +r("G.S[G.home].laws.reduce((a,l)=>a+l.items.length,0)") === 1) run = r;
  }
  assert.ok(run, "fixture: a seed with exactly one law and one provision exists");
  const chart = run("cpLawsH()");
  assert.match(chart, /What became of the 1 provision</); assert.doesNotMatch(chart, /1 provisions/);
  const reg = run("lawRecordHead(G.S[G.home].laws,null,false)");
  assert.match(reg, /<small>Record<\/small>/); assert.match(reg, /<small>Provision in force<\/small>/);
});
