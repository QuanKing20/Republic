#!/usr/bin/env node
"use strict";
// Workspace sweep: runs Claude 2's deterministic audit engine (tools/qa/visual-audit.js) over the ten workspaces its
// eleven scenarios do not cover, instead of building a second framework. The scenarios are registered on the engine's
// own list before the tool is required, so every measurement, thresholds, evidence crop and findings schema stay one.
//   node tools/qa/probe-visual-sweep.js [--views=initial] [--out=qa-report/visual-tabs] [--json]
// Scenarios use the same pinned boot (newGame, OH, D, seed 21) and the game's own public tab switch: no state is invented.
const S = require("./visual/scenarios");
const MISSING = [
  ["Draft", "the drafting desk of a state legislator"],
  ["Laws", "enacted laws and their outcomes"],
  ["Executive", "the executive workspace"],
  ["Courts", "the courts workspace"],
  ["Justice", "the criminal justice workspace"],
  ["State", "the Nation workspace and state atlas"],
  ["Economy", "the economy workspace"],
  ["Energy", "the energy workspace"],
  ["News", "the press workspace"],
  ["History", "the history workspace"],
];
const open = function (name) { G.inbox = []; tab = name; render(); };
for (const [name, note] of MISSING) {
  const id = "tab-" + name.toLowerCase();
  if (!S.SCENARIOS.some(s => s.id === id)) S.SCENARIOS.push({ id, boot: S.BOOT, setup: open, arg: name, note });
}
// Default to the ten new workspaces so the run stays bounded; an explicit --scenarios still wins.
if (!process.argv.some(a => a.startsWith("--scenarios="))) process.argv.push("--scenarios=" + MISSING.map(([n]) => "tab-" + n.toLowerCase()).join(","));
require("./visual-audit");
