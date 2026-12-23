"use strict";
// The exact case inventory of one QA depth. `qa.js` and the CI schedule tests both read this module, so the
// 133-case full simulation cannot drift from the profile and scheduler that describe it.
const { STRATEGIES } = require("../play/strategies");

const MATRIX = [["OH", "D"], ["TX", "R"], ["NE", "D"], ["CA", "R"], ["VT", "D"], ["FL", "R"], ["NH", "R"], ["WA", "D"], ["KY", "R"], ["NY", "D"]];

function plan(mode, o = {}) {
  const sd0 = +o["seed-base"] || 101, Q = +o.quarters, S = o.strategies ? String(o.strategies).split(",") : null, jobs = [];
  const add = (strategy, [st, pt], sd, quarters, extra) => jobs.push({ type: "play", spec: { strategy, st, pt, sd, quarters, every: 4, heavyEvery: extra && extra.heavyEvery || 12, ...(extra || {}) } });
  if (mode === "quick") {
    const q = Q || 12; for (const s of S || ["legislator", "climber", "grassroots", "chaos", "governor", "president", "congress", "comeback", "statesman"]) add(s, MATRIX[jobs.length % 2 ? 1 : 0], sd0 + jobs.length, q, { heavyEvery: 12 });
    jobs.push({ type: "determinism", spec: { strategy: "legislator", st: "OH", pt: "D", sd: 3, quarters: 10 } }, { type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } });
  } else if (mode === "full") {
    const q = Q || 40, n = +o.seeds || 6; for (const s of S || Object.keys(STRATEGIES)) for (let i = 0, nn = s === "planner" ? Math.min(n, 2) : n; i < nn; i++) add(s, MATRIX[i % MATRIX.length], sd0 + i * 13 + s.length, q, { heavyEvery: 20 });
    for (let i = 0; i < 3; i++) jobs.push({ type: "determinism", spec: { strategy: ["legislator", "grassroots", "chaos"][i], st: ["OH", "TX", "NE"][i], pt: i % 2 ? "R" : "D", sd: 3 + i, quarters: 14 } });
    jobs.push({ type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } }, { type: "migrations", spec: { st: "TX", pt: "R", sd: 9 } });
  } else if (mode === "long") {
    const q = Q || 160, n = +o.seeds || 8; for (const s of S || Object.keys(STRATEGIES)) for (let i = 0, nn = s === "planner" ? Math.min(n, 3) : n; i < nn; i++) add(s, MATRIX[i % MATRIX.length], sd0 + i * 17 + s.length, q, { heavyEvery: 40, every: 8 });
    for (let i = 0; i < 4; i++) add("idle", MATRIX[i], 900 + i, 200, { heavyEvery: 50, every: 8 });
    for (let i = 0; i < 4; i++) jobs.push({ type: "determinism", spec: { strategy: ["legislator", "grassroots", "chaos", "climber"][i], st: MATRIX[i][0], pt: MATRIX[i][1], sd: 30 + i, quarters: 30 } });
    jobs.push({ type: "migrations", spec: { st: "OH", pt: "D", sd: 4 } });
  }
  return jobs;
}

module.exports = { MATRIX, plan };
