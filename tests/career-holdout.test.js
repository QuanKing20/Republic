"use strict";
// Independent holdout for the desk gameplay audit (2026-12). These careers are held back from the tuning matrix on purpose:
// seeds 300+, a unicameral state, odd-year and small states, and the three strategies that exist to probe passivity and noise
// (`cautious`, `chaos`, `idle`). No balance threshold from the six-career contract is reused. The gate asks only for the
// invariants a career must never break, so it can catch a regression that a tuned metric would hide.
// Evidence and reproduction: docs/desktop-gameplay-audit/README.md.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js"), { one } = require("../tools/career-bench.js");

const JOBS = [
  { strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 64 },
  { strategy: "chaos", st: "TX", pt: "R", sd: 302, q: 64 },
  { strategy: "idle", st: "NE", pt: "D", sd: 303, q: 64 },
  { strategy: "statesman", st: "KY", pt: "R", sd: 304, q: 64 },
  { strategy: "grassroots", st: "VT", pt: "D", sd: 305, q: 64 },
];

test("the one-office invariant reads real state (the holdout's key check is live)", () => {
  const g = newGame("OH", "D", 41); g.run("render=function(){}");
  const held = g.run(`(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0)})()`);
  assert.equal(held, 1, "a new member holds exactly one office");
  const double = g.run(`(()=>{const M=members("USH");const t=M.find(m=>!m.P);seatPlayer("USH",t);return ["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length})()`);
  assert.equal(double, 2, "seating the player in a second chamber is detected, not averaged away");
});

test("held-back careers keep the world consistent and still move", { timeout: 420000 }, () => {
  const runs = JOBS.map(one);
  const bad = runs.filter(r => r.crashed || !r.snaps || !r.snaps[64]);
  assert.equal(bad.length, 0, `every holdout career reaches quarter 64 without a throw: ${JSON.stringify(bad.map(r => r.errors))}`);

  for (const r of runs) {
    const s = r.snaps[64], who = `${r.job.strategy}/${r.job.st}/${r.job.pt}/${r.job.sd}`;
    assert.equal(r.errors.length, 0, `${who}: no unhandled exception (${JSON.stringify(s.errs || [])})`);
    assert.ok(s.held <= 1, `${who}: never holds two offices at once (held ${s.held})`);
    assert.ok(s.cash >= 0, `${who}: campaign funds never go below zero (${s.cash})`);
    assert.equal(s.won + s.lost, s.elections, `${who}: every election-night record is a win or a loss (${s.won}+${s.lost} of ${s.elections})`);
    assert.ok(s.age > 0 && s.age < 95, `${who}: the displayed age stays a real person's (age ${s.age})`);
    assert.ok(s.funnel && Object.keys(s.funnel).length, `${who}: the ladder was measured, not skipped`);
  }

  const won = runs.reduce((a, r) => a + r.snaps[64].won, 0);
  assert.ok(won >= 2, `the holdout world still elects people (${won} wins)`);
  const holding = runs.filter(r => r.snaps[64].held === 1).length;
  assert.ok(holding >= 2, `passive and noisy play is not ejected from every office (${holding} of 5 hold one)`);
});

test("the federal play actually files federal bills (the draft desk rejected a 'Federal.' prefix)", () => {
  const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies"), S = STRATEGIES.congress;
  const bot = new Bot({ st: "OH", pt: "D", sd: 41, start: "office", se: "comp" }, { label: "fed" });
  S.setup(bot);
  for (let i = 0; i < 8 && !bot.crashed; i++) { S.quarter(bot, i); bot.tick(); }
  assert.ok(bot.m.bills.filed >= 1, `the federal member files at least one bill (filed ${bot.m.bills.filed} of ${bot.m.bills.tried})`);
  const federal = bot.call("fed", `G.bills.concat(G.done).filter(b=>b.sp&&b.sp.id==0&&!b.req&&(b.ch=="USH"||b.ch=="USS"||b.org=="USH"||b.org=="USS")).length`);
  assert.ok(federal >= 1, `the bill is filed in Congress, not the state house (${federal})`);
  assert.equal(bot.errors.length, 0, `no exception while drafting (${JSON.stringify(bot.errors.slice(0, 2))})`);
});

test("a held-back career replays exactly on the same seed", { timeout: 300000 }, () => {
  const a = one({ strategy: "chaos", st: "TX", pt: "R", sd: 302, q: 32 });
  const b = one({ strategy: "chaos", st: "TX", pt: "R", sd: 302, q: 32 });
  assert.deepEqual(a.snaps[32].first, b.snaps[32].first, "the same seed produces the same offices");
  assert.equal(a.snaps[32].won, b.snaps[32].won);
  assert.equal(a.snaps[32].lost, b.snaps[32].lost);
  assert.deepEqual(a.snaps[32].wonOffices, b.snaps[32].wonOffices);
});
