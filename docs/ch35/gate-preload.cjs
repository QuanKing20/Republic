"use strict";
// QA-only preload for assessing the unchanged frozen career gate under the
// experimental CH23+CH32 portable adapter. Does not edit tests or production.
const harness = require("../../tests/harness.js");
const ch23 = require("../../tools/qa/ch23/adapter.cjs");
const ch32 = require("../../tools/qa/ch32/adapter.cjs");
const originalLoad = harness.load;
let currentSeed = 1;
function wrappedLoad(skip) {
  return ch23.create("portable", currentSeed, () => ch32.loadVM(() => originalLoad(skip)));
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
class ExperimentalBot extends OriginalBot {
  constructor(cfg, opts) {
    currentSeed = cfg && cfg.sd;
    super(cfg, opts);
  }
}
botMod.Bot = ExperimentalBot;
