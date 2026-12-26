// One law, one provision: the lawbook must not say "1 Records" or "the 1 provisions".
const test = require("node:test"), assert = require("node:assert");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the lawbook uses singular words for a count of one", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40});MN.on=0;G.intro=0;for(let i=0;i<5;i++)tick(1);G.en=null');
  const L = +run("(G.S[G.home].laws||[]).length"), P = +run("G.S[G.home].laws.reduce((a,l)=>a+l.items.length,0)");
  assert.equal(L, 1, "fixture: exactly one law"); assert.equal(P, 1, "fixture: exactly one provision");
  const chart = run("cpLawsH()");
  assert.match(chart, /What became of the 1 provision</); assert.doesNotMatch(chart, /1 provisions/);
  const reg = run("lawRecordHead(G.S[G.home].laws,null,false)");
  assert.match(reg, /<small>Record<\/small>/); assert.match(reg, /<small>Provision in force<\/small>/);
});
