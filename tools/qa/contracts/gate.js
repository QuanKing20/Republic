"use strict";
// Quality gate for the interaction contracts (issue #53). Pure functions: they read the ledger the Playwright run wrote (out/ledger.json) and, when asked, the mutation proof
// (out/mutation/mutation.json) and decide whether the gate passes. Nothing is skipped silently: a missing report, a missing browser, a missing asset, a red mandatory contract,
// a blocked or untested mandatory contract, a surviving injected defect or a visual contract with no reviewed baseline each add a named reason and fail the gate.
//   node tools/qa/contracts/gate.js [--ledger FILE] [--mutation FILE] [--require-mutation] [--allow-red CR-1,CR-2] [--require-visual]
// --allow-red is the only way to accept a red contract; it is printed in the verdict, so an accepted failure is always visible and never a quiet pass.
const fs = require("fs"), path = require("path");

const MANDATORY_FEATURES = null; // every contract is mandatory unless it is listed in `optional` below
const OPTIONAL = new Set(); // ids that may be blocked without failing the gate (none today: a blocked contract must say why, and the gate still reports it)

function evaluate(ledger, o = {}) {
  const why = [], notes = [], allow = new Set(o.allowRed || []), mutation = o.mutation, need = o.requireMutation, visual = o.requireVisual;
  if (!ledger) return { pass: false, reasons: ["No contract ledger was written: the browser run did not complete (is Playwright and its browser installed? is the game reachable?)."], notes, counts: {} };
  if (ledger.runStatus && ledger.runStatus === "interrupted") why.push("The contract run was interrupted before every contract ran.");
  const rows = ledger.rows || [];
  if (!rows.length || !ledger.total) why.push("The ledger holds no contracts: nothing was verified.");
  const by = s => rows.filter(r => r.status === s);
  const failed = by("failed"), blocked = by("blocked"), unrun = rows.filter(r => !["verified", "failed", "blocked"].includes(r.status));
  for (const r of failed) { if (allow.has(r.id)) notes.push(`${r.id} is red and ACCEPTED by --allow-red (${r.feature}: ${r.expectation})`); else why.push(`${r.id} failed (${r.feature}: ${r.expectation})`); }
  for (const r of blocked) if (!OPTIONAL.has(r.id)) why.push(`${r.id} is blocked and therefore not verified (${r.feature}: ${r.blocked || "no reason recorded"})`);
  for (const r of unrun) why.push(`${r.id} did not run (status ${r.status})`);
  for (const r of rows.filter(r => r.status === "verified" && r.axis !== "visual" && !(r.executed && r.executed.length))) why.push(`${r.id} passed without recording a single control it executed (a green line that clicked nothing)`);
  if (ledger.mutant) why.push(`The ledger is from a mutated game (${ledger.mutant}); it cannot gate the real game.`);
  const vis = rows.filter(r => r.axis === "visual");
  if (visual && !vis.length) why.push("No visual contracts ran, so no screenshot was compared with a reviewed baseline.");
  for (const r of vis.filter(r => r.status === "failed" && /snapshot|baseline|not exist|doesn't exist|writing actual/i.test(r.error || ""))) why.push(`${r.id} has no reviewed baseline or does not match it; a person must review and update it explicitly`);
  const bs = o.baselines; // {unapproved, changed, stale} from lib/baselines.js
  if (visual && bs) { for (const f of bs.unapproved || []) why.push(`Visual baseline ${f} has not been approved by a person`); for (const f of bs.changed || []) why.push(`Visual baseline ${f} changed after it was approved; a person must look at it and approve it again`); for (const f of bs.stale || []) why.push(`Approved baseline ${f} no longer exists`); }
  if (need && !mutation) why.push("The mutation proof is required but no mutation report exists: the contracts were not shown to detect injected defects.");
  if (mutation) {
    const bad = (mutation.results || []).filter(x => x.status !== "KILLED");
    for (const x of bad) why.push(`Injected defect ${x.id} is ${x.status}${x.detail ? " (" + String(x.detail).split("\n")[0].slice(0, 120) + ")" : ""}: ${x.status === "SURVIVED" ? "no contract noticed it" : "the proof could not apply it"}`);
    if (!(mutation.results || []).length) why.push("The mutation report lists no injected defects.");
    notes.push(`Injected defects detected: ${(mutation.results || []).filter(x => x.status === "KILLED").length} of ${(mutation.results || []).length}`);
  }
  return { pass: !why.length, reasons: why, notes, counts: { total: rows.length, verified: by("verified").length, failed: failed.length, blocked: blocked.length, unrun: unrun.length, acceptedRed: failed.filter(r => allow.has(r.id)).length } };
}

function load(f) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return null; } }
function format(v) {
  const L = [`CONTRACT GATE: ${v.pass ? "PASS" : "FAIL"}`];
  if (v.counts && v.counts.total !== undefined) L.push(`  contracts ${v.counts.total}: ${v.counts.verified} verified, ${v.counts.failed} failed (${v.counts.acceptedRed} accepted), ${v.counts.blocked} blocked, ${v.counts.unrun} did not run`);
  for (const r of v.reasons) L.push("  x " + r); for (const n of v.notes) L.push("  - " + n); return L.join("\n");
}
module.exports = { evaluate, format, load, MANDATORY_FEATURES };

if (require.main === module) {
  const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, has = k => a.includes(k);
  const out = path.join(__dirname, "out"), ledger = load(arg("--ledger", path.join(out, "ledger.json"))), mutation = load(arg("--mutation", path.join(out, "mutation", "mutation.json")));
  const v = evaluate(ledger, { baselines: has("--require-visual") ? require("./lib/baselines").status() : null, mutation, requireMutation: has("--require-mutation"), requireVisual: has("--require-visual"), allowRed: (arg("--allow-red", "") || "").split(",").filter(Boolean) });
  console.log(format(v)); process.exit(v.pass ? 0 : 1);
}
