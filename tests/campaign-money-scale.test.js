"use strict";
// Campaign money is shown at the real scale of the office being run for, with one scale on every screen, and the game's internal units (and so difficulty) are unchanged.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(st, sd) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd, nm: "T", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0`);
  return run;
}
test("a winning campaign costs about what real ones did: US House millions, Senate and governor tens of millions, President about a billion", () => {
  const run = game("OH", 5);
  const typical = k => run(`mny(${{ seat: 37, ss: 92, ush: 63, uss: 180, gov: 193, pres: 560 }[k]},"${k}")`);
  assert.match(typical("ush"), /^\$2\.[78]\d? million$/);
  assert.match(typical("uss"), /^\$4[0-9](\.\d)? million$/, "Ohio Senate: 3.96 dollars a resident");
  assert.match(typical("pres"), /^\$1\.0\d? billion$|^\$1\.1 billion$/);
  assert.match(typical("seat"), /^\$\d{3}k$/, "a state house race costs a few hundred thousand dollars in Ohio");
});
test("the ad price, the fund balance and the cost message share one scale, whatever the formatter", () => {
  const run = game("OH", 5);
  run('G.run="ush"');
  assert.equal(run("hqMoney(96)"), run('mny(96,"ush")'), "balance and price formatters agree");
  assert.equal(run("hqMoney(96)"), run('mny(60*1.6)'), "the default scale is the office being run for");
  assert.equal(run("mfac('ush')"), run("mfac('ush','TX')"), "the US House scale is one number for every state");
  assert.ok(run("mfac('seat','WY')") < run("mfac('seat','CA')"), "a state house race in Wyoming costs less than in California");
});
test("no campaign screen prints money with the old raw $…k pattern", () => {
  for (const f of ["career.js", "hq.js", "elections.js", "candidacy.js", "raceview.js", "stories.js", "crew.js"]) {
    const s = fs.readFileSync(path.join(ROOT, "src", f), "utf8");
    const bad = (s.match(/\$\$\{[^}]*\}k/g) || []).filter(x => !/f1\(|\/1000|\.w\b|z\.inc/.test(x));
    assert.deepEqual(bad, [], f + " still prints raw money");
  }
});
test("the internal units are untouched: an ad buy costs the same game units as before", () => {
  const run = game("OH", 5);
  assert.equal(run('Math.round(TIERS[1]*UNT("ush","OH"))'), 96);
  assert.equal(run('Math.round(TIERS[1]*UNT("seat","OH"))'), 29);
});
test("moving to a race at another scale never multiplies real dollars: same-level moves carry them, cross-level moves open a new committee in launch pledges", () => {
  const run = game("OH", 5);
  const mv = (a, b, c) => JSON.parse(run(`JSON.stringify(committeeMove(${JSON.stringify(a)},${JSON.stringify(b)},${c}))`));
  const ush = { k: "seat", ch: "USH", st: "OH" }, uss = { k: "seat", ch: "USS", st: "OH" }, st = { k: "seat", ch: "SH", st: "OH" }, gov = { k: "gov", st: "OH" };
  const real = (c, k) => Number(run(`${c}*1000*mfac("${k}","OH")`));
  const fed = mv(ush, uss, 96);
  assert.ok(Math.abs(real(fed.cash, "uss") - real(96, "ush")) < 1, "House to Senate keeps the real dollars");
  assert.match(fed.note, /Federal committees may transfer funds between federal races/);
  const down = mv(uss, ush, 96), down2 = mv(gov, st, 96);
  assert.ok(down.cash <= 96 && down2.cash <= 96, `moving to a smaller race never turns a fund into more game money: ${down.cash}, ${down2.cash}`);
  assert.match(down.note, /surplus goes back to its donors/);
  const sta = mv(st, gov, 96);
  assert.ok(Math.abs(real(sta.cash, "gov") - real(96, "seat")) < 1, "state house to governor keeps the real dollars");
  assert.ok(real(sta.cash, "gov") < 1e6, "a state-house fund is under a million dollars as a governor's fund");
  assert.doesNotMatch(sta.note, /\$\d+(\.\d+)? million.*\$\d+k/, "no old balance shown beside a bigger one");
  const cross = mv(st, ush, 96);
  assert.equal(cross.cash, 96, "launch pledges keep the game's own units");
  assert.match(cross.note, /new campaign committee opens for the .* race with \$[\d.]+ million in launch pledges/);
  assert.match(cross.note, /State campaign money cannot be used in a federal race.*goes back to its donors/);
  assert.match(mv(uss, gov, 96).note, /Federal campaign money cannot be used in a state race/);
  assert.equal(mv(ush, ush, 96), null, "the same race opens no new committee");
});
test("office funds, salaries and campaign money print as dollars on one scale (a staffer-quarter about $19k, a House fund under campaign scale)", () => {
  const run = game("OH", 5);
  assert.equal(run("omny(SAL)"), "$19k");
  assert.equal(run("omny(OFFB[4])"), "$68k");
  for (const f of ["deskview.js", "office.js", "screens.js", "ui.js"]) {
    const s = fs.readFileSync(path.join(ROOT, "src", f), "utf8");
    assert.ok(!/\$\$\{Math\.round\(G\.bud\|\|0\)\}k|\$\$\{SAL\}k|\$\$\{fee\}k|"\$"\+Math\.round\(G\.bud/.test(s), f + " prints the office budget in raw game units");
  }
});
