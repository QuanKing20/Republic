// Determinism check for performance work (BL-034): play one seeded career and print an md5 of the saved game
// at fixed quarters. Optimization changes must leave every hash identical. Reuses the Node harness only, so it
// measures nothing and writes nothing into the repository.
//   node tools/perf-hash.js [quarters=200] [state=OH] [party=D] [seed=42] [from=save.json]
// Note: hashes cover G and R exactly as a save stores them (not the autosave pack). With [from], the save is loaded
// first and the same number of quarters is played from that snapshot, so an optimization is checked from a mid-career
// state as well as from a new game.
// The run fails (exit 1) when a quarter could not be played, an inbox action or tick threw, a checkpoint is missing or
// the requested final quarter was never compared. Exit 2 means the starting snapshot itself could not be loaded.
const crypto = require("crypto"), fs = require("fs");
const { newGame } = require("../tests/harness");
const { expectedQuarters, runGate, hashText } = require("./hash-gate");

const Q = +process.argv[2] || 200, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42, FROM = process.argv[6];

function fail(code, o) {
  console.log(JSON.stringify(o, null, 1));
  process.exitCode = code;
}

const g = newGame(ST, PT, SD);
g.run("render=function(){}");
let base = 0, snapshot = null;
if (FROM) {
  const text = fs.readFileSync(FROM, "utf8");
  let ok = false;
  try { ok = !!g.run(`loadText(${JSON.stringify(text)})`); } catch (e) { ok = false; }
  if (!ok) return fail(2, { ok: false, cfg: { Q, ST, PT, SD, from: true }, problems: ["the snapshot could not be loaded"], rows: [] });
  g.run("render=function(){}");
  base = g.run("G.n.q");
  const loaded = g.run("saveText()");
  snapshot = { q: base, md5: hashText(loaded), chars: loaded.length, note: "snapshot" };
}

const res = runGate({ g, base, quarters: Q });
const out = {
  ok: res.ok,
  cfg: { Q, ST, PT, SD, from: FROM ? true : false },
  expected: expectedQuarters(base, Q),
  snapshot,
  rows: res.rows,
  actionErrors: res.actionErrors,
  tickError: res.tickError,
  problems: res.problems,
};
console.log(JSON.stringify(out, null, 1));
if (!res.ok) {
  for (const p of res.problems) console.error("FAIL: " + p);
  process.exitCode = 1;
}
