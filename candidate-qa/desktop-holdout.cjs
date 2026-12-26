"use strict";
// Replay the career-holdout matrix using the desktop simulation. Check each
// transition, since a later election can hide an earlier double seating.
const assert = require("node:assert/strict");
const { Bot } = require("../tools/qa/play/bot");
const { STRATEGIES } = require("../tools/qa/play/strategies");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const jobs = [
  ["cautious", "OH", "D", 301], ["chaos", "TX", "R", 302],
  ["idle", "NE", "D", 303], ["statesman", "KY", "R", 304],
  ["grassroots", "VT", "D", 305]
];
let holding = 0, wins = 0;
for (const [strategy, st, pt, sd] of jobs) {
  const s = STRATEGIES[strategy], label = [strategy, st, pt, sd].join("/");
  const bot = new Bot({st, pt, sd, start:s.start, se:s.se || "comp", ...(s.age ? {age:s.age} : {})},
    {label, load, controlled:s.controlled});
  s.setup?.(bot);
  const start = bot.state().q;
  let held;
  for (let i = 0; i < 64; i++) {
    const where = label + " Q" + (i + 1);
    s.quarter(bot, i);
    bot.tick();
    assert.ok(!bot.crashed && !bot.dead, where + " stopped early");
    const state = bot.g.run(`({
      held: ["SH","SS","USH","USS"].reduce((n,ch)=>n+members(ch).filter(m=>m.P).length,0)
        + Number(!!G.gov?.P) + Number(!!G.prs?.P),
      cash:G.cash, age:plAge(), q:G.n.q
    })`);
    assert.equal(state.q, start + i + 1, where + " did not advance exactly once");
    held = state.held;
    assert.ok(held <= 1, where + " holds " + held + " offices");
    assert.ok(Number.isFinite(state.cash) && state.cash >= 0, where + " cash " + state.cash);
    assert.ok(state.age > 0 && state.age < 95, where + " age " + state.age);
  }
  const saved = bot.g.run("saveText()");
  assert.ok(bot.g.run("loadText(__qaData)", saved), label + " reload failed");
  assert.ok(bot.g.run("saveText()") === saved, label + " save drift");
  bot.finish();
  assert.equal(bot.errors.length, 0, label + " " + JSON.stringify(bot.errors.slice(0, 2)));
  const won = bot.m.elections.filter(e=>e.won).length;
  wins += won;
  holding += held;
  console.log({label, held, won, elections:bot.m.elections.length, bytes:Buffer.byteLength(saved)});
}
assert.ok(wins >= 2, wins + " wins across five careers");
assert.ok(holding >= 2, holding + " of five still in office");
