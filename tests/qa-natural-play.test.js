"use strict";
// Ordinary gameplay is separated from controlled scenarios: a strategy that is not marked `controlled` and the shared bot may only act through the game's own
// functions. They must never edit action slots, money, office, staff or the schedule, which would let a "natural" career do what a player cannot.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { STRATEGIES } = require("../tools/qa/play/strategies");
const EDIT = /\bG\.(cap|cash|bud|stf|off|run|prs|gov|fl)\s*(=(?!=)|\+=|-=)|\bG\.me\.(P|cit|held|app)\s*=(?!=)|\bsetExec\s*\(|\bseatPlayer\s*\(|\bslotMax\(\)\s*;?\s*$|\bG\.me\.age0\s*=|\bG\.n\.q\s*(\+=|=(?!=))/;
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
test("natural strategies never edit slots, money, office or staff", () => {
  const natural = Object.entries(STRATEGIES).filter(([, s]) => !s.controlled);
  assert.ok(natural.length >= 10, "the natural strategy list is not empty: " + natural.length);
  for (const [id, s] of natural) for (const [fn, f] of Object.entries(s)) if (typeof f === "function") assert.ok(!EDIT.test(strip(f.toString())), `${id}.${fn} edits game state a player cannot edit: ${(EDIT.exec(strip(f.toString())) || [""])[0]}`);
});
test("controlled strategies are the only ones that promote the player, and each says so", () => {
  const promoting = Object.entries(STRATEGIES).filter(([, s]) => typeof s.setup === "function" && EDIT.test(strip(s.setup.toString())));
  assert.ok(promoting.length >= 3, "the controlled scenarios exist");
  for (const [id, s] of promoting) assert.equal(s.controlled, true, `${id} edits the game in setup() but is not marked controlled`);
});
test("the shared bot grants no slots, money or office to any strategy", () => {
  const src = strip(fs.readFileSync(path.join(__dirname, "..", "tools", "qa", "play", "bot.js"), "utf8")), hit = EDIT.exec(src);
  assert.equal(hit, null, "bot.js edits game state: " + (hit && hit[0]) + " (the old free action slot in file() inflated every bill-filing strategy)");
});
