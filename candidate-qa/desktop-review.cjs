"use strict";
// Run from a clean checkout with Playwright and Chromium installed.
// Each suite launches the committed package or loads its simulation scripts.
// Keep serial execution for shared ports and repeatable roster measurements.
const {spawnSync} = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const browser = process.env.REPUBLIC_BROWSER || process.env.CHROMIUM_EXECUTABLE;
const env = browser ? {...process.env, REPUBLIC_BROWSER:browser, CHROMIUM_EXECUTABLE:browser} : process.env;
const checks = [
  ["ch156-runtime-http"],
  ["ch154a-packaged-graphics", "--strict-profile", "--no-shots"],
  ["ch160a-desktop-polish", "--strict-profile", "--no-shots"], ["desktop-platform-limit"], ["desktop-state-focus"],
  ["desktop-project-stories"], ["desktop-roster-navigation"], ["desktop-chamber-roster"], ["desktop-vote-visibility"],
  ["desktop-election-road"], ["desktop-career-paths"], ["desktop-civic-desks"], ["desktop-campaign-tiles"], ["desktop-energy-display"], ["desktop-funding"], ["desktop-poll-accuracy"], ["desktop-poll-sections"], ["desktop-holdout"],
  ["ch151-interrupted-saves"], ["ch151-save-upgrades"],
  ["ch151-two-tab-slots"], ["ch151-backup-transfer"],
  ["ch153-ch79-incremental"], ["ch153-people-search-performance"],
  ["ch154b-roster-fill-regression"]
];
const failures = [];
for (const [name,...args] of checks) {
  console.log("Running", name);
  const result = spawnSync(process.execPath, [path.join(__dirname,name+".cjs"),...args],
    {cwd:root, env, stdio:"inherit"});
  if (result.error) throw result.error;
  if (result.status !== 0) {
    failures.push(name);
    if (result.signal || name === "ch156-runtime-http") break;
  }
}
if (failures.length) {
  console.error("Desktop review failed", failures);
  process.exitCode = 1;
} else console.log("Desktop review passed", checks.length, "suites");
