"use strict";
// Long-career reliability tools (tools/qa/lab/longcareer.js): storage that fills, damaged saves, older saves. The quota, the damage and the older formats are
// CONTROLLED (labelled in the tool); the career itself is played through the game's own entry points.
const test = require("node:test"), assert = require("node:assert/strict"), LC = require("../tools/qa/lab/longcareer.js");
const C = { st: "OH", pt: "D", sd: 42 };

test("growth: the save grows with the career, every sampled save loads again, and the anatomy names where the bytes are", () => {
  const r = LC.growth(C, { q: 12, every: 6, strategy: "climber" });
  assert.equal(r.rows.length, 2); assert.equal(r.loadFailures, 0); assert.equal(r.errors, 0);
  assert.ok(r.rows[1].kb > r.rows[0].kb, `a longer career must not shrink its save: ${r.rows.map(x => x.kb)}`); assert.ok(r.rows[1].pool >= r.rows[0].pool, "retired people accumulate, they are never deleted");
  assert.ok(r.rows[0].top.length === 6 && r.rows[0].top[0][1] >= r.rows[0].top[5][1], "parts are listed largest first"); assert.match(LC.table(r), /save KB/);
});

test("storage that fills: the autosave fails, the player is told once, the stored save falls behind, a manual save says why", () => {
  const probe = LC.growth(C, { q: 4, every: 4 }), limit = Math.round(probe.rows[0].kb * 1024 * 1.12) + 40; // room for the first saves, not for the growth
  const r = LC.quota(C, { q: 24, limit, strategy: "climber" });
  assert.ok(r.firstFail > 1 && r.firstFail < 24, "the autosave must fail inside the run: " + r.firstFail); assert.equal(r.messages.length, 1, "the quarterly autosave warns once: " + JSON.stringify(r.messages)); assert.match(r.messages[0].text, /storage is full/);
  assert.ok(r.lastGoodQuarter < r.endQuarter - 5, `the stored save is behind: last good ${r.lastGoodQuarter} of ${r.endQuarter}`); assert.match(r.manualMessage, /storage is full/); assert.equal(r.exportWorks, true, "the file export still works");
  const roomy = LC.quota(C, { q: 6, limit: 50 * 1024 * 1024 }); assert.equal(roomy.firstFail, null, "with room the autosave never fails"); assert.equal(roomy.messages.length, 0);
});

test("damaged saves are refused and leave the running career unchanged; a missing version number is read as the oldest format", () => {
  const { b } = { b: LC.growth(C, { q: 6, every: 6 }).bot }, rows = LC.corrupt(b.g), by = Object.fromEntries(rows.map(r => [r.name, r]));
  for (const r of rows.filter(r => !/no version/.test(r.name))) { assert.equal(r.refused, true, r.name + " must be refused"); assert.equal(r.intact, true, r.name + " must leave the game intact"); assert.equal(r.thrown, "", r.name + " must not throw"); }
  assert.equal(by["no version number (read as the oldest format)"].refused, false, "characterisation of BL-046: a save without a version is migrated from version 1");
  assert.ok(by["no version number (read as the oldest format)"].poolAfter < by["no version number (read as the oldest format)"].poolBefore, "BL-046: MIGR[6] empties the retired-people pool of a current save");
});

test("older saves (current save with later fields removed) load, migrate and advance", () => {
  const rows = LC.migrations(LC.growth(C, { q: 6, every: 6 }).bot.g); assert.deepEqual(rows.map(r => r.from), [10, 9, 8, 7]);
  for (const r of rows) { assert.equal(r.loaded, true, `v${r.from} must load ${r.err}`); assert.equal(r.played, true, `v${r.from} must advance six quarters`); }
});

test("reload at a longer range: nothing stored or visible differs", () => {
  const r = LC.reload(LC.growth(C, { q: 12, every: 12 }).bot, 4); assert.equal(r.loaded, true); assert.equal(r.fields, 0, r.lines.join("\n")); assert.equal(r.visible, null);
});

test("committee probe (BL-042): counts real committee decisions, and watching them changes nothing", () => {
  const { Bot } = require("../tools/qa/play/bot.js"), { STRATEGIES } = require("../tools/qa/play/strategies.js"), P = require("../tools/qa/lab/committee-probe.js"), S = STRATEGIES.climber;
  const play = watch => { const b = new Bot({ st: "OH", pt: "D", sd: 1, start: S.start, se: S.se || "comp" }, { label: "cp" }); if (watch) b.g.run(P.INSTALL); for (let i = 0; i < 16; i++) { S.quarter(b, i); b.tick(); } return [b.g.run("JSON.stringify(G)"), b.g.run("R"), watch ? b.g.run("__cp.decisions") : 0]; };
  const a = play(false), w = play(true);
  assert.ok(w[2] > 20, "the probe saw committee decisions: " + w[2]); assert.equal(w[0], a[0], "saved game identical with the probe installed"); assert.equal(w[1], a[1], "random stream identical with the probe installed");
  assert.equal(P.probe([["OH", "D", 1]], 8).careers, 1);
});
