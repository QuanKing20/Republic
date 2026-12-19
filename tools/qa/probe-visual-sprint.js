#!/usr/bin/env node
"use strict";
// Sprint runner: the career-phase scenarios (governor, Congress, President, defeat, long content, overlays) measured at
// the three desktop review resolutions and at 125 % / 150 % text. It reuses Claude 2's engine and thresholds unchanged:
// this file only chooses what to look at and which viewports, so findings stay comparable with the 84-view baseline.
//   node tools/qa/probe-visual-sprint.js [--scenarios=a,b] [--out=qa-report/sprint]
const C = require("./visual/scenarios-career");
const only = process.argv.find(a => a.startsWith("--scenarios="));
const ids = C.MORE.map(s => s.id);
const pick = ids.slice();
if (!only) process.argv.push("--scenarios=" + pick.join(","));
if (!process.argv.some(a => a.startsWith("--views="))) process.argv.push("--views=desktop");
if (!process.argv.some(a => a.startsWith("--out="))) process.argv.push("--out=qa-report/sprint");
process.argv.push("--game");
require("./visual-audit");
