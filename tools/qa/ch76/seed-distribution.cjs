"use strict";
// Multi-seed idle-world distribution check for CH76. Run from any checkout:
//   node tools/qa/ch76/seed-distribution.cjs <repo-root> [seeds] [quarters]
// Loads that checkout's own tests/harness.js, plays idle worlds with the same inbox/seen handling
// as tests/productivity-ceiling.test.js, and prints JSON with per-seed final metrics and first error.
const path = require("path");
const root = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", ".."));
const { newGame } = require(path.join(root, "tests", "harness.js"));
const seeds = (process.argv[3] || "55,56,57,58,601,624,647,670").split(",").map(Number);
const Q = +(process.argv[4] || 120);
const rows = [];
for (const sd of seeds) {
  const started = Date.now(), errors = [];
  let g;
  try { g = newGame("OH", "D", sd); g.run("render=function(){}"); }
  catch (e) { rows.push({ seed: sd, error: "newGame: " + (e && e.message || e) }); continue; }
  for (let q = 1; q <= Q; q++) {
    try { g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1"); }
    catch (e) { errors.push("q" + q + ": " + (e && e.message || e)); break; }
  }
  let m = {};
  try {
    m = g.run(`({
      prod: G.S.OH.ec.prod, consR: G.S.OH.ec.consR, u: G.n.u, inf: G.n.inf,
      dpt: G.F.dpt, res: G.S.OH.res, cash: G.me.cash || 0,
      q: G.n.q, bills: (G.bills || []).length, laws: (G.laws || []).length,
      held: ["SH","SS","USH","USS"].filter(ch => members(ch).some(x => x.P)).length + (G.gov && G.gov.P ? 1 : 0) + (G.prs && G.prs.P ? 1 : 0),
      pop: G.S.OH.pop, gdp: G.S.OH.ec.gdp
    })`);
  } catch (e) { errors.push("snapshot: " + (e && e.message || e)); }
  rows.push({ seed: sd, quarters: Q, ms: Date.now() - started, errors, ...m,
    finite: Object.values(m).every(v => typeof v !== "number" || Number.isFinite(v)) });
}
console.log(JSON.stringify({ root, quarters: Q, seeds, rows }, null, 2));
