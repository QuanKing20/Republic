"use strict";
// Run one reproducible career: strategy x state x party x seed for N quarters, sweeping the diagnostic checks on a schedule.
const { Bot } = require("./bot");
const { STRATEGIES } = require("./strategies");
const D = require("../diag");

function careerLabel({ strategy, st, pt, sd }) {
  return `${strategy}/${st}/${pt}/${sd}`;
}

/** spec: {strategy, st, pt, sd, quarters, every, heavyEvery, only, skip}  -> {spec, findings[], metrics, errors, ms} */
function playthrough(spec) {
  const t0 = Date.now(), S = STRATEGIES[spec.strategy]; if (!S) throw new Error("unknown strategy " + spec.strategy);
  const label = careerLabel(spec);
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || spec.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label, controlled: S.controlled });
  const col = bot.col, every = spec.every || 4, heavyEvery = spec.heavyEvery || 12, Q = spec.quarters || 24;
  const sweep = (q, light) => col.add(D.sweep(bot.g, { cfg: bot.repro({ strategy: spec.strategy }), q, label, only: spec.only, skip: spec.skip, light }));
  if (!bot.dead) {
    if (S.setup) S.setup(bot);
    sweep(0, false);
    for (let i = 0; i < Q && !bot.dead; i++) {
      try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + spec.strategy, e); }
      bot.tick();
      if (bot.crashed || bot.errors.length > 25) break;
      if ((i + 1) % every === 0) sweep(bot.q, (i + 1) % heavyEvery !== 0);
    }
    if (!bot.crashed) sweep(bot.q, false);
    bot.finish();
  }
  return { spec, label, controlled: S.controlled, findings: col.list(), metrics: bot.m, ms: Date.now() - t0 };
}
module.exports = { playthrough, careerLabel, STRATEGIES };
