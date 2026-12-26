"use strict";
// Energy and Drafting centerpieces: pictures built from the real grid and the real analysis, never from a separate estimate.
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
const TXT = "Raise the minimum wage by $2. Spend $400 million on education. Raise the income tax by 0.5 points.";
test("the energy picture adds up to the grid's own capacity and pipeline, sits before the report tiles and changes nothing", () => {
  const run = game(5, 8), before = run("JSON.stringify(G)");
  const html = run("cpEnergyH()");
  assert.match(html, /cp-energy/);
  const cap = run("ENS.reduce((a,k)=>a+(G.S[G.home].en.c[k]||0),0)"), add = run("G.S[G.home].en.pj.filter(j=>j.st=='permit'||j.st=='build').reduce((a,j)=>a+j.gw,0)");
  const shown = +(/([\d.]+) GW with what is coming/.exec(html) || [])[1];
  assert.ok(Math.abs(shown - (cap + add)) < .06, `drawn ${shown} GW vs grid ${cap + add}`);
  const rows = (html.match(/<li><span class="cpe-nm">/g) || []).length;
  assert.equal(rows, Math.min(6, run("G.S[G.home].en.pj.filter(j=>j.st=='permit'||j.st=='build').length")));
  assert.match(html, new RegExp(`aria-label="Spare capacity ${Math.round(run("G.S[G.home].en.rm") * 100)} percent`));
  const page = run("cpInsert('Energy', vEnergy())");
  assert.ok(page.indexOf("cp-energy") > 0 && page.indexOf("cp-energy") < page.indexOf('<div class="kpis">'));
  run("ENSUB='law'"); assert.equal(run("cpEnergyH()"), "", "only the Your grid view carries it");
  run("ENSUB='st'");
  assert.equal(run("JSON.stringify(G)"), before);
});
test("the drafting verdict states the same cost, winners and vote as the analysis below it, and only for a fresh analysis", () => {
  const run = game(5, 4);
  assert.equal(run("cpDraftH()"), "", "nothing before an analysis");
  run(`TXT=${JSON.stringify(TXT)};an()`);
  const before = run("JSON.stringify(G)");
  const html = run("cpDraftH()");
  assert.match(html, /cp-draft/);
  const net = run("provFin(DR.P,G.S[G.home],DR.fed).reduce((a,x)=>a+x.v,0)");
  assert.match(html, net > 0 ? /Costs \$/ : /Raises \$/);
  assert.match(html, new RegExp(String.raw`${run("usdM(Math.abs(" + net + "))").replace(/[$.]/g, "\\$&")}`));
  assert.equal((html.match(/<li><span>/g) || []).length, 5, "five income groups");
  const w = JSON.parse(run(`(()=>{const V={};V[DR.ch]=DR.P;const h=G.S[G.home];const b={id:DR.bid,p:DR.P,sp:{id:0,p:G.me.p},i:bi(DR.P),def:DR.fed?0:stat(h,DR.P)/rev(h),ver:V};return JSON.stringify(whip(b,DR.ch))})()`));
  assert.match(html, new RegExp(`${w.yy} of ${w.tot} would vote Yea`));
  assert.match(html, /A practice count, not a promise/);
  assert.match(run("rD()"), /cp-draft/, "it is part of the analysis page");
  assert.equal(run("JSON.stringify(G)"), before);
  run(`TXT=TXT+" Spend $1 million on parks."`);
  assert.equal(run("cpDraftH()"), "", "an edited draft has no verdict until it is analysed again");
});
test("the road ahead says what a blocked race needs, and a fixable bar is not 'Cannot run yet'", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 5, nm: "Dana Whitfield", start: "office", age: 55, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[];G.cash=0`);
  const fee = run(`(()=>{const lg=legal("ush");return lg.ok?"":lg.bar})()`);
  assert.match(fee, /^you need /, "a state legislator with no funds is blocked on the filing fee");
  const html = run("cpRoadH()");
  assert.match(html, /Open once you have it: you need /);
  assert.doesNotMatch(html, /Cannot run yet<\/small>/, "no row is left with only 'Cannot run yet'");
  assert.match(html, /cp-fix/);
  const head = /<h2 id="cp-road-t">([^<]*)</.exec(html)[1];
  assert.match(head, /^Your next chance: /, "a race you can fix counts as a next chance: " + head);
  assert.equal(run("(G.cash=1e7,/Open once you have it/.test(cpRoadH()))"), false, "with the money, the same race is open");
});
test("an unopposed primary does not claim you lead a field", () => {
  const src = require("fs").readFileSync(require("path").join(ROOT, "src/hq.js"), "utf8");
  assert.match(src, /No other candidate has filed in this primary/);
});
test("a sitting governor's next chance is their own seat, not a lower race in the same year", () => {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 5, nm: "Dana Whitfield", start: "office", age: 45, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[];G.cash=0`);
  run("G.off=1;G.home='OH';refreshDist&&refreshDist()");
  const head = /<h2 id="cp-road-t">([^<]*)</.exec(run("cpRoadH()"));
  assert.ok(head, "the road ahead draws for a governor");
  assert.match(head[1], /Governor|President|U\.S\./, head[1]);
  assert.doesNotMatch(head[1], /State legislative seat/);
});
