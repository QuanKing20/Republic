"use strict";
// The compact, read-only report the existing QA dashboard can consume (see contract.json). Pure: (registry, now) -> object. No clock, no network, no writes.
const { analyze } = require("./graph"), G = require("./gates"), S = require("./schema");
const SCHEMA = "republic.coordination.report/1", MAX_BYTES = 64 * 1024, HOUR = 3600e3;
const short = s => (s ? String(s).slice(0, 12) : null);
function brief(t, extra) { return { id: t.id, title: String(t.title).slice(0, 80), status: t.status, priority: t.priority, kind: t.kind, owner: t.owner, ...extra }; }
function build(reg, now, o = {}) {
  const d = reg.toJSON ? reg.toJSON() : reg, n = typeof now === "number" ? now : Date.parse(now), an = analyze(d, now, o), T = d.tasks, stale = o.staleMs || 24 * HOUR;
  const lastEv = d.events.length ? Date.parse(d.events[d.events.length - 1].at) : null;
  const fresh = lastEv == null ? "unknown" : (n - lastEv > 7 * 24 * HOUR ? "stale" : "fresh");
  const counts = Object.fromEntries(S.STATES.map(s => [s, 0])); for (const t of Object.values(T)) counts[t.status]++;
  const dev = Object.entries(d.developers).map(([id, v]) => { const mine = Object.values(T).filter(t => t.owner === id && t.status !== "accepted"); const seen = mine.map(t => Date.parse(t.lastVerified || 0)).filter(Boolean).sort((a, b) => b - a)[0] || null;
    return { id, role: v.role, holding: mine.length, limit: v.wip || 3, tasks: mine.map(t => t.id), lastActivity: seen ? new Date(seen).toISOString() : null, state: !mine.length ? "idle" : (seen && n - seen <= stale ? "active" : "quiet") }; });
  const testing = Object.values(T).filter(t => ["testing", "review-ready", "integration-ready"].includes(t.status)).map(t => { const ev = G.evidenceStatus(t); return brief(t, { revision: short(t.revision), have: ev.have, missing: ev.missing, failing: ev.failing, staleEvidence: ev.staleCount, approvals: G.approvals(t).approve.length, approvalsNeeded: G.reviewsNeeded(t) }); });
  const sec = Object.values(T).filter(t => t.security).map(t => brief(t, { revision: short(t.revision), approvals: G.approvals(t).approve.length, approvalsNeeded: G.reviewsNeeded(t), evidenceOk: G.evidenceStatus(t).ok }));
  const rg = G.releaseGate(d, an);
  const rep = {
    schema: SCHEMA, generatedAt: new Date(n).toISOString(), registryRev: d.rev, freshness: fresh, lastEventAt: lastEv ? new Date(lastEv).toISOString() : null,
    counts, developers: dev,
    queues: { ready: an.ready, awaitingReview: an.awaitingReview, integrationReady: an.integrationOrder.filter(id => T[id].status === "integration-ready"), awaitingConsolidation: an.awaitingConsolidation, held: an.held },
    blocked: an.blocked.map(b => ({ id: b.id, status: b.status, why: b.why.slice(0, 4) })),
    dependencies: { cycles: an.cycles, missing: an.missing, integrationOrder: an.integrationOrder, overlaps: an.overlaps.slice(0, 20) },
    integration: { pending: an.integrationPending, policy: "integration-first", next: an.integrationOrder[0] || null },
    stalled: an.stalled.map(x => x.id), stalledDetail: an.stalled.slice(0, 20).map(x => ({ id: x.id, owner: x.owner, leaseExpired: x.leaseExpired, idleHours: x.idleMs == null ? null : Math.round(x.idleMs / HOUR) })), testing, security: { tasks: sec, open: sec.filter(s => s.status !== "accepted").length },
    release: { ok: rg.ok, blockers: rg.blockers.slice(0, 20) },
    actions: an.actions.slice(0, 20),
  };
  let s = JSON.stringify(rep); if (s.length > MAX_BYTES) { rep.actions = rep.actions.slice(0, 5); rep.testing = rep.testing.slice(0, 10); rep.truncated = true; }
  return rep;
}
/** The shape a consumer may rely on. Returns a list of problems (empty = valid). */
function validate(r) {
  const p = [], has = (o, ks, w) => { for (const k of ks) if (!(k in o)) p.push(`${w}: missing ${k}`); };
  if (!r || typeof r !== "object") return ["report is not an object"]; if (r.schema !== SCHEMA) p.push("wrong schema");
  has(r, ["generatedAt", "registryRev", "freshness", "counts", "developers", "queues", "blocked", "dependencies", "integration", "stalled", "testing", "security", "release", "actions"], "report");
  if (!["fresh", "stale", "unknown"].includes(r.freshness)) p.push("freshness must be fresh, stale or unknown");
  if (r.queues) has(r.queues, ["ready", "awaitingReview", "integrationReady", "awaitingConsolidation"], "queues");
  if (r.release && typeof r.release.ok !== "boolean") p.push("release.ok must be boolean");
  if (JSON.stringify(r).length > MAX_BYTES * 1.5) p.push("report too large");
  return p;
}
module.exports = { build, validate, SCHEMA, MAX_BYTES };
