"use strict";
// Candidate filing deadlines and primary dates follow the FEC's 2026 table (docs/research/filing-calendar.md):
// a deadline in the year before the election (AR, IL, MS, NC, TX), the first, second or third quarter, and a primary in March through September.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(st, sd) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame({st:"${st}",pt:"D",sd:${sd || 5},nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.en=null`);
  return run;
}
const adv = (run, n) => { for (let i = 0; i < n; i++) run("tick(1);try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };

test("every state has a filing deadline and a primary, and the deadline always comes first", () => {
  const run = game("OH");
  const rows = JSON.parse(run("JSON.stringify(Object.keys(G.S).map(id=>[id,filQ(id),priQ(id),!!filRaw(id)]))"));
  assert.equal(rows.length, 50);
  for (const [id, f, p, ok] of rows) { assert.ok(ok, id + " is in the table"); assert.ok(f < p, id + ": filing quarter " + f + " is before primary quarter " + p); assert.ok(f >= -1 && p <= 2 && p >= 0, id); }
});

test("deadlines land in the quarter the FEC table gives", () => {
  const run = game("OH");
  const q = id => JSON.parse(run(`JSON.stringify([filQ("${id}"),priQ("${id}")])`));
  assert.deepEqual(q("TX"), [-1, 0], "Texas: 8 December before the election year, primary 3 March");
  assert.deepEqual(q("AR"), [-1, 0]); assert.deepEqual(q("IL"), [-1, 0]); assert.deepEqual(q("NC"), [-1, 0]); assert.deepEqual(q("MS"), [-1, 0]);
  assert.deepEqual(q("CA"), [0, 1], "California: 6 March, primary 2 June");
  assert.deepEqual(q("AZ"), [0, 2], "Arizona: 23 March, primary 21 July");
  assert.deepEqual(q("MA"), [1, 2], "Massachusetts: 2 June, primary 1 September");
  assert.deepEqual(q("NY"), [0, 1], "New York's 6 April deadline shares the primary's quarter, so the window closes with the quarter before");
  assert.deepEqual(q("DE"), [1, 2], "Delaware: 14 July deadline in the primary's quarter");
});

test("the deadline text names the state's own date", () => {
  const run = game("OH");
  assert.equal(run('filTxt("TX",2028)'), "December 8, 2027");
  assert.equal(run('filTxt("AZ",2028)'), "March 23, 2028");
  assert.equal(run('filTxt("MA",2028)'), "June 2, 2028");
  assert.match(run('filTxt("NY",2028)'), /^the end of March 2028$/);
  assert.equal(run('priTxt("AZ",2028)'), "July 21, 2028");
});

test("filing closes at the state's quarter, not always in March", () => {
  const seen = {};
  for (const st of ["TX", "AZ", "MA"]) {
    const run = game(st, 9), rows = [];
    for (let i = 0; i < 12; i++) { rows.push([run("G.n.q"), run("filingOpen()"), run("NEXTY()")]); adv(run, 1); }
    seen[st] = rows;
  }
  const at = (st, q) => seen[st].find(r => r[0] === q);
  // q 4 = first quarter of 2028; q 3 = fourth quarter of 2027
  assert.equal(at("TX", 3)[1], true, "Texas is still open in the last quarter of 2027"); assert.equal(at("TX", 4)[1], false, "and closed once 2028 begins");
  assert.equal(at("AZ", 4)[1], true); assert.equal(at("AZ", 5)[1], false, "Arizona closes with the first quarter of 2028");
  assert.equal(at("MA", 5)[1], true, "Massachusetts is open through the second quarter"); assert.equal(at("MA", 6)[1], false);
});

test("a primary is decided in the state's own quarter", () => {
  const out = {};
  for (const st of ["TX", "CA", "AZ"]) {
    const run = game(st, 11);
    run("G.run='seat';try{setRun('seat')}catch(e){}");
    let first = null;
    for (let i = 0; i < 10; i++) { const c = JSON.parse(run("JSON.stringify(G.camp?{ph:G.camp.ph,yr:G.camp.yr,dead:!!G.camp.dead}:null)")); if (c && c.yr === 2028 && c.ph === "gen" && first === null) first = run("G.n.q"); adv(run, 1); }
    out[st] = first;
  }
  assert.equal(out.TX, 4, "Texas decides its primary on entering the first quarter of 2028");
  assert.equal(out.CA, 5, "California on entering the second quarter");
  assert.equal(out.AZ, 6, "Arizona on entering the third quarter");
});

test("older saves keep the old calendar", () => {
  const run = game("TX");
  run("delete G.cal");
  assert.equal(run('filQ("TX")'), 0); assert.equal(run('priQ("TX")'), 1);
  assert.equal(run('filTxt("TX",2028)'), "the end of March 2028");
});

test("a player who starts in a state with a deadline in the year before still gets a full chance to file", () => {
  for (const st of ["AR", "IL", "MS", "NC", "TX"]) {
    for (const start of ["office", "organizer", "citizen"]) {
      const run = runtime(ROOT);
      run(`render=()=>{};startFresh();newGame({st:"${st}",pt:"D",sd:6,nm:"T",start:"${start}",age:40,se:"comp"});G.intro=0;MN.on=0;G.en=null`);
      assert.equal(run("G.n.q"), 0, "every career begins in the first quarter of 2027");
      assert.equal(run("filingOpen()"), true, `${st} ${start}: the window is open on day one`);
      const left = run("filingLeft()");
      assert.ok(left === null || left >= (st === "MS" ? 0 : 3), `${st} ${start}: enough quarters remain (got ${left})`);
      assert.match(run('filTxt(G.home,NEXTY())'), st === "MS" ? /^the end of March 2027$/ : /^(November|December) \d+, 2027$/, st + ": Mississippi's first election is the 2027 state one, which keeps the plain calendar");
      assert.match(run('filTxt(G.home,2028)'), /^(November|December) \d+, 2027$/, st + ": the 2028 election closes in the year before");
    }
  }
  // the early deadline closes the window when the election year begins, not before
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"TX",pt:"D",sd:6,nm:"T",start:"organizer",age:40,se:"comp"});G.intro=0;MN.on=0;G.en=null');
  for (let i = 0; i < 3; i++) run("tick(1);try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}");
  assert.equal(run("G.n.q"), 3); assert.equal(run("filingOpen()"), true, "open in the last quarter before 2028");
  run("tick(1);try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}");
  assert.equal(run("filingOpen()"), false, "closed once 2028 begins");
});
