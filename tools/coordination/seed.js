#!/usr/bin/env node
"use strict";
// Builds registry.json deterministically from facts recorded in #63/#65 as of 2026-12-07. It enters work as `ready` or `queued` unless Claude 1 itself holds it:
// nobody else's lease is invented. Owners confirm by claiming. Run: node tools/coordination/seed.js [--write]
const fs = require("node:fs"), path = require("node:path"), { Registry } = require("./registry");
const T0 = "2026-12-07T12:00:00Z", DEV = "claude1";
const STAGING = "c33e0d6df75e42de31e364107b0833b87c5bce85", SIM = "8e8dcf3d02c6c4410e81eb67e33a1bc2a9c35c4c";
function build() {
  const r = Registry.empty({ chatgpt: { role: "integrator", integrator: true, reviewer: true }, claude1: { role: "simulation and gameplay systems", wip: 3 }, claude2: { role: "independent acceptance and security", reviewer: true }, freebuff: { role: "elections, presentation and art", reviewer: true } });
  const base = { owner: null, deps: [], files: [], systems: [], acceptance: [], evidence: [], reviews: [], blockers: [], lease: null, revision: null, branch: null, lastVerified: null, releaseBlocker: false, security: false, consolidated: false };
  const add = (t, to = "ready") => { r.addTask({ ...base, status: "queued", ...t }, DEV, T0); if (to !== "queued") r.transition(t.id, to, DEV, T0, { verified: false }); };
  add({ id: "INT-145", title: "Consolidate the integrated alpha candidate (#145) and establish the accepted baseline", kind: "integration", priority: "P0", releaseBlocker: true, branch: "chatgpt/staging-reconcile-dec7", revision: STAGING, files: ["src/", "tests/", "docs/"], systems: ["integration"], acceptance: ["Hosted full regression green on the exact merge candidate", "Independent acceptance by Claude 2", "Existing saves load; approved artwork unchanged"] });
  add({ id: "SIM-112", title: "Simulation lane: political intelligence, leadership and grudge memory (#112)", kind: "feature", priority: "P1", branch: "claude/eloquent-lamport-yytbiv", revision: SIM, files: ["src/mind.js", "src/office.js", "src/world.js", "src/congress.js", "tests/npc-politics.test.js"], systems: ["npc-politics"], deps: [], acceptance: ["Reconciled with #145 without regression", "Deterministic and byte-identical after save/load", "Independent review at the exact head"] });
  add({ id: "ELEC-REC", title: "Port the completed-election record (Freebuff bc79feb) onto the consolidated candidate", kind: "integration", priority: "P1", files: ["src/sim.js", "src/hq.js", "tests/"], systems: ["elections"], acceptance: ["Election night history survives save/load", "Targeted election tests pass on the exact revision"] });
  add({ id: "WIN-ACC", title: "Windows acceptance run of the consolidated candidate", kind: "qa", priority: "P1", releaseBlocker: true, deps: ["INT-145"], systems: ["windows"], acceptance: ["windows-compatibility workflow green at the accepted revision"] }, "queued");
  add({ id: "FISC-REP", title: "Repair fiscal demand and interest ratchet on matched seeds (economy-audit finding 7)", kind: "fix", priority: "P2", deps: ["INT-145"], files: ["src/fiscal.js", "src/macro.js", "src/econ.js"], systems: ["economy"], acceptance: ["Unemployment drift removed on seeds 55-58 over 50 years", "Debt stays below 260% of GDP", "tools/soak.js unchanged or better"] }, "queued");
  add({ id: "COMM-CON", title: "Committee, hearing and lobbying consequences", kind: "feature", priority: "P2", deps: ["INT-145"], files: ["src/congress.js", "src/office.js", "src/screens.js"], systems: ["legislature"], acceptance: ["Hearings change bill outcomes through V() terms", "Regression tests fail without the change"] }, "queued");
  add({ id: "COORD-001", title: "Coordination registry prototype (this system)", kind: "infra", priority: "P2", files: ["tools/coordination/", "tests/coordination-*.test.js", "docs/COORDINATION-REGISTRY.md"], systems: ["coordination"], branch: "claude/coordination-registry", acceptance: ["Deterministic tests for every required failure mode", "Measured benchmarks, predictions marked as predictions", "Opt-in hook template only; nothing installed"] });
  r.claim("COORD-001", DEV, T0, { leaseMs: 7 * 24 * 3600e3 }); r.transition("COORD-001", "active", DEV, T0);
  r.claim("SIM-112", DEV, T0, { leaseMs: 7 * 24 * 3600e3 }); r.transition("SIM-112", "active", DEV, T0);
  return r;
}
if (require.main === module) { const r = build(); if (process.argv.includes("--write")) { fs.writeFileSync(path.join(__dirname, "registry.json"), r.text()); console.log("wrote registry.json rev " + r.rev); } else process.stdout.write(r.text()); }
module.exports = { build, T0 };
