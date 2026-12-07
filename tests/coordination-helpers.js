"use strict";
// Shared fixtures for the coordination tests. Time is always explicit: the registry never reads the clock.
const { Registry } = require("../tools/coordination/registry");
const H = 3600e3, T0 = Date.parse("2026-12-07T00:00:00Z"), at = (h = 0) => new Date(T0 + h * H).toISOString();
const SHA = c => c.repeat(40), A = SHA("a"), B = SHA("b");
const DEVS = { "dev-a": { role: "developer" }, "dev-b": { role: "developer" }, "dev-c": { role: "reviewer", reviewer: true }, "dev-d": { role: "reviewer", reviewer: true }, boss: { role: "integrator", integrator: true, reviewer: true } };
const rec = (id, o = {}) => ({ id, title: "Task " + id, kind: "feature", priority: "P1", status: "queued", owner: null, deps: [], files: [], systems: [], acceptance: ["works"], evidence: [], reviews: [], blockers: [], lease: null, revision: null, branch: null, lastVerified: null, releaseBlocker: false, security: false, consolidated: false, ...o });
const AUTH = { kind: "remote", store: "test" };
const make = (...tasks) => { const r = Registry.empty(JSON.parse(JSON.stringify(DEVS)), { authority: AUTH }); for (const t of tasks) r.addTask(typeof t === "string" ? rec(t) : t, "dev-a", at(0)); return r; };
const ready = (r, id, h = 0) => { r.transition(id, "ready", "dev-a", at(h)); return r; };
/** drive a task to testing with passing tests at revision rev */
function toTesting(r, id, dev = "dev-a", rev = A, h = 1) {
  if (r.task(id).status === "queued") r.transition(id, "ready", dev, at(h));
  r.claim(id, dev, at(h)); r.transition(id, "active", dev, at(h)); r.setRevision(id, rev, dev, at(h));
  r.addEvidence(id, { kind: "tests", result: "pass", revision: rev, runId: "r1" }, "github", at(h)); r.complete(id, dev, at(h)); return r;
}
const throwsCode = (fn, code) => { try { fn(); } catch (e) { if (e.code === code) return true; throw new Error(`expected ${code}, got ${e.code || e.message}`); } throw new Error(`expected ${code}, nothing was thrown`); };
/** Text read from a checkout may have CRLF line endings (Windows, zip downloads). */
const lf = s => String(s).replace(/\r\n/g, "\n");
module.exports = { lf, Registry, rec, make, ready, toTesting, throwsCode, at, H, A, B, SHA, DEVS };
