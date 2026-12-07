"use strict";
// Evidence and gate rules. Evidence counts only for the exact revision the task names now; a new revision makes older evidence history, not proof.
const { REQUIRED_EVIDENCE } = require("./schema");
const needs = t => t.requires || REQUIRED_EVIDENCE[t.kind] || [];
/** The latest result of each evidence kind at the task's current revision (a later fail overrides an earlier pass, so a re-run that fails blocks acceptance). */
function current(t) {
  const out = {}; if (!t.revision) return out;
  for (const e of t.evidence || []) if (e.revision === t.revision) { const p = out[e.kind]; if (!p || Date.parse(e.at) >= Date.parse(p.at)) out[e.kind] = e; }
  return out;
}
const stale = t => (t.evidence || []).filter(e => e.revision !== t.revision);
function evidenceStatus(t) {
  const cur = current(t), req = needs(t), have = [], missing = [], failing = [], pending = [];
  for (const k of req) { const e = cur[k]; if (!e) missing.push(k); else if (e.result === "pass") have.push(k); else if (e.result === "fail") failing.push(k); else pending.push(k); }
  return { required: req, have, missing, failing, pending, staleCount: stale(t).length, ok: !missing.length && !failing.length && !pending.length };
}
/** Independent approvals at the current revision: one vote per reviewer (their latest), never the owner. */
function approvals(t) {
  const last = {}; for (const r of t.reviews || []) if (r.revision === t.revision && r.reviewer !== t.owner) { const p = last[r.reviewer]; if (!p || Date.parse(r.at) >= Date.parse(p.at)) last[r.reviewer] = r; }
  const v = Object.values(last); return { approve: v.filter(r => r.verdict === "approve").map(r => r.reviewer).sort(), changes: v.filter(r => r.verdict === "changes").map(r => r.reviewer).sort() };
}
const reviewsNeeded = t => (t.security ? 2 : 1);
/** Can this task leave "testing" for "review-ready"? */
function testingGate(reg, t) { const p = [], ev = evidenceStatus(t); if (!t.revision) p.push("no revision recorded"); for (const k of ev.missing) p.push(`no ${k} evidence for revision ${(t.revision || "").slice(0, 8)}`); for (const k of ev.failing) p.push(`${k} evidence failed`); for (const k of ev.pending) p.push(`${k} evidence still pending`); return { ok: !p.length, problems: p }; }
/** Can this task be accepted? Dependencies accepted, evidence on the exact revision, independent approvals, no open blocker, no standing change request. */
function acceptGate(reg, t) {
  const p = [], ev = evidenceStatus(t), ap = approvals(t);
  for (const d of t.deps || []) if (!reg.tasks[d]) p.push(`dependency ${d} is not in the registry`); else if (reg.tasks[d].status !== "accepted") p.push(`dependency ${d} is ${reg.tasks[d].status}`);
  if (!t.revision) p.push("no revision recorded");
  for (const k of ev.missing) p.push(`no ${k} evidence for revision ${(t.revision || "").slice(0, 8)}`);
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
    if ((t.releaseBlocker || t.security) && t.status !== "accepted") p.push({ task: t.id, why: `${t.security ? "security task" : "release blocker"} is ${t.status}` });
    if (t.status === "accepted") { const g = acceptGate(reg, t); const own = g.problems.filter(x => !/^dependency /.test(x)); if (own.length) p.push({ task: t.id, why: "accepted without proof: " + own[0] }); }
    if (t.status === "accepted" && t.consolidated === false) p.push({ task: t.id, why: "accepted but not yet consolidated into the integration branch" });
  }
  if (graph) { for (const c of graph.cycles) p.push({ task: c[0], why: "dependency cycle: " + c.join(" -> ") }); for (const m of graph.missing) p.push({ task: m.task, why: `missing dependency ${m.dep}` }); }
  return { ok: !p.length, blockers: p };
}
module.exports = { current, stale, evidenceStatus, approvals, reviewsNeeded, testingGate, acceptGate, releaseGate, needs };
