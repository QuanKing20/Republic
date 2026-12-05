"use strict";
// A 200-quarter career with several office changes: every reload gives the identical game and the identical future (BL-040 / save reliability).
const test = require("node:test"), assert = require("node:assert/strict");
const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies"), { load } = require("./harness");

// Property order can differ after a reload (a field added later is re-read in file order); the content must not.
const canon = t => JSON.stringify(JSON.parse(t), (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);

test("200 quarters, state house -> U.S. House -> executive office -> out: reload equals live now and six quarters later at each checkpoint; the save stays bounded", { timeout: 280000 }, () => {
  const S = STRATEGIES.networker, bot = new Bot({ st: "TX", pt: "R", sd: 2, start: S.start, se: S.se || "comp" }, { label: "long" });
  const offs = [], marks = []; let maxMB = 0;
  for (let i = 0; i < 200 && !bot.dead; i++) {
    try { S.quarter(bot, i); } catch (e) { /* the bot's own failures are not under test */ }
    bot.tick();
    const o = bot.call("o", "G.off"); if (offs[offs.length - 1] !== o) offs.push(o);
    if (i === 100 || i === 199) {
      const T = bot.g.run("saveText()"); maxMB = Math.max(maxMB, T.length / 1e6);
      const g2 = load(); assert.equal(g2.run("loadText(" + JSON.stringify(T) + ")"), true);
      assert.equal(g2.run("saveText()"), T, "quarter " + (i + 1) + ": a reload is byte-identical");
      for (let k = 0; k < 6; k++) for (const g of [bot.g, g2]) g.run("G.inbox=[];tick(1)");
      const A = bot.g.run("saveText()"), B = g2.run("saveText()");
      assert.equal(canon(A) === canon(B), true, "quarter " + (i + 1) + ": the reloaded game and the live game stay identical for six more quarters");
      marks.push(i + 1); i += 6;
    }
  }
  assert.deepEqual(marks.length, 2, "both checkpoints were reached: " + marks);
  assert.ok(offs.length >= 6, "several office changes along the way: " + JSON.stringify(offs));
  assert.ok(offs.some(o => o === 4 || o === 5), "reached Congress (the seat copy case): " + JSON.stringify(offs));
  assert.ok(maxMB < 9, "the save of a 200-quarter career stays under 9 MB: " + maxMB.toFixed(2));
});
