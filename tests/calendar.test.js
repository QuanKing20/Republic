// State election calendars (docs/research/state-calendars.md): terms, election years and ballot access differ by state.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const begin = (st, extra = "") => { const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:8,nm:"T",ix:-40,start:"office",pri:["edu"],se:"comp"${extra}})`); g.run("render=function(){}"); return g; };
const ticks = (g, n) => { for (let i = 0; i < n; i++) { g.run("tick(1)"); if (g.run("G.en")) g.run("enSkip();enClose()"); } };
test("Alabama's House serves four-year terms elected in midterm years: nothing is on the ballot in 2028", () => {
  const g = begin("AL"); assert.equal(g.run("calOf('AL').lo[0]"), 4); assert.equal(g.run("seatUp(0,2028)"), false); assert.equal(g.run("seatUp(0,2030)"), true);
  assert.equal(g.run("avail('seat',2028).ok"), 0); assert.match(g.run("avail('seat',2028).why"), /not on the ballot in 2028.*four-year term.*2030/); assert.equal(g.run("calNext('seat')"), 2030);
  const yrs0 = g.run("G.leg.filter(m=>!m.P).map(m=>m.yrs).join(',')"); ticks(g, 8);
  assert.equal(g.run("G.leg.filter(m=>!m.P).map(m=>m.yrs).join(',')"), yrs0, "no member faced voters in 2028");
  assert.equal(g.run("G.news.some(n=>/2028 state legislative elections/.test(n.t||n.h||''))"), false, "no 2028 state legislative election in Alabama");
  assert.equal(g.run("G.off"), 0, "the member keeps the seat through 2028"); ticks(g, 8); assert.equal(g.run("G.n.q"), 16);
  assert.equal(g.run("G.news.some(n=>/2030 state legislative elections/.test(n.t||n.h||''))"), true, "the 2030 election is held");
});
test("other states: two-year houses, staggered senates, governors in presidential years", () => {
  const g = begin("OH"); assert.equal(g.run("seatUp(0,2028)&&seatUp(0,2030)"), true); assert.equal(g.run("calOf('OH').up[1]"), "s");
  const cls = g.run("[0,1,2,3,4,5].map(i=>calCls({id:i}))"); assert.ok(cls.includes(0) && cls.includes(1), "both classes exist");
  for (const st of ["ND", "NH", "TX", "WA"]) { const c = g.run(`calOf("${st}")`); assert.ok(c.lo && c.up && c.gv); }
  assert.equal(g.run('calOf("NH").gv[0]'), 2); assert.equal(g.run('calOf("ND").gv[1]'), "p"); assert.equal(g.run("govUpC('ND',2028)"), true); assert.equal(g.run("govUpC('ND',2030)"), false); assert.equal(g.run("govUpC('OH',2030)"), true);
  assert.equal(g.run("calOf('NE').lo[1]!=null"), true); assert.match(g.run("calNote('LA')"), /odd-numbered years/, "the odd-year limitation is stated, not hidden");
});
test("a save made before state calendars keeps the original calendar", () => {
  const g = begin("AL"); const x = JSON.parse(g.run("saveText()")); delete x.G.cal; const t = load(); assert.ok(t.run(`loadText(${JSON.stringify(JSON.stringify(x))})`));
  assert.equal(t.run("calOn()"), false); assert.equal(t.run("seatUp(0,2028)"), true, "the election already scheduled in that career does not move");
  const n = load(); n.run('newGame({st:"AL",pt:"D",sd:8,nm:"T",ix:-40,start:"office",pri:["edu"],se:"comp"})'); assert.equal(n.run("G.cal"), 1);
});
test("ballot access differs by state, and names on a community petition never count", () => {
  const g = load(); g.run('newGame({st:"TX",pt:"D",sd:8,nm:"C",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
  g.run("G.cash=0"); assert.equal(g.run("G.me.gr.sig"), 0); assert.match(g.run("legal('seat').bar"), /500 valid petition signatures or a \$750 filing fee/); g.run("G.cash=1"); assert.equal(g.run("legal('seat').ok"), true, "campaign funds meet the fee");
  const o = load(); o.run('newGame({st:"OH",pt:"D",sd:8,nm:"C",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); o.run("render=function(){}");
  const s = o.run("sxOpen().find(s=>s.k=='gra')"); o.run(`sxDo(${s.id},'pet')`); assert.ok(o.run("G.me.gr.cs") > 0, "community petition signatures are counted as support for the cause"); assert.equal(o.run("G.me.gr.sig"), 0, "they do not count toward the candidate petition");
  assert.equal(o.run("legal('seat').ok"), false);
});
