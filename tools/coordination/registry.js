"use strict";
// The task registry: a JSON document plus the only operations allowed to change it. Every operation validates first and then mutates, so a refused call
// leaves the registry byte-identical; every accepted one appends an event and bumps `rev`. Time is always passed in (never read), so runs are reproducible.
//   Ownership is a lease, not a fact: an expired lease is reported and noticed, never silently reassigned (takeover needs an expired lease, a grace period and
//   a notice that went out first), because an unresponsive developer is not an absent one.
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const S = require("./schema"), G = require("./gates"), I = require("./integrity"), { filesOverlap } = require("./graph");
const HOUR = 3600e3, DEFAULTS = { requireAuthority: true, signalGapMs: 5 * 60e3, leaseMs: 24 * HOUR, graceMs: 48 * HOUR, noticeMs: 24 * HOUR, wip: 3, maxEvents: 5000, clockSkewMs: 5 * 60e3, deliveryTtlMs: 10 * 60e3, maxDeliveries: 500 };
class CoordError extends Error { constructor(code, message, details) { super(message); this.name = "CoordError"; this.code = code; this.details = details || null; } }
const fail = (code, msg, d) => { throw new CoordError(code, msg, d); };
const ms = t => { const v = typeof t === "number" ? t : Date.parse(t); if (!Number.isFinite(v)) fail("BAD_TIME", "time must be an ISO string or milliseconds"); return v; };
const iso = t => new Date(ms(t)).toISOString();

class Registry {
  constructor(data, opts = {}) {
    this.cfg = { ...DEFAULTS, ...(opts.config || {}) };
    if (!opts.lenient) { const e = S.validateRegistry(data); if (e.length) fail("INVALID", `registry is invalid (${e.length} problem${e.length > 1 ? "s" : ""}): ${e[0]}`, e); }
    this.d = data; this._seen = null;
    // Where this copy came from. Only a store that just read the shared remote sets kind "remote"; a file on disk is "local" and cannot accept work.
    this.authority = opts.authority || { kind: "local" };
  }
  static empty(developers = {}, opts) { return new Registry({ version: 1, rev: 0, chain: 1, head: "", developers, tasks: {}, events: [] }, opts); }
  static parse(text, opts) { let d; try { d = JSON.parse(text); } catch (e) { fail("MALFORMED", "registry is not valid JSON: " + e.message); } return new Registry(d, opts); }
  static load(file, opts) { return Registry.parse(fs.readFileSync(file, "utf8"), opts); }
  toJSON() { return this.d; }
  text() { return JSON.stringify(this.d, null, 1) + "\n"; }
  get rev() { return this.d.rev; }
  get tasks() { return this.d.tasks; }
  task(id) { const t = this.d.tasks[id]; if (!t) fail("NO_TASK", `no task ${id}`); return t; }
  dev(id) { if (!this.d.developers[id]) fail("NO_DEVELOPER", `${id} is not a registered developer`); return this.d.developers[id]; }
  seen(id) { if (!this._seen) this._seen = new Set(this.d.events.map(e => e.id)); return this._seen.has(id); }
  _clockOk(now) { const last = this.d.events[this.d.events.length - 1]; if (now === undefined || !last || this.cfg.clockSkewMs == null) return; const t = iso(now); if (Date.parse(t) < Date.parse(last.at) - this.cfg.clockSkewMs) fail("CLOCK_BACKWARDS", `time ${t} is more than ${Math.round(this.cfg.clockSkewMs / 60e3)} min before the last recorded event (${last.at}); the event log only moves forward`); }
  _emit(id, type, task, actor, now, data) {
    const e = { id, at: iso(now), type, task: task || null, actor: actor || null, data: data || {} }, last = this.d.events[this.d.events.length - 1];
    if (last && this.cfg.clockSkewMs != null && Date.parse(e.at) < Date.parse(last.at) - this.cfg.clockSkewMs) fail("CLOCK_BACKWARDS", `time ${e.at} is more than ${Math.round(this.cfg.clockSkewMs / 60e3)} min before the last recorded event (${last.at}); the event log only moves forward`);
    if (this.d.chain === 1) { e.h = I.link(last ? last.h : this.d.anchor || "", e); this.d.head = e.h; }
    this.d.events.push(e); this._seen && this._seen.add(id);
    if (this.d.events.length > this.cfg.maxEvents) { const drop = this.d.events.splice(0, this.d.events.length - this.cfg.maxEvents); this.d.dropped = (this.d.dropped || 0) + drop.length; if (this.d.chain === 1) this.d.anchor = drop[drop.length - 1].h; if (this._seen) for (const x of drop) this._seen.delete(x.id); }
    this.d.rev++;
  }
  _eid(type, task, now, key) { return `${type}:${task}:${key || ms(now)}`; }
  limit(dev) { return this.dev(dev).wip || this.cfg.wip; }
  held(dev) { return Object.values(this.d.tasks).filter(t => t.owner === dev && t.lease && ["claimed", "active", "testing"].includes(t.status)).length; }

  // ---------------------------------------------------------------- creation
  addTask(rec, actor, now) {
    const t = { evidence: [], reviews: [], blockers: [], deps: [], files: [], systems: [], acceptance: [], owner: null, lease: null, revision: null, branch: null, lastVerified: null, ...rec };
    const e = S.validateTask(t, t.id); if (e.length) fail("INVALID_TASK", e[0], e);
    if (this.d.tasks[t.id]) fail("DUPLICATE_TASK", `task ${t.id} already exists`);
    if (t.status !== "queued") fail("INVALID_TASK", "new tasks start queued");
    this.d.tasks[t.id] = t; this._emit(this._eid("created", t.id, now, "once"), "created", t.id, actor, now, { kind: t.kind, priority: t.priority }); return t;
  }

  // ---------------------------------------------------------------- leases
  leaseState(t, now) { if (!t.lease) return "none"; return Date.parse(t.lease.expires) > ms(now) ? "valid" : "expired"; }
  claim(id, dev, now, o = {}) {
    const t = this.task(id); this.dev(dev); const n = ms(now);
    if (t.lease) fail(this.leaseState(t, n) === "valid" ? "LEASE_HELD" : "LEASE_EXPIRED_UNRESOLVED", this.leaseState(t, n) === "valid" ? `${id} is held by ${t.owner} until ${t.lease.expires}` : `${id}'s lease (${t.owner}) expired; send a notice and use takeover after the grace period, or let the owner renew`, { owner: t.owner });
    if (t.status !== "ready") fail("NOT_READY", `${id} is ${t.status}, only ready tasks can be claimed`);
    const unmet = t.deps.filter(d => !this.d.tasks[d] || this.d.tasks[d].status !== "accepted"); if (unmet.length) fail("DEPS_UNMET", `${id} waits for ${unmet.join(", ")}`, unmet);
    if (this.held(dev) >= this.limit(dev)) fail("WIP_LIMIT", `${dev} already holds ${this.held(dev)} tasks (limit ${this.limit(dev)})`);
    const clash = Object.values(this.d.tasks).filter(o2 => o2.id !== id && o2.owner && o2.owner !== dev && ["claimed", "active", "blocked", "testing", "review-ready", "integration-ready"].includes(o2.status) && filesOverlap(t.files, o2.files).length);
    const ack = new Set(o.overlapAck || []), unacked = clash.filter(c => !ack.has(c.id));
    if (unacked.length) fail("FILE_CONFLICT", `${id} overlaps files owned by ${unacked.map(c => `${c.id} (${c.owner})`).join(", ")}; acknowledge with overlapAck once you have agreed an order`, unacked.map(c => c.id));
    t.owner = dev; t.status = "claimed"; t.lease = { owner: dev, since: iso(n), expires: iso(n + (o.leaseMs || this.cfg.leaseMs)), renewals: 0 }; t.lastVerified = iso(n);
    this._emit(this._eid("claimed", id, n, dev), "claimed", id, dev, n, { expires: t.lease.expires, overlapAck: [...ack] }); return t;
  }
  _owner(id, dev) { const t = this.task(id); if (!t.lease || t.owner !== dev) fail("NOT_OWNER", `${dev} does not hold ${id}`); return t; }
  renew(id, dev, now, leaseMs) { const t = this._owner(id, dev), n = ms(now); t.lease.expires = iso(n + (leaseMs || this.cfg.leaseMs)); t.lease.renewals++; delete t.lease.expiredAt; t.lastVerified = iso(n); this._emit(this._eid("renewed", id, n, dev), "renewed", id, dev, n, { expires: t.lease.expires }); return t; }
  release(id, dev, now) { const t = this._owner(id, dev); if (["testing", "review-ready", "integration-ready"].includes(t.status)) fail("RELEASE_FINISHED_WORK", `${id} is ${t.status}; hand it over with takeover rules or finish it`); t.owner = null; t.lease = null; t.status = "ready"; this._emit(this._eid("released", id, now, dev), "released", id, dev, now, {}); return t; }
  /** Mark expired leases (once each). Ownership and status stay as they are: this only makes the silence visible. */
  sweep(now) {
    const n = ms(now), out = [];
    for (const t of Object.values(this.d.tasks)) if (t.lease && Date.parse(t.lease.expires) <= n && !t.lease.expiredAt) { t.lease.expiredAt = t.lease.expires; this._emit(this._eid("lease-expired", t.id, n, t.lease.expires), "lease-expired", t.id, null, n, { owner: t.owner }); out.push(t.id); }
    return out;
  }
  /** A notice that a lease expired went out (sent by a person or by tools/coordination/handoff.js). Recorded so takeover can prove the owner was asked. */
  notice(id, from, now, text) { const t = this.task(id); if (!t.lease) fail("NO_LEASE", `${id} has no lease`); const n = ms(now); this._emit(this._eid("notice", id, n, from), "notice", id, from, n, { to: t.owner, leaseExpires: t.lease.expires, text: String(text || "").slice(0, 200) }); return t; }
  takeover(id, dev, now, reason) {
    const t = this.task(id); this.dev(dev); const n = ms(now);
    if (!t.lease) fail("NO_LEASE", `${id} has no lease to take over`);
    if (this.leaseState(t, n) !== "expired") fail("LEASE_VALID", `${id}'s lease is still valid until ${t.lease.expires}`);
    if (t.owner === dev) fail("SELF_TAKEOVER", "renew your own lease instead");
    const exp = Date.parse(t.lease.expires);
    if (n - exp < this.cfg.graceMs) fail("GRACE_PERIOD", `takeover is allowed ${Math.round(this.cfg.graceMs / HOUR)} h after expiry; ${Math.ceil((exp + this.cfg.graceMs - n) / HOUR)} h remain`);
    const sent = this.d.events.some(e => e.type === "notice" && e.task === id && e.data && e.data.leaseExpires === t.lease.expires && n - Date.parse(e.at) >= this.cfg.noticeMs);
    if (!sent) fail("NO_NOTICE", `${id}'s owner has not been sent a notice at least ${Math.round(this.cfg.noticeMs / HOUR)} h ago`);
    if (t.lastVerified && Date.parse(t.lastVerified) > exp) fail("OWNER_ACTIVE", `${t.owner} was verified active after the lease expired (${t.lastVerified}); ask them instead`);
    if (this.held(dev) >= this.limit(dev)) fail("WIP_LIMIT", `${dev} already holds ${this.held(dev)} tasks`);
    const prev = t.owner; t.prevOwners = [...(t.prevOwners || []), { owner: prev, until: iso(n), reason: String(reason || "").slice(0, 160) }];
    t.owner = dev; t.lease = { owner: dev, since: iso(n), expires: iso(n + this.cfg.leaseMs), renewals: 0 }; t.lastVerified = iso(n); if (t.status === "active") t.status = "claimed";
    this._emit(this._eid("takeover", id, n, dev), "takeover", id, dev, n, { from: prev, reason: String(reason || "").slice(0, 160) }); return t;
  }
  /** Activity observed (a commit, a comment, a hook): updates lastVerified only. It never extends the lease; only the owner's renew does. */
  touch(id, actor, now, source) { const t = this.task(id), n = ms(now); if (t.lastVerified && Date.parse(t.lastVerified) >= n) return { duplicate: true }; t.lastVerified = iso(n); this._emit(this._eid("touch", id, n, actor), "touch", id, actor, n, { source: String(source || "").slice(0, 60) }); return { duplicate: false }; }

  /** An externally observed event (a hook, a workflow run). Idempotent by `eid`; updates lastVerified when later; never touches the lease. */
  observe(eid, id, actor, now, source) { const t = this.task(id), n = ms(now); if (!eid || this.seen("obs:" + eid)) return { duplicate: true }; if (!t.lastVerified || Date.parse(t.lastVerified) < n) t.lastVerified = iso(n); this._emit("obs:" + eid, "observed", id, actor, n, { source: String(source || "").slice(0, 60) }); return { duplicate: false }; }

  /** The latest sign of life of a developer, by kind: working | stopped | waiting. Only moves forward, and updates closer together than signalGapMs are coalesced so a busy hook cannot flood a shared store. */
  signal(dev, kind, at, source) {
    this.dev(dev); if (!["working", "stopped", "waiting"].includes(kind)) fail("BAD_SIGNAL", "signal kind must be working, stopped or waiting"); const n = ms(at);
    const s = (this.d.signals = this.d.signals || {}), m = (s[dev] = s[dev] || {}), cur = m[kind];
    if (cur && n < Date.parse(cur.at) + this.cfg.signalGapMs) return { duplicate: true };
    m[kind] = { at: iso(n), source: String(source || "").slice(0, 40) }; this.d.rev++; return { duplicate: false };
  }
  /** The remote head of a task's branch differs from its recorded revision: remember it (it is advice, never a silent revision change). */
  noteHead(id, sha, now) { const t = this.task(id), n = ms(now); if (!S.SHA_RE.test(String(sha))) fail("BAD_REVISION", "needs a 40-character commit id"); if (t.headSeen && t.headSeen.sha === sha) return { duplicate: true }; t.headSeen = { sha, at: iso(n) }; this._emit(this._eid("head", id, n, sha.slice(0, 12)), "head-seen", id, null, n, { sha, drift: !!t.revision && t.revision !== sha }); return { duplicate: false }; }

  // ---------------------------------------------------------------- state changes
  transition(id, to, actor, now, o = {}) {
    const t = this.task(id), n = ms(now), from = t.status;
    if (!S.STATES.includes(to)) fail("BAD_STATE", `${to} is not a state`);
    if (from === to) return { duplicate: true, task: t };
    if (!S.TRANSITIONS[from].includes(to)) fail("BAD_TRANSITION", `${from} -> ${to} is not allowed (allowed: ${S.TRANSITIONS[from].join(", ") || "none"})`);
    this.dev(actor);
    if (to === "claimed") fail("USE_CLAIM", `${id}: a task becomes claimed only through claim(), which takes the lease, the work-in-progress limit and the file-overlap check`);
    if (to !== "queued" && !(t.acceptance || []).length) fail("NO_ACCEPTANCE", `${id} has no acceptance criteria; add at least one before it leaves queued`);
    if (["claimed", "active", "testing"].includes(from) || ["active", "testing"].includes(to)) { if (!t.lease || t.owner !== actor) { if (!(to === "blocked" && o.anyone)) fail("NOT_OWNER", `${actor} does not hold ${id}`); } }
    if (["claimed", "active", "testing"].includes(to) && this.leaseState(t, n) === "expired" && t.owner === actor) fail("LEASE_EXPIRED", `renew the lease on ${id} first`);
    if (to === "ready" || to === "queued") { const un = t.deps.filter(d => !this.d.tasks[d] || this.d.tasks[d].status !== "accepted"); if (to === "ready" && un.length) fail("DEPS_UNMET", `${id} waits for ${un.join(", ")}`, un); }
    if (to === "ready" && ["claimed", "active"].includes(from)) { t.owner = null; t.lease = null; }
    if (to === "blocked") { if (!(t.blockers || []).length) fail("NO_BLOCKER", "add a blocker with block() first"); t.resumeTo = from; }
    if (from === "blocked") { if ((t.blockers || []).length) fail("OPEN_BLOCKERS", `${id} still has ${t.blockers.length} open blocker(s)`); }
    if (to === "review-ready") { const g = G.testingGate(this.d, t); if (!g.ok) fail("EVIDENCE_MISSING", g.problems[0], g.problems); }
    if (to === "integration-ready") { const ap = G.approvals(t); if (ap.approve.length < G.reviewsNeeded(t)) fail("REVIEW_MISSING", `needs ${G.reviewsNeeded(t)} independent approval(s) at this revision, has ${ap.approve.length}`); if (ap.changes.length) fail("CHANGES_REQUESTED", `changes requested by ${ap.changes.join(", ")}`); const g = G.testingGate(this.d, t); if (!g.ok) fail("EVIDENCE_MISSING", g.problems[0], g.problems); }
    if (to === "accepted" && this.cfg.requireAuthority && !(this.authority && this.authority.kind === "remote")) fail("NOT_AUTHORITATIVE", `acceptance is recorded only against the shared registry; this copy is "${this.authority && this.authority.kind}"`);
    if (to === "accepted") { const g = G.acceptGate(this.d, t); if (!g.ok) fail("GATE_FAILED", g.problems[0], g.problems); if (actor === t.owner) fail("SELF_ACCEPT", "the owner cannot accept their own task"); if (this.dev(actor).role !== "integrator") fail("ROLE", `only an integrator can record acceptance; ${actor} is a ${this.dev(actor).role}`); t.consolidated = t.consolidated === undefined ? false : t.consolidated; t.lease = null; }
    t.status = to; if (from === "blocked") delete t.resumeTo; if (to !== "blocked" && o.verified !== false) t.lastVerified = iso(n);
    this._emit(this._eid("transition", id, n, `${from}>${to}`), "transition", id, actor, n, { from, to }); return { duplicate: false, task: t };
  }
  block(id, text, actor, now, ref) { const t = this.task(id), n = ms(now); this.dev(actor); if (t.status === "accepted") fail("BAD_TRANSITION", "accepted tasks cannot be blocked"); t.blockers.push({ id: "b" + (t.blockers.length + 1) + "-" + n, text: String(text).slice(0, 300), since: iso(n), ref: ref ? String(ref).slice(0, 200) : undefined }); this._emit(this._eid("blocker", id, n, actor), "blocker-added", id, actor, n, { text: String(text).slice(0, 120) }); if (t.status !== "blocked") { const was = t.status; t.resumeTo = was; t.status = "blocked"; this._emit(this._eid("transition", id, n, `${was}>blocked`), "transition", id, actor, n, { from: was, to: "blocked" }); } return t; }
  unblock(id, blockerId, actor, now) { const t = this.task(id), n = ms(now); this.dev(actor); const i = t.blockers.findIndex(b => b.id === blockerId); if (i < 0) fail("NO_BLOCKER", `${id} has no blocker ${blockerId}`); t.blockers.splice(i, 1); this._emit(this._eid("blocker-cleared", id, n, blockerId), "blocker-cleared", id, actor, n, {}); if (t.status === "blocked" && !t.blockers.length) { const to = t.resumeTo && S.TRANSITIONS.blocked.includes(t.resumeTo) ? t.resumeTo : "ready"; delete t.resumeTo; t.status = to; if (to === "ready" || to === "queued") { t.owner = null; t.lease = null; } this._emit(this._eid("transition", id, n, `blocked>${to}`), "transition", id, actor, n, { from: "blocked", to }); } return t; }
  /** The owner says the work is done: active -> testing. Repeating the same call (a duplicate completion event) changes nothing. */
  complete(id, actor, now, eventId) { const t = this.task(id); const key = eventId || ""; if (key && this.seen(this._eid("completed", id, now, key))) return { duplicate: true, task: t }; if (["testing", "review-ready", "integration-ready", "accepted"].includes(t.status)) return { duplicate: true, task: t }; if (t.status === "claimed") this.transition(id, "active", actor, now); const r = this.transition(id, "testing", actor, now); this._emit(this._eid("completed", id, now, key || "once"), "completed", id, actor, now, {}); return r; }
  setRevision(id, sha, actor, now, branch) {
    const t = this.task(id), n = ms(now); if (!S.SHA_RE.test(String(sha))) fail("BAD_REVISION", "revision must be a 40-character commit id"); if (t.revision === sha) return { duplicate: true, task: t };
    if (t.owner && t.owner !== actor && !(this.d.developers[actor] || {}).integrator) fail("NOT_OWNER", `${actor} does not own ${id}`);
    t.revision = sha; if (branch) t.branch = branch; let moved = null;
    if (["testing", "review-ready", "integration-ready"].includes(t.status)) { moved = t.status; t.status = t.lease ? "active" : "ready"; }
    this._emit(this._eid("revision", id, n, sha.slice(0, 12)), "revision", id, actor, n, { sha, movedBackFrom: moved }); return { duplicate: false, task: t, movedBackFrom: moved };
  }
  addEvidence(id, ev, actor, now) {
    const t = this.task(id), n = ms(now); const e = { kind: ev.kind, result: ev.result, revision: ev.revision, check: ev.check ? String(ev.check).slice(0, 120) : undefined, url: ev.url ? String(ev.url).slice(0, 300) : undefined, runId: ev.runId != null ? String(ev.runId).slice(0, 40) : undefined, at: iso(ev.at || n), by: actor || undefined };
    if (!S.EVIDENCE_KINDS.includes(e.kind) || !S.RESULTS.includes(e.result) || !S.SHA_RE.test(String(e.revision))) fail("BAD_EVIDENCE", "evidence needs a known kind, result and 40-character revision");
    const kf = x => [x.kind, x.revision, x.check || "", x.runId || x.url || "", x.result].join("|"), key = kf(e);
    const eventId = this._eid("evidence", id, n, createHash("sha256").update(key).digest("hex"));
    if (t.evidence.some(x => kf(x) === key) || this.seen(eventId)) return { duplicate: true, stale: false };
    t.evidence.push(e); if (t.evidence.length > 60) t.evidence.splice(0, t.evidence.length - 60);
    const stale = !!t.revision && e.revision !== t.revision; this._emit(eventId, stale ? "evidence-stale" : "evidence", id, actor, n, { kind: e.kind, result: e.result, revision: e.revision.slice(0, 12) });
    return { duplicate: false, stale };
  }
  addReview(id, rv, now) {
    const t = this.task(id), n = ms(now); this.dev(rv.reviewer);
    if (rv.reviewer === t.owner) fail("SELF_REVIEW", `${rv.reviewer} owns ${id} and cannot review it`);
    if (!S.VERDICTS.includes(rv.verdict)) fail("BAD_REVIEW", "verdict must be approve, changes or comment");
    if (rv.revision !== t.revision) fail("REVISION_MISMATCH", `the review is of ${String(rv.revision).slice(0, 8)} but ${id} is at ${String(t.revision).slice(0, 8)}`);
    const dup = t.reviews.find(r => r.reviewer === rv.reviewer && r.revision === rv.revision && r.verdict === rv.verdict); if (dup) return { duplicate: true };
    t.reviews.push({ reviewer: rv.reviewer, verdict: rv.verdict, revision: rv.revision, at: iso(rv.at || n), url: rv.url ? String(rv.url).slice(0, 300) : undefined }); this._emit(this._eid("review", id, n, rv.reviewer + ":" + rv.verdict), "review", id, rv.reviewer, n, { verdict: rv.verdict });
    return { duplicate: false };
  }
  // ---------------------------------------------------------------- notification delivery
  // Posting a notice is not undoable and two environments may try at once, so the shared registry is the arbiter: a key is CLAIMED through the compare-and-swap write
  // before anything is posted, and only the writer whose claim lands may post it. A claim that is never confirmed (a crash) expires after `deliveryTtlMs` and can be
  // claimed again; a confirmed key is never delivered twice. The map is bounded.
  deliveredKeys(now) { const n = ms(now), out = new Set(); for (const [k, v] of Object.entries(this.d.deliveries || {})) if (v.state === "posted" || n - Date.parse(v.at) < this.cfg.deliveryTtlMs) out.add(k); return out; }
  claimDelivery(keys, token, now) {
    const n = ms(now), m = (this.d.deliveries = this.d.deliveries || {}), mine = []; if (!token) fail("BAD_TOKEN", "a delivery claim needs a token");
    for (const k of [...new Set(keys)]) { const v = m[k]; if (!v || (v.state === "claimed" && n - Date.parse(v.at) >= this.cfg.deliveryTtlMs) || (v.state === "claimed" && v.by === token)) { m[k] = { state: "claimed", by: token, at: iso(n) }; mine.push(k); } }
    const eid = this._eid("delivery", "-", n, "claim-" + token); if (mine.length && !this.seen(eid)) this._emit(eid, "delivery-claimed", null, null, n, { keys: mine.length }); this._pruneDeliveries(); return { claimed: mine };
  }
  confirmDelivery(keys, token, now) { const n = ms(now), m = this.d.deliveries || {}, done = []; for (const k of keys) if (m[k] && m[k].by === token && m[k].state === "claimed") { m[k] = { state: "posted", by: token, at: iso(n) }; done.push(k); } const eid = this._eid("delivery", "-", n, "post-" + token); if (done.length && !this.seen(eid)) this._emit(eid, "delivery-posted", null, null, n, { keys: done.length }); return { confirmed: done }; }
  releaseDelivery(keys, token, now) { const n = ms(now), m = this.d.deliveries || {}, rel = []; for (const k of keys) if (m[k] && m[k].by === token && m[k].state === "claimed") { delete m[k]; rel.push(k); } const eid = this._eid("delivery", "-", n, "release-" + token); if (rel.length && !this.seen(eid)) this._emit(eid, "delivery-released", null, null, n, { keys: rel.length }); return { released: rel }; }
  _pruneDeliveries() { const m = this.d.deliveries, ks = Object.keys(m); if (ks.length <= this.cfg.maxDeliveries) return; for (const k of ks.sort((a, b) => Date.parse(m[a].at) - Date.parse(m[b].at)).slice(0, ks.length - this.cfg.maxDeliveries)) delete m[k]; }
  /** Record that an accepted task's commits are in the integration branch. Repeating it with the same commit is a no-op. */
  consolidate(id, sha, actor, now) { const t = this.task(id); if (t.status !== "accepted") fail("NOT_ACCEPTED", `${id} is ${t.status}; only accepted tasks are consolidated`); if (!S.SHA_RE.test(String(sha))) fail("BAD_REVISION", "needs a 40-character commit id"); if (t.consolidated === sha) return { duplicate: true }; t.consolidated = sha; this._emit(this._eid("consolidated", id, now, sha.slice(0, 12)), "consolidated", id, actor, now, { sha }); return { duplicate: false }; }
}

/** Optimistic concurrency for a shared file: another process may have saved since you loaded. */
function save(file, reg, expectedRev) {
  const cur = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).rev : null;
  if (cur != null && expectedRev != null && cur !== expectedRev) fail("REV_CONFLICT", `registry changed on disk (rev ${cur}, you loaded ${expectedRev}); reload and retry`);
  const tmp = file + "." + process.pid + ".tmp"; fs.writeFileSync(tmp, reg.text()); fs.renameSync(tmp, file); return reg.rev;
}
/** Remove a lock only if it is stale, without two processes both "recovering" it and the second deleting the first one's fresh lock.
 *  The stale file is moved aside under a unique name (an atomic rename), then looked at again: if what was moved turns out to be fresh it is put back. Returns true when the way is clear to try again. */
function breakStale(lock, staleMs) {
  let st; try { st = fs.statSync(lock); } catch (e) { return true; }
  if (Date.now() - st.mtimeMs <= staleMs) return false;
  const moved = `${lock}.stale.${process.pid}.${Date.now()}.${Math.floor(Math.random() * 1e9)}`;
  try { fs.renameSync(lock, moved); } catch (e) { return true; }
  let m; try { m = fs.statSync(moved); } catch (e) { return true; }
  if (Date.now() - m.mtimeMs > staleMs) { fs.rmSync(moved, { force: true }); return true; }
  try { fs.linkSync(moved, lock); } catch (e) { /* someone else already holds a new lock: leave theirs */ }
  fs.rmSync(moved, { force: true }); return false;
}
/** Take a lock file exclusively and return a release function that removes it only if it is still ours. Returns null when another live holder has it. */
function takeLock(lock, staleMs) {
  const mine = `${process.pid} ${Date.now()} ${Math.floor(Math.random() * 1e12)}`;
  for (let n = 0; n < 3; n++) {
    try { fs.writeFileSync(lock, mine, { flag: "wx" }); return () => { try { if (fs.readFileSync(lock, "utf8") === mine) fs.unlinkSync(lock); } catch (e) { } }; }
    catch (e) { if (e.code !== "EEXIST") throw e; if (!breakStale(lock, staleMs)) return null; }
  }
  return null;
}
/** An exclusive lock file with stale detection (a lock older than `staleMs` from a dead holder is recovered atomically). */
function withLock(file, fn, { staleMs = 30000 } = {}) {
  const release = takeLock(file + ".lock", staleMs); if (!release) fail("LOCKED", "the registry is being written by another process; retry");
  try { return fn(); } finally { release(); }
}
// A rejected call must leave the registry exactly as it was, so the clock rule is checked before any method starts to change anything.
// Position of the `now` argument for each method that records an event.
const NOW_AT = { addTask: 2, claim: 2, renew: 2, release: 2, sweep: 0, notice: 2, takeover: 2, touch: 2, observe: 3, noteHead: 2, transition: 3, block: 3, unblock: 3, complete: 2, setRevision: 3, addEvidence: 3, addReview: 2, claimDelivery: 2, confirmDelivery: 2, releaseDelivery: 2, consolidate: 3 };
for (const [name, at] of Object.entries(NOW_AT)) {
  const orig = Registry.prototype[name]; if (typeof orig !== "function") continue;
  Registry.prototype[name] = function (...a) { this._clockOk(a[at]); return orig.apply(this, a); };
}
module.exports = { Registry, CoordError, save, withLock, takeLock, breakStale, DEFAULTS, HOUR };
