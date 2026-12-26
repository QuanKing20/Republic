"use strict";
// Justice, Nation and Press centerpieces: each number comes straight from the model, and drawing them changes nothing.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(seed, q) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < q; i++) {
    run("G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);G.mm=[];if(G.en)enClose()");
    assert.equal(run("G.n.q"), i + 1, "simulation must advance one quarter");
  }
  return run;
}
test("the justice chain shows the model's own rates, stage by stage, and hides the duplicate tile row", () => {
  const run = game(5, 10), before = run("JSON.stringify(G)");
  const html = run("cpJusticeH()");
  assert.equal((html.match(/<li class="cpj-s /g) || []).length, 5, "offenses, cleared, convicted, prison, back");
  const J = JSON.parse(run("JSON.stringify({clr:G.S[G.home].jx.clr.v,cf:G.S[G.home].jx.cf!=null?G.S[G.home].jx.cf:G.S[G.home].jx.cr,oc:G.S[G.home].jx.oc,rr:G.S[G.home].jx.rr})"));
  for (const [k, v] of [["clr", J.clr], ["cf", J.cf], ["rr", J.rr]]) assert.ok(html.includes(`<b>${Math.round(v * 100)}%</b>`), `${k} ${Math.round(v * 100)}% is drawn`);
  assert.ok(html.includes(`<b>${Math.round(J.oc * 100)}% full</b>`));
  const page = run("cpInsert('Justice', vJust())");
  assert.ok(page.indexOf("cp-justice") > 0 && page.indexOf("cp-justice") < page.indexOf('class="kpis justice-kpis"'));
  run("JSUB='cmp'"); assert.equal(run("cpJusticeH()"), "", "only the Your state view"); run("JSUB='st'");
  assert.equal(run("JSON.stringify(G)"), before);
});
test("the nation strip ranks the home state exactly as the states stand", () => {
  const run = game(5, 6), before = run("JSON.stringify(G)");
  const html = run("cpNationH()");
  assert.equal((html.match(/<li><span class="cpn-l">/g) || []).length, 6);
  const rank = run("(()=>{const v=Object.keys(G.S).map(i=>G.S[i].u);return v.filter(x=>x>G.S[G.home].u).length+1})()");
  assert.match(html, new RegExp(`Unemployment[\\s\\S]*?${rank}(st|nd|rd|th) of 50`));
  const avg = run("(()=>{const v=Object.keys(G.S).map(i=>G.S[i].u);return v.reduce((a,b)=>a+b,0)/v.length})()");
  assert.ok(html.includes("avg " + avg.toFixed(1) + "%"), "the average is the fifty-state mean");
  assert.match(run("cpInsert('State','<div class=\"nv-metrics\"></div>')"), /cp-nation[\s\S]*nv-metrics/);
  assert.equal(run("JSON.stringify(G)"), before);
});
test("the press grid counts every headline once, by the same kind the papers use", () => {
  const run = game(5, 14), before = run("JSON.stringify(G)");
  const html = run("cpPressH()");
  assert.match(html, /cp-press/);
  const total = [...html.matchAll(/<b>(\d+)<\/b><\/li>/g)].reduce((a, m) => a + +m[1], 0);
  const expect = run(`(()=>{const N=G.news.filter(x=>x&&x.q&&x.h),qs=[...new Set(N.map(x=>x.q))].slice(0,8);return N.filter(x=>qs.includes(x.q)&&["law","fail","politics","econ","scandal","disaster"].includes(nkind(x))).length})()`);
  assert.equal(total, expect, "row totals equal the headlines of those kinds in the quarters shown");
  assert.equal(run("JSON.stringify(G)"), before, "drawing changed the game");
  assert.equal(run("(G.news.length=2,cpPressH())"), "", "too little news, no grid");
});
