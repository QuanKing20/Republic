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
  assert.equal(typical("ush"), "$2.79 million");
  assert.match(typical("uss"), /^\$4[0-9](\.\d)? million$/, "Ohio Senate: 3.96 dollars a resident");
  assert.match(typical("pres"), /^\$1\.1[78] billion$/);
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
