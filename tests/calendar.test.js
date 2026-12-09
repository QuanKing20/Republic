// State election calendars (docs/research/state-calendars.md): terms, election years and ballot access differ by state.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const begin = (st, extra = "") => { const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:8,nm:"T",ix:-40,start:"office",pri:["edu"],se:"comp"${extra}})`); g.run("render=function(){}"); return g; };
const ticks = (g, n) => { for (let i = 0; i < n; i++) { g.run("tick(1)"); if (g.run("G.en")) g.run("enSkip();enClose()"); } };
test("Alabama's House serves four-year terms elected in midterm years: nothing is on the ballot in 2028", () => {
  const g = begin("AL"); assert.equal(g.run("calOf('AL').lo[0]"), 4); assert.equal(g.run("seatUp(0,2028)"), false); assert.equal(g.run("seatUp(0,2030)"), true);
  assert.equal(g.run("avail('seat',2028).ok"), 0); assert.match(g.run("avail('seat',2028).why"), /not on the ballot in 2028.*four-year term.*2030/); assert.equal(g.run("calNext('seat')"), 2030);
  const yrsOf = () => g.run("JSON.stringify(G.leg.filter(m=>!m.P).map(m=>[m.id,m.yrs]))"), yrs0 = JSON.parse(yrsOf()); ticks(g, 8);
  // a scandal resignation can seat a replacement mid-term; that is not an election, so only members who stayed are compared
  const now = new Map(JSON.parse(yrsOf())); let kept = 0;
  for (const [id, y] of yrs0) if (now.has(id)) { kept++; assert.equal(now.get(id), y, "no member faced voters in 2028: " + id); }
  assert.ok(kept >= yrs0.length - 6, "nearly the whole chamber is unchanged after two years");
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
  const n = load(); n.run('newGame({st:"AL",pt:"D",sd:8,nm:"T",ix:-40,start:"office",pri:["edu"],se:"comp"})'); assert.equal(n.run("G.cal"), 2, "new games use the corrected calendar");
});

test("table: SC and SD across 2026-2032, plus ND's staggered four-year house and the odd-year states", () => {
  const years = [2026, 2027, 2028, 2029, 2030, 2031, 2032];
  const pat = (p, y) => p === "e" ? y % 2 === 0 : p === "m" ? y % 4 === 2 : p === "p" ? y % 4 === 0 : p === "o" ? y % 2 !== 0 : p === "o3" ? y % 4 === 3 : p === "o1" ? y % 4 === 1 : y % 2 === 0;
  const T = { SC: { up: [4, "p"], lo: [2, "e"], term: "Four-year term" }, SD: { up: [2, "e"], lo: [2, "e"], term: "Two-year term" }, ND: { up: [4, "s"], lo: [4, "s"], term: "Four-year term" }, NJ: { up: [4, "o3"], lo: [2, "o"] }, OH: { up: [4, "s"], lo: [2, "e"] } };
  for (const [st, want] of Object.entries(T)) {
    const g = begin(st), c = g.run(`calOf("${st}")`);
    assert.equal(c.up.join(","), want.up.join(","), `${st} senate terms and pattern`); assert.equal(c.lo.join(","), want.lo.join(","), `${st} house terms and pattern`);
    if (want.term) assert.equal(g.run(`calTerm("${st}","ss")`), want.term);
    for (const y of years) {
      assert.equal(g.run(`chUpC("${st}","SS",${y})`), want.up[1] === "s" ? y % 2 === 0 : pat(want.up[1], y), `${st} senate ${y}`);
      assert.equal(g.run(`chUpC("${st}","SH",${y})`), want.lo[1] === "s" ? y % 2 === 0 : pat(want.lo[1], y), `${st} house ${y}`);
    }
    if (want.up[1] === "s") { const a = years.filter(y => y % 2 === 0).map(y => [0, 1, 2, 3].filter(id => g.run(`seatUpC("${st}","SS",${y},{id:${id}})`)).length); assert.equal(a.join(","), "2,2,2,2", `${st}: one Senate class each even year`); }
    if (want.lo[1] === "s") assert.equal([0, 1, 2, 3].filter(id => g.run(`seatUpC("${st}","SH",2028,{id:${id}})`)).length, 2, `${st}: half the House seats in 2028`);
  }
  const sc = begin("SC");
  assert.equal([0, 1, 2, 3, 4, 5].map(id => sc.run(`seatUpC("SC","SS",2028,{id:${id}})`)).join(","), "true,true,true,true,true,true", "every South Carolina Senate seat is on the ballot in 2028");
  assert.equal([0, 1, 2, 3].map(id => sc.run(`seatUpC("SC","SS",2026,{id:${id}})`)).join(","), "false,false,false,false", "no SC Senate seat in 2026");
  const sd = begin("SD");
  assert.equal([0, 1, 2, 3].map(id => sd.run(`seatUpC("SD","SS",2026,{id:${id}})`)).join(","), "true,true,true,true", "every South Dakota Senate seat is on the ballot every two years");
});

test("careers created before the SC/SD correction keep the schedule they already had", () => {
  const sc = begin("SC"); sc.run("G.cal=1");
  assert.equal(sc.run('calTerm("SC","ss")'), "Two-year term"); assert.equal(sc.run('chUpC("SC","SS",2026)'), true, "legacy SC Senate: every even year");
  sc.run("G.cal=2"); assert.equal(sc.run('calTerm("SC","ss")'), "Four-year term"); assert.equal(sc.run('chUpC("SC","SS",2026)'), false, "corrected SC Senate: presidential years only");
  const sd = begin("SD"); sd.run("G.cal=1");
  assert.equal(sd.run('calTerm("SD","ss")'), "Four-year term");
  assert.equal([0, 1, 2, 3].filter(id => sd.run(`seatUpC("SD","SS",2026,{id:${id}})`)).length, 2, "legacy SD Senate: one staggered class");
  sd.run("G.cal=2");
  assert.equal([0, 1, 2, 3].filter(id => sd.run(`seatUpC("SD","SS",2026,{id:${id}})`)).length, 4, "corrected SD Senate: every seat every two years");
});
test("ballot access differs by state, and names on a community petition never count", () => {
  const g = load(); g.run('newGame({st:"TX",pt:"D",sd:8,nm:"C",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
  g.run("G.cash=0"); assert.equal(g.run("G.me.gr.sig"), 0); assert.match(g.run("legal('seat').bar"), /500 valid petition signatures or a \$750 filing fee/); g.run("G.cash=1"); assert.equal(g.run("legal('seat').ok"), true, "campaign funds meet the fee");
  const o = load(); o.run('newGame({st:"OH",pt:"D",sd:8,nm:"C",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); o.run("render=function(){}");
  const s = o.run("sxOpen().find(s=>s.k=='gra')"); o.run(`sxDo(${s.id},'pet')`); assert.ok(o.run("G.me.gr.cs") > 0, "community petition signatures are counted as support for the cause"); assert.equal(o.run("G.me.gr.sig"), 0, "they do not count toward the candidate petition");
  assert.equal(o.run("legal('seat').ok"), false);
});

test("all 50 states: full-chamber and staggered schedules agree with their patterns", () => {
  const g = begin("OH"), states = g.run("Object.keys(SIZES)");
  assert.equal(states.length, 50);
  const even = [2026, 2028, 2030, 2032];
  for (const st of states) {
    const c = g.run(`calOf("${st}")`);
    assert.ok(Array.isArray(c.lo) && Array.isArray(c.up) && Array.isArray(c.gv), st);
    if (c.up[1] === "s") {
      assert.equal(even.every(y => g.run(`chUpC("${st}","SS",${y})`)), true, `${st}: staggered Senate meets every even year`);
      assert.equal([0, 1, 2, 3].filter(id => g.run(`seatUpC("${st}","SS",2028,{id:${id}})`)).length, 2, `${st}: one Senate class in 2028`);
    } else {
      const y = [2026, 2027, 2028, 2030, 2031].find(y => g.run(`chUpC("${st}","SS",${y})`));
      assert.ok(y, `${st}: a Senate election year exists`);
      assert.equal([0, 1, 2, 3].every(id => g.run(`seatUpC("${st}","SS",${y},{id:${id}})`)), true, `${st}: the whole Senate is elected at once`);
    }
    if (c.lo[1] === "s") assert.equal([0, 1, 2, 3].filter(id => g.run(`seatUpC("${st}","SH",2028,{id:${id}})`)).length, 2, `${st}: one House class in 2028`);
    else assert.equal([2026, 2027, 2028, 2030].some(y => g.run(`chUpC("${st}","SH",${y})`)), true, `${st}: the House has an election year`);
  }
});
