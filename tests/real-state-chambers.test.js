"use strict";
// A career starts with each state chamber at its modeled party split (LEGSPLIT in data.js, docs/research/state-chamber-splits.md). Districts stay fictional.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
const start = (st, pt, sd, se) => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Dana Whitfield", start: "office", age: 45, se: se || "comp" })});MN.on=0;G.intro=0`); return run; };
const J = (run, c) => JSON.parse(run(`JSON.stringify(${c})`));
const split = (run, ch) => J(run, `[members(${JSON.stringify(ch)}).filter(m=>m.p=="D").length,members(${JSON.stringify(ch)}).filter(m=>m.p=="R").length]`);
test("every state's House and Senate start at the modeled split, in both parties' games", () => {
  for (const st of STATES) for (const [pt, se] of [["D", "safe"], ["R", "up"]]) {
    const run = start(st, pt, 7, se), H = J(run, `legSeats("${st}","H")`), S = J(run, `legSeats("${st}","S")`);
    assert.deepEqual(split(run, "SH"), [H.D, H.R], `${st} House (${pt}, ${se})`);
    if (st !== "NE") assert.deepEqual(split(run, "SS"), [S.D, S.R], `${st} Senate (${pt}, ${se})`); else assert.equal(S, null, "Nebraska has one chamber");
    assert.equal(run("G.me.p"), pt, "the player keeps their party");
  }
});
test("the table covers every chamber, fits each chamber's size, and the real majorities come out", () => {
  const run = start("OH", "D", 31);
  assert.equal(+run(`Object.keys(LEGSPLIT).length`), 50);
  for (const st of STATES) for (const [ch, i] of [["H", 0], ["S", 1]]) {
    const size = +run(`SIZES.${st}[${i}]`); if (!size) continue;
    const w = J(run, `legSeats("${st}","${ch}")`); assert.ok(w, st + " " + ch + " missing"); assert.equal(w.D + w.R, size, `${st} ${ch} totals ${w.D + w.R}, the chamber has ${size}`);
  }
  const maj = (st, ch) => { const w = J(run, `legSeats("${st}","${ch}")`); return w.D > w.R ? "D" : "R"; };
  assert.equal(maj("TX", "H"), "D"); assert.equal(maj("GA", "H"), "D"); assert.equal(maj("GA", "S"), "R"); assert.equal(maj("NC", "H"), "D"); assert.equal(maj("NC", "S"), "R");
  assert.equal(maj("PA", "S"), "D"); assert.equal(maj("AZ", "H"), "D"); assert.equal(maj("OH", "S"), "R");
  assert.deepEqual(J(run, 'legSeats("OH","S")'), { D: 11, R: 22 });
  assert.deepEqual(J(run, 'legSeats("NE","H")'), { D: 18, R: 31 }, "Nebraska's nonpartisan Legislature uses its de facto split");
  assert.deepEqual(J(run, 'legSeats("TX","H")'), { D: 83, R: 67 }, "a vacancy is counted with the majority");
});
test("the chamber leaders and majorities the game shows are consistent with the starting blocs, and no seat starts out of line with its district", () => {
  for (const [st, h, s] of [["GA", "D", "R"], ["TX", "D", "R"], ["NC", "D", "R"], ["OH", "R", "R"], ["MA", "D", "D"]]) {
    const run = start(st, "D", 12);
    assert.equal(run("G.ld.SH.maj"), h, st + " House majority"); assert.equal(run("G.ld.SS.maj"), s, st + " Senate majority");
    const off = J(run, `members("SH").concat(members("SS")).filter(m=>!m.P&&((m.p=="D")!=(m.dl>0))).length`);
    assert.equal(off, 0, st + ": every member's party matches the lean of the district");
  }
});
test("other states' legislatures start from the real lower-house majority; older saves keep the lean-based start", () => {
  const run = start("OH", "D", 20);
  assert.equal(run("G.rl"), 1);
  assert.equal(run('alLeg("TX").p'), "D", "Texas House is Democratic in the source"); assert.equal(run('alLeg("WY").p'), "R");
  const m = +run('alLeg("TX").m'); assert.ok(m > .05 && m < .8, "margin " + m);
  assert.ok(+run('alLeg("WY").m') > +run('alLeg("TX").m'), "Wyoming (55-7) has a wider margin than Texas (83-67)");
  run("delete G.rl;G.al.lg={}");
  assert.equal(run('alLeg("TX").p'), run('G.S.TX.lean>0?"D":"R"'), "without the flag the start is the lean-based one");
});
test("a saved game is not rebuilt on load", () => {
  const run = start("TX", "R", 5); const a = run("saveText()");
  assert.equal(run("loadText(saveText())"), true); assert.equal(run("saveText()"), a, "loading changes nothing");
  assert.deepEqual(split(run, "SH"), [83, 67]);
});
test("legislative activity survives six quarters under the modeled splits", () => {
  for (const [st, sd] of [["GA", 3], ["TX", 4], ["PA", 5]]) {
    const run = start(st, "D", sd); for (let i = 0; i < 6; i++) run("G.mm=[];if(G.en)enClose();tick(1)");
    assert.ok(+run("G.n.q") >= 6, st + " advanced six quarters"); assert.ok(+run("members('SH').length") > 0);
    assert.ok(+run("(G.bills||[]).length+(G.done||[]).length") > 0, st + ": the legislature has bills in flight");
  }
});

// Independent comparison, never derived from the game's LEGSPLIT or its facts.
// MultiState Dec 5 projection converted to two blocs, other/vacant seats assigned
// to the larger party. Each line is state, House D R, Senate D R. NE uses H.
// Three dated overrides are documented in docs/research/state-chamber-splits.md.
test("all 99 modeled splits match the external projection with reviewed exceptions", () => {
  const projection = `AL 31 74 10 25
AK 24 16 8 12
AZ 37 23 20 10
AR 30 70 7 28
CA 68 12 32 8
CO 49 16 24 11
CT 116 35 33 3
DE 30 11 15 6
FL 50 70 13 27
GA 92 88 27 29
HI 45 6 22 3
ID 14 56 7 28
IL 84 34 45 14
IN 46 54 15 35
IA 44 56 18 32
KS 57 68 9 31
KY 26 74 8 30
LA 33 72 10 29
ME 90 61 24 11
MD 106 35 35 12
MA 139 21 35 5
MI 63 47 23 15
MN 77 57 39 28
MS 42 80 17 35
MO 68 95 12 22
MT 44 56 20 30
NE 18 31
NV 32 10 13 8
NH 294 106 15 9
NJ 57 23 25 15
NM 47 23 26 16
NY 111 39 48 15
NC 72 48 24 26
ND 14 80 6 41
OH 46 53 11 22
OK 26 75 8 40
OR 39 21 19 11
PA 114 89 26 24
RI 67 8 36 2
SC 45 79 12 34
SD 10 60 2 33
TN 30 69 6 27
TX 83 67 12 19
UT 28 47 8 21
VT 112 38 22 8
VA 64 36 21 19
WA 69 29 30 19
WV 21 79 4 30
WI 53 46 18 15
WY 7 55 2 29`;
  const overrides = { "AK.H": [25,15], "AK.S": [11,9], "LA.S": [11,28] };
  const run = runtime(ROOT);
  const seen = new Set();
  for (const line of projection.split("\n")) {
    const [state, ...numbers] = line.split(" ");
    assert.ok(STATES.includes(state) && !seen.has(state), state);
    seen.add(state);
    assert.equal(numbers.length, state === "NE" ? 2 : 4);
    for (const [index, chamber] of (state === "NE" ? ["H"] : ["H","S"]).entries()) {
      const key = state + "." + chamber;
      const [D,R] = overrides[key] || numbers.slice(index * 2, index * 2 + 2).map(Number);
      assert.deepEqual(J(run, `legSeats("${state}","${chamber}")`), {D,R}, key);
    }
  }
  assert.equal(seen.size, 50);
  assert.deepEqual(J(run, "LEGSPLIT.MS.S"), ["R",33,17,0,2], "MS Senate roster, November 17");
});
