"use strict";
// QA-only preload for unchanged frozen tests under an isolated CH60 candidate arm.
// Never edits tests or production; candidate is explicitly enabled with the test job seed.
// Usage: NODE_OPTIONS="--require <path>/docs/ch60/gate-preload.cjs" CH60_ARM=ct node --test tests/career-holdout.test.js
const path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const arm = process.env.CH60_ARM || "ct";
const { ARMS } = require(path.join(ROOT, "docs/ch60/build.cjs"));
if (!ARMS[arm]) throw Error("Unknown CH60_ARM " + arm);
const { loadCandidate } = require(path.join(ROOT, "docs/ch60/lib/harness.cjs"));
const harness = require(path.join(ROOT, "tests/harness.js"));
let currentSeed = 42;
const ROUTE = { ruleset: "portable", version: ARMS[arm].version };
function wrappedLoad(skip) {
  const g = loadCandidate(arm, skip);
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
const botMod = require(path.join(ROOT, "tools/qa/play/bot.js"));
const OriginalBot = botMod.Bot;
class CandidateBot extends OriginalBot {
  constructor(cfg, opts) {
    currentSeed = cfg && cfg.sd ? cfg.sd : 42;
    super(cfg, opts);
  }
}
botMod.Bot = CandidateBot;
