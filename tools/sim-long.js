"use strict";
// One long natural career with periodic invariant sweeps and a save/reload checkpoint. Nothing here grants advancement: it plays a QA strategy through the game's
// own entry points (the same ones the buttons call), sweeps the diagnostic invariants every 8 quarters, and at the end saves, loads and compares the next 8 quarters
// of the original and the reloaded game (tools/qa/lab/reload.js).
//   node tools/sim-long.js <strategy> <state> <party> <seed> [quarters=120]      -> one JSON line
const { Bot } = require("./qa/play/bot.js"), { STRATEGIES } = require("./qa/play/strategies.js"), D = require("./qa/diag"), RL = require("./qa/lab/reload.js");
const [strategy, st, pt, sdArg, qArg] = process.argv.slice(2), sd = +sdArg, Q = +qArg || 120;
const S = STRATEGIES[strategy]; if (!S || !st || !pt || !sd) { console.error("usage: node tools/sim-long.js <strategy> <state> <party> <seed> [quarters]"); process.exit(2); }
const t0 = Date.now(), bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "long", controlled: S.controlled }); if (S.setup) S.setup(bot);
const findings = new Map(); let sweeps = 0;
for (let i = 0; i < Q && !bot.crashed; i++) {
  try { S.quarter(bot, i); } catch (e) { bot.exception && bot.exception("strategy", e); }
  bot.tick();
  if (i % 8 === 7 && !bot.crashed) { sweeps++; for (const f of D.sweep(bot.g, { cfg: { test: 1 }, q: bot.q })) { const k = f.check + ": " + String(f.actual).slice(0, 110); if (!findings.has(k)) findings.set(k, bot.q); } }
}
const offices = bot.m.office.map(x => x.name), highest = bot.g.run("(G.me.hi||0)"), res = { career: `${strategy} ${st} ${pt} seed ${sd}`, quarters: bot.q, crashed: !!bot.crashed, errors: (bot.errors || []).length, sweeps,
  offices: offices.filter((x, i) => x !== offices[i - 1]).join(">"), highest, findings: [...findings].map(([k, q]) => `q${q} ${k}`) };
if (!bot.crashed) { const r = RL.compare(bot, 8); res.reload = { loaded: r.loaded, atLoadDiffs: r.atLoad.paths, visible: r.visible ? { after: r.visible.after, fields: r.visible.fields } : null, stateDiverges: !!r.state }; }
res.seconds = Math.round((Date.now() - t0) / 1000);
console.log(JSON.stringify(res));
