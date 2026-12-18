"use strict";
// QA-only preload for assessing the unchanged frozen tests under explicit candidate C.
// Does not edit tests or production, and does not enable candidate in default runs.
const harness = require("../../tests/harness.js");
const originalLoad = harness.load;
const ROUTE = { ruleset: "portable", version: "ch49-deterministic-candidate-1" };
let currentSeed = 42;
function wrappedLoad(skip) {
  const g = originalLoad(skip);
  g.run("RepublicRouting.enable(__qaData)", { ...ROUTE, seed: currentSeed });
  return g;
}
harness.load = wrappedLoad;
harness.newGame = function newGame(st = "OH", pt = "D", seed = 42, skip) {
  currentSeed = seed;
  const g = wrappedLoad(skip);
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(seed);
  g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run("newGame()");
  return g;
};
const botMod = require("../../tools/qa/play/bot.js");
const OriginalBot = botMod.Bot;
class CandidateBot extends OriginalBot {
  constructor(cfg, opts) {
    currentSeed = cfg && cfg.sd ? cfg.sd : 42;
    super(cfg, opts);
  }
}
botMod.Bot = CandidateBot;
