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
  assert.match(typical("uss"), /^\$3[0-9](\.\d)? million$/, "Ohio Senate: $26.5 million at the average state, scaled to the power 0.47 of population");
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

// FEC candidate disbursements of Senate winners, api.open.fec.gov candidates/totals, election years 2022 and 2024 (read 2026-12-25), with state populations in millions.
const FEC_WINNERS = {
  2024: { TX: [30.5, 105.5], OH: [11.8, 26.4], AZ: [7.4, 65.7], PA: [13.0, 35.4], MD: [6.2, 31.0], CA: [39.0, 62.8], WI: [5.9, 59.7], MI: [10.0, 51.7], NV: [3.2, 50.6], FL: [22.6, 47.2], VT: [.65, 33.9], MA: [7.0, 28.7], MT: [1.1, 28.6], MO: [6.2, 27.6], NY: [19.6, 25.3], MN: [5.7, 24.0], VA: [8.7, 21.6], NE: [2.0, 9.2], CT: [3.6, 14.6], TN: [7.1, 14.2], NM: [2.1, 13.5], WA: [7.8, 13.0], NJ: [9.3, 12.0], DE: [1.0, 9.8], MS: [2.9, 8.7], WY: [.58, 6.9], RI: [1.1, 6.3], IN: [6.8, 6.1], ME: [1.4, 6.0], UT: [3.4, 5.3], HI: [1.4, 4.6] },
  2022: { GA: [10.9, 223.5], AZ: [7.3, 92.7], PA: [13.0, 75.7], NV: [3.1, 64.4], OH: [11.8, 15.6], FL: [22.2, 50.6], NY: [19.7, 42.7], NH: [1.4, 42.2], WI: [5.9, 35.8], NC: [10.7, 15.7], SC: [5.2, 36.1], LA: [4.6, 33.0], WA: [7.7, 23.6], CO: [5.8, 23.2], KY: [4.5, 23.1], IL: [12.6, 18.5], MO: [6.2, 6.4], OR: [4.2, 14.1], UT: [3.3, 12.1], IA: [3.2, 11.7], IN: [6.8, 11.5], AK: [.73, 10.7], AL: [5.0, 9.7], ID: [1.9, 8.1], AR: [3.0, 7.3], MD: [6.2, 7.2], SD: [.9, 6.9], OK: [4.0, 6.1] },
};
test("the Senate cost curve follows what winners actually spent: the median state matches and the extremes are not off by the old population multiple", () => {
  const run = game("OH", 5);
  const model = pop => Number(run(`(()=>{const h=G.S.OH,o=h.pop;h.pop=${pop};const v=mreal("uss","OH");h.pop=o;return v})()`)) / 1000;
  const rows = []; for (const y in FEC_WINNERS) for (const st in FEC_WINNERS[y]) rows.push([st, y, ...FEC_WINNERS[y][st]]);
  assert.equal(rows.length, 59);
  const ratios = rows.map(([, , pop, real]) => model(pop) / real).sort((a, b) => a - b);
  const median = ratios[Math.floor(ratios.length / 2)];
  assert.ok(median > .8 && median < 1.3, `the median ratio of model to FEC winner is ${median.toFixed(2)}`);
  const oldLinear = pop => 3.96 * pop;
  const err = f => Math.sqrt(rows.reduce((a, [, , pop, real]) => a + Math.pow(Math.log(f(pop) / real), 2), 0) / rows.length);
  assert.ok(err(model) < err(oldLinear) * .9, `the curve fits better than a straight line per resident (${err(model).toFixed(2)} against ${err(oldLinear).toFixed(2)} in log error)`);
  const med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], big = rows.filter(r => r[2] > 15);
  assert.ok(big.length >= 6);
  const bigM = med(big.map(([, , pop, real]) => model(pop) / real)), bigL = med(big.map(([, , pop, real]) => oldLinear(pop) / real));
  assert.ok(bigM > .7 && bigM < 1.5 && bigL > 1.6, `in the large states the old line overshot by ${bigL.toFixed(1)} times; the curve is within ${bigM.toFixed(2)} of the winners`);
  assert.ok(model(39) < 80 && model(39) > 45, `California is near Schiff's $62.8 million, not $154 million: ${model(39).toFixed(1)}`);
  assert.ok(model(.58) > 5 && model(.58) < 12, `Wyoming is near Barrasso's $6.9 million: ${model(.58).toFixed(1)}`);
});
