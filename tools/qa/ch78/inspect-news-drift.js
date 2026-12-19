"use strict";
const path = require("node:path");
const revRoot = process.argv[2], q = +(process.argv[3] || 42);
const { Bot } = require(path.join(revRoot, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(revRoot, "tools/qa/play/strategies.js"));
const job = { strategy: "strategist", st: "TX", pt: "D", sd: 7809 };
const S = STRATEGIES[job.strategy];
const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "f09" });
for (let i = 0; i < q && !bot.dead && !bot.crashed; i++) { S.quarter(bot, i); bot.tick(); }
const out = bot.call("news", `({q:G.n.q,news:(G.news||[]).map(n=>({q:n.q,h:n.h,b:n.b}))})`);
process.stdout.write(JSON.stringify(out) + "\n");
