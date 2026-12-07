"use strict";
// Task registry schema: states, legal transitions and record validation. Pure; no I/O, no clocks. See docs/COORDINATION-REGISTRY.md.
const STATES = ["queued", "ready", "claimed", "active", "blocked", "testing", "review-ready", "integration-ready", "accepted"];
// from -> allowed targets. "blocked" can return to the states work resumes in; "accepted" is terminal.
const TRANSITIONS = {
  queued: ["ready", "blocked"],
  ready: ["claimed", "queued", "blocked"],
  claimed: ["active", "ready", "blocked"],
  active: ["testing", "ready", "blocked"],
  blocked: ["queued", "ready", "claimed", "active", "testing"],
  testing: ["review-ready", "active", "blocked"],
  "review-ready": ["integration-ready", "active", "blocked"],
  "integration-ready": ["accepted", "review-ready", "active", "blocked"],
  accepted: [],
};
const KINDS = ["feature", "fix", "integration", "qa", "infra", "docs", "security"];
const PRIORITIES = ["P0", "P1", "P2", "P3"];
const EVIDENCE_KINDS = ["tests", "hosted", "security", "browser", "benchmark", "review"];
const RESULTS = ["pass", "fail", "pending", "skipped"];
const VERDICTS = ["approve", "changes", "comment"];
// what a task must show, on its exact revision, before it may leave "testing" (kinds in this list count only with result "pass")
const REQUIRED_EVIDENCE = { feature: ["tests"], fix: ["tests"], integration: ["tests", "hosted"], qa: ["tests"], infra: ["tests"], docs: [], security: ["tests", "security"] };
const ID_RE = /^[A-Z]{2,6}-[A-Za-z0-9]{2,6}$/, DEV_RE = /^[a-z][a-z0-9_-]{1,23}$/, SHA_RE = /^[0-9a-f]{40}$/, ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const isObj = x => x && typeof x === "object" && !Array.isArray(x);
const isIso = s => typeof s === "string" && ISO_RE.test(s) && !Number.isNaN(Date.parse(s));
const isArr = (x, f) => Array.isArray(x) && x.every(f);
const str = (x, max = 300) => typeof x === "string" && x.length > 0 && x.length <= max;

/** All problems with one task record (empty list = valid). Never throws, whatever the input. */
function validateTask(t, id) {
  const e = [], bad = (f, why) => e.push(`${id || (t && t.id) || "?"}: ${f} ${why}`);
  if (!isObj(t)) return [`${id || "?"}: record is not an object`];
  if (!ID_RE.test(String(t.id))) bad("id", "must look like ABC-123");
  if (id && t.id !== id) bad("id", `differs from its key ${id}`);
  if (!str(t.title, 160)) bad("title", "must be 1-160 characters");
  if (!STATES.includes(t.status)) bad("status", `must be one of ${STATES.join(", ")}`);
  if (!KINDS.includes(t.kind)) bad("kind", `must be one of ${KINDS.join(", ")}`);
  if (!PRIORITIES.includes(t.priority)) bad("priority", "must be P0-P3");
  if (t.owner != null && !DEV_RE.test(String(t.owner))) bad("owner", "must be a developer id or null");
  if (!isArr(t.deps, x => ID_RE.test(String(x)))) bad("deps", "must be a list of task ids");
  else if (new Set(t.deps).size !== t.deps.length) bad("deps", "has duplicates");
  else if (t.deps.includes(t.id)) bad("deps", "a task cannot depend on itself");
  if (!isArr(t.files, x => str(x, 200) && !/^\/|\.\.|\\|\0/.test(x))) bad("files", "must be relative repository paths or globs");
  if (!isArr(t.systems, x => str(x, 60))) bad("systems", "must be a list of names");
  if (t.branch != null && !str(t.branch, 120)) bad("branch", "must be a branch name or null");
  if (t.revision != null && !SHA_RE.test(String(t.revision))) bad("revision", "must be a 40-character commit id or null");
  if (!isArr(t.acceptance, x => str(x, 300))) bad("acceptance", "must be a list of criteria");
  else if (!t.acceptance.length && t.status !== "queued") bad("acceptance", "a task past queued needs at least one criterion");
  if (!Array.isArray(t.evidence)) bad("evidence", "must be a list");
  else for (const v of t.evidence) if (!isObj(v) || !EVIDENCE_KINDS.includes(v.kind) || !RESULTS.includes(v.result) || !SHA_RE.test(String(v.revision)) || !isIso(v.at)) { bad("evidence", "entries need kind, result, 40-character revision and ISO time"); break; }
  if (t.pr != null && !(Number.isInteger(t.pr) && t.pr > 0)) bad("pr", "must be a pull request number");
  if (Array.isArray(t.evidence)) for (const v of t.evidence) if (isObj(v) && v.check != null && !str(v.check, 120)) { bad("evidence", "check must be a name"); break; }
  if (!Array.isArray(t.reviews)) bad("reviews", "must be a list");
  else for (const v of t.reviews) if (!isObj(v) || !DEV_RE.test(String(v.reviewer)) || !VERDICTS.includes(v.verdict) || !SHA_RE.test(String(v.revision)) || !isIso(v.at)) { bad("reviews", "entries need reviewer, verdict, 40-character revision and ISO time"); break; }
  if (!Array.isArray(t.blockers)) bad("blockers", "must be a list");
  else for (const b of t.blockers) if (!isObj(b) || !str(b.text, 300) || !isIso(b.since)) { bad("blockers", "entries need text and ISO since"); break; }
  if (t.lastVerified != null && !isIso(t.lastVerified)) bad("lastVerified", "must be an ISO time or null");
  if (t.lease != null) { const l = t.lease; if (!isObj(l) || !DEV_RE.test(String(l.owner)) || !isIso(l.since) || !isIso(l.expires) || Date.parse(l.expires) <= Date.parse(l.since)) bad("lease", "needs owner, since and a later expires"); else if (l.owner !== t.owner) bad("lease", "owner differs from the task owner"); }
  if (["claimed", "active"].includes(t.status) && !t.lease) bad("lease", `a ${t.status} task needs a lease`);
  if (["queued", "ready"].includes(t.status) && t.lease) bad("lease", `a ${t.status} task cannot hold a lease`);
  if (["review-ready", "integration-ready", "accepted"].includes(t.status) && !t.revision) bad("revision", `a ${t.status} task must name the revision`);
  if (t.status === "blocked" && !(t.blockers || []).length) bad("blockers", "a blocked task must say what blocks it");
  for (const f of ["releaseBlocker", "security", "seed"]) if (t[f] != null && typeof t[f] !== "boolean") bad(f, "must be true or false");
  if (t.consolidated != null && !(t.consolidated === false || SHA_RE.test(String(t.consolidated)))) bad("consolidated", "must be false or the commit that contains it");
  return e;
}
function validateRegistry(r) {
  const e = [];
  if (!isObj(r)) return ["registry is not an object"];
  if (r.version !== 1) e.push("version must be 1");
  if (!Number.isInteger(r.rev) || r.rev < 0) e.push("rev must be a non-negative integer");
  if (!isObj(r.developers)) e.push("developers must be an object"); else for (const [d, v] of Object.entries(r.developers)) { if (!DEV_RE.test(d)) e.push(`developer id ${d} is invalid`); if (!isObj(v) || !str(v.role, 40)) e.push(`developer ${d} needs a role`); else if (v.wip != null && !(Number.isInteger(v.wip) && v.wip > 0 && v.wip < 20)) e.push(`developer ${d}: wip must be 1-19`); }
  if (r.requiredChecks != null) { if (!isObj(r.requiredChecks) || !Object.entries(r.requiredChecks).every(([k, v]) => EVIDENCE_KINDS.includes(k) && isArr(v, x => str(x, 120)))) e.push("requiredChecks must map an evidence kind to a list of check names"); }
  if (r.signals != null && !isObj(r.signals)) e.push("signals must be an object");
  if (r.deliveries != null) { if (!isObj(r.deliveries) || Object.keys(r.deliveries).length > 600) e.push("deliveries must be an object of at most 600 entries"); else for (const [k, v] of Object.entries(r.deliveries)) if (k.length > 160 || !isObj(v) || !["claimed", "posted"].includes(v.state) || !str(v.by, 80) || !isIso(v.at)) { e.push("deliveries entries need a state (claimed or posted), by and at"); break; } }
  if (isObj(r.developers)) for (const [d, v] of Object.entries(r.developers)) if (isObj(v) && v.branches != null && !isArr(v.branches, x => str(x, 120))) e.push(`developer ${d}: branches must be a list of branch patterns`);
  if (!isObj(r.tasks)) e.push("tasks must be an object"); else for (const [id, t] of Object.entries(r.tasks)) e.push(...validateTask(t, id));
  if (isObj(r.tasks) && isObj(r.developers)) for (const [id, t] of Object.entries(r.tasks)) if (isObj(t)) {
    if (t.owner && !r.developers[t.owner]) e.push(`${id}: owner ${t.owner} is not a registered developer`);
    for (const rv of Array.isArray(t.reviews) ? t.reviews : []) if (isObj(rv) && !r.developers[rv.reviewer]) e.push(`${id}: reviewer ${rv.reviewer} is not a registered developer`);
  }
  if (!Array.isArray(r.events)) e.push("events must be a list"); else for (const v of r.events) if (!isObj(v) || !str(v.id, 120) || !isIso(v.at) || !str(v.type, 40)) { e.push("events need id, at and type"); break; }
  if (!e.length) e.push(...require("./integrity").check(r));
  return e;
}
module.exports = { STATES, TRANSITIONS, KINDS, PRIORITIES, EVIDENCE_KINDS, RESULTS, VERDICTS, REQUIRED_EVIDENCE, ID_RE, DEV_RE, SHA_RE, validateTask, validateRegistry, isIso };
