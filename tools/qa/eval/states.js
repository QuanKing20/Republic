"use strict";
// Genuinely unseen Republic screen states. The development scenarios (tools/qa/visual/scenarios*.js and design-evidence) use the state OH/D seed 21 and a few
// fixed careers; these use other states, parties, seeds, ages, starts and quarters. `assertUnseen` refuses any overlap with the seeds found in those files.
const fs = require("node:fs");
const path = require("node:path");

const UNSEEN = [
  { id: "wa-r-517", cfg: { st: "WA", pt: "R", sd: 517, ix: -40, se: "comp", nm: "Marcus Hale", age: 41, bg: "lawyer", pri: ["eco", "def"], start: "office" }, quarters: 9 },
  { id: "ga-d-733", cfg: { st: "GA", pt: "D", sd: 733, ix: -40, se: "safe", nm: "Imani Brooks", age: 52, bg: "nurse", pri: ["hlt", "edu"], start: "office" }, quarters: 14 },
  { id: "mn-d-911", cfg: { st: "MN", pt: "D", sd: 911, ix: -40, se: "comp", nm: "Elena Voss", age: 29, bg: "teacher", pri: ["env", "edu"], start: "citizen" }, quarters: 6 },
  { id: "az-r-1303", cfg: { st: "AZ", pt: "R", sd: 1303, ix: -40, se: "up", nm: "Tomas Reyes", age: 47, bg: "farmer", pri: ["imm", "eco"], start: "office" }, quarters: 18 },
  { id: "pa-d-1777", cfg: { st: "PA", pt: "D", sd: 1777, ix: -40, se: "comp", nm: "Naomi Keller", age: 38, bg: "organizer", pri: ["hlt", "eco"], start: "organizer" }, quarters: 3 },
  { id: "tx-r-2101", cfg: { st: "TX", pt: "R", sd: 2101, ix: -40, se: "safe", nm: "Walter Dunn", age: 60, bg: "rancher", pri: ["def", "eco"], start: "office" }, quarters: 12 },
];
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];

/** Seeds that development scenarios already use, read from the checkout so the list cannot go stale. */
function developmentSeeds(root) {
  const seeds = new Set();
  const files = [path.join(root, "tools/qa/visual/scenarios.js"), path.join(root, "tools/qa/visual/scenarios-career.js"), path.join(root, "tools/qa/visual/design-evidence.js"), path.join(root, "tools/qa/visual/fixtures/design-holdout.js")];
  for (const f of files) if (fs.existsSync(f)) for (const m of fs.readFileSync(f, "utf8").matchAll(/\bsd:\s*(\d+)/g)) seeds.add(+m[1]);
  return seeds;
}
function assertUnseen(root, states = UNSEEN) {
  const dev = developmentSeeds(root), clash = states.filter(s => dev.has(s.cfg.sd));
  if (clash.length) throw Error("States reuse development seeds: " + clash.map(s => s.id).join(", "));
  if (new Set(states.map(s => s.cfg.sd)).size !== states.length) throw Error("Unseen states must have distinct seeds");
  return { developmentSeeds: [...dev].sort((a, b) => a - b), states: states.length };
}
/** Boot the packaged game and bring it to one state. Same entry points the real scenarios use. */
async function boot(page, root, state) {
  await page.goto("file://" + path.join(root, "dist/Republic/index.html"));
  await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 15000 });
  await page.evaluate(({ cfg, quarters }) => { newGame(cfg); G.intro = 0; for (let i = 0; i < quarters; i++) tick(1); G.en = null; PRO = null; HLP = 0; MNU = 0; }, { cfg: state.cfg, quarters: state.quarters });
}
const show = (page, name) => page.evaluate(n => { G.inbox = []; G.en = null; tab = n; render(); }, name);
module.exports = { UNSEEN, TABS, developmentSeeds, assertUnseen, boot, show };
