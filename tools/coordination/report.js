"use strict";
// The compact, read-only report the existing QA dashboard can consume (see contract.json). Pure: (registry, now) -> object. No clock, no network, no writes.
const { analyze } = require("./graph"), G = require("./gates"), S = require("./schema");
const { presence } = require("./presence");
const SCHEMA = "republic.coordination.report/3", MAX_BYTES = 64 * 1024, HOUR = 3600e3, TTL = 15 * 60e3;
const short = s => (s ? String(s).slice(0, 12) : null);
function brief(t, extra) { return { id: t.id, title: String(t.title).slice(0, 80), status: t.status, priority: t.priority, kind: t.kind, owner: t.owner, ...extra }; }
function build(reg, now, o = {}) {
  const d = reg.toJSON ? reg.toJSON() : reg, n = typeof now === "number" ? now : Date.parse(now), an = analyze(d, now, o), T = d.tasks, stale = o.staleMs || 24 * HOUR;
  const lastEv = d.events.length ? Date.parse(d.events[d.events.length - 1].at) : null;
  const au = reg.authority || { kind: "local" }, ttl = o.ttlMs || TTL, age = au.fetchedAt ? Math.max(0, n - Date.parse(au.fetchedAt)) : null;
  const fresh = au.kind === "local" ? "unknown" : au.kind === "cache" ? "stale" : age != null ? (age > ttl ? "stale" : "fresh") : lastEv == null ? "unknown" : (n - lastEv > 7 * 24 * HOUR ? "stale" : "fresh");
  const counts = Object.fromEntries(S.STATES.map(s => [s, 0])); for (const t of Object.values(T)) counts[t.status]++;
  const dev = Object.entries(d.developers).map(([id, v]) => { const mine = Object.values(T).filter(t => t.owner === id && t.status !== "accepted"), pr = presence(reg.toJSON ? reg : { toJSON: () => d }, id, n, o.presence);
    return { id, role: v.role, holding: mine.length, limit: v.wip || 3, tasks: mine.map(t => t.id), state: pr.state, reason: pr.reason, lastSignal: pr.lastSignal }; });
  const drift = Object.values(T).filter(t => t.status !== "accepted" && t.headSeen && t.revision && t.headSeen.sha !== t.revision).map(t => ({ id: t.id, recorded: short(t.revision), seen: short(t.headSeen.sha), seenAt: t.headSeen.at }));
  const testing = Object.values(T).filter(t => ["testing", "review-ready", "integration-ready"].includes(t.status)).map(t => { const ev = G.evidenceStatus(t, d); return brief(t, { revision: short(t.revision), have: ev.have, missing: ev.missing, failing: ev.failing, staleEvidence: ev.staleCount, approvals: G.approvals(t).approve.length, approvalsNeeded: G.reviewsNeeded(t) }); });
  const sec = Object.values(T).filter(t => G.isSecurity(t)).map(t => brief(t, { revision: short(t.revision), approvals: G.approvals(t).approve.length, approvalsNeeded: G.reviewsNeeded(t), evidenceOk: G.evidenceStatus(t, d).ok }));
  const rg = G.releaseGate(d, an); if (au.kind !== "remote") rg.blockers.unshift({ task: "(registry)", why: `this report was built from a ${au.kind} copy; only a copy just read from the shared registry can show "no recorded blockers"` }), rg.ok = false;
  const rep = {
    schema: SCHEMA, generatedAt: new Date(n).toISOString(), validUntil: new Date(n + ttl).toISOString(), registryRev: d.rev, freshness: fresh,
    authority: { kind: au.kind, store: au.store || null, version: au.version ? String(au.version).slice(0, 12) : null, fetchedAt: au.fetchedAt || null, ageSec: age == null ? null : Math.round(age / 1000) }, lastEventAt: lastEv ? new Date(lastEv).toISOString() : null,
    counts, developers: dev,
    queues: { ready: an.ready, awaitingReview: an.awaitingReview, integrationReady: an.integrationOrder.filter(id => T[id].status === "integration-ready"), awaitingConsolidation: an.awaitingConsolidation, held: an.held },
    blocked: an.blocked.map(b => ({ id: b.id, status: b.status, why: b.why.slice(0, 4) })),
    dependencies: { cycles: an.cycles, missing: an.missing, integrationOrder: an.integrationOrder, overlaps: an.overlaps.slice(0, 20) },
    integration: { pending: an.integrationPending, policy: "integration-first", next: an.integrationOrder[0] || null },
    stalled: an.stalled.map(x => x.id), stalledDetail: an.stalled.slice(0, 20).map(x => ({ id: x.id, owner: x.owner, leaseExpired: x.leaseExpired, idleHours: x.idleMs == null ? null : Math.round(x.idleMs / HOUR) })), testing, security: { tasks: sec, open: sec.filter(s => s.status !== "accepted").length },
    release: { noRecordedBlockers: rg.ok, authorizes: false, advisory: true, assurance: G.ADVISORY.assurance, blockers: rg.blockers.slice(0, 20) },
    drift, actions: an.actions.slice(0, 20),
  };
  if (o.ci) rep.ci = o.ci;
  let s = JSON.stringify(rep); if (s.length > MAX_BYTES) { rep.actions = rep.actions.slice(0, 5); rep.testing = rep.testing.slice(0, 10); rep.truncated = true; }
  return rep;
}
/** The shape a consumer may rely on. Returns a list of problems (empty = valid). */
function validate(r) {
  const p = [], has = (o, ks, w) => { for (const k of ks) if (!(k in o)) p.push(`${w}: missing ${k}`); };
  if (!r || typeof r !== "object") return ["report is not an object"]; if (r.schema !== SCHEMA) p.push("wrong schema");
  has(r, ["generatedAt", "validUntil", "authority", "drift", "registryRev", "freshness", "counts", "developers", "queues", "blocked", "dependencies", "integration", "stalled", "testing", "security", "release", "actions"], "report");
  if (!["fresh", "stale", "unknown"].includes(r.freshness)) p.push("freshness must be fresh, stale or unknown");
  if (r.authority && !["remote", "local", "cache"].includes(r.authority.kind)) p.push("authority.kind must be remote, local or cache");
  if (Array.isArray(r.developers)) for (const x of r.developers) if (!["active", "idle", "unknown"].includes(x.state)) { p.push("developer state must be active, idle or unknown"); break; }
  if (r.queues) has(r.queues, ["ready", "awaitingReview", "integrationReady", "awaitingConsolidation"], "queues");
  if (r.release && (typeof r.release.noRecordedBlockers !== "boolean" || "ok" in r.release)) p.push("release must carry noRecordedBlockers (boolean) and no `ok` field");
  if (r.release && (r.release.authorizes !== false || r.release.advisory !== true || r.release.assurance !== "self-asserted")) p.push("release must be advisory: authorizes=false, assurance=self-asserted (identities are not authenticated)");
  if (JSON.stringify(r).length > MAX_BYTES * 1.5) p.push("report too large");
  return p;
}
module.exports = { build, validate, SCHEMA, MAX_BYTES };
