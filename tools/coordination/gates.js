"use strict";
// Evidence and gate rules. Evidence counts only for the exact revision the task names now; a new revision makes older evidence history, not proof.
const { REQUIRED_EVIDENCE } = require("./schema");
/** A task is a security task when its kind says so or it is flagged; neither can be turned off by the other. `requires` only ADDS to what the kind already needs. */
const isSecurity = t => !!t.security || t.kind === "security";
const needs = t => [...new Set([...(REQUIRED_EVIDENCE[t.kind] || []), ...(t.requires || [])])];
/** Evidence kinds a machine must produce. For acceptance these count only when read from GitHub (recorded by the `github` actor): a person can type any result, so typed results of these kinds stay bookkeeping. */
const AUTOMATED = new Set(["tests", "hosted", "security"]);
/** The latest result of each (kind, check) at the task's exact revision. A later failing run of a check overrides its earlier pass; separate checks of one kind (test shards) never mask each other. */
function latestChecks(t, ghOnly) {
  const out = {}; if (!t.revision) return out;
  for (const e of t.evidence || []) if (e.revision === t.revision && (!ghOnly || !ghOnly.has(e.kind) || e.by === "github")) { const k = e.kind + "\u0000" + (e.check || ""); const p = out[k]; if (!p || Date.parse(e.at) >= Date.parse(p.at)) out[k] = e; }
  return out;
}
const fold = rs => (rs.includes("fail") ? "fail" : rs.includes("pending") ? "pending" : rs.includes("pass") ? "pass" : "skipped");
/** Per kind: fail if any check failed, pending if any is pending, pass only if at least one passed and none failed. */
function current(t, ghOnly) {
  const by = {}; for (const e of Object.values(latestChecks(t, ghOnly))) (by[e.kind] = by[e.kind] || []).push(e);
  const out = {}; for (const [k, es] of Object.entries(by)) out[k] = { kind: k, result: fold(es.map(e => e.result)), revision: t.revision, at: es.map(e => e.at).sort().pop(), checks: es.map(e => ({ check: e.check || "", result: e.result })) };
  return out;
}
const stale = t => (t.evidence || []).filter(e => e.revision !== t.revision);
/** `reg.requiredChecks` (optional) names the checks that must each have passed for a kind, e.g. all four regression shards: a shard that never reported is missing, not passing. */
function evidenceStatus(t, reg, o = {}) {
  const cur = current(t, o.githubOnly), req = needs(t), have = [], missing = [], failing = [], pending = [], must = (reg && reg.requiredChecks) || {}, lc = latestChecks(t, o.githubOnly);
  for (const k of req) { const e = cur[k]; if (!e) { missing.push(k); continue; }
    const absent = (must[k] || []).filter(n => !lc[k + "\u0000" + n] || lc[k + "\u0000" + n].result !== "pass");
    if (e.result === "fail") failing.push(k); else if (e.result === "pending") pending.push(k); else if (e.result !== "pass") missing.push(k); else if (absent.length) missing.push(`${k} (${absent.join(", ")})`); else have.push(k); }
  return { required: req, have, missing, failing, pending, staleCount: stale(t).length, ok: !missing.length && !failing.length && !pending.length };
}
/** Independent approvals at the current revision: one vote per reviewer (their latest), never the owner. */
function approvals(t) {
  const last = {}; for (const r of t.reviews || []) if (r.revision === t.revision && r.reviewer !== t.owner) { const p = last[r.reviewer]; if (!p || Date.parse(r.at) >= Date.parse(p.at)) last[r.reviewer] = r; }
  const v = Object.values(last); return { approve: v.filter(r => r.verdict === "approve").map(r => r.reviewer).sort(), changes: v.filter(r => r.verdict === "changes").map(r => r.reviewer).sort() };
}
const reviewsNeeded = t => (isSecurity(t) ? 2 : 1);
/** Can this task leave "testing" for "review-ready"? */
function testingGate(reg, t) { const p = [], ev = evidenceStatus(t, reg); if (!t.revision) p.push("no revision recorded"); for (const k of ev.missing) p.push(`no ${k} evidence for revision ${(t.revision || "").slice(0, 8)}`); for (const k of ev.failing) p.push(`${k} evidence failed`); for (const k of ev.pending) p.push(`${k} evidence still pending`); return { ok: !p.length, problems: p }; }
/** Can this task be accepted? Dependencies accepted, evidence on the exact revision, independent approvals, no open blocker, no standing change request. */
function acceptGate(reg, t) {
  const p = [], typed = evidenceStatus(t, reg), ev = evidenceStatus(t, reg, { githubOnly: AUTOMATED }), ap = approvals(t);
  for (const d of t.deps || []) if (!reg.tasks[d]) p.push(`dependency ${d} is not in the registry`); else if (reg.tasks[d].status !== "accepted") p.push(`dependency ${d} is ${reg.tasks[d].status}`);
  if (!t.revision) p.push("no revision recorded");
  for (const k of ev.missing) p.push(typed.missing.includes(k) ? `no ${k} evidence for revision ${(t.revision || "").slice(0, 8)}` : `${k} evidence for revision ${(t.revision || "").slice(0, 8)} was typed by a person; acceptance needs it read from GitHub (run reconcile)`);
  for (const k of ev.failing) p.push(`${k} evidence failed`); for (const k of ev.pending) p.push(`${k} evidence still pending`);
  if (ap.approve.length < reviewsNeeded(t)) p.push(`needs ${reviewsNeeded(t)} independent approval(s) at this revision, has ${ap.approve.length}`);
  if (ap.changes.length) p.push(`changes requested by ${ap.changes.join(", ")}`);
  if ((t.blockers || []).length) p.push(`${t.blockers.length} open blocker(s)`);
  return { ok: !p.length, problems: p };
}
/** Release gate: nothing marked as a release blocker or a security task is unaccepted, no accepted task lacks exact-revision proof, no cycle or missing dependency exists. */
function releaseGate(reg, graph) {
  const p = [];
  for (const t of Object.values(reg.tasks)) {
    if ((t.releaseBlocker || isSecurity(t)) && t.status !== "accepted") p.push({ task: t.id, why: `${isSecurity(t) ? "security task" : "release blocker"} is ${t.status}` });
    if (t.status === "accepted") { const g = acceptGate(reg, t); const own = g.problems.filter(x => !/^dependency /.test(x)); if (own.length) p.push({ task: t.id, why: "accepted without proof: " + own[0] }); }
    if (t.status === "accepted" && t.consolidated === false) p.push({ task: t.id, why: "accepted but not yet consolidated into the integration branch" });
  }
  if (graph) { for (const c of graph.cycles) p.push({ task: c[0], why: "dependency cycle: " + c.join(" -> ") }); for (const m of graph.missing) p.push({ task: m.task, why: `missing dependency ${m.dep}` }); }
  return { ok: !p.length, blockers: p, ...ADVISORY };
}
/** Everyone shares one GitHub login, so every name in the registry (`--as`, `REPUBLIC_DEV`, a `coord:` marker, a branch pattern) is a claim, not a proof.
 *  Until authenticated, independent identities exist, nothing recorded here may authorize a release: `ok` only means "no blocker is recorded". There is deliberately
 *  no switch for this in the data; changing it means changing this code and its tests in review. */
const ADVISORY = Object.freeze({ advisory: true, authorizes: false, assurance: "self-asserted" });
module.exports = { isSecurity, AUTOMATED, ADVISORY, current, stale, evidenceStatus, approvals, reviewsNeeded, testingGate, acceptGate, releaseGate, needs };
